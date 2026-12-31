import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface BroadcastProduct {
  id: string;
  name: string;
  price: number;
  image?: string;
}

const VIP_FILE = "vip-subscribers.json";
const SITE_URL = "https://clothy-store-kappa.vercel.app";

async function readVipEmails(): Promise<string[]> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .download(VIP_FILE);
    if (error || !data) return [];
    const parsed = JSON.parse(await data.text());
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const row of parsed) {
      const e = typeof row?.email === "string" ? row.email.trim().toLowerCase() : "";
      if (e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !seen.has(e)) {
        seen.add(e);
        out.push(e);
      }
    }
    return out;
  } catch {
    return [];
  }
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildBroadcastHtml(opts: {
  title: string;
  message: string;
  heroImage?: string;
  products: BroadcastProduct[];
  ctaText: string;
  ctaUrl: string;
}): string {
  const safeTitle = escapeHtml(opts.title);
  const safeMsg = escapeHtml(opts.message).replace(/\n/g, "<br />");
  const heroBlock = opts.heroImage
    ? `<div style="margin:20px 0;">
         <img src="${escapeHtml(opts.heroImage)}" alt="${safeTitle}" style="width:100%;max-height:540px;object-fit:cover;border-radius:16px;border:1px solid #C9A96E44;display:block;" />
       </div>`
    : "";

  const productsBlock =
    opts.products.length > 0
      ? `<div style="margin:26px 0 10px;">
           <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C9A96E;margin-bottom:14px;text-align:center;">
             قطع هذه الإطلالة — SHOP THE PIECES
           </div>
           <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
             ${opts.products
               .map((p) => {
                 const link = `${SITE_URL}/?product=${encodeURIComponent(p.id)}`;
                 const imgHtml = p.image
                   ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" width="76" height="94" style="width:76px;height:94px;object-fit:cover;border-radius:12px;border:1px solid #2b2b32;display:block;" />`
                   : `<div style="width:76px;height:94px;border-radius:12px;background:#1a1a20;"></div>`;
                 return `
                   <tr>
                     <td style="padding:8px 0;border-bottom:1px solid #23232a;">
                       <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                         <tr>
                           <td width="88" valign="middle">${imgHtml}</td>
                           <td valign="middle" style="padding:0 12px;color:#F4EFE6;">
                             <div style="font-size:14px;font-weight:bold;color:#F4EFE6;margin-bottom:4px;">${escapeHtml(p.name)}</div>
                             <div style="font-size:13px;color:#C9A96E;font-weight:bold;">${Number(p.price || 0).toLocaleString()} DZD</div>
                           </td>
                           <td width="110" align="left" valign="middle">
                             <a href="${link}" style="display:inline-block;padding:9px 14px;background:#C9A96E;color:#0B0B0D;text-decoration:none;border-radius:999px;font-size:12px;font-weight:bold;white-space:nowrap;">عرض القطعة</a>
                           </td>
                         </tr>
                       </table>
                     </td>
                   </tr>`;
               })
               .join("")}
           </table>
         </div>`
      : "";

  return `
    <div dir="rtl" style="background:#0B0B0D;color:#F4EFE6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Tahoma,Arial,sans-serif;padding:28px 14px;">
      <div style="max-width:600px;margin:0 auto;background:#121216;border:1px solid #C9A96E44;border-radius:22px;padding:28px 22px;">
        <div style="text-align:center;padding-bottom:16px;border-bottom:1px solid #25252d;">
          <div style="font-size:11px;letter-spacing:3px;color:#C9A96E;text-transform:uppercase;margin-bottom:6px;">CLOTHY STORE · VIP PRIVATE EDIT</div>
          <h1 style="margin:0;font-size:22px;color:#F4EFE6;font-weight:700;">${safeTitle}</h1>
        </div>
        ${heroBlock}
        <p style="font-size:14px;line-height:1.85;color:#F4EFE6D9;margin:18px 0 8px;">${safeMsg}</p>
        ${productsBlock}
        <div style="text-align:center;margin:28px 0 10px;">
          <a href="${escapeHtml(opts.ctaUrl)}" style="display:inline-block;padding:13px 28px;background:#C9A96E;color:#0B0B0D;text-decoration:none;border-radius:999px;font-size:13px;font-weight:bold;">
            ${escapeHtml(opts.ctaText)}
          </a>
        </div>
        <div style="text-align:center;margin-top:22px;padding-top:14px;border-top:1px solid #25252d;font-size:11px;color:#F4EFE670;">
          وصلتك هذه الرسالة لأنك ضمن قائمة عملاء VIP في CLOTHY STORE.
        </div>
      </div>
    </div>`;
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "RESEND_API_KEY غير مضبوط في Vercel" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
    const title = typeof body?.title === "string" ? body.title.trim() : subject;
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const heroImage = typeof body?.heroImage === "string" ? body.heroImage.trim() : "";
    const ctaText = typeof body?.ctaText === "string" && body.ctaText.trim() ? body.ctaText.trim() : "تصفح المتجر الآن";
    const ctaUrl = typeof body?.ctaUrl === "string" && body.ctaUrl.trim() ? body.ctaUrl.trim() : SITE_URL;
    const products: BroadcastProduct[] = Array.isArray(body?.products)
      ? body.products
          .filter((p: unknown): boolean => Boolean(p && typeof p === "object" && typeof (p as BroadcastProduct).id === "string"))
          .map((p: BroadcastProduct) => ({
            id: p.id,
            name: String(p.name || ""),
            price: Number(p.price || 0),
            image: typeof p.image === "string" ? p.image : ""
          }))
      : [];

    if (!subject || !message) {
      return NextResponse.json({ error: "العنوان ونص الرسالة مطلوبان" }, { status: 400 });
    }

    const recipients = await readVipEmails();
    if (recipients.length === 0) {
      return NextResponse.json({ error: "لا يوجد عملاء VIP مشتركين حالياً" }, { status: 400 });
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.EMAIL_FROM || "CLOTHY STORE <onboarding@resend.dev>";
    const html = buildBroadcastHtml({ title, message, heroImage, products, ctaText, ctaUrl });

    // Send cleanly in batches via bcc so everyone gets the same email privately (Resend limit <= 50 per call)
    const batchSize = 40;
    let sent = 0;
    for (let i = 0; i < recipients.length; i += batchSize) {
      const chunk = recipients.slice(i, i + batchSize);
      const { error } = await resend.emails.send({
        from,
        to: process.env.ADMIN_EMAIL || from,
        bcc: chunk,
        subject,
        html
      });
      if (error) {
        return NextResponse.json({ error: error.message || "فشل الإرسال عبر Resend", sent }, { status: 500 });
      }
      sent += chunk.length;
    }

    return NextResponse.json({ ok: true, sent, total: recipients.length });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to send VIP broadcast";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
