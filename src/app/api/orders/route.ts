import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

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

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        order_code: orderCode,
        customer_name: body.customerName,
        phone: body.phone,
        wilaya: body.wilaya,
        commune: body.commune,
        delivery_type: body.deliveryType,
        product_id: body.productId || null,
        product_name: body.productName,
        size: body.size,
        color: body.color,
        quantity: body.quantity,
        shipping_fee: body.shippingFee,
        total_price: body.totalPrice,
        status: "pending"
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Send instant email notification to admin
    if (process.env.RESEND_API_KEY && process.env.ADMIN_EMAIL) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: process.env.EMAIL_FROM || "CLOTHY STORE <onboarding@resend.dev>",
        to: process.env.ADMIN_EMAIL,
        subject: `طلب جديد #${orderCode} — ${body.customerName} (${body.totalPrice} دج)`,
        html: `
          <div dir="rtl" style="font-family: Arial, sans-serif; padding: 16px;">
            <h2>طلب جديد في CLOTHY STORE (#${orderCode})</h2>
            <p><strong>العميل:</strong> ${body.customerName}</p>
            <p><strong>الهاتف:</strong> ${body.phone}</p>
            <p><strong>الولاية والبلدية:</strong> ${body.wilaya} — ${body.commune}</p>
            <p><strong>نوع التوصيل:</strong> ${body.deliveryType === "home" ? "للمنزل" : "للمكتب (Stop Desk)"}</p>
            <hr />
            <p><strong>المنتج:</strong> ${body.productName}</p>
            <p><strong>المقاس:</strong> ${body.size} | <strong>اللون:</strong> ${body.color} | <strong>الكمية:</strong> ${body.quantity}</p>
            <p><strong>المجموع للدفع عند الاستلام:</strong> ${body.totalPrice} دج</p>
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
  const { id, status } = await req.json();
  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({ status })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
