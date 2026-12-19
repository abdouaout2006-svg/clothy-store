import { NextRequest, NextResponse } from "next/server";
import { supabasePublic, supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";
import { Resend } from "resend";
import { readRestockAlerts, writeRestockAlerts } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabasePublic
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "public, s-maxage=20, stale-while-revalidate=60"
    }
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const parsedPrice = Number(body.price);
  if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Product name is required" }, { status: 400 });
  }
  if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
    return NextResponse.json({ error: "Invalid price" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({
      name: body.name.trim(),
      category: typeof body.category === "string" && body.category.trim() ? body.category.trim() : "General",
      price: Math.round(parsedPrice),
      description: typeof body.description === "string" ? body.description.trim() : "",
      sizes: Array.isArray(body.sizes) ? body.sizes : [],
      colors: Array.isArray(body.colors) ? body.colors : ["الافتراضي"],
      images: Array.isArray(body.images) ? body.images : [],
      in_stock: true
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  if (!body?.id || typeof body.id !== "string") {
    return NextResponse.json({ error: "Product id is required" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    patch.name = body.name.trim();
  }
  if (typeof body.category === "string" && body.category.trim()) {
    patch.category = body.category.trim();
  }
  if (body.price !== undefined && body.price !== null && body.price !== "") {
    const parsedPrice = Number(body.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json({ error: "Invalid price" }, { status: 400 });
    }
    patch.price = Math.round(parsedPrice);
  }
  if (typeof body.description === "string") {
    patch.description = body.description.trim();
  }
  if (typeof body.in_stock === "boolean") patch.in_stock = body.in_stock;
  if (Array.isArray(body.sizes)) patch.sizes = body.sizes;
  if (Array.isArray(body.images)) patch.images = body.images;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  let wasOutOfStock = false;
  if (patch.in_stock === true) {
    try {
      const { data: prevRow } = await supabaseAdmin
        .from("products")
        .select("in_stock")
        .eq("id", body.id)
        .single();
      if (prevRow && prevRow.in_stock === false) {
        wasOutOfStock = true;
      }
    } catch {}
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .update(patch)
    .eq("id", body.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let notifiedCount = 0;
  if (wasOutOfStock && data?.in_stock === true) {
    try {
      const alerts = await readRestockAlerts();
      const emails = alerts[body.id];
      if (Array.isArray(emails) && emails.length > 0 && process.env.RESEND_API_KEY) {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromAddr = process.env.EMAIL_FROM || "CLOTHY STORE <onboarding@resend.dev>";
        const storeUrl = "https://clothy-store-kappa.vercel.app";
        const imgUrl = Array.isArray(data.images) && data.images[0] ? data.images[0] : "";

        for (const recipient of emails) {
          try {
            await resend.emails.send({
              from: fromAddr,
              to: recipient,
              subject: `${data.name} is back in stock — CLOTHY STORE`,
              html: `
                <div style="font-family: Arial, sans-serif; background:#0B0B0D; color:#F4EFE6; padding:28px; border-radius:16px; max-width:520px; margin:auto;">
                  <div style="text-align:center; margin-bottom:20px;">
                    <span style="letter-spacing:0.28em; color:#C9A96E; font-weight:bold; font-size:18px;">CLOTHY STORE</span>
                  </div>
                  ${imgUrl ? `<div style="text-align:center; margin-bottom:20px;"><img src="${imgUrl}" alt="${data.name}" style="max-width:260px; border-radius:12px;" /></div>` : ""}
                  <h2 dir="auto" style="margin:0 0 10px; font-size:20px; text-align:center; color:#F4EFE6;">${data.name}</h2>
                  <p dir="rtl" style="font-size:14px; color:#d4cfc5; text-align:center; line-height:1.7;">
                    القطعة التي كنت تنتظرها متوفرة الآن من جديد في المتجر! الكمية محدودة — سارع بالطلب قبل نفادها مرة أخرى.
                  </p>
                  <p style="font-size:13px; color:#a8a29e; text-align:center;">
                    Good news — the piece you requested is back in stock and ready to order.
                  </p>
                  <div style="text-align:center; margin-top:24px;">
                    <a href="${storeUrl}" style="display:inline-block; background:#C9A96E; color:#0B0B0D; text-decoration:none; font-weight:bold; padding:12px 28px; border-radius:999px; font-size:13px;">
                      تسوّق الآن / Shop Now
                    </a>
                  </div>
                </div>
              `
            });
            notifiedCount += 1;
          } catch {}
        }

        delete alerts[body.id];
        await writeRestockAlerts(alerts);
      }
    } catch {}
  }

  return NextResponse.json(notifiedCount > 0 ? { ...data, notified_count: notifiedCount } : data);
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Product id is required" }, { status: 400 });
  const { error } = await supabaseAdmin.from("products").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
