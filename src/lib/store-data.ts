import { supabaseAdmin } from "@/lib/supabase";

export interface StockConfig {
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

export interface LimitedEditionEntry {
  enabled: boolean;
  count: number;
}

export type LimitedEditionsMap = Record<string, LimitedEditionEntry>;

const LIMITED_FILE = "limited-editions.json";

export async function readLimitedEditions(): Promise<LimitedEditionsMap> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(LIMITED_FILE);
    if (error || !data) return {};
    const parsed = JSON.parse(await data.text());
    if (!parsed || typeof parsed !== "object") return {};
    const out: LimitedEditionsMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === "object") {
        const entry = v as Partial<LimitedEditionEntry>;
        out[k] = {
          enabled: entry.enabled === true,
          count: Math.max(0, Math.floor(Number(entry.count) || 0))
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export async function writeLimitedEditions(map: LimitedEditionsMap): Promise<void> {
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload(LIMITED_FILE, JSON.stringify(map), {
      contentType: "application/json",
      upsert: true
    });
  if (error) throw new Error(error.message);
}

export type RestockAlertsMap = Record<string, string[]>;

const RESTOCK_FILE = "restock-alerts.json";

export async function readRestockAlerts(): Promise<RestockAlertsMap> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(RESTOCK_FILE);
    if (error || !data) return {};
    const parsed = JSON.parse(await data.text());
    if (!parsed || typeof parsed !== "object") return {};
    const out: RestockAlertsMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) {
        out[k] = v.filter((e): e is string => typeof e === "string" && e.includes("@"));
      }
    }
    return out;
  } catch {
    return {};
  }
}

export async function writeRestockAlerts(map: RestockAlertsMap): Promise<void> {
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload(RESTOCK_FILE, JSON.stringify(map), {
      contentType: "application/json",
      upsert: true
    });
  if (error) throw new Error(error.message);
}

export type Spin360Map = Record<string, string[]>;

const SPIN360_FILE = "spin-360.json";

export async function readSpin360(): Promise<Spin360Map> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(SPIN360_FILE);
    if (error || !data) return {};
    const parsed = JSON.parse(await data.text());
    if (!parsed || typeof parsed !== "object") return {};
    const out: Spin360Map = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) {
        const clean = v.filter((u): u is string => typeof u === "string" && u.trim().length > 0);
        if (clean.length > 0) out[k] = clean;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export async function writeSpin360(map: Spin360Map): Promise<void> {
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload(SPIN360_FILE, JSON.stringify(map), {
      contentType: "application/json",
      upsert: true
    });
  if (error) throw new Error(error.message);
}

export interface LookbookPin {
  productId: string;
  category: string;
  x: number;
  y: number;
}

export interface LookbookItem {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  visible: boolean;
  items: LookbookPin[];
}

const LOOKBOOK_FILE = "lookbook.json";

export function createDefaultLookbook(): LookbookItem[] {
  return Array.from({ length: 10 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    return {
      id: `look-${num}`,
      title: `${num} Look`,
      subtitle: "",
      imageUrl: "",
      visible: false,
      items: []
    };
  });
}

export function normalizeLookbook(raw: unknown): LookbookItem[] {
  if (!Array.isArray(raw)) return createDefaultLookbook();
  const seen = new Set<string>();
  const out: LookbookItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<LookbookItem>;
    const fallbackNum = String(i + 1).padStart(2, "0");
    let id = typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : `look-${fallbackNum}`;
    if (seen.has(id)) id = `${id}-${i + 1}`;
    seen.add(id);

    const pins: LookbookPin[] = Array.isArray(obj.items)
      ? obj.items
          .filter((p): boolean => Boolean(p && typeof p === "object" && typeof (p as Partial<LookbookPin>).productId === "string"))
          .map((p) => ({
            productId: String(p.productId).trim(),
            category: typeof p.category === "string" ? p.category.trim() : "",
            x: Math.min(95, Math.max(5, Math.round(Number(p.x) || 50))),
            y: Math.min(95, Math.max(5, Math.round(Number(p.y) || 50)))
          }))
          .filter((p) => p.productId.length > 0)
      : [];

    out.push({
      id,
      title: typeof obj.title === "string" && obj.title.trim() ? obj.title.trim() : `${fallbackNum} Look`,
      subtitle: typeof obj.subtitle === "string" ? obj.subtitle.trim() : "",
      imageUrl: typeof obj.imageUrl === "string" ? obj.imageUrl.trim() : "",
      visible: obj.visible === true,
      items: pins
    });
  }
  return out.length > 0 ? out : createDefaultLookbook();
}

export async function readLookbook(): Promise<LookbookItem[]> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(LOOKBOOK_FILE);
    if (error || !data) return createDefaultLookbook();
    const parsed = JSON.parse(await data.text());
    return normalizeLookbook(parsed?.looks ?? parsed);
  } catch {
    return createDefaultLookbook();
  }
}

export async function writeLookbook(looks: LookbookItem[]): Promise<void> {
  const clean = normalizeLookbook(looks);
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload(LOOKBOOK_FILE, JSON.stringify({ looks: clean }), {
      contentType: "application/json",
      upsert: true
    });
  if (error) throw new Error(error.message);
}

export interface LookbookConfig {
  looks: LookbookItem[];
  rotationHours: number;
  rotationStep: number;
}

export async function readLookbookConfig(): Promise<LookbookConfig> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(LOOKBOOK_FILE);
    if (error || !data) {
      return { looks: createDefaultLookbook(), rotationHours: 6, rotationStep: 6 };
    }
    const parsed = JSON.parse(await data.text());
    const looks = normalizeLookbook(parsed?.looks ?? parsed);
    const rotationHours = Math.min(72, Math.max(1, Math.round(Number(parsed?.rotationHours) || 6)));
    const rotationStep = Math.min(10, Math.max(1, Math.round(Number(parsed?.rotationStep) || 6)));
    return { looks, rotationHours, rotationStep };
  } catch {
    return { looks: createDefaultLookbook(), rotationHours: 6, rotationStep: 6 };
  }
}

export async function writeLookbookConfig(cfg: LookbookConfig): Promise<void> {
  const clean: LookbookConfig = {
    looks: normalizeLookbook(cfg.looks),
    rotationHours: Math.min(72, Math.max(1, Math.round(Number(cfg.rotationHours) || 6))),
    rotationStep: Math.min(10, Math.max(1, Math.round(Number(cfg.rotationStep) || 6)))
  };
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload(LOOKBOOK_FILE, JSON.stringify(clean), {
      contentType: "application/json",
      upsert: true
    });
  if (error) throw new Error(error.message);
}
