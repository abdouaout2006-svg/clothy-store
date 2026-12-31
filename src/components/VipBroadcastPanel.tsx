"use client";

import React, { useMemo, useState } from "react";
import type { LookbookItem } from "@/components/LookbookCarousel";

interface AdminProduct {
  id: string;
  name: string;
  price: number;
  category: string;
  images: string[];
}

interface Props {
  vipCount: number;
  looks: LookbookItem[];
  products: AdminProduct[];
  uploadBlob: (blob: Blob, filename: string) => Promise<string>;
  onNotify: (msg: string) => void;
}

export default function VipBroadcastPanel({
  vipCount,
  looks,
  products,
  uploadBlob,
  onNotify
}: Props) {
  const [mode, setMode] = useState<"outfit" | "message">("outfit");
  const [selectedLookId, setSelectedLookId] = useState("");
  const [subject, setSubject] = useState("إطلالة جديدة حصرية لعملاء VIP — CLOTHY STORE");
  const [title, setTitle] = useState("إطلالة الأسبوع المختارة لك");
  const [message, setMessage] = useState(
    "مرحباً بك في نادي VIP الخاص بـ CLOTHY STORE.\nاخترنا لك اليوم هذه الإطلالة الكاملة لتجربتها مباشرة — اضغط على أي قطعة بالأسفل لتفتح لك صفحتها وتختار مقاسك."
  );
  const [heroImage, setHeroImage] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const productMap = useMemo(() => {
    const m = new Map<string, AdminProduct>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  const savedLooks = useMemo(
    () => (looks || []).filter((l) => Boolean(l.imageUrl) || l.items.length > 0),
    [looks]
  );

  function applyLook(lookId: string) {
    setSelectedLookId(lookId);
    const look = savedLooks.find((l) => l.id === lookId);
    if (!look) return;
    setTitle(look.title);
    setSubject(`${look.title} — إطلالة VIP حصرية من CLOTHY STORE`);
    if (look.imageUrl) setHeroImage(look.imageUrl);
    setSelectedProductIds(look.items.map((i) => i.productId));
  }

  function toggleProduct(id: string) {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleUploadHero(file: File | null) {
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const url = await uploadBlob(file, `vip-broadcast-${Date.now()}.${ext}`);
      setHeroImage(url);
      onNotify("تم رفع صورة الإطلالة للإيميل ✓");
    } catch {
      alert("تعذّر رفع الصورة، تأكد من حجمها (أقل من 4MB).");
    } finally {
      setUploading(false);
    }
  }

  const chosenProducts = selectedProductIds
    .map((id) => productMap.get(id))
    .filter((p): p is AdminProduct => Boolean(p));

  async function sendBroadcast() {
    if (vipCount === 0) {
      alert("لا يوجد عملاء VIP مشتركين حالياً.");
      return;
    }
    if (!subject.trim() || !message.trim()) {
      alert("اكتب عنوان الإيميل ونص الرسالة أولاً.");
      return;
    }
    if (!confirm(`هل أنت متأكد من إرسال هذه الرسالة الآن إلى جميع عملاء VIP (${vipCount} عميل)؟`)) {
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/vip/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          title: title.trim() || subject.trim(),
          message: message.trim(),
          heroImage: heroImage.trim(),
          products:
            mode === "outfit"
              ? chosenProducts.map((p) => ({
                  id: p.id,
                  name: p.name,
                  price: p.price,
                  image: p.images?.[0] || ""
                }))
              : []
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || "تعذّر إرسال الرسالة");
        return;
      }
      onNotify(`تم إرسال الرسالة بنجاح إلى ${data.sent} عميل VIP ✓`);
      setPreviewOpen(false);
    } catch {
      alert("حدث خطأ أثناء الاتصال بالخادم.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-3xl bg-[#141418] border border-[#C9A96E]/30 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-serif text-[#F4EFE6]">
            إرسال رسالة جماعية لجميع عملاء VIP ({vipCount})
          </h3>
          <p className="text-xs text-[#F4EFE6]/60 mt-0.5">
            رسالة واحدة توصل للجميع دفعة واحدة — إطلالة كاملة بصور وروابط مباشرة لكل قطعة، أو إعلان/عرض نصي.
          </p>
        </div>

        <div className="inline-flex rounded-full bg-[#0B0B0D] border border-white/10 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode("outfit")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              mode === "outfit" ? "bg-[#C9A96E] text-[#0B0B0D]" : "text-[#F4EFE6]/65"
            }`}
          >
            إطلالة كاملة
          </button>
          <button
            type="button"
            onClick={() => setMode("message")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              mode === "message" ? "bg-[#C9A96E] text-[#0B0B0D]" : "text-[#F4EFE6]/65"
            }`}
          >
            رسالة عامة للكل
          </button>
        </div>
      </div>

      {/* Quick Pick Saved Flat-Lay Look */}
      {mode === "outfit" && savedLooks.length > 0 && (
        <div>
          <label className="block text-[11px] font-bold text-[#C9A96E] mb-1.5">
            اختر إطلالة جاهزة من الـ Flat-Lay (تُعبّئ الصورة والقطع تلقائياً):
          </label>
          <select
            value={selectedLookId}
            onChange={(e) => applyLook(e.target.value)}
            className="w-full sm:max-w-sm bg-[#0E0E12] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
          >
            <option value="">— اختر إطلالة جاهزة أو ارفع صورة جديدة —</option>
            {savedLooks.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} ({l.items.length} قطعة)
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Subject & Title */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] text-[#F4EFE6]/70 mb-1">عنوان الإيميل (Subject)</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-[#0E0E12] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
          />
        </div>
        <div>
          <label className="block text-[11px] text-[#F4EFE6]/70 mb-1">العنوان داخل الإيميل</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-[#0E0E12] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
          />
        </div>
      </div>

      {/* Body Message */}
      <div>
        <label className="block text-[11px] text-[#F4EFE6]/70 mb-1">نص الرسالة</label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full bg-[#0E0E12] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
        />
      </div>

      {/* Hero Photo Upload */}
      <div className="flex flex-wrap items-center gap-3">
        {heroImage && (
          <img
            src={heroImage}
            alt="Preview"
            className="w-16 h-16 rounded-xl object-cover border border-[#C9A96E]/40"
          />
        )}
        <label className="cursor-pointer px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-[#F4EFE6] border border-white/15 transition">
          {uploading ? "جاري رفع الصورة..." : heroImage ? "تغيير صورة الإطلالة" : "+ رفع صورة (اختياري)"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              e.target.value = "";
              void handleUploadHero(f);
            }}
          />
        </label>
        {heroImage && (
          <button
            type="button"
            onClick={() => setHeroImage("")}
            className="px-3 py-2 rounded-xl text-xs text-red-300 bg-red-500/10 border border-red-500/25"
          >
            إزالة الصورة
          </button>
        )}
      </div>

      {/* Product Selector (for Outfit Mode) */}
      {mode === "outfit" && (
        <div>
          <div className="text-[11px] font-bold text-[#C9A96E] mb-2">
            اختر القطع التي ستظهر بصورها وروابطها داخل الإيميل ({chosenProducts.length}):
          </div>
          <div className="max-h-56 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-2 pr-1">
            {products.map((p) => {
              const checked = selectedProductIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleProduct(p.id)}
                  className={`flex items-center gap-2 p-1.5 rounded-xl border text-start transition ${
                    checked
                      ? "bg-[#C9A96E]/15 border-[#C9A96E]"
                      : "bg-[#0E0E12] border-white/10 hover:border-white/25"
                  }`}
                >
                  {p.images?.[0] ? (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="w-10 h-12 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-12 rounded-lg bg-white/5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold text-[#F4EFE6] truncate" dir="auto">
                      {p.name}
                    </div>
                    <div className="text-[10px] text-[#C9A96E]">
                      {Number(p.price).toLocaleString()} DZD
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-[#F4EFE6]"
        >
          معاينة الإيميل
        </button>
        <button
          type="button"
          disabled={sending || vipCount === 0}
          onClick={() => void sendBroadcast()}
          className="px-6 py-2 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold hover:bg-[#d8ba82] disabled:opacity-50 transition"
        >
          {sending ? "جاري الإرسال..." : `إرسال للجميع (${vipCount})`}
        </button>
      </div>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl bg-[#0B0B0D] border border-[#C9A96E]/40 p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-bold text-[#C9A96E]">معاينة شكل الإيميل لدى عملاء VIP</span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 text-xs"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl bg-[#121216] border border-[#C9A96E]/30 p-5 space-y-4">
              <div className="text-center border-b border-white/10 pb-3">
                <div className="text-[10px] tracking-[0.25em] text-[#C9A96E]">
                  CLOTHY STORE · VIP PRIVATE EDIT
                </div>
                <div className="text-lg font-serif text-[#F4EFE6] mt-1">{title}</div>
              </div>
              {heroImage && (
                <img
                  src={heroImage}
                  alt={title}
                  className="w-full max-h-72 object-cover rounded-2xl border border-[#C9A96E]/30"
                />
              )}
              <p className="text-xs leading-relaxed text-[#F4EFE6]/85 whitespace-pre-line">
                {message}
              </p>

              {mode === "outfit" && chosenProducts.length > 0 && (
                <div className="space-y-2 pt-2">
                  {chosenProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 p-2 rounded-xl bg-[#0B0B0D] border border-white/10"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {p.images?.[0] && (
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            className="w-12 h-14 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F4EFE6] truncate" dir="auto">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-[#C9A96E]">
                            {Number(p.price).toLocaleString()} DZD
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 px-3 py-1 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-[10px] font-bold">
                        عرض القطعة
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
