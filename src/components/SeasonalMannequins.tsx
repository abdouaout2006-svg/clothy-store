"use client";

import React from "react";

interface SeasonalMannequinsProps {
  labels: {
    winter: string;
    spring: string;
    summer: string;
    autumn: string;
  };
}

export default function SeasonalMannequins({ labels }: SeasonalMannequinsProps) {
  return (
    <section
      aria-label="Seasonal Crystal Mannequins Showcase"
      dir="ltr"
      className="w-full max-w-[1260px] mx-auto pt-8 sm:pt-12 pb-4 px-1 sm:px-4 select-none"
    >
      <div className="grid grid-cols-4 items-end justify-items-center gap-0.5 sm:gap-3 lg:gap-6">
        {/* 1. WINTER — Shivering crystal sculpture with falling snow & ground drift */}
        <div className="group relative flex flex-col items-center w-full">
          <div className="relative w-full max-w-[290px] aspect-[375/728] flex items-end justify-center overflow-visible">
            {/* Ambient ice glow behind crystal figure */}
            <div className="pointer-events-none absolute inset-x-4 top-[14%] bottom-[12%] rounded-full bg-[radial-gradient(circle,_rgba(186,230,253,0.14)_0%,_transparent_70%)] blur-xl" />

            {/* Live Falling Crystalline Snowflakes */}
            <span className="animate-snow-fall pointer-events-none absolute left-[18%] top-[6%] text-[10px] sm:text-xs text-sky-100/90 drop-shadow-[0_0_6px_rgba(224,242,254,0.9)]">
              ❄
            </span>
            <span
              style={{ animationDelay: "0.7s" }}
              className="animate-snow-fall pointer-events-none absolute right-[20%] top-[12%] w-1.5 h-1.5 rounded-full bg-white/90 shadow-[0_0_8px_#e0f2fe]"
            />
            <span
              style={{ animationDelay: "1.4s" }}
              className="animate-snow-fall pointer-events-none absolute left-[34%] top-[22%] w-1 h-1 rounded-full bg-sky-100/95 shadow-[0_0_6px_#bae6fd]"
            />
            <span
              style={{ animationDelay: "2.1s" }}
              className="animate-snow-fall pointer-events-none absolute right-[30%] top-[28%] text-[9px] sm:text-[11px] text-white/85"
            >
              ✦
            </span>
            <span
              style={{ animationDelay: "1.1s" }}
              className="animate-snow-fall pointer-events-none absolute left-[24%] top-[44%] w-1.5 h-1.5 rounded-full bg-white/85"
            />
            <span
              style={{ animationDelay: "1.8s" }}
              className="animate-snow-fall pointer-events-none absolute right-[22%] top-[52%] w-1 h-1 rounded-full bg-sky-200/90"
            />

            {/* Transparent Cutout Crystal Winter Mannequin with Subtle Shiver Motion */}
            <img
              src="/mannequins/winter.webp"
              alt={labels.winter}
              className="animate-winter-shiver relative z-10 w-full h-full object-contain object-bottom drop-shadow-[0_14px_28px_rgba(186,230,253,0.18)] transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>

          <div className="mt-2 sm:mt-3 text-center">
            <p className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-[#F4EFE6] uppercase">
              {labels.winter}
            </p>
            <p className="text-[8px] sm:text-[10px] tracking-[0.26em] text-sky-200/75 uppercase font-[family-name:var(--font-sans-lux)]">
              WINTER
            </p>
          </div>
        </div>

        {/* 2. SPRING — Runway breeze posture with drifting petals & blossom bed */}
        <div className="group relative flex flex-col items-center w-full">
          <div className="relative w-full max-w-[235px] aspect-[283/728] flex items-end justify-center overflow-visible">
            <div className="pointer-events-none absolute inset-x-3 top-[16%] bottom-[12%] rounded-full bg-[radial-gradient(circle,_rgba(244,184,200,0.12)_0%,_transparent_70%)] blur-xl" />

            {/* Live Drifting Spring Blossom Petals */}
            <span className="animate-petal-drift pointer-events-none absolute left-[16%] top-[10%] w-2 h-1.5 rounded-full bg-pink-200/85 rotate-12 shadow-[0_0_6px_rgba(251,207,232,0.7)]" />
            <span
              style={{ animationDelay: "1.2s" }}
              className="animate-petal-drift pointer-events-none absolute right-[18%] top-[20%] w-2.5 h-1.5 rounded-full bg-rose-100/80 -rotate-12"
            />
            <span
              style={{ animationDelay: "2.3s" }}
              className="animate-petal-drift pointer-events-none absolute left-[28%] top-[36%] w-1.5 h-1 rounded-full bg-pink-100/90 rotate-45"
            />
            <span
              style={{ animationDelay: "0.8s" }}
              className="animate-petal-drift pointer-events-none absolute right-[24%] top-[48%] w-2 h-1 rounded-full bg-rose-200/80 -rotate-25"
            />

            {/* Transparent Cutout Crystal Spring Mannequin with Gentle Breeze Sway */}
            <img
              src="/mannequins/spring.webp"
              alt={labels.spring}
              className="animate-breeze-sway relative z-10 w-full h-full object-contain object-bottom drop-shadow-[0_14px_28px_rgba(244,184,200,0.15)] transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>

          <div className="mt-2 sm:mt-3 text-center">
            <p className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-[#F4EFE6] uppercase">
              {labels.spring}
            </p>
            <p className="text-[8px] sm:text-[10px] tracking-[0.26em] text-pink-200/75 uppercase font-[family-name:var(--font-sans-lux)]">
              SPRING
            </p>
          </div>
        </div>

        {/* 3. SUMMER — Hovering sun rays pulsing, wiping brow & fanning heat */}
        <div className="group relative flex flex-col items-center w-full">
          <div className="relative w-full max-w-[290px] aspect-[370/728] flex items-end justify-center overflow-visible">
            {/* Live Pulsing Golden Sun Aura & Rays Overlay */}
            <div className="animate-sun-pulse pointer-events-none absolute right-[10%] top-[4%] w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-[radial-gradient(circle,_rgba(253,224,71,0.38)_0%,_rgba(201,169,110,0.14)_45%,_transparent_72%)] blur-md z-20" />
            <div className="animate-sun-rays pointer-events-none absolute right-[14%] top-[8%] w-36 h-48 sm:w-48 sm:h-64 origin-top-right bg-[conic-gradient(from_205deg_at_85%_12%,_transparent_0deg,_rgba(253,224,71,0.22)_16deg,_transparent_32deg,_rgba(201,169,110,0.18)_46deg,_transparent_64deg)] blur-sm z-20" />

            {/* Glistening Sweat & Warm Golden Light Droplets */}
            <span className="animate-sweat-drop pointer-events-none absolute left-[46%] top-[19%] w-1.5 h-2 rounded-full bg-amber-100/95 shadow-[0_0_8px_#fde047] z-20" />
            <span
              style={{ animationDelay: "1.1s" }}
              className="animate-sweat-drop pointer-events-none absolute left-[53%] top-[24%] w-1 h-1.5 rounded-full bg-yellow-200/90 z-20"
            />
            <span
              style={{ animationDelay: "0.6s" }}
              className="animate-sweat-drop pointer-events-none absolute right-[30%] top-[42%] w-1 h-1 rounded-full bg-amber-200/85 z-20"
            />

            {/* Transparent Cutout Crystal Summer Mannequin with Heat Motion */}
            <img
              src="/mannequins/summer.webp"
              alt={labels.summer}
              className="animate-summer-heat relative z-10 w-full h-full object-contain object-bottom drop-shadow-[0_14px_30px_rgba(253,224,71,0.2)] transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>

          <div className="mt-2 sm:mt-3 text-center">
            <p className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-[#F4EFE6] uppercase">
              {labels.summer}
            </p>
            <p className="text-[8px] sm:text-[10px] tracking-[0.26em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
              SUMMER
            </p>
          </div>
        </div>

        {/* 4. AUTUMN — Swirling amber leaves falling onto ankle-deep leaf pile */}
        <div className="group relative flex flex-col items-center w-full">
          <div className="relative w-full max-w-[255px] aspect-[316/728] flex items-end justify-center overflow-visible">
            <div className="pointer-events-none absolute inset-x-3 top-[16%] bottom-[12%] rounded-full bg-[radial-gradient(circle,_rgba(217,119,6,0.13)_0%,_transparent_70%)] blur-xl" />

            {/* Live Swirling Amber & Copper Autumn Leaves */}
            <span className="animate-leaf-fall pointer-events-none absolute left-[18%] top-[12%] w-2.5 h-1.5 rounded-tl-full rounded-br-full bg-amber-500/90 rotate-45 shadow-[0_0_6px_rgba(217,119,6,0.6)] z-20" />
            <span
              style={{ animationDelay: "1.1s" }}
              className="animate-leaf-fall pointer-events-none absolute right-[18%] top-[24%] w-2.5 h-1.5 rounded-tr-full rounded-bl-full bg-orange-600/85 -rotate-12 z-20"
            />
            <span
              style={{ animationDelay: "2.2s" }}
              className="animate-leaf-fall pointer-events-none absolute left-[28%] top-[40%] w-2 h-1.5 rounded-tl-full rounded-br-full bg-amber-400/90 rotate-12 z-20"
            />
            <span
              style={{ animationDelay: "0.7s" }}
              className="animate-leaf-fall pointer-events-none absolute right-[24%] top-[54%] w-2.5 h-1.5 rounded-tr-full rounded-bl-full bg-amber-600/85 -rotate-45 z-20"
            />

            {/* Transparent Cutout Crystal Autumn Mannequin with Breeze Sway */}
            <img
              src="/mannequins/autumn.webp"
              alt={labels.autumn}
              className="animate-breeze-sway-alt relative z-10 w-full h-full object-contain object-bottom drop-shadow-[0_14px_28px_rgba(217,119,6,0.18)] transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>

          <div className="mt-2 sm:mt-3 text-center">
            <p className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-[#F4EFE6] uppercase">
              {labels.autumn}
            </p>
            <p className="text-[8px] sm:text-[10px] tracking-[0.26em] text-amber-400/80 uppercase font-[family-name:var(--font-sans-lux)]">
              AUTUMN
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
