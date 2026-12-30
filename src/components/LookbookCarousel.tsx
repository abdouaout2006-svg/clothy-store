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
    heading?: string;
    hint?: string;
    shopLook?: string;
    total?: string;
    viewPiece?: string;
    emptySlot?: string;
    close?: string;
  };
}

const DEFAULT_GLASS_MANNEQUIN = "/mannequins/spring_figure.webp";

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
    const filtered = (looks || []).filter(
      (l) => l && l.visible && (Boolean(l.imageUrl) || (Array.isArray(l.items) && l.items.length > 0))
    );
    if (filtered.length > 0) return filtered;
    // Graceful luxury fallback before admin uploads looks
    return [
      {
        id: "preview-01",
        title: "01 Signature Edit",
        subtitle: labels?.emptySlot || (isRtl ? "إطلالة الكريستال — قريباً" : "Crystal Silhouette — Coming Soon"),
        imageUrl: "",
        visible: true,
        items: []
      },
      {
        id: "preview-02",
        title: "02 Evening Noir",
        subtitle: labels?.emptySlot || (isRtl ? "إطلالة الكريستال — قريباً" : "Crystal Silhouette — Coming Soon"),
        imageUrl: "",
        visible: true,
        items: []
      },
      {
        id: "preview-03",
        title: "03 The City Edit",
        subtitle: labels?.emptySlot || (isRtl ? "إطلالة الكريستال — قريباً" : "Crystal Silhouette — Coming Soon"),
        imageUrl: "",
        visible: true,
        items: []
      }
    ];
  }, [looks, isRtl, labels?.emptySlot]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverPinId, setHoverPinId] = useState<string | null>(null);
  const [shopLookOpen, setShopLookOpen] = useState(false);

  const safeIdx = ((activeIdx % visibleLooks.length) + visibleLooks.length) % visibleLooks.length;
  const activeLook = visibleLooks[safeIdx];

  const activeProducts = useMemo(() => {
    const list: { pin: LookbookPin; product: LookbookProduct }[] = [];
    for (const pin of activeLook?.items || []) {
      const p = productMap.get(pin.productId);
      if (p) list.push({ pin, product: p });
    }
    return list;
  }, [activeLook, productMap]);

  const totalLookPrice = useMemo(
    () => activeProducts.reduce((sum, x) => sum + (Number(x.product.price) || 0), 0),
    [activeProducts]
  );

  const dragStartX = useRef<number | null>(null);
  const dragged = useRef(false);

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

  const eyebrowText = labels?.eyebrow || (isRtl ? "جرّب الإطلالة" : "Try the Look");
  const hintText =
    labels?.hint ||
    (isRtl
      ? "اسحب لاستعراض الإطلالات واضغط على النقاط لاكتشاف القطعة."
      : "Swipe to browse styled mannequins. Tap a pin to see the piece.");
  const shopLookText = labels?.shopLook || (isRtl ? "تسوق الإطلالة كاملة" : "Shop the Look");
  const totalText = labels?.total || (isRtl ? "إجمالي الإطلالة" : "Look Total");

  return (
    <div className="relative w-full max-w-[1280px] mx-auto mt-6 sm:mt-8 select-none">
      {/* Subtle Top Editorial Header */}
      <div className="text-center mb-3 sm:mb-4 px-4">
        <div className="inline-flex items-center gap-2 text-[10px] sm:text-xs uppercase tracking-[0.28em] text-[#C9A96E]/90 font-semibold">
          <span className="h-px w-6 bg-[#C9A96E]/50" />
          <span>{eyebrowText}</span>
          <span className="h-px w-6 bg-[#C9A96E]/50" />
        </div>
        <p className="mt-1.5 text-[11px] sm:text-xs text-[#F4EFE6]/55">{hintText}</p>
      </div>

      {/* Stage */}
      <div
        className="relative h-[370px] sm:h-[470px] lg:h-[520px] w-full overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragStartX.current = null;
        }}
      >
        {/* Subtle studio radial glow behind center mannequin */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[420px] h-[360px] sm:h-[460px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(201,169,110,0.18)_0%,rgba(201,169,110,0.04)_45%,transparent_72%)]"
        />

        {/* Floor reflection line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[72%] h-px bg-gradient-to-r from-transparent via-[#C9A96E]/35 to-transparent"
        />

        {/* Navigation Arrows */}
        {visibleLooks.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous look"
              className="hidden sm:flex items-center justify-center absolute left-2 lg:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#141418]/80 border border-[#C9A96E]/30 text-[#F4EFE6] hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition backdrop-blur-md"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next look"
              className="hidden sm:flex items-center justify-center absolute right-2 lg:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#141418]/80 border border-[#C9A96E]/30 text-[#F4EFE6] hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition backdrop-blur-md"
            >
              ›
            </button>
          </>
        )}

        {/* Stacked Mannequins */}
        {visibleLooks.map((look, idx) => {
          const offset = getRelativeOffset(idx);
          const absOff = Math.abs(offset);
          if (absOff > 2) return null;

          const isCenter = offset === 0;
          const translatePct =
            offset === 0
              ? 0
              : offset === -1
              ? -82
              : offset === 1
              ? 82
              : offset === -2
              ? -146
              : 146;
          const scale = isCenter ? 1 : absOff === 1 ? 0.78 : 0.6;
          const opacity = isCenter ? 1 : absOff === 1 ? 0.45 : 0.18;
          const zIndex = isCenter ? 20 : absOff === 1 ? 10 : 5;
          const blurClass = isCenter ? "" : absOff === 1 ? "blur-[1px]" : "blur-[2px]";

          const hasCustomImage = Boolean(look.imageUrl);
          const displaySrc = hasCustomImage ? look.imageUrl : DEFAULT_GLASS_MANNEQUIN;
          const lookPins = isCenter
            ? (look.items || []).filter((pin) => productMap.has(pin.productId))
            : [];

          return (
            <div
              key={look.id}
              style={{
                transform: `translate(-50%, 0) translateX(${translatePct}%) scale(${scale})`,
                opacity,
                zIndex
              }}
              onClick={() => {
                if (!isCenter && !dragged.current) {
                  setHoverPinId(null);
                  setActiveIdx(idx);
                }
              }}
              className={`absolute left-1/2 bottom-3 h-[350px] sm:h-[445px] lg:h-[495px] w-[235px] sm:w-[295px] lg:w-[325px] flex items-end justify-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                isCenter ? "cursor-default" : "cursor-pointer hover:opacity-75"
              }`}
            >
              <div className="relative h-full w-full flex items-end justify-center">
                <img
                  src={displaySrc}
                  alt={look.title}
                  draggable={false}
                  className={`h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_24px_45px_rgba(0,0,0,0.8)] transition-all duration-500 ${blurClass} ${
                    hasCustomImage ? "" : "opacity-85 brightness-95"
                  }`}
                />

                {/* Ground soft shadow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[58%] h-4 rounded-full bg-black/75 blur-md"
                />

                {/* Shoppable Pins on Center Look */}
                {isCenter &&
                  lookPins.map((pin) => {
                    const p = productMap.get(pin.productId);
                    if (!p) return null;
                    const isHovered = hoverPinId === `${look.id}-${pin.productId}`;
                    const pinKey = `${look.id}-${pin.productId}`;
                    const tooltipLeft = pin.x > 60;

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
                          className="group relative flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0B0B0D]/80 border border-[#C9A96E] shadow-[0_0_18px_rgba(201,169,110,0.55)] hover:scale-110 active:scale-95 transition"
                        >
                          <span className="absolute inset-0 rounded-full border border-[#C9A96E]/60 animate-ping opacity-45" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#C9A96E] group-hover:bg-[#F4EFE6] transition" />
                        </button>

                        {/* Pin Label Tooltip */}
                        <div
                          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap px-2.5 py-1.5 rounded-xl bg-[#0B0B0D]/95 border border-[#C9A96E]/45 shadow-xl backdrop-blur-md transition-all duration-200 ${
                            tooltipLeft ? "right-9" : "left-9"
                          } ${isHovered ? "opacity-100 scale-100" : "opacity-0 scale-95 hidden sm:block"}`}
                        >
                          <div className="text-[11px] font-bold text-[#F4EFE6] leading-tight max-w-[140px] truncate" dir="auto">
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

      {/* Bottom Progress Bar + Look Selector (just like the video) */}
      <div className="mt-2 px-4 flex flex-col items-center gap-3">
        <div className="w-full max-w-[520px] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-mono font-bold text-[#C9A96E]">
                {String(safeIdx + 1).padStart(2, "0")}
              </span>
              <span className="text-sm sm:text-base font-serif text-[#F4EFE6] truncate" dir="auto">
                {activeLook?.title}
              </span>
            </div>
            {activeLook?.subtitle && (
              <div className="text-[11px] text-[#F4EFE6]/45 truncate">{activeLook.subtitle}</div>
            )}
          </div>

          {activeProducts.length > 0 && (
            <button
              type="button"
              onClick={() => setShopLookOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/45 text-[#C9A96E] text-[11px] sm:text-xs font-bold hover:bg-[#C9A96E] hover:text-[#0B0B0D] transition"
            >
              <span>{shopLookText}</span>
              <span className="text-[#F4EFE6]/60">({activeProducts.length})</span>
            </button>
          )}
        </div>

        {/* Numbered Tabs */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar max-w-full py-1">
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
                className={`flex flex-col items-center gap-1 px-1.5 py-1 transition ${
                  isActive ? "opacity-100" : "opacity-45 hover:opacity-80"
                }`}
              >
                <span className="text-[10px] font-mono text-[#F4EFE6]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className={`h-[2px] rounded-full transition-all duration-300 ${
                    isActive ? "w-8 bg-[#C9A96E]" : "w-4 bg-white/30"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Quick Linked Pieces Strip */}
        {activeProducts.length > 0 && (
          <div className="w-full max-w-[780px] flex items-center justify-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {activeProducts.map(({ product }) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onOpenProduct(product)}
                className="shrink-0 flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#141418]/90 border border-white/10 hover:border-[#C9A96E]/55 transition backdrop-blur-md"
              >
                {product.images?.[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-7 h-7 rounded-full object-cover border border-white/10"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-white/5 border border-white/10" />
                )}
                <div className="text-left leading-tight">
                  <div className="text-[11px] font-semibold text-[#F4EFE6] max-w-[110px] truncate" dir="auto">
                    {product.name}
                  </div>
                  <div className="text-[10px] text-[#C9A96E] font-medium">
                    {formatMoney(product.price, product.id)}
                  </div>
                </div>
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
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#111114] border border-[#C9A96E]/30 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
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
                    {labels?.viewPiece || (isRtl ? "عرض" : "View")}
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
