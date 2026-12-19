import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readLimitedEditions, writeLimitedEditions, LimitedEditionsMap } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const map = await readLimitedEditions();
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
    const current = await readLimitedEditions();

    if (body?.productId && typeof body.productId === "string") {
      const pid = body.productId.trim();
      if (!pid) {
        return NextResponse.json({ error: "Invalid productId" }, { status: 400 });
      }
      current[pid] = {
        enabled: body.enabled === true,
        count: Math.max(0, Math.floor(Number(body.count) || 0))
      };
      await writeLimitedEditions(current);
      return NextResponse.json(current);
    }

    if (body?.limited_editions && typeof body.limited_editions === "object") {
      const next: LimitedEditionsMap = {};
      for (const [k, v] of Object.entries(body.limited_editions)) {
        if (v && typeof v === "object") {
          const entry = v as { enabled?: boolean; count?: number };
          next[k] = {
            enabled: entry.enabled === true,
            count: Math.max(0, Math.floor(Number(entry.count) || 0))
          };
        }
      }
      await writeLimitedEditions(next);
      return NextResponse.json(next);
    }

    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to save limited editions";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
