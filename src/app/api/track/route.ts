import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

interface ParsedOrderMeta {
  pay?: "cod" | "epay";
  discPct?: number;
  discAmt?: number;
  note?: string;
  receipt?: string;
  locationNote?: string;
  updatedAt?: string;
  items?: { id: string; name: string; size: string; qty: number; price: number }[];
}

function parseMeta(raw?: string): ParsedOrderMeta {
  if (!raw || !raw.startsWith("{")) return {};
  try {
    return JSON.parse(raw) as ParsedOrderMeta;
  } catch {
    return {};
  }
}

export async function GET(req: NextRequest) {
  const rawCode = req.nextUrl.searchParams.get("code") || "";
  const cleaned = rawCode.trim().toUpperCase().replace(/^#/, "");
  if (!cleaned) {
    return NextResponse.json({ error: "Missing order code" }, { status: 400 });
  }

  const normalized = cleaned.startsWith("CS-") ? cleaned : `CS-${cleaned}`;

  const { data, error } = await supabaseAdmin
    .from("orders")
    .select(
      "order_code, customer_name, wilaya, commune, delivery_type, product_name, size, color, quantity, shipping_fee, total_price, status, created_at"
    )
    .ilike("order_code", normalized)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const meta = parseMeta(data.color);
  const firstName = (data.customer_name || "").trim().split(/\s+/)[0] || "";

  return NextResponse.json({
    order_code: data.order_code,
    customer_first_name: firstName,
    wilaya: data.wilaya,
    commune: data.commune,
    delivery_type: data.delivery_type,
    product_name: data.product_name,
    size: data.size,
    quantity: data.quantity,
    shipping_fee: data.shipping_fee,
    total_price: data.total_price,
    status: data.status || "pending",
    location_note: meta.locationNote || "",
    updated_at: meta.updatedAt || data.created_at,
    created_at: data.created_at,
    items: meta.items || []
  });
}
