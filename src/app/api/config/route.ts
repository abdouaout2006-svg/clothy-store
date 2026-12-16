import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface SiteConfig {
  categories: string[];
  hero_image: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta: string;
  marquee_text: string;
}

const DEFAULT_CFG: SiteConfig = {
  categories: ["تراك سوت", "هوديز", "أطقم"],
  hero_image: "",
  hero_eyebrow: "DROP 01 • WINTER COLLECTION",
  hero_title: "فخامة التفاصيل في كل قطعة",
  hero_subtitle: "تشكيلة حصرية بتصاميم عصرية وجودة عالية — التوصيل لـ 58 ولاية والدفع عند الاستلام",
  hero_cta: "تسوق التشكيلة",
  marquee_text: "توصيل لـ 58 ولاية  •  الدفع عند الاستلام  •  جودة مضمونة  •  CLOTHY STORE"
};

function mergeConfig(parsed: Partial<SiteConfig> | null | undefined): SiteConfig {
  return {
    categories: Array.isArray(parsed?.categories) && parsed.categories.length > 0
      ? parsed.categories
      : DEFAULT_CFG.categories,
    hero_image: typeof parsed?.hero_image === "string" ? parsed.hero_image : DEFAULT_CFG.hero_image,
    hero_eyebrow: typeof parsed?.hero_eyebrow === "string" && parsed.hero_eyebrow.trim()
      ? parsed.hero_eyebrow
      : DEFAULT_CFG.hero_eyebrow,
    hero_title: typeof parsed?.hero_title === "string" && parsed.hero_title.trim()
      ? parsed.hero_title
      : DEFAULT_CFG.hero_title,
    hero_subtitle: typeof parsed?.hero_subtitle === "string" && parsed.hero_subtitle.trim()
      ? parsed.hero_subtitle
      : DEFAULT_CFG.hero_subtitle,
    hero_cta: typeof parsed?.hero_cta === "string" && parsed.hero_cta.trim()
      ? parsed.hero_cta
      : DEFAULT_CFG.hero_cta,
    marquee_text: typeof parsed?.marquee_text === "string" && parsed.marquee_text.trim()
      ? parsed.marquee_text
      : DEFAULT_CFG.marquee_text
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
