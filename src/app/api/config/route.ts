import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";
import { WILAYAS } from "@/lib/wilayas";

export const dynamic = "force-dynamic";

export interface WilayaRate {
  home: number;
  desk: number;
}

export interface SiteConfig {
  categories: string[];
  free_shipping_threshold: number;
  shipping_rates: Record<string, WilayaRate>;
  epay_enabled: boolean;
  epay_discount_pct: number;
  epay_rip: string;
}

function buildDefaultRates(): Record<string, WilayaRate> {
  const rates: Record<string, WilayaRate> = {};
  for (const w of WILAYAS) {
    rates[w] = { home: 600, desk: 400 };
  }
  return rates;
}

const DEFAULT_CFG: SiteConfig = {
  categories: ["تراك سوت", "هوديز", "أطقم"],
  free_shipping_threshold: 0,
  shipping_rates: buildDefaultRates(),
  epay_enabled: true,
  epay_discount_pct: 5,
  epay_rip: ""
};

function mergeConfig(parsed: Partial<SiteConfig> | null | undefined): SiteConfig {
  const defaultRates = buildDefaultRates();
  const incomingRates = parsed?.shipping_rates && typeof parsed.shipping_rates === "object"
    ? parsed.shipping_rates
    : {};
  const mergedRates: Record<string, WilayaRate> = {};
  for (const w of WILAYAS) {
    const r = incomingRates[w];
    mergedRates[w] = {
      home: typeof r?.home === "number" && r.home >= 0 ? r.home : defaultRates[w].home,
      desk: typeof r?.desk === "number" && r.desk >= 0 ? r.desk : defaultRates[w].desk
    };
  }

  return {
    categories: Array.isArray(parsed?.categories) && parsed.categories.length > 0
      ? parsed.categories
      : DEFAULT_CFG.categories,
    free_shipping_threshold:
      typeof parsed?.free_shipping_threshold === "number" && parsed.free_shipping_threshold >= 0
        ? parsed.free_shipping_threshold
        : DEFAULT_CFG.free_shipping_threshold,
    shipping_rates: mergedRates,
    epay_enabled: typeof parsed?.epay_enabled === "boolean" ? parsed.epay_enabled : DEFAULT_CFG.epay_enabled,
    epay_discount_pct:
      typeof parsed?.epay_discount_pct === "number" && parsed.epay_discount_pct >= 0 && parsed.epay_discount_pct <= 90
        ? parsed.epay_discount_pct
        : DEFAULT_CFG.epay_discount_pct,
    epay_rip: typeof parsed?.epay_rip === "string" ? parsed.epay_rip : DEFAULT_CFG.epay_rip
  };
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download("site-config.json");
    if (error || !data) return NextResponse.json(DEFAULT_CFG);
    const parsed = JSON.parse(await data.text());
    return NextResponse.json(mergeConfig(parsed));
  } catch {
    return NextResponse.json(DEFAULT_CFG);
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const cfg = mergeConfig(body);
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload("site-config.json", JSON.stringify(cfg), {
      contentType: "application/json",
      upsert: true
    });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(cfg);
}
