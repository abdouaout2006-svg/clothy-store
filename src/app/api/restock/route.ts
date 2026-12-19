import { NextRequest, NextResponse } from "next/server";
import { readRestockAlerts, writeRestockAlerts } from "@/lib/store-data";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const productId = typeof body?.productId === "string" ? body.productId.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!productId) {
      return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
    }
    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const alerts = await readRestockAlerts();
    const list = Array.isArray(alerts[productId]) ? alerts[productId] : [];
    if (!list.includes(email)) {
      list.push(email);
      alerts[productId] = list;
      await writeRestockAlerts(alerts);
    }

    return NextResponse.json({ ok: true, count: list.length });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to subscribe";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
