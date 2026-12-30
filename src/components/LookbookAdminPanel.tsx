"use client";

import React, { useMemo, useState } from "react";
import type { LookbookItem, LookbookPin } from "@/components/LookbookCarousel";

interface AdminProduct {
  id: string;
  name: string;
  price: number;
  category: string;
  images: string[];
  in_stock?: boolean;
}

interface Props {
  looks: LookbookItem[];
  onChangeLooks: (next: LookbookItem[]) => void;
  onSaveLooks: (next: LookbookItem[], message?: string) => Promise<void>;
  saving: boolean;
  products: AdminProduct[];
  categories: string[];
  uploadBlob: (blob: Blob, filename: string) => Promise<string>;
}

const DEFAULT_PIN_Y = [22, 38, 54, 70, 84];

function makeNewLook(index: number): LookbookItem {
  const num = String(index + 1).padStart(2, "0");
  return {
    id: `look-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    title: `${num} Look`,
    subtitle: "",
    imageUrl: "",
    visible: false,
    items: []
  };
}

export default function LookbookAdminPanel({
  looks,
  onChangeLooks,
  onSaveLooks,
  saving,
  products,
  categories,
  uploadBlob
}: Props) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ lookId: string; category: string } | null>(null);
  const [pinTarget, setPinTarget] = useState<{ lookId: string; productId: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const productMap = useMemo(() => {
    const m = new Map<string, AdminProduct>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  const allCategories = useMemo(() => {
    const set = new Set<string>();
    for (const c of categories || []) if (c.trim()) set.add(c.trim());
    for (const p of products || []) if (p.category?.trim()) set.add(p.category.trim());
    return Array.from(set);
  }, [categories, products]);

  function updateLook(lookId: string, updater: (prev: LookbookItem) => LookbookItem) {
    const next = looks.map((l) => (l.id === lookId ? updater(l) : l));
    onChangeLooks(next);
    return next;
  }

  async function handleUploadImage(lookId: string, file: File | null) {
    if (!file) return;
    setUploadingId(lookId);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const url = await uploadBlob(file, `lookbook-${lookId}-${Date.now()}.${ext}`);
      const next = updateLook(lookId, (l) => ({ ...l, imageUrl: url, visible: true }));
      await onSaveLooks(next, "تم رفع صورة المانيكان وحفظها بنجاح ✓");
    } catch {
      alert("تعذّر رفع الصورة. تأكد من حجمها (يفضّل أقل من 4MB) وحاول مجدداً.");
    } finally {
      setUploadingId(null);
    }
  }

  function handleSelectProduct(lookId: string, category: string, product: AdminProduct) {
    const next = updateLook(lookId, (l) => {
      const exists = l.items.some((i) => i.productId === product.id);
      if (exists) return l;
      const idx = l.items.length;
      const newPin: LookbookPin = {
        productId: product.id,
        category,
        x: idx % 2 === 0 ? 48 : 54,
        y: DEFAULT_PIN_Y[idx % DEFAULT_PIN_Y.length]
      };
      return { ...l, items: [...l.items, newPin] };
    });
    setPicker(null);
    void onSaveLooks(next, `تمت إضافة «${product.name}» للمانيكان ✓`);
  }

  function handleRemovePin(lookId: string, productId: string) {
    const next = updateLook(lookId, (l) => ({
      ...l,
      items: l.items.filter((i) => i.productId !== productId)
    }));
    if (pinTarget?.lookId === lookId && pinTarget.productId === productId) setPinTarget(null);
    void onSaveLooks(next, "تمت إزالة القطعة من المانيكان");
  }

  function handleMoveLook(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= looks.length) return;
    const next = [...looks];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChangeLooks(next);
    void onSaveLooks(next, "تم تحديث ترتيب المانيكانات ✓");
  }

  function handleAddLook() {
    const next = [...looks, makeNewLook(looks.length)];
    onChangeLooks(next);
    void onSaveLooks(next, `تمت إضافة المانيكان رقم ${String(next.length).padStart(2, "0")} ✓`);
  }

  function handleDeleteLook(lookId: string) {
    if (!confirm("هل تريد حذف هذا المانيكان؟")) return;
    const next = looks.filter((l) => l.id !== lookId);
    onChangeLooks(next);
    void onSaveLooks(next, "تم حذف المانيكان");
  }

  function handlePinClickOnImage(lookId: string, e: React.MouseEvent<HTMLDivElement>) {
    if (!pinTarget || pinTarget.lookId !== lookId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.min(92, Math.max(8, ((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.min(92, Math.max(8, ((e.clientY - rect.top) / rect.height) * 100)));
    const next = updateLook(lookId, (l) => ({
      ...l,
      items: l.items.map((i) => (i.productId === pinTarget.productId ? { ...i, x, y } : i))
    }));
    setPinTarget(null);
    void onSaveLooks(next, "تم ضبط مكان الدبوس بدقة ✓");
  }

  function copyStylingPrompt(look: LookbookItem) {
    const pieceLines = look.items
      .map((i) => {
        const p = productMap.get(i.productId);
        return p ? `- ${i.category || p.category}: ${p.name}` : null;
      })
      .filter(Boolean)
      .join("\n");

    const prompt = [
      "Ultra-photorealistic luxury fashion studio render of a single faceless translucent dark-smoked optical crystal glass mannequin standing straight facing forward, relaxed arms resting naturally at its sides, full body head-to-toe.",
      "The crystal mannequin is wearing the exact attached CLOTHY STORE pieces cleanly fitted with realistic fabric drape and studio rim lighting:",
      pieceLines || "- (Select outfit pieces first)",
      "Seamless pure solid dark charcoal-black studio background (#0B0B0D) or transparent PNG cutout, subtle warm gold rim light (#C9A96E) reflecting off the glass head/hands/ankles, zero text, zero watermark, sharp editorial lookbook photography, 3:4 portrait ratio."
    ].join("\n");

    navigator.clipboard?.writeText(prompt).catch(() => {});
    setCopiedId(look.id);
    setTimeout(() => setCopiedId((cur) => (cur === look.id ? null : cur)), 2500);
  }

  const pickerProducts = useMemo(() => {
    if (!picker) return [];
    return products.filter(
      (p) => (p.category || "").trim().toLowerCase() === picker.category.trim().toLowerCase()
    );
  }, [picker, products]);

  return (
    <section className="space-y-5">
      {/* Top Bar */}
      <div className="rounded-3xl bg-[#141418] border border-[#C9A96E]/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-serif text-[#F4EFE6]">المانيكانات التفاعلية (Lookbook)</h2>
          <p className="text-xs text-[#F4EFE6]/60 mt-1">
            تحكم في مانيكانات الواجهة الرئيسية: كل مانيكان في بوكس مستقل، اربطه بقطع متجرك حسب التصنيف، وارفع صورة المانيكان الزجاجي جاهزة بجودة عالية لتظهر في كاروسيل &quot;Try the Look&quot;.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAddLook}
            className="px-4 py-2 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/45 text-[#C9A96E] text-xs font-bold hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition"
          >
            + إضافة مانيكان
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveLooks(looks, "تم حفظ جميع المانيكانات بنجاح ✓")}
            className="px-5 py-2 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold hover:bg-[#d8ba82] disabled:opacity-50 transition"
          >
            {saving ? "جاري الحفظ..." : "حفظ الكل"}
          </button>
        </div>
      </div>

      {/* Stacked Mannequin Boxes */}
      <div className="space-y-4">
        {looks.map((look, idx) => {
          const num = String(idx + 1).padStart(2, "0");
          const isUploading = uploadingId === look.id;
          const isPinningHere = pinTarget?.lookId === look.id;

          return (
            <div
              key={look.id}
              className="rounded-3xl bg-[#141418] border border-white/10 hover:border-[#C9A96E]/35 transition overflow-hidden"
            >
              {/* Box Header */}
              <div className="px-4 sm:px-5 py-3.5 bg-[#0E0E12] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="shrink-0 w-9 h-9 rounded-2xl bg-[#C9A96E]/15 border border-[#C9A96E]/40 text-[#C9A96E] font-mono text-sm font-bold flex items-center justify-center">
                    {num}
                  </span>
                  <input
                    value={look.title}
                    onChange={(e) => updateLook(look.id, (l) => ({ ...l, title: e.target.value }))}
                    placeholder={`${num} The City Edit`}
                    className="w-full max-w-xs bg-[#141418] border border-white/15 rounded-xl px-3 py-1.5 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]"
                  />
                  <input
                    value={look.subtitle || ""}
                    onChange={(e) => updateLook(look.id, (l) => ({ ...l, subtitle: e.target.value }))}
                    placeholder="وصف قصير (اختياري)"
                    className="hidden md:block w-full max-w-xs bg-[#141418] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-[#F4EFE6]/80 focus:outline-none focus:border-[#C9A96E]"
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const next = updateLook(look.id, (l) => ({ ...l, visible: !l.visible }));
                      void onSaveLooks(
                        next,
                        !look.visible ? "تم إظهار المانيكان في المتجر ✓" : "تم إخفاء المانيكان من المتجر"
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                      look.visible
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-white/5 border-white/15 text-[#F4EFE6]/55"
                    }`}
                  >
                    {look.visible ? "ظاهر في المتجر ✓" : "مخفي"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveLook(idx, -1)}
                    disabled={idx === 0}
                    title="تحريك للأعلى"
                    className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 disabled:opacity-25 text-xs"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveLook(idx, 1)}
                    disabled={idx === looks.length - 1}
                    title="تحريك للأسفل"
                    className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 disabled:opacity-25 text-xs"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLook(look.id)}
                    title="حذف المانيكان"
                    className="w-8 h-8 rounded-full bg-red-500/10 hover:bg-red-500/25 text-red-300 border border-red-500/25 text-xs"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Box Body */}
              <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5">
                {/* Left: Mannequin Studio Image + Pin Placement */}
                <div className="space-y-2.5">
                  <div
                    onClick={(e) => handlePinClickOnImage(look.id, e)}
                    className={`relative aspect-[3/4] w-full rounded-2xl bg-[#0B0B0D] border overflow-hidden flex items-center justify-center ${
                      isPinningHere
                        ? "border-[#C9A96E] ring-2 ring-[#C9A96E]/40 cursor-crosshair"
                        : "border-white/10"
                    }`}
                  >
                    <img
                      src={look.imageUrl || "/mannequins/spring_figure.webp"}
                      alt={look.title}
                      className={`h-full w-full object-contain object-bottom ${
                        look.imageUrl ? "" : "opacity-55"
                      }`}
                    />
                    {!look.imageUrl && (
                      <div className="pointer-events-none absolute inset-x-3 bottom-3 text-center text-[10px] text-[#F4EFE6]/65 bg-black/70 rounded-xl px-2 py-1.5 border border-white/10">
                        المانيكان الأساسي — ارفع صورة الإطلالة الجاهزة بدقة عالية
                      </div>
                    )}

                    {/* Pin Preview Markers */}
                    {look.items.map((pin) => {
                      const isTarget =
                        pinTarget?.lookId === look.id && pinTarget.productId === pin.productId;
                      return (
                        <div
                          key={pin.productId}
                          style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                          className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            isTarget
                              ? "bg-[#C9A96E] border-white scale-125 shadow-[0_0_12px_rgba(201,169,110,0.9)]"
                              : "bg-[#0B0B0D]/80 border-[#C9A96E]"
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C9A96E]" />
                        </div>
                      );
                    })}
                  </div>

                  {isPinningHere && (
                    <div className="text-[11px] text-[#C9A96E] bg-[#C9A96E]/10 border border-[#C9A96E]/35 rounded-xl px-3 py-1.5 text-center">
                      اضغط فوق المكان المطلوب في صورة المانيكان لوضع الدبوس
                    </div>
                  )}

                  <div className="flex gap-2">
                    <label className="flex-1 cursor-pointer text-center px-3 py-2 rounded-xl bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold hover:bg-[#d8ba82] transition">
                      {isUploading
                        ? "جاري الرفع..."
                        : look.imageUrl
                        ? "تغيير صورة المانيكان"
                        : "رفع صورة المانيكان"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isUploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null;
                          e.target.value = "";
                          void handleUploadImage(look.id, f);
                        }}
                      />
                    </label>
                    {look.imageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = updateLook(look.id, (l) => ({ ...l, imageUrl: "" }));
                          void onSaveLooks(next, "تمت إزالة صورة المانيكان");
                        }}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-[#F4EFE6]/70 hover:text-red-300 border border-white/10 text-xs"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: Category Pickers + Linked Pieces + Smart Prompt Helper */}
                <div className="space-y-4">
                  {/* Dynamic Store Categories Buttons */}
                  <div>
                    <div className="text-[11px] font-bold text-[#C9A96E] mb-2">
                      إضافة قطعة من تصنيفات متجرك:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {allCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPicker({ lookId: look.id, category: cat })}
                          className="px-3.5 py-1.5 rounded-full bg-[#0E0E12] border border-white/15 hover:border-[#C9A96E] text-xs text-[#F4EFE6] hover:text-[#C9A96E] transition"
                        >
                          + {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Linked Items List */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold text-[#F4EFE6]/75">
                        القطع المرتبطة بهذا المانيكان ({look.items.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => copyStylingPrompt(look)}
                        className="px-3 py-1 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/35 text-[#C9A96E] text-[11px] font-bold hover:bg-[#C9A96E]/25 transition"
                      >
                        {copiedId === look.id ? "✓ تم نسخ البرومبت" : "نسخ برومبت التلبيس"}
                      </button>
                    </div>

                    {look.items.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-white/15 bg-[#0E0E12]/60 p-4 text-center text-xs text-[#F4EFE6]/45">
                        اضغط على أي تصنيف فوق (+ T-Shirts، + Jackets، + Pants...) لاختيار القطع وإلباسها لهذا المانيكان.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {look.items.map((pin) => {
                          const p = productMap.get(pin.productId);
                          const isSelectedPin =
                            pinTarget?.lookId === look.id && pinTarget.productId === pin.productId;
                          return (
                            <div
                              key={pin.productId}
                              className={`flex items-center gap-2.5 p-2 rounded-2xl border transition ${
                                isSelectedPin
                                  ? "bg-[#C9A96E]/15 border-[#C9A96E]"
                                  : "bg-[#0E0E12] border-white/10"
                              }`}
                            >
                              {p?.images?.[0] ? (
                                <img
                                  src={p.images[0]}
                                  alt={p.name}
                                  className="w-12 h-14 rounded-xl object-cover shrink-0 border border-white/10"
                                />
                              ) : (
                                <div className="w-12 h-14 rounded-xl bg-white/5 shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-[10px] text-[#C9A96E]/80">
                                  {pin.category || p?.category || "—"}
                                </div>
                                <div className="text-xs font-bold text-[#F4EFE6] truncate" dir="auto">
                                  {p?.name || "منتج محذوف"}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPinTarget(
                                      isSelectedPin
                                        ? null
                                        : { lookId: look.id, productId: pin.productId }
                                    )
                                  }
                                  className="mt-1 text-[10px] text-[#C9A96E] hover:underline"
                                >
                                  {isSelectedPin ? "إلغاء الضبط" : `ضبط الدبوس (${pin.x}%, ${pin.y}%)`}
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemovePin(look.id, pin.productId)}
                                className="shrink-0 w-7 h-7 rounded-full bg-white/5 hover:bg-red-500/20 text-[#F4EFE6]/60 hover:text-red-300 text-xs"
                              >
                                ✕
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Add Button */}
      <button
        type="button"
        onClick={handleAddLook}
        className="w-full py-3.5 rounded-2xl border border-dashed border-[#C9A96E]/45 bg-[#141418] text-[#C9A96E] text-sm font-bold hover:bg-[#C9A96E]/10 transition"
      >
        + إضافة مانيكان جديد ({looks.length + 1})
      </button>

      {/* Product Picker Modal by Category */}
      {picker && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPicker(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-[#141418] border border-[#C9A96E]/35 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-[#C9A96E]">اختيار قطعة من تصنيف</div>
                <h3 className="text-base font-bold text-[#F4EFE6]">{picker.category}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPicker(null)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3">
              {pickerProducts.length === 0 ? (
                <div className="col-span-full py-10 text-center text-xs text-[#F4EFE6]/50">
                  لا توجد منتجات في تصنيف «{picker.category}» حالياً.
                </div>
              ) : (
                pickerProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProduct(picker.lookId, picker.category, p)}
                    className="group rounded-2xl bg-[#0E0E12] border border-white/10 hover:border-[#C9A96E] p-2 text-start transition"
                  >
                    {p.images?.[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="w-full aspect-[3/4] rounded-xl object-cover border border-white/5"
                      />
                    ) : (
                      <div className="w-full aspect-[3/4] rounded-xl bg-white/5" />
                    )}
                    <div className="mt-2 text-xs font-bold text-[#F4EFE6] truncate" dir="auto">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-[#C9A96E] mt-0.5">
                      {Number(p.price).toLocaleString()} DZD
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
