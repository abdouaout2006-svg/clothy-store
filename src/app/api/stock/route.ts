import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface StockConfig {
  // product_id -> { sizeLabel: remainingQty }
  product_stock: Record<string, Record<string, number>>;
}

const STOCK_FILE = "product-stock.json";

export async function readStockConfig(): Promise<StockConfig> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(STOCK_FILE);
    if (error || !data) return { product_stock: {} };
    const parsed = JSON.parse(await data.text());
    return {
      product_stock:
        parsed?.product_stock && typeof parsed.product_stock === "object"
          ? parsed.product_stock
          : {}
    };
  } catch {
    return { product_stock: {} };
  }
}

export async function writeStockConfig(cfg: StockConfig): Promise<void> {
  await supabaseAdmin.storage
    .from("product-images")
    .upload(STOCK_FILE, JSON.stringify(cfg), {
      contentType: "application/json",
      upsert: true
    });
}

export async function GET() {
  const cfg = await readStockConfig();
  return NextResponse.json(cfg);
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const cfg: StockConfig = {
    product_stock:
      body?.product_stock && typeof body.product_stock === "object"
        ? body.product_stock
        : {}
  };
  await writeStockConfig(cfg);
  return NextResponse.json(cfg);
}
