"use client";

import React, { useEffect, useRef, useState } from "react";

interface Spin360ViewerProps {
  frames: string[];
  name: string;
  isRtl?: boolean;
  compact?: boolean;
}

export default function Spin360Viewer({
  frames,
  name,
  isRtl = true,
  compact = false
}: Spin360ViewerProps) {
  const [frameIdx, setFrameIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);
  const dragRef = useRef<{ active: boolean; startX: number; startIdx: number }>({
    active: false,
    startX: 0,
    startIdx: 0
  });

  const total = frames.length;

  useEffect(() => {
    setFrameIdx(0);
    setLoadedCount(0);
    if (total === 0) return;
    let cancelled = false;
    let count = 0;
    for (const src of frames) {
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          count += 1;
          setLoadedCount(count);
        }
      };
      img.onerror = () => {
        if (!cancelled) {
          count += 1;
          setLoadedCount(count);
        }
      };
      img.src = src;
    }
    return () => {
      cancelled = true;
    };
  }, [frames, total]);

  useEffect(() => {
    if (!autoPlay || total < 2) return;
    const timer = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % total);
    }, 170);
    return () => window.clearInterval(timer);
  }, [autoPlay, total]);

  if (total === 0) return null;

  const angle = Math.round(((frameIdx % total) / total) * 360);
  const ready = loadedCount >= Math.min(total, 2);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setAutoPlay(false);
    dragRef.current = { active: true, startX: e.clientX, startIdx: frameIdx };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active || total < 2) return;
    const dx = e.clientX - dragRef.current.startX;
    const stepPx = compact ? 18 : 26;
    const deltaFrames = Math.round(dx / stepPx);
    const next = ((dragRef.current.startIdx - deltaFrames) % total + total) % total;
    if (next !== frameIdx) setFrameIdx(next);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  }

  return (
    <div
      dir="ltr"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={`relative w-full h-full flex flex-col items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing overflow-hidden bg-[#EDEDEA] ${
        compact ? "rounded-xl" : ""
      }`}
    >
      {/* Subtle Studio Backdrop Glow for Ghost Mannequin Floating Effect */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.65)_0%,_rgba(232,231,227,0.92)_72%,_rgba(210,206,198,1)_100%)]" />

      {/* Ground Floating Shadow */}
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-black/15 blur-lg ${
          compact ? "bottom-3 w-20 h-2.5" : "bottom-12 w-40 h-5"
        }`}
      />

      {/* Active Frame */}
      <img
        src={frames[frameIdx % total]}
        alt={`${name} ${angle}°`}
        draggable={false}
        className={`relative z-10 w-full h-full object-contain pointer-events-none transition-opacity duration-200 ${
          compact ? "p-2 pb-5" : "px-4 pt-12 pb-14"
        } ${ready ? "opacity-100" : "opacity-60"}`}
      />

      {/* Top/Bottom Minimal Controls */}
      {!compact && (
        <div className="absolute bottom-3.5 inset-x-4 z-20 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B0B0D]/80 backdrop-blur-md border border-[#C9A96E]/40 text-[10px] font-bold text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
            <span>{angle}°</span>
            <span className="text-white/40">•</span>
            <span className="text-[#F4EFE6]/85">
              {isRtl ? "اسحب للتدوير" : "Drag to spin"}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setAutoPlay((p) => !p);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B0B0D]/85 hover:bg-[#C9A96E] hover:text-[#0B0B0D] border border-[#C9A96E]/55 text-[10px] font-bold text-[#C9A96E] backdrop-blur-md transition font-[family-name:var(--font-sans-lux)]"
          >
            <span>{autoPlay ? "⏸" : "↻"}</span>
            <span>{autoPlay ? (isRtl ? "إيقاف" : "Pause") : isRtl ? "تدوير تلقائي" : "Auto"}</span>
          </button>
        </div>
      )}

      {compact && (
        <div className="absolute bottom-1.5 inset-x-2 z-20 flex items-center justify-between">
          <span className="px-2 py-0.5 rounded-full bg-[#0B0B0D]/75 text-[9px] font-bold text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
            {angle}°
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setAutoPlay((p) => !p);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="px-2 py-0.5 rounded-full bg-[#0B0B0D]/75 text-[9px] font-bold text-[#F4EFE6]"
          >
            {autoPlay ? "⏸" : "↻"}
          </button>
        </div>
      )}

      {!compact && (
        <div className="pointer-events-none absolute bottom-11 inset-x-0 z-20 flex justify-center gap-1">
          {frames.map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all duration-150 ${
                i === frameIdx ? "w-5 bg-[#C9A96E]" : "w-1.5 bg-[#0B0B0D]/25"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
