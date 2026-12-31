import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  normalizeLookbook,
  readLookbookConfig,
  writeLookbookConfig
} from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = await readLookbookConfig();
  return NextResponse.json(cfg, {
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
    const rawLooks = Array.isArray(body?.looks) ? body.looks : Array.isArray(body) ? body : null;
    if (!rawLooks) {
      return NextResponse.json({ error: "looks array is required" }, { status: 400 });
    }
    const existing = await readLookbookConfig();
    const rotationHours =
      body?.rotationHours !== undefined
        ? Math.min(72, Math.max(1, Math.round(Number(body.rotationHours) || 6)))
        : existing.rotationHours;
    const rotationStep =
      body?.rotationStep !== undefined
        ? Math.min(10, Math.max(1, Math.round(Number(body.rotationStep) || 6)))
        : existing.rotationStep;

    const clean = {
      looks: normalizeLookbook(rawLooks),
      rotationHours,
      rotationStep
    };
    await writeLookbookConfig(clean);
    return NextResponse.json(clean);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to save lookbook";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
