import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readSpin360, writeSpin360 } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const map = await readSpin360();
  return NextResponse.json(map, {
    headers: {
      "Cache-Control": "public, s-maxage=20, stale-while-revalidate=60"
    }
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const productId = typeof body?.productId === "string" ? body.productId.trim() : "";
    if (!productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }
    const frames = Array.isArray(body?.frames)
      ? body.frames.filter((u: unknown): u is string => typeof u === "string" && u.trim().length > 0)
      : [];

    const current = await readSpin360();
    if (frames.length === 0) {
      delete current[productId];
    } else {
      current[productId] = frames;
    }
    await writeSpin360(current);
    return NextResponse.json(current);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to save 360 frames";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
