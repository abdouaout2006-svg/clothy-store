import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface VipSubscriber {
  email: string;
  lang: string;
  created_at: string;
}

const VIP_FILE = "vip-subscribers.json";

async function readVipList(): Promise<VipSubscriber[]> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(VIP_FILE);
    if (error || !data) return [];
    const parsed = JSON.parse(await data.text());
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const list = await readVipList();
  return NextResponse.json(list);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const lang = typeof body.lang === "string" ? body.lang : "ar";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const list = await readVipList();
    if (!list.some((item) => item.email === email)) {
      list.unshift({ email, lang, created_at: new Date().toISOString() });
      const { error } = await supabaseAdmin.storage
        .from("product-images")
        .upload(VIP_FILE, JSON.stringify(list), {
          contentType: "application/json",
          upsert: true
        });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Error saving VIP email";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
