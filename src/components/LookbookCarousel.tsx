"use client";

import React, { useMemo, useRef, useState } from "react";

export interface LookbookPin {
  productId: string;
  category: string;
  x: number;
  y: number;
}

export interface LookbookItem {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  visible: boolean;
  items: LookbookPin[];
}

export interface LookbookProduct {
  id: string;
  name: string;
  price: number;
  category: string;
  images: string[];
  in_stock?: boolean;
}

interface Props {
  looks: LookbookItem[];
  rotationHours?: number;
  rotationStep?: number;
  products: LookbookProduct[];
  formatMoney: (dzdAmount: number, productId?: string) => string;
  onOpenProduct: (product: LookbookProduct) => void;
  isRtl?: boolean;
  labels?: {
    eyebrow?: string;
    hint?: string;
    shopLook?: string;
    total?: string;
    viewPiece?: string;
  };
}

const MAX_DISPLAY = 10;

function cleanLookTitle(title: string): string {
  return String(title || "").replace(/^\s*\d+\s*[-—:·.]?\s*/, "").trim() || title;
}

export default function LookbookCarousel({
  looks,
  rotationHours = 6,
  rotationStep = 6,
  products,
  formatMoney,
  onOpenProduct,
  isRtl = false,
  labels
}: Props) {
  const productMap = useMemo(() => {
    const m = new Map<string, LookbookProduct>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  // Auto-rotate up to 10 visible looks from an unlimited library every `rotationHours` hours
  const visibleLooks = useMemo(() => {
    const pool = (looks || []).filter((l) => l && l.visible && Boolean(l.imageUrl));
    if (pool.length <= MAX_DISPLAY) return pool;
    const hours = Math.max(1, Number(rotationHours) || 6);
    const step = Math.max(1, Math.min(MAX_DISPLAY, Number(rotationStep) || 6));
    const bucket = Math.floor(Date.now() / (hours * 3600 * 1000));
    const start = (bucket * step) % pool.length;
    const selected: LookbookItem[] = [];
    for (let i = 0; i < MAX_DISPLAY; i++) {
      selected.push(pool[(start + i) % pool.length]);
    }
    return selected;
  }, [looks, rotationHours, rotationStep]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverPinId, setHoverPinId] = useState<string | null>(null);
  const [shopLookOpen, setShopLookOpen] = useState(false);

  const dragStartX = useRef<number | null>(null);
  const dragged = useRef(false);

  if (visibleLooks.length === 0) {
    return null;
  }

  const safeIdx = ((activeIdx % visibleLooks.length) + visibleLooks.length) % visibleLooks.length;
  const activeLook = visibleLooks[safeIdx];

  const activeProducts: { pin: LookbookPin; product: LookbookProduct }[] = [];
  for (const pin of activeLook?.items || []) {
    const p = productMap.get(pin.productId);
    if (p) activeProducts.push({ pin, product: p });
  }
  const totalLookPrice = activeProducts.reduce((sum, x) => sum + (Number(x.product.price) || 0), 0);

  function goPrev() {
    setHoverPinId(null);
    setActiveIdx((i) => (i - 1 + visibleLooks.length) % visibleLooks.length);
  }

  function goNext() {
    setHoverPinId(null);
    setActiveIdx((i) => (i + 1) % visibleLooks.length);
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button, a")) return;
    dragStartX.current = e.clientX;
    dragged.current = false;
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    if (Math.abs(dx) > 12) dragged.current = true;
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(dx) > 42) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  function getRelativeOffset(index: number): number {
    const n = visibleLooks.length;
    if (n <= 1) return 0;
    let diff = index - safeIdx;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    return diff;
  }

  const eyebrowText = labels?.eyebrow || (isRtl ? "تنسيقات CLOTHY" : "ATELIER LOOKBOOK");
  const hintText =
    labels?.hint ||
    (isRtl
      ? "اسحب لاستعراض الإطلالات واضغط على النقاط الذهبية فوق أي قطعة."
      : "Swipe to browse. Select a point to inspect the piece.");
  const shopLookText = labels?.shopLook || (isRtl ? "تسوق الإطلالة" : "SHOP THE LOOK");
  const totalText = labels?.total || (isRtl ? "إجمالي الإطلالة" : "LOOK TOTAL");

  return (
    <div className="relative w-full max-w-[1280px] mx-auto mt-10 sm:mt-12 select-none">
      {/* Minimal Editorial Eyebrow */}
      <div className="text-center mb-5 sm:mb-6 px-4">
        <div className="inline-flex items-center gap-3 text-[10px] uppercase tracking-[0.34em] text-[#C9A96E]/85 font-[family-name:var(--font-sans-lux)]">
          <span className="h-px w-8 bg-[#C9A96E]/35" />
          <span>{eyebrowText}</span>
          <span className="h-px w-8 bg-[#C9A96E]/35" />
        </div>
        <p className="mt-2 text-[11px] text-[#F4EFE6]/45 tracking-wide">{hintText}</p>
      </div>

      {/* Architectural Gallery Stage */}
      <div
        className="relative h-[340px] sm:h-[420px] lg:h-[465px] w-full overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragStartX.current = null;
        }}
      >
        {/* Minimal Hairline Side Arrows */}
        {visibleLooks.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous outfit"
              className="hidden sm:flex items-center justify-center absolute left-2 lg:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-[2px] bg-[#0B0B0E]/80 border border-[#C9A96E]/25 text-[#F4EFE6]/80 hover:border-[#C9A96E] hover:text-[#C9A96E] transition"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next outfit"
              className="hidden sm:flex items-center justify-center absolute right-2 lg:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-[2px] bg-[#0B0B0E]/80 border border-[#C9A96E]/25 text-[#F4EFE6]/80 hover:border-[#C9A96E] hover:text-[#C9A96E] transition"
            >
              ›
            </button>
          </>
        )}

        {/* Sharp Architectural Flat-Lay Cards */}
        {visibleLooks.map((look, idx) => {
          const offset = getRelativeOffset(idx);
          const absOff = Math.abs(offset);
          if (absOff > 2) return null;

          const isCenter = offset === 0;
          const translatePct =
            offset === 0
              ? 0
              : offset === -1
              ? -108
              : offset === 1
              ? 108
              : offset === -2
              ? -202
              : 202;
          const scale = isCenter ? 1 : absOff === 1 ? 0.8 : 0.64;
          const opacity = isCenter ? 1 : absOff === 1 ? 0.42 : 0.16;
          const zIndex = isCenter ? 20 : absOff === 1 ? 10 : 5;
          const blurClass = isCenter ? "" : absOff === 1 ? "blur-[0.6px]" : "blur-[1.5px]";

          const lookPins = isCenter
            ? (look.items || []).filter((pin) => productMap.has(pin.productId))
            : [];

          return (
            <div
              key={look.id}
              style={{
                transform: `translate(-50%, -50%) translateX(${translatePct}%) scale(${scale})`,
                opacity,
                zIndex
              }}
              onClick={() => {
                if (!isCenter && !dragged.current) {
                  setHoverPinId(null);
                  setActiveIdx(idx);
                }
              }}
              className={`absolute left-1/2 top-1/2 w-[275px] sm:w-[345px] lg:w-[392px] aspect-square rounded-[2px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                isCenter
                  ? "p-2 bg-[#0B0B0E] border border-[#C9A96E]/35 shadow-[0_32px_70px_rgba(0,0,0,0.9)] cursor-default"
                  : "border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.8)] cursor-pointer hover:opacity-75"
              }`}
            >
              {/* Delicate Palace L-Corner Gold Accents on Center Card */}
              {isCenter && (
                <>
                  <span aria-hidden="true" className="pointer-events-none absolute -top-px -left-px w-4 h-4 border-t border-l border-[#C9A96E]" />
                  <span aria-hidden="true" className="pointer-events-none absolute -top-px -right-px w-4 h-4 border-t border-r border-[#C9A96E]" />
                  <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px w-4 h-4 border-b border-l border-[#C9A96E]" />
                  <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px w-4 h-4 border-b border-r border-[#C9A96E]" />
                </>
              )}

              <div className="relative w-full h-full rounded-[1px] overflow-hidden bg-[#121216]">
                <img
                  src={look.imageUrl}
                  alt={look.title}
                  draggable={false}
                  className={`w-full h-full object-cover transition-all duration-500 ${blurClass}`}
                />

                {/* Micro Shoppable Gold Pins (tiny, refined, generous invisible tap target) */}
                {isCenter &&
                  lookPins.map((pin) => {
                    const p = productMap.get(pin.productId);
                    if (!p) return null;
                    const pinKey = `${look.id}-${pin.productId}`;
                    const isHovered = hoverPinId === pinKey;
                    const tooltipLeft = pin.x > 58;

                    return (
                      <div
                        key={pinKey}
                        style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-30"
                        onMouseEnter={() => setHoverPinId(pinKey)}
                        onMouseLeave={() => setHoverPinId((cur) => (cur === pinKey ? null : cur))}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenProduct(p);
                          }}
                          aria-label={p.name}
                          className="group relative flex items-center justify-center w-9 h-9 rounded-full cursor-pointer"
                        >
                          <span className="relative flex items-center justify-center w-4 h-4 rounded-full bg-[#070709]/45 border border-[#C9A96E]/90 shadow-[0_2px_10px_rgba(0,0,0,0.55)] group-hover:scale-125 group-hover:bg-[#070709]/75 transition">
                            <span className="absolute inset-0 rounded-full border border-[#C9A96E]/60 animate-ping opacity-35" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#C9A96E] group-hover:bg-[#F4EFE6] transition" />
                          </span>
                        </button>

                        {/* Architectural Hover Product Tooltip */}
                        <div
                          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap px-3 py-1.5 rounded-[2px] bg-[#070709]/95 border border-[#C9A96E]/45 shadow-2xl transition-all duration-200 ${
                            tooltipLeft ? "right-9" : "left-9"
                          } ${isHovered ? "opacity-100 scale-100" : "opacity-0 scale-95 hidden sm:block"}`}
                        >
                          <div
                            className="text-[11px] font-medium text-[#F4EFE6] leading-tight max-w-[155px] truncate"
                            dir="auto"
                          >
                            {p.name}
                          </div>
                          <div className="text-[10px] tracking-wider text-[#C9A96E] mt-0.5 font-[family-name:var(--font-sans-lux)]">
                            {formatMoney(p.price, p.id)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Title + Hairline Index + Sharp Shop Button + Thumbnail Strip */}
      <div className="mt-4 px-4 flex flex-col items-center gap-3">
        <div className="flex items-baseline gap-2.5 text-center">
          <span className="text-[11px] tracking-[0.2em] text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
            {String(safeIdx + 1).padStart(2, "0")}
          </span>
          <span className="w-4 h-px bg-[#C9A96E]/40 self-center" />
          <span
            className="text-base sm:text-lg font-light tracking-[0.06em] text-[#F4EFE6] font-[family-name:var(--font-serif-lux)]"
            dir="auto"
          >
            {cleanLookTitle(activeLook?.title || "")}
          </span>
        </div>
        {activeLook?.subtitle && (
          <div className="text-[11px] text-[#F4EFE6]/45 -mt-2">{activeLook.subtitle}</div>
        )}

        {/* Hairline Numbered Tabs */}
        {visibleLooks.length > 1 && (
          <div className="flex items-center justify-center gap-2.5 overflow-x-auto no-scrollbar max-w-full py-0.5">
            {visibleLooks.map((l, idx) => {
              const isActive = idx === safeIdx;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setHoverPinId(null);
                    setActiveIdx(idx);
                  }}
                  className={`flex flex-col items-center gap-1 px-1 transition ${
                    isActive ? "opacity-100" : "opacity-35 hover:opacity-75"
                  }`}
                >
                  <span className="text-[10px] tracking-[0.14em] text-[#F4EFE6] font-[family-name:var(--font-sans-lux)]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`h-px transition-all duration-300 ${
                      isActive ? "w-8 bg-[#C9A96E]" : "w-3 bg-white/30"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Sharp Architectural Shop the Look Button */}
        {activeProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setShopLookOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-[2px] bg-transparent border border-[#C9A96E]/55 text-[#C9A96E] text-[10px] sm:text-[11px] uppercase tracking-[0.24em] hover:bg-[#C9A96E] hover:text-[#070709] transition font-[family-name:var(--font-sans-lux)]"
          >
            <span>{shopLookText}</span>
            <span className="opacity-70">({activeProducts.length})</span>
          </button>
        )}

        {/* Clean Framed Garment Thumbnail Chips */}
        {activeProducts.length > 0 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar max-w-full pt-0.5 pb-1">
            {activeProducts.map(({ product }) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onOpenProduct(product)}
                title={product.name}
                className="shrink-0 w-11 h-12 rounded-[2px] overflow-hidden bg-[#121216] border border-white/15 hover:border-[#C9A96E] transition"
              >
                {product.images?.[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="w-full h-full block bg-[#1A1A20]" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Shop the Look Modal */}
      {shopLookOpen && activeProducts.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShopLookOpen(false)}
        >
          <div
            dir={isRtl ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-[2px] sm:rounded-[2px] bg-[#0B0B0E] border border-[#C9A96E]/35 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.28em] text-[#C9A96E]">
                  {eyebrowText}
                </div>
                <h3 className="text-lg font-light font-[family-name:var(--font-serif-lux)] text-[#F4EFE6] mt-0.5" dir="auto">
                  {cleanLookTitle(activeLook.title)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShopLookOpen(false)}
                className="w-8 h-8 rounded-[2px] bg-white/5 hover:bg-white/15 text-[#F4EFE6]/80 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-4 space-y-2.5 overflow-y-auto">
              {activeProducts.map(({ pin, product }) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    setShopLookOpen(false);
                    onOpenProduct(product);
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-[2px] bg-[#121216] border border-white/10 hover:border-[#C9A96E]/55 transition text-start"
                >
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-16 h-20 rounded-[1px] object-cover shrink-0 border border-white/10"
                    />
                  ) : (
                    <div className="w-16 h-20 bg-white/5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[9px] uppercase tracking-[0.22em] text-[#C9A96E]/80">
                      {pin.category || product.category}
                    </div>
                    <div className="text-sm font-medium text-[#F4EFE6] truncate mt-0.5" dir="auto">
                      {product.name}
                    </div>
                    <div className="text-xs text-[#C9A96E] mt-1 font-[family-name:var(--font-sans-lux)]">
                      {formatMoney(product.price, product.id)}
                    </div>
                  </div>
                  <span className="shrink-0 px-3 py-1.5 rounded-[2px] border border-[#C9A96E] text-[#C9A96E] text-[10px] uppercase tracking-[0.18em]">
                    {labels?.viewPiece || (isRtl ? "عرض" : "VIEW")}
                  </span>
                </button>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-white/10 bg-[#070709] flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#F4EFE6]/60">{totalText}</span>
              <span className="text-base font-medium text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
                {formatMoney(totalLookPrice)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
