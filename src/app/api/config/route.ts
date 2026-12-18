import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";
import { WILAYAS } from "@/lib/wilayas";

export const dynamic = "force-dynamic";

export type CurrencyCode = "DZD" | "EUR" | "USD" | "GBP" | "SAR";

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
  currency_rates: Record<CurrencyCode, number>;
  custom_currency_prices: Record<string, Partial<Record<CurrencyCode, number>>>;
}

function buildDefaultRates(): Record<string, WilayaRate> {
  const rates: Record<string, WilayaRate> = {};
  for (const w of WILAYAS) {
    rates[w] = { home: 600, desk: 400 };
  }
  return rates;
}

const DEFAULT_CURRENCY_RATES: Record<CurrencyCode, number> = {
  DZD: 1,
  EUR: 0.0068,
  USD: 0.0074,
  GBP: 0.0058,
  SAR: 0.0278
};

const DEFAULT_CFG: SiteConfig = {
  categories: ["تراك سوت", "هوديز", "أطقم"],
  free_shipping_threshold: 0,
  shipping_rates: buildDefaultRates(),
  epay_enabled: true,
  epay_discount_pct: 5,
  epay_rip: "",
  currency_rates: DEFAULT_CURRENCY_RATES,
  custom_currency_prices: {}
};

function mergeConfig(parsed: Partial<SiteConfig> | null | undefined): SiteConfig {
  const defaultRates = buildDefaultRates();
  const incomingRates =
    parsed?.shipping_rates && typeof parsed.shipping_rates === "object"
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

  const incomingCurrRates =
    parsed?.currency_rates && typeof parsed.currency_rates === "object"
      ? parsed.currency_rates
      : ({} as Partial<Record<CurrencyCode, number>>);

  const mergedCurrRates: Record<CurrencyCode, number> = {
    DZD: 1,
    EUR:
      typeof incomingCurrRates.EUR === "number" && incomingCurrRates.EUR > 0
        ? incomingCurrRates.EUR
        : DEFAULT_CURRENCY_RATES.EUR,
    USD:
      typeof incomingCurrRates.USD === "number" && incomingCurrRates.USD > 0
        ? incomingCurrRates.USD
        : DEFAULT_CURRENCY_RATES.USD,
    GBP:
      typeof incomingCurrRates.GBP === "number" && incomingCurrRates.GBP > 0
        ? incomingCurrRates.GBP
        : DEFAULT_CURRENCY_RATES.GBP,
    SAR:
      typeof incomingCurrRates.SAR === "number" && incomingCurrRates.SAR > 0
        ? incomingCurrRates.SAR
        : DEFAULT_CURRENCY_RATES.SAR
  };

  const mergedCustomPrices: Record<string, Partial<Record<CurrencyCode, number>>> =
    parsed?.custom_currency_prices && typeof parsed.custom_currency_prices === "object"
      ? parsed.custom_currency_prices
      : {};

  return {
    categories:
      Array.isArray(parsed?.categories) && parsed.categories.length > 0
        ? parsed.categories
        : DEFAULT_CFG.categories,
    free_shipping_threshold:
      typeof parsed?.free_shipping_threshold === "number" && parsed.free_shipping_threshold >= 0
        ? parsed.free_shipping_threshold
        : DEFAULT_CFG.free_shipping_threshold,
    shipping_rates: mergedRates,
    epay_enabled: typeof parsed?.epay_enabled === "boolean" ? parsed.epay_enabled : DEFAULT_CFG.epay_enabled,
    epay_discount_pct:
      typeof parsed?.epay_discount_pct === "number" &&
      parsed.epay_discount_pct >= 0 &&
      parsed.epay_discount_pct <= 90
        ? parsed.epay_discount_pct
        : DEFAULT_CFG.epay_discount_pct,
    epay_rip: typeof parsed?.epay_rip === "string" ? parsed.epay_rip : DEFAULT_CFG.epay_rip,
    currency_rates: mergedCurrRates,
    custom_currency_prices: mergedCustomPrices
  };
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download("site-config.json");
    if (error || !data) return NextResponse.json(DEFAULT_CFG);
    const parsed = JSON.parse(await data.text());
    return NextResponse.json(mergeConfig(parsed), {
      headers: {
        "Cache-Control": "public, s-maxage=20, stale-while-revalidate=60"
      }
    });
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
