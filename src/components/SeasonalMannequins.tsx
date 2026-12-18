"use client";

import React, { useEffect, useState } from "react";

type SeasonKey = "winter" | "spring" | "summer" | "autumn";

interface SeasonalMannequinsProps {
  labels: {
    winter: string;
    spring: string;
    summer: string;
    autumn: string;
  };
}

function getCurrentSeason(): SeasonKey {
  const month = new Date().getMonth() + 1; // 1..12
  if (month === 12 || month === 1 || month === 2) return "winter";
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  return "autumn";
}

const SNOW_PARTICLES = [
  { left: "22%", delay: "0s", dur: "3.2s", size: "text-xs sm:text-sm", char: "❄" },
  { left: "48%", delay: "0.5s", dur: "2.8s", size: "text-[11px] sm:text-xs", char: "❄" },
  { left: "72%", delay: "1.1s", dur: "3.5s", size: "text-xs", char: "❄" },
  { left: "35%", delay: "1.6s", dur: "2.9s", size: "text-[10px]", char: "✦" },
  { left: "62%", delay: "2.1s", dur: "3.3s", size: "text-[11px]", char: "❄" },
  { left: "16%", delay: "2.4s", dur: "3.1s", size: "text-[10px]", char: "●" },
  { left: "78%", delay: "0.8s", dur: "2.7s", size: "text-[9px]", char: "●" },
  { left: "42%", delay: "1.3s", dur: "3.6s", size: "text-xs", char: "❄" },
  { left: "56%", delay: "2.7s", dur: "3.0s", size: "text-[9px]", char: "●" },
  { left: "28%", delay: "0.3s", dur: "3.4s", size: "text-[10px]", char: "❄" }
];

const PETAL_PARTICLES = [
  { left: "20%", delay: "0s", dur: "3.8s", w: "w-2.5 h-1.5", rot: "rotate-12" },
  { left: "45%", delay: "0.7s", dur: "4.2s", w: "w-3 h-2", rot: "-rotate-12" },
  { left: "70%", delay: "1.4s", dur: "3.6s", w: "w-2 h-1.5", rot: "rotate-45" },
  { left: "32%", delay: "2.0s", dur: "4.4s", w: "w-2.5 h-1.5", rot: "-rotate-30" },
  { left: "60%", delay: "2.6s", dur: "3.9s", w: "w-2 h-1", rot: "rotate-25" },
  { left: "25%", delay: "1.1s", dur: "4.1s", w: "w-2.5 h-1.5", rot: "-rotate-15" },
  { left: "75%", delay: "0.4s", dur: "3.7s", w: "w-2 h-1.5", rot: "rotate-30" }
];

const LEAF_PARTICLES = [
  { left: "22%", delay: "0s", dur: "3.6s", color: "bg-amber-500" },
  { left: "50%", delay: "0.6s", dur: "4.0s", color: "bg-orange-500" },
  { left: "74%", delay: "1.2s", dur: "3.5s", color: "bg-amber-400" },
  { left: "34%", delay: "1.9s", dur: "4.2s", color: "bg-orange-600" },
  { left: "62%", delay: "2.5s", dur: "3.8s", color: "bg-amber-500" },
  { left: "18%", delay: "1.0s", dur: "4.1s", color: "bg-yellow-600" },
  { left: "78%", delay: "0.3s", dur: "3.7s", color: "bg-orange-500" }
];

export default function SeasonalMannequins({ labels }: SeasonalMannequinsProps) {
  const [activeSeason, setActiveSeason] = useState<SeasonKey>("winter");

  useEffect(() => {
    setActiveSeason(getCurrentSeason());
  }, []);

  const seasons: {
    key: SeasonKey;
    label: string;
    en: string;
    img: string;
    accentText: string;
    animClass: string;
  }[] = [
    {
      key: "winter",
      label: labels.winter,
      en: "WINTER",
      img: "/mannequins/winter.webp",
      accentText: "text-sky-200/85",
      animClass: "animate-winter-shiver"
    },
    {
      key: "spring",
      label: labels.spring,
      en: "SPRING",
      img: "/mannequins/spring.webp",
      accentText: "text-pink-200/85",
      animClass: "animate-breeze-sway"
    },
    {
      key: "summer",
      label: labels.summer,
      en: "SUMMER",
      img: "/mannequins/summer.webp",
      accentText: "text-[#C9A96E]",
      animClass: "animate-summer-heat"
    },
    {
      key: "autumn",
      label: labels.autumn,
      en: "AUTUMN",
      img: "/mannequins/autumn.webp",
      accentText: "text-amber-400/85",
      animClass: "animate-breeze-sway-alt"
    }
  ];

  return (
    <section
      aria-label="Seasonal Crystal Mannequins Showcase"
      dir="ltr"
      className="w-full max-w-[1280px] mx-auto pt-10 sm:pt-14 pb-4 px-1 sm:px-6 select-none overflow-visible"
    >
      <div className="grid grid-cols-4 items-end justify-items-center gap-0 sm:gap-2 lg:gap-4 overflow-visible">
        {seasons.map((s) => {
          const isCurrent = activeSeason === s.key;
          return (
            <div
              key={s.key}
              className={`group relative flex flex-col items-center w-full overflow-visible transition-all duration-700 ${
                isCurrent ? "z-20" : "z-10 opacity-95 hover:opacity-100"
              }`}
            >
              {/* Standardized Equal-Height Stage; Current Season Scales Up & Steps Forward */}
              <div
                className={`relative w-full h-[230px] sm:h-[360px] md:h-[430px] lg:h-[510px] flex items-end justify-center overflow-visible transition-transform duration-700 origin-bottom ${
                  isCurrent
                    ? "scale-[1.15] sm:scale-[1.16] -translate-y-1"
                    : "scale-100 group-hover:scale-[1.04]"
                }`}
              >
                {/* Live Full-Height Falling & Atmospheric Seasonal Particles */}
                {s.key === "winter" && (
                  <div className="pointer-events-none absolute inset-x-0 -top-4 bottom-4 z-30 overflow-visible">
                    {SNOW_PARTICLES.map((p, idx) => (
                      <span
                        key={idx}
                        style={{
                          left: p.left,
                          animationDelay: p.delay,
                          animationDuration: p.dur
                        }}
                        className={`animate-full-fall absolute top-0 ${p.size} text-sky-100 drop-shadow-[0_0_8px_rgba(224,242,254,0.95)]`}
                      >
                        {p.char}
                      </span>
                    ))}
                  </div>
                )}

                {s.key === "spring" && (
                  <div className="pointer-events-none absolute inset-x-0 -top-4 bottom-4 z-30 overflow-visible">
                    {PETAL_PARTICLES.map((p, idx) => (
                      <span
                        key={idx}
                        style={{
                          left: p.left,
                          animationDelay: p.delay,
                          animationDuration: p.dur
                        }}
                        className={`animate-full-petal absolute top-0 ${p.w} ${p.rot} rounded-full bg-gradient-to-br from-white via-pink-200 to-rose-300 shadow-[0_0_8px_rgba(251,207,232,0.85)]`}
                      />
                    ))}
                  </div>
                )}

                {s.key === "summer" && (
                  <div className="pointer-events-none absolute inset-0 z-30 overflow-visible">
                    {/* Pulsing Golden Sun & Sweeping Rays */}
                    <div className="animate-sun-pulse absolute right-[12%] top-[3%] w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-[radial-gradient(circle,_rgba(253,224,71,0.55)_0%,_rgba(201,169,110,0.18)_48%,_transparent_75%)] blur-md" />
                    <div className="animate-sun-rays absolute right-[16%] top-[7%] w-32 h-44 sm:w-48 sm:h-64 origin-top-right bg-[conic-gradient(from_205deg_at_85%_10%,_transparent_0deg,_rgba(253,224,71,0.28)_14deg,_transparent_28deg,_rgba(201,169,110,0.22)_42deg,_transparent_58deg)] blur-sm" />
                    {/* Falling Glistening Sweat & Warm Gold Drops */}
                    <span
                      style={{ left: "46%", animationDelay: "0s", animationDuration: "2.4s" }}
                      className="animate-full-fall absolute top-[16%] w-1.5 h-2.5 rounded-full bg-amber-100 shadow-[0_0_10px_#fde047]"
                    />
                    <span
                      style={{ left: "54%", animationDelay: "0.9s", animationDuration: "2.7s" }}
                      className="animate-full-fall absolute top-[20%] w-1.5 h-2 rounded-full bg-yellow-200 shadow-[0_0_8px_#fde047]"
                    />
                    <span
                      style={{ left: "40%", animationDelay: "1.6s", animationDuration: "2.5s" }}
                      className="animate-full-fall absolute top-[24%] w-1 h-2 rounded-full bg-amber-200"
                    />
                  </div>
                )}

                {s.key === "autumn" && (
                  <div className="pointer-events-none absolute inset-x-0 -top-4 bottom-4 z-30 overflow-visible">
                    {LEAF_PARTICLES.map((p, idx) => (
                      <span
                        key={idx}
                        style={{
                          left: p.left,
                          animationDelay: p.delay,
                          animationDuration: p.dur
                        }}
                        className={`animate-full-leaf absolute top-0 w-2.5 h-1.5 sm:w-3 sm:h-2 rounded-tl-full rounded-br-full ${p.color} shadow-[0_0_8px_rgba(217,119,6,0.75)]`}
                      />
                    ))}
                  </div>
                )}

                {/* Borderless Cutout Crystal Mannequin with Screen/Lighten Blend so Zero Box Appears */}
                <img
                  src={s.img}
                  alt={s.label}
                  style={{
                    WebkitMaskImage:
                      "radial-gradient(ellipse 86% 94% at 50% 52%, #000 74%, transparent 100%)",
                    maskImage:
                      "radial-gradient(ellipse 86% 94% at 50% 52%, #000 74%, transparent 100%)"
                  }}
                  className={`${s.animClass} relative z-10 h-full w-auto max-w-none object-contain object-bottom mix-blend-lighten`}
                />
              </div>

              {/* Clean Season Caption Directly Below Feet */}
              <div
                className={`mt-2 sm:mt-3 text-center transition-transform duration-500 ${
                  isCurrent ? "scale-105" : ""
                }`}
              >
                <p className="text-[10px] sm:text-sm font-bold tracking-[0.14em] text-[#F4EFE6] uppercase">
                  {s.label}
                </p>
                <p
                  className={`text-[8px] sm:text-[10px] tracking-[0.26em] uppercase font-[family-name:var(--font-sans-lux)] ${s.accentText}`}
                >
                  {s.en}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
