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

export default function LookbookCarousel({
  looks,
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

  const visibleLooks = useMemo(() => {
    const filtered = (looks || [])
      .slice(0, 10)
      .filter((l) => l && l.visible && Boolean(l.imageUrl));
    return filtered;
  }, [looks]);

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

  const eyebrowText = labels?.eyebrow || (isRtl ? "تنسيقات CLOTHY" : "Editorial Lookbook");
  const hintText =
    labels?.hint ||
    (isRtl
      ? "اسحب لاستعراض الإطلالات واضغط على النقاط الذهبية فوق أي قطعة للطلب مباشرة."
      : "Swipe to browse outfits. Tap a gold pin on any piece to order directly.");
  const shopLookText = labels?.shopLook || (isRtl ? "تسوق الإطلالة" : "Shop the Look");
  const totalText = labels?.total || (isRtl ? "إجمالي الإطلالة" : "Look Total");

  return (
    <div className="relative w-full max-w-[1280px] mx-auto mt-7 sm:mt-9 select-none">
      {/* Subtle Top Editorial Header */}
      <div className="text-center mb-4 sm:mb-5 px-4">
        <div className="inline-flex items-center gap-2 text-[10px] sm:text-xs uppercase tracking-[0.28em] text-[#C9A96E]/90 font-semibold">
          <span className="h-px w-6 bg-[#C9A96E]/50" />
          <span>{eyebrowText}</span>
          <span className="h-px w-6 bg-[#C9A96E]/50" />
        </div>
        <p className="mt-1.5 text-[11px] sm:text-xs text-[#F4EFE6]/55">{hintText}</p>
      </div>

      {/* Editorial Flat-Lay Stage */}
      <div
        className="relative h-[340px] sm:h-[420px] lg:h-[460px] w-full overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragStartX.current = null;
        }}
      >
        {/* Warm ambient radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[460px] h-[320px] sm:h-[420px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(201,169,110,0.16)_0%,rgba(201,169,110,0.03)_50%,transparent_75%)]"
        />

        {/* Navigation Arrows */}
        {visibleLooks.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous outfit"
              className="hidden sm:flex items-center justify-center absolute left-2 lg:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#141418]/85 border border-[#C9A96E]/35 text-[#F4EFE6] hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition backdrop-blur-md"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next outfit"
              className="hidden sm:flex items-center justify-center absolute right-2 lg:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#141418]/85 border border-[#C9A96E]/35 text-[#F4EFE6] hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition backdrop-blur-md"
            >
              ›
            </button>
          </>
        )}

        {/* Horizontal Flat-Lay Cards */}
        {visibleLooks.map((look, idx) => {
          const offset = getRelativeOffset(idx);
          const absOff = Math.abs(offset);
          if (absOff > 2) return null;

          const isCenter = offset === 0;
          const translatePct =
            offset === 0
              ? 0
              : offset === -1
              ? -106
              : offset === 1
              ? 106
              : offset === -2
              ? -198
              : 198;
          const scale = isCenter ? 1 : absOff === 1 ? 0.82 : 0.66;
          const opacity = isCenter ? 1 : absOff === 1 ? 0.52 : 0.2;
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
              className={`absolute left-1/2 top-1/2 w-[275px] sm:w-[345px] lg:w-[390px] aspect-[4/4] rounded-[28px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                isCenter
                  ? "p-[5px] bg-[#0B0B0D] border border-[#C9A96E]/75 shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_28px_rgba(201,169,110,0.18)] cursor-default"
                  : "border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.75)] cursor-pointer hover:opacity-80"
              }`}
            >
              <div className="relative w-full h-full rounded-[22px] overflow-hidden bg-[#141418]">
                <img
                  src={look.imageUrl}
                  alt={look.title}
                  draggable={false}
                  className={`w-full h-full object-cover transition-all duration-500 ${blurClass}`}
                />

                {/* Soft vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_58%,rgba(11,11,13,0.28)_100%)]"
                />

                {/* Shoppable Gold Pins directly on the garments */}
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
                          className="group relative flex items-center justify-center w-8 h-8 rounded-full bg-[#0B0B0D]/75 border border-[#C9A96E] shadow-[0_0_20px_rgba(201,169,110,0.65)] hover:scale-115 active:scale-95 transition backdrop-blur-sm"
                        >
                          <span className="absolute inset-0 rounded-full border border-[#C9A96E]/70 animate-ping opacity-45" />
                          <span className="w-3 h-3 rounded-full bg-[#C9A96E] group-hover:bg-[#F4EFE6] transition" />
                        </button>

                        {/* Hover Product Tooltip */}
                        <div
                          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap px-2.5 py-1.5 rounded-xl bg-[#0B0B0D]/95 border border-[#C9A96E]/55 shadow-2xl backdrop-blur-md transition-all duration-200 ${
                            tooltipLeft ? "right-10" : "left-10"
                          } ${isHovered ? "opacity-100 scale-100" : "opacity-0 scale-95 hidden sm:block"}`}
                        >
                          <div
                            className="text-[11px] font-bold text-[#F4EFE6] leading-tight max-w-[145px] truncate"
                            dir="auto"
                          >
                            {p.name}
                          </div>
                          <div className="text-[10px] font-semibold text-[#C9A96E] mt-0.5">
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

      {/* Bottom Title + Numbered Progress Tabs + Shop the Look + Thumbnail Chips */}
      <div className="mt-2 px-4 flex flex-col items-center gap-2.5">
        <div className="flex items-baseline gap-2 text-center">
          <span className="text-xs font-mono font-bold text-[#C9A96E]">
            {String(safeIdx + 1).padStart(2, "0")}
          </span>
          <span className="text-[#F4EFE6]/35">—</span>
          <span className="text-sm sm:text-base font-serif text-[#F4EFE6]" dir="auto">
            {activeLook?.title}
          </span>
        </div>
        {activeLook?.subtitle && (
          <div className="text-[11px] text-[#F4EFE6]/50 -mt-1.5">{activeLook.subtitle}</div>
        )}

        {/* Numbered Tabs (up to 10) */}
        {visibleLooks.length > 1 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar max-w-full py-0.5">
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
                    isActive ? "opacity-100" : "opacity-40 hover:opacity-80"
                  }`}
                >
                  <span className="text-[10px] font-mono text-[#F4EFE6]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`h-[2px] rounded-full transition-all duration-300 ${
                      isActive ? "w-7 bg-[#C9A96E]" : "w-3 bg-white/30"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Shop the Look Button */}
        {activeProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setShopLookOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0B0B0D] border border-[#C9A96E]/55 text-[#C9A96E] text-xs font-bold hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition"
          >
            <span>{shopLookText}</span>
            <span className="opacity-75">({activeProducts.length})</span>
          </button>
        )}

        {/* Circular Garment Thumbnail Chips (matching mockup) */}
        {activeProducts.length > 0 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar max-w-full pt-0.5 pb-1">
            {activeProducts.map(({ product }) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onOpenProduct(product)}
                title={product.name}
                className="shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden bg-[#F4EFE6]/95 border-2 border-white/15 hover:border-[#C9A96E] hover:scale-105 transition shadow-md"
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShopLookOpen(false)}
        >
          <div
            dir={isRtl ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#111114] border border-[#C9A96E]/35 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
                  {eyebrowText}
                </div>
                <h3 className="text-base font-serif text-[#F4EFE6] mt-0.5" dir="auto">
                  {activeLook.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShopLookOpen(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-[#F4EFE6]/80 flex items-center justify-center text-sm"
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
                  className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[#17171B] border border-white/10 hover:border-[#C9A96E]/55 transition text-start"
                >
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-16 h-20 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                  ) : (
                    <div className="w-16 h-20 rounded-xl bg-white/5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] uppercase tracking-wider text-[#C9A96E]/80">
                      {pin.category || product.category}
                    </div>
                    <div className="text-sm font-bold text-[#F4EFE6] truncate mt-0.5" dir="auto">
                      {product.name}
                    </div>
                    <div className="text-xs font-semibold text-[#C9A96E] mt-1">
                      {formatMoney(product.price, product.id)}
                    </div>
                  </div>
                  <span className="shrink-0 px-3 py-1.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-[11px] font-bold">
                    {labels?.viewPiece || (isRtl ? "طلب / عرض" : "Order")}
                  </span>
                </button>
              ))}
            </div>

            <div className="px-5 py-4 border-t border-white/10 bg-[#0D0D10] flex items-center justify-between">
              <span className="text-xs text-[#F4EFE6]/65">{totalText}</span>
              <span className="text-base font-bold text-[#C9A96E]">
                {formatMoney(totalLookPrice)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
