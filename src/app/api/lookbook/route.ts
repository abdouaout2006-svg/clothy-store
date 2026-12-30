import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { normalizeLookbook, readLookbook, writeLookbook } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const looks = await readLookbook();
  return NextResponse.json(
    { looks },
    {
      headers: {
        "Cache-Control": "public, s-maxage=20, stale-while-revalidate=60"
      }
    }
  );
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
    const clean = normalizeLookbook(rawLooks);
    await writeLookbook(clean);
    return NextResponse.json({ looks: clean });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to save lookbook";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
