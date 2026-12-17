import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const country = (
    req.headers.get("x-vercel-ip-country") ||
    req.headers.get("cf-ipcountry") ||
    ""
  ).toUpperCase();

  let currency: "DZD" | "EUR" | "USD" | "GBP" | "SAR" = "DZD";

  if (country === "DZ" || !country) {
    currency = "DZD";
  } else if (country === "GB" || country === "UK") {
    currency = "GBP";
  } else if (
    ["SA", "AE", "QA", "KW", "BH", "OM"].includes(country)
  ) {
    currency = "SAR";
  } else if (
    [
      "FR",
      "DE",
      "ES",
      "IT",
      "NL",
      "BE",
      "PT",
      "AT",
      "IE",
      "FI",
      "GR",
      "LU",
      "SK",
      "SI",
      "EE",
      "LV",
      "LT",
      "CY",
      "MT"
    ].includes(country)
  ) {
    currency = "EUR";
  } else {
    currency = "USD";
  }

  return NextResponse.json({ country: country || "DZ", currency });
}
