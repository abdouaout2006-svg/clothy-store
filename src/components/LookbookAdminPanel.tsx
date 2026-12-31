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
  rotationHours: number;
  rotationStep: number;
  onChangeLooks: (next: LookbookItem[]) => void;
  onChangeRotation: (hours: number, step: number) => void;
  onSaveLooks: (
    next: LookbookItem[],
    message?: string,
    opts?: { rotationHours?: number; rotationStep?: number }
  ) => Promise<void>;
  saving: boolean;
  products: AdminProduct[];
  categories: string[];
  uploadBlob: (blob: Blob, filename: string) => Promise<string>;
}

const DEFAULT_PIN_Y = [24, 42, 60, 76, 86];

function makeNewLook(index: number): LookbookItem {
  const num = String(index + 1).padStart(2, "0");
  return {
    id: `look-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    title: `Look ${num}`,
    subtitle: "",
    imageUrl: "",
    visible: false,
    items: []
  };
}

export default function LookbookAdminPanel({
  looks,
  rotationHours,
  rotationStep,
  onChangeLooks,
  onChangeRotation,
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
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const url = await uploadBlob(file, `flatlay-${lookId}-${Date.now()}.${ext}`);
      const next = updateLook(lookId, (l) => ({ ...l, imageUrl: url, visible: true }));
      await onSaveLooks(next, "تم رفع صورة الأوتفيت وحفظها بنجاح ✓");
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
        x: idx % 2 === 0 ? 44 : 58,
        y: DEFAULT_PIN_Y[idx % DEFAULT_PIN_Y.length]
      };
      return { ...l, items: [...l.items, newPin] };
    });
    setPicker(null);
    setPinTarget({ lookId, productId: product.id });
    void onSaveLooks(next, `تم ربط «${product.name}» — اضغط فوق مكان القطعة في الصورة لتثبيت النقطة`);
  }

  function handleRemovePin(lookId: string, productId: string) {
    const next = updateLook(lookId, (l) => ({
      ...l,
      items: l.items.filter((i) => i.productId !== productId)
    }));
    if (pinTarget?.lookId === lookId && pinTarget.productId === productId) setPinTarget(null);
    void onSaveLooks(next, "تمت إزالة القطعة من الإطلالة");
  }

  function handleMoveLook(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= looks.length) return;
    const next = [...looks];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChangeLooks(next);
    void onSaveLooks(next, "تم تحديث ترتيب الإطلالات ✓");
  }

  function handleAddLook() {
    const next = [...looks, makeNewLook(looks.length)];
    onChangeLooks(next);
    void onSaveLooks(next, `تمت إضافة الإطلالة رقم ${String(next.length).padStart(2, "0")} ✓`);
  }

  function handleDeleteLook(lookId: string) {
    if (!confirm("هل تريد حذف هذه الإطلالة؟")) return;
    const next = looks.filter((l) => l.id !== lookId);
    onChangeLooks(next);
    void onSaveLooks(next, "تم حذف الإطلالة");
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
    void onSaveLooks(next, "تم تثبيت مكان النقطة فوق القطعة بنجاح ✓");
  }

  function copyFlatLayPrompt(look: LookbookItem) {
    const pieceLines = look.items
      .map((i) => {
        const p = productMap.get(i.productId);
        return p ? `- ${i.category || p.category}: ${p.name}` : null;
      })
      .filter(Boolean)
      .join("\n");

    const prompt = [
      "Overhead top-down luxury fashion editorial flat-lay photography of a complete curated streetwear outfit neatly styled on a clean muted textured fabric or stone surface.",
      "Include these exact CLOTHY STORE pieces laid out harmoniously with natural realistic shadows and fabric folds:",
      pieceLines || "- (Select outfit pieces first)",
      "Crisp soft diffused natural daylight from the side, ultra-high-resolution magazine styling like Kith / Loro Piana / COS, centered balanced composition, square 1:1 ratio, zero text, zero watermark."
    ].join("\n");

    navigator.clipboard?.writeText(prompt).catch(() => {});
    setCopiedId(look.id);
    setTimeout(() => setCopiedId((cur) => (cur === look.id ? null : cur)), 2500);
  }

  const pickerProducts = useMemo(() => {
    if (!picker) return [];
    if (picker.category === "__ALL__") return products;
    return products.filter(
      (p) => (p.category || "").trim().toLowerCase() === picker.category.trim().toLowerCase()
    );
  }, [picker, products]);

  const visibleCount = looks.filter((l) => l.visible && Boolean(l.imageUrl)).length;

  return (
    <section className="space-y-5">
      {/* Top Bar + Auto Rotation Controls */}
      <div className="rounded-3xl bg-[#141418] border border-[#C9A96E]/25 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-serif text-[#F4EFE6]">
              مكتبة إطلالات Flat-Lay ({looks.length} إطلالة · {visibleCount} ظاهرة)
            </h2>
            <p className="text-xs text-[#F4EFE6]/60 mt-1">
              أضف عدد غير محدود من الإطلالات! المتجر يعرض دائماً <b className="text-[#C9A96E]">10 إطلالات كحد أقصى</b> ويبدّلها تلقائياً من مكتبتك حسب الإعداد بالأسفل.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAddLook}
              className="px-4 py-2 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/45 text-[#C9A96E] text-xs font-bold hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition"
            >
              + إضافة إطلالة
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void onSaveLooks(looks, "تم حفظ الإطلالات وإعدادات التدوير التلقائي ✓", {
                  rotationHours,
                  rotationStep
                })
              }
              className="px-5 py-2 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold hover:bg-[#d8ba82] disabled:opacity-50 transition"
            >
              {saving ? "جاري الحفظ..." : "حفظ الكل"}
            </button>
          </div>
        </div>

        {/* Auto-Rotation Rule Strip */}
        <div className="rounded-2xl bg-[#0E0E12] border border-white/10 p-3.5 flex flex-wrap items-center gap-3 text-xs">
          <span className="text-[#C9A96E] font-bold">التدوير التلقائي:</span>
          <span className="text-[#F4EFE6]/75">كل</span>
          <input
            type="number"
            min={1}
            max={72}
            value={rotationHours}
            onChange={(e) => onChangeRotation(Math.max(1, Number(e.target.value) || 6), rotationStep)}
            className="w-16 text-center bg-[#141418] border border-[#C9A96E]/40 rounded-lg px-2 py-1 text-[#F4EFE6]"
          />
          <span className="text-[#F4EFE6]/75">ساعات، بدّل تلقائياً</span>
          <input
            type="number"
            min={1}
            max={10}
            value={rotationStep}
            onChange={(e) => onChangeRotation(rotationHours, Math.min(10, Math.max(1, Number(e.target.value) || 6)))}
            className="w-16 text-center bg-[#141418] border border-[#C9A96E]/40 rounded-lg px-2 py-1 text-[#F4EFE6]"
          />
          <span className="text-[#F4EFE6]/75">إطلالات من أصل 10 معروضة</span>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void onSaveLooks(looks, "تم حفظ قاعدة التدوير التلقائي ✓", {
                rotationHours,
                rotationStep
              })
            }
            className="mr-auto px-3.5 py-1.5 rounded-lg bg-[#C9A96E]/20 border border-[#C9A96E]/40 text-[#C9A96E] font-bold hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition"
          >
            حفظ التدوير
          </button>
        </div>
      </div>

      {/* Stacked Outfit Boxes */}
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
              {/* Header */}
              <div className="px-4 sm:px-5 py-3.5 bg-[#0E0E12] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="shrink-0 w-9 h-9 rounded-2xl bg-[#C9A96E]/15 border border-[#C9A96E]/40 text-[#C9A96E] font-mono text-sm font-bold flex items-center justify-center">
                    {num}
                  </span>
                  <input
                    value={look.title}
                    onChange={(e) => updateLook(look.id, (l) => ({ ...l, title: e.target.value }))}
                    placeholder="The City Edit"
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
                        !look.visible ? "تم إظهار الإطلالة في المتجر ✓" : "تم إخفاء الإطلالة من المتجر"
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                      look.visible
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-white/5 border-white/15 text-[#F4EFE6]/55"
                    }`}
                  >
                    {look.visible ? "ظاهر ✓" : "مخفي"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveLook(idx, -1)}
                    disabled={idx === 0}
                    className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 disabled:opacity-25 text-xs"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveLook(idx, 1)}
                    disabled={idx === looks.length - 1}
                    className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 disabled:opacity-25 text-xs"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLook(look.id)}
                    className="w-8 h-8 rounded-full bg-red-500/10 hover:bg-red-500/25 text-red-300 border border-red-500/25 text-xs"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
                <div className="space-y-2.5">
                  <div
                    onClick={(e) => handlePinClickOnImage(look.id, e)}
                    className={`relative aspect-square w-full rounded-2xl bg-[#0B0B0D] border overflow-hidden flex items-center justify-center ${
                      isPinningHere
                        ? "border-[#C9A96E] ring-2 ring-[#C9A96E]/50 cursor-crosshair"
                        : "border-white/10"
                    }`}
                  >
                    {look.imageUrl ? (
                      <img
                        src={look.imageUrl}
                        alt={look.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="p-4 text-center space-y-2">
                        <div className="w-11 h-11 mx-auto rounded-2xl bg-[#C9A96E]/10 border border-[#C9A96E]/30 flex items-center justify-center text-[#C9A96E] font-mono text-sm font-bold">
                          {num}
                        </div>
                        <p className="text-[11px] text-[#F4EFE6]/55">
                          ارفع صورة Flat-Lay لهذا الأوتفيت
                        </p>
                      </div>
                    )}

                    {/* Micro Pin Preview Markers */}
                    {look.imageUrl &&
                      look.items.map((pin) => {
                        const isTarget =
                          pinTarget?.lookId === look.id && pinTarget.productId === pin.productId;
                        return (
                          <div
                            key={pin.productId}
                            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border flex items-center justify-center transition ${
                              isTarget
                                ? "bg-[#C9A96E] border-white scale-125 shadow-[0_0_12px_rgba(201,169,110,0.95)]"
                                : "bg-[#0B0B0D]/55 border-[#C9A96E]"
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#C9A96E]" />
                          </div>
                        );
                      })}
                  </div>

                  {isPinningHere && (
                    <div className="text-[11px] text-[#C9A96E] bg-[#C9A96E]/15 border border-[#C9A96E]/45 rounded-xl px-3 py-2 text-center font-semibold">
                      اضغط الآن فوق مكان القطعة داخل الصورة لتثبيت النقطة الذهبية
                    </div>
                  )}

                  <div className="flex gap-2">
                    <label className="flex-1 cursor-pointer text-center px-3 py-2 rounded-xl bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold hover:bg-[#d8ba82] transition">
                      {isUploading
                        ? "جاري الرفع..."
                        : look.imageUrl
                        ? "تغيير صورة Flat-Lay"
                        : "رفع صورة Flat-Lay"}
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
                          const next = updateLook(look.id, (l) => ({
                            ...l,
                            imageUrl: "",
                            visible: false
                          }));
                          void onSaveLooks(next, "تم مسح صورة الإطلالة");
                        }}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-[#F4EFE6]/70 hover:text-red-300 border border-white/10 text-xs"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: Category & Product Tagging + Prompt Helper */}
                <div className="space-y-4">
                  <div>
                    <div className="text-[11px] font-bold text-[#C9A96E] mb-2">
                      اختر قطعة من متجرك لربطها بالصورة:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPicker({ lookId: look.id, category: "__ALL__" })}
                        className="px-3.5 py-1.5 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/45 text-xs text-[#C9A96E] font-bold hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition"
                      >
                        + كل المنتجات
                      </button>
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

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold text-[#F4EFE6]/75">
                        القطع المرتبطة بهذه الإطلالة ({look.items.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => copyFlatLayPrompt(look)}
                        className="px-3 py-1 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/35 text-[#C9A96E] text-[11px] font-bold hover:bg-[#C9A96E]/25 transition"
                      >
                        {copiedId === look.id ? "✓ تم نسخ البرومبت" : "نسخ برومبت Flat-Lay"}
                      </button>
                    </div>

                    {look.items.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-white/15 bg-[#0E0E12]/60 p-4 text-center text-xs text-[#F4EFE6]/45">
                        اضغط على `+ كل المنتجات` أو أي تصنيف فوق، اختر المنتج، وبعدها اضغط فوق مكانه في صورة الـ Flat-Lay.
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
                                  className="mt-1 text-[10px] text-[#C9A96E] hover:underline font-semibold"
                                >
                                  {isSelectedPin ? "إلغاء التحريك" : `تغيير مكان النقطة (${pin.x}%, ${pin.y}%)`}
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

      {/* Bottom Unlimited Add Button */}
      <button
        type="button"
        onClick={handleAddLook}
        className="w-full py-3.5 rounded-2xl border border-dashed border-[#C9A96E]/45 bg-[#141418] text-[#C9A96E] text-sm font-bold hover:bg-[#C9A96E]/10 transition"
      >
        + إضافة إطلالة Flat-Lay جديدة ({looks.length + 1})
      </button>

      {/* Product Picker Modal */}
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
                <div className="text-[11px] text-[#C9A96E]">اختيار قطعة لربطها بالصورة</div>
                <h3 className="text-base font-bold text-[#F4EFE6]">
                  {picker.category === "__ALL__" ? "كل منتجات المتجر" : picker.category}
                </h3>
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
                  لا توجد منتجات في هذا التصنيف حالياً.
                </div>
              ) : (
                pickerProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      handleSelectProduct(
                        picker.lookId,
                        picker.category === "__ALL__" ? p.category : picker.category,
                        p
                      )
                    }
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
