import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  isPromoUsable,
  normalizePromoList,
  readPromos,
  writePromos
} from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const codeParam = searchParams.get("code");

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
