import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface PromoCodeItem {
  code: string;
  influencer: string;
  discount_pct: number;
  unlimited: boolean;
  max_uses: number | null;
  used_count: number;
  total_revenue: number;
  active: boolean;
  created_at: string;
}

export function normalizePromoList(raw: unknown): PromoCodeItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const list: PromoCodeItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<PromoCodeItem>;
    const code = typeof obj.code === "string" ? obj.code.trim().toUpperCase() : "";
    if (!code || seen.has(code)) continue;
    seen.add(code);
    const unlimited = obj.unlimited === true;
    const maxUses = unlimited
      ? null
      : Math.max(1, Math.floor(Number(obj.max_uses) || 100));
    list.push({
      code,
      influencer: typeof obj.influencer === "string" ? obj.influencer.trim() : "",
      discount_pct: Math.min(90, Math.max(1, Number(obj.discount_pct) || 10)),
      unlimited,
      max_uses: maxUses,
      used_count: Math.max(0, Math.floor(Number(obj.used_count) || 0)),
      total_revenue: Math.max(0, Number(obj.total_revenue) || 0),
      active: obj.active !== false,
      created_at: typeof obj.created_at === "string" ? obj.created_at : new Date().toISOString()
    });
  }
  return list;
}

export async function readPromos(): Promise<PromoCodeItem[]> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download("promo-codes.json");
    if (error || !data) return [];
    const parsed = JSON.parse(await data.text());
    return normalizePromoList(parsed?.promos ?? parsed);
  } catch {
    return [];
  }
}

export async function writePromos(promos: PromoCodeItem[]): Promise<void> {
  const clean = normalizePromoList(promos);
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload("promo-codes.json", JSON.stringify({ promos: clean }), {
      contentType: "application/json",
      upsert: true
    });
  if (error) throw new Error(error.message);
}

export function isPromoUsable(p: PromoCodeItem): boolean {
  if (!p.active) return false;
  if (p.unlimited) return true;
  const cap = p.max_uses ?? 0;
  return p.used_count < cap;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const codeParam = searchParams.get("code");

  // Public customer validation for a specific code at checkout
  if (codeParam !== null) {
    const cleanCode = codeParam.trim().toUpperCase();
    if (!cleanCode) {
      return NextResponse.json({ valid: false });
    }
    const promos = await readPromos();
    const match = promos.find((p) => p.code === cleanCode);
    if (!match || !isPromoUsable(match)) {
      return NextResponse.json({ valid: false });
    }
    return NextResponse.json({
      valid: true,
      code: match.code,
      discount_pct: match.discount_pct
    });
  }

  // Full promo list requires admin authentication
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const promos = await readPromos();
  return NextResponse.json({ promos });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const clean = normalizePromoList(body?.promos);
    await writePromos(clean);
    return NextResponse.json({ promos: clean });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to save promos";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
