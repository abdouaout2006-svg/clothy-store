import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";
const DEFAULT_CFG = { categories: ["تراك سوت", "هوديز", "أطقم"], bgUrl: "" };

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download("site-config.json");
    if (error || !data) return NextResponse.json(DEFAULT_CFG);
    const parsed = JSON.parse(await data.text());
    return NextResponse.json({
      categories: Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_CFG.categories,
      bgUrl: typeof parsed.bgUrl === "string" ? parsed.bgUrl : ""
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
  const cfg = {
    categories: Array.isArray(body.categories) ? body.categories : DEFAULT_CFG.categories,
    bgUrl: typeof body.bgUrl === "string" ? body.bgUrl : ""
  };
  const { error } = await supabaseAdmin.storage
    .from("product-images")
    .upload("site-config.json", JSON.stringify(cfg), {
      contentType: "application/json",
      upsert: true
    });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(cfg);
}
