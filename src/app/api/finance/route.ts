import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface FinanceConfig {
  ads_spend: number;
  extra_expenses: number;
  product_costs: Record<string, number>;
  excluded_months?: string[];
  excluded_orders?: string[];
}

const DEFAULT_FINANCE: FinanceConfig = {
  ads_spend: 0,
  extra_expenses: 0,
  product_costs: {},
  excluded_months: [],
  excluded_orders: []
};

function mergeFinance(parsed: Partial<FinanceConfig> | null | undefined): FinanceConfig {
  const costs: Record<string, number> = {};
  if (parsed?.product_costs && typeof parsed.product_costs === "object") {
    for (const [k, v] of Object.entries(parsed.product_costs)) {
      if (typeof v === "number" && v >= 0) costs[k] = v;
    }
  }
  const excludedMonths = Array.isArray(parsed?.excluded_months)
    ? Array.from(new Set(parsed.excluded_months.filter((m): m is string => typeof m === "string" && m.trim().length > 0)))
    : [];
  const excludedOrders = Array.isArray(parsed?.excluded_orders)
    ? Array.from(new Set(parsed.excluded_orders.filter((id): id is string => typeof id === "string" && id.trim().length > 0)))
    : [];
  return {
    ads_spend: typeof parsed?.ads_spend === "number" && parsed.ads_spend >= 0 ? parsed.ads_spend : 0,
    extra_expenses: typeof parsed?.extra_expenses === "number" && parsed.extra_expenses >= 0 ? parsed.extra_expenses : 0,
    product_costs: costs,
    excluded_months: excludedMonths,
    excluded_orders: excludedOrders
  };
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download("admin-finance.json");
    if (error || !data) return NextResponse.json(DEFAULT_FINANCE);
    const parsed = JSON.parse(await data.text());
    return NextResponse.json(mergeFinance(parsed));
  } catch {
    return NextResponse.json(DEFAULT_FINANCE);
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const fin = mergeFinance(body);
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload("admin-finance.json", JSON.stringify(fin), {
      contentType: "application/json",
      upsert: true
    });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(fin);
}
