import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";
import { readStockConfig, writeStockConfig } from "@/app/api/stock/route";

export interface OrderItemInput {
  productId: string;
  productName: string;
  size: string;
  quantity: number;
  price: number;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderCode = "CS-" + Math.floor(1000 + Math.random() * 9000);

    const items: OrderItemInput[] =
      Array.isArray(body.items) && body.items.length > 0
        ? body.items
        : [
            {
              productId: body.productId || "",
              productName: body.productName || "منتج",
              size: body.size || "-",
              quantity: Number(body.quantity) || 1,
              price: Number(body.unitPrice) || Number(body.totalPrice) || 0
            }
          ];

    const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
    const summaryName =
      items.length === 1
        ? items[0].productName
        : items.map((it) => `${it.productName} (${it.size}×${it.quantity})`).join(" + ");
    const summarySize = items.length === 1 ? items[0].size : "متعدد";
    const singleProdId = items.length === 1 && items[0].productId ? items[0].productId : null;

    const paymentMethod = body.paymentMethod === "epay" ? "epay" : "cod";
    const discountPct = Number(body.discountPct) || 0;
    const discountAmount = Number(body.discountAmount) || 0;
    const note = typeof body.note === "string" ? body.note.trim() : "";
    const receiptUrl = typeof body.receiptUrl === "string" ? body.receiptUrl.trim() : "";

    const metaPayload = JSON.stringify({
      pay: paymentMethod,
      discPct: discountPct,
      discAmt: discountAmount,
      note,
      receipt: receiptUrl,
      locationNote: "",
      stockDeducted: false,
      updatedAt: new Date().toISOString(),
      items: items.map((it) => ({
        id: it.productId,
        name: it.productName,
        size: it.size,
        qty: it.quantity,
        price: it.price
      }))
    });

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        order_code: orderCode,
        customer_name: body.customerName,
        phone: body.phone,
        wilaya: body.wilaya,
        commune: body.commune,
        delivery_type: body.deliveryType,
        product_id: singleProdId,
        product_name: summaryName,
        size: summarySize,
        color: metaPayload,
        quantity: totalQty,
        shipping_fee: Number(body.shippingFee) || 0,
        total_price: Number(body.totalPrice) || 0,
        status: "pending"
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    if (process.env.RESEND_API_KEY && process.env.ADMIN_EMAIL) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const itemsHtml = items
        .map(
          (it) =>
            `<li>${it.productName} — مقاس <strong>${it.size}</strong> × ${it.quantity} (${(
              it.price * it.quantity
            ).toLocaleString()} دج)</li>`
        )
        .join("");
      await resend.emails.send({
        from: process.env.EMAIL_FROM || "CLOTHY STORE <onboarding@resend.dev>",
        to: process.env.ADMIN_EMAIL,
        subject: `طلب جديد #${orderCode} — ${body.customerName} (${Number(body.totalPrice).toLocaleString()} دج)`,
        html: `
          <div dir="rtl" style="font-family: Arial, sans-serif; padding: 16px;">
            <h2>طلب جديد في CLOTHY STORE (#${orderCode})</h2>
            <p><strong>العميل:</strong> ${body.customerName}</p>
            <p><strong>الهاتف:</strong> ${body.phone}</p>
            <p><strong>الولاية والبلدية:</strong> ${body.wilaya} — ${body.commune}</p>
            <p><strong>نوع التوصيل:</strong> ${body.deliveryType === "home" ? "للمنزل" : "للمكتب (Stop Desk)"} (${Number(body.shippingFee) === 0 ? "مجاني" : `${body.shippingFee} دج`})</p>
            <p><strong>طريقة الدفع:</strong> ${paymentMethod === "epay" ? `دفع إلكتروني (-${discountPct}%)` : "الدفع عند الاستلام"}</p>
            ${note ? `<p><strong>ملاحظة العميل:</strong> ${note}</p>` : ""}
            ${receiptUrl ? `<p><strong>وصل الدفع:</strong> <a href="${receiptUrl}">عرض الصورة</a></p>` : ""}
            <hr />
            <ul>${itemsHtml}</ul>
            <p><strong>الإجمالي النهائي:</strong> ${Number(body.totalPrice).toLocaleString()} دج</p>
          </div>
        `
      });
    }

    return NextResponse.json(order, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Error creating order";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const { id, status, locationNote } = body;

  const { data: existing, error: fetchErr } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: fetchErr?.message || "Order not found" }, { status: 404 });
  }

  let parsedMeta: Record<string, unknown> = {};
  if (typeof existing.color === "string" && existing.color.startsWith("{")) {
    try {
      parsedMeta = JSON.parse(existing.color);
    } catch {}
  }

  if (typeof locationNote === "string") {
    parsedMeta.locationNote = locationNote.trim();
  }
  parsedMeta.updatedAt = new Date().toISOString();

  const nextStatus = typeof status === "string" && status ? status : existing.status;

  // Auto-decrement per-size stock ONLY when admin confirms the order for the first time
  const alreadyDeducted = parsedMeta.stockDeducted === true;
  if (nextStatus === "confirmed" && !alreadyDeducted) {
    try {
      const stockCfg = await readStockConfig();
      const orderItems = Array.isArray(parsedMeta.items)
        ? (parsedMeta.items as { id: string; size: string; qty: number }[])
        : existing.product_id
        ? [{ id: existing.product_id, size: existing.size, qty: existing.quantity || 1 }]
        : [];

      let stockChanged = false;
      const touchedProducts = new Set<string>();

      for (const item of orderItems) {
        if (!item.id || !item.size) continue;
        const prodStock = stockCfg.product_stock[item.id];
        if (prodStock && typeof prodStock[item.size] === "number") {
          const nextQty = Math.max(0, prodStock[item.size] - (Number(item.qty) || 1));
          prodStock[item.size] = nextQty;
          stockChanged = true;
          touchedProducts.add(item.id);
        }
      }

      if (stockChanged) {
        await writeStockConfig(stockCfg);

        // Sync product sizes ("!SIZE" when 0) and in_stock (false if all tracked sizes hit 0)
        for (const prodId of touchedProducts) {
          const { data: prod } = await supabaseAdmin
            .from("products")
            .select("*")
            .eq("id", prodId)
            .single();
          if (prod && Array.isArray(prod.sizes)) {
            const pStock = stockCfg.product_stock[prodId] || {};
            const updatedSizes = prod.sizes.map((raw: string) => {
              const clean = raw.startsWith("!") ? raw.slice(1) : raw;
              if (typeof pStock[clean] === "number") {
                return pStock[clean] <= 0 ? `!${clean}` : clean;
              }
              return raw;
            });
            const allOut =
              updatedSizes.length > 0 && updatedSizes.every((s: string) => s.startsWith("!"));
            await supabaseAdmin
              .from("products")
              .update({
                sizes: updatedSizes,
                in_stock: allOut ? false : prod.in_stock
              })
              .eq("id", prodId);
          }
        }
      }
      parsedMeta.stockDeducted = true;
    } catch {}
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({
      status: nextStatus,
      color: JSON.stringify(parsedMeta)
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
