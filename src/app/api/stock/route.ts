import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readStockConfig, StockConfig, writeStockConfig } from "@/lib/store-data";

export const dynamic = "force-dynamic";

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
