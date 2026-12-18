"use client";

import React, { useEffect, useRef, useState } from "react";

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
  const month = new Date().getMonth() + 1;
  if (month === 12 || month === 1 || month === 2) return "winter";
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  return "autumn";
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  phase: number;
}

function LuxurySeasonCanvas({
  season,
  highlighted
}: {
  season: SeasonKey;
  highlighted: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 240;
    const H = 500;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // Refined minimalist particle count — calm, cinematic, never cluttering the crystal sculpture
    const count = season === "winter" ? 11 : season === "summer" ? 7 : 7;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: 42 + ((i * 37) % (W - 84)),
      y: ((i * 68) % (H - 95)),
      vx: (Math.random() - 0.5) * 0.14,
      vy:
        season === "winter"
          ? 0.34 + Math.random() * 0.28
          : season === "summer"
          ? 0.26 + Math.random() * 0.2
          : 0.32 + Math.random() * 0.24,
      size:
        season === "winter"
          ? 1.5 + Math.random() * 1.4
          : season === "summer"
          ? 1.2 + Math.random() * 1.0
          : 2.8 + Math.random() * 2.0,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.022,
      alpha: 0.48 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2
    }));

    let t = 0;
    const render = () => {
      t += 0.018;
      ctx.clearRect(0, 0, W, H);

      const intensity = highlighted ? 1.15 : 0.85;

      // Summer slow sweeping studio sunbeams
      if (season === "summer") {
        const sunX = W * 0.81;
        const sunY = H * 0.1;
        const breathe = 1 + Math.sin(t * 1.1) * 0.08;

        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(Math.sin(t * 0.55) * 0.045);

        const beamGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 215);
        beamGrad.addColorStop(0, `rgba(254, 240, 138, ${0.34 * intensity})`);
        beamGrad.addColorStop(0.4, `rgba(201, 169, 110, ${0.12 * intensity})`);
        beamGrad.addColorStop(1, "rgba(201, 169, 110, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 215, Math.PI * 0.63, Math.PI * 0.94);
        ctx.closePath();
        ctx.fill();

        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 22 * breathe);
        coreGrad.addColorStop(0, `rgba(255, 251, 214, ${0.85 * intensity})`);
        coreGrad.addColorStop(0.5, `rgba(253, 224, 71, ${0.3 * intensity})`);
        coreGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 22 * breathe, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const p of particles) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(t * 0.8 + p.phase) * (season === "winter" ? 0.18 : 0.42);
        p.rot += p.vrot;

        if (p.y > H - 72) {
          p.y = 8;
          p.x = 42 + Math.random() * (W - 84);
        }
        if (p.x < 30) p.x = W - 34;
        if (p.x > W - 30) p.x = 34;

        const topFade = Math.min(1, p.y / 36);
        const botFade = p.y > H - 115 ? Math.max(0, (H - 72 - p.y) / 43) : 1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha * topFade * botFade * intensity;

        if (season === "winter") {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.6);
          g.addColorStop(0, "#FFFFFF");
          g.addColorStop(0.6, "#BAE6FD");
          g.addColorStop(1, "rgba(186,230,253,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (season === "spring") {
          ctx.fillStyle = "#FCE7F3";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (season === "summer") {
          ctx.fillStyle = "#FDE68A";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.7, p.size * 1.25, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.size > 3.8 ? "#D97706" : "#EA580C";
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size * 0.85, 0, 0, p.size);
          ctx.quadraticCurveTo(-p.size * 0.85, 0, 0, -p.size);
          ctx.fill();
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [season, highlighted]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-30"
    />
  );
}

export default function SeasonalMannequins({ labels }: SeasonalMannequinsProps) {
  const [defaultSeason, setDefaultSeason] = useState<SeasonKey>("winter");
  const [hoveredSeason, setHoveredSeason] = useState<SeasonKey | null>(null);

  useEffect(() => {
    setDefaultSeason(getCurrentSeason());
  }, []);

  const focusedSeason = hoveredSeason ?? defaultSeason;

  const seasons: {
    key: SeasonKey;
    label: string;
    en: string;
    accentText: string;
    figureAnim: string;
    sheenAnim: string;
  }[] = [
    {
      key: "winter",
      label: labels.winter,
      en: "WINTER",
      accentText: "text-sky-200/85",
      figureAnim: "animate-lux-winter",
      sheenAnim: "animate-crystal-sheen-cool"
    },
    {
      key: "spring",
      label: labels.spring,
      en: "SPRING",
      accentText: "text-pink-200/85",
      figureAnim: "animate-lux-breathe",
      sheenAnim: "animate-crystal-sheen-soft"
    },
    {
      key: "summer",
      label: labels.summer,
      en: "SUMMER",
      accentText: "text-[#C9A96E]",
      figureAnim: "animate-lux-summer",
      sheenAnim: "animate-crystal-sheen-warm"
    },
    {
      key: "autumn",
      label: labels.autumn,
      en: "AUTUMN",
      accentText: "text-amber-400/85",
      figureAnim: "animate-lux-breathe-alt",
      sheenAnim: "animate-crystal-sheen-amber"
    }
  ];

  const figureMask: React.CSSProperties = {
    WebkitMaskImage: "radial-gradient(ellipse 80% 90% at 50% 48%, #000 72%, transparent 98%)",
    maskImage: "radial-gradient(ellipse 80% 90% at 50% 48%, #000 72%, transparent 98%)"
  };

  const groundMask: React.CSSProperties = {
    WebkitMaskImage: "radial-gradient(ellipse 84% 88% at 50% 62%, #000 74%, transparent 99%)",
    maskImage: "radial-gradient(ellipse 84% 88% at 50% 62%, #000 74%, transparent 99%)"
  };

  return (
    <section
      aria-label="Seasonal Crystal Mannequins Showcase"
      dir="ltr"
      className="w-full max-w-[1280px] mx-auto pt-10 sm:pt-14 pb-4 px-1 sm:px-6 select-none overflow-visible"
    >
      <div className="grid grid-cols-4 items-end justify-items-center gap-0 sm:gap-2 lg:gap-4 overflow-visible">
        {seasons.map((s) => {
          const isFocused = focusedSeason === s.key;
          return (
            <div
              key={s.key}
              onMouseEnter={() => setHoveredSeason(s.key)}
              onMouseLeave={() => setHoveredSeason(null)}
              onClick={() => setHoveredSeason((prev) => (prev === s.key ? null : s.key))}
              className={`group relative flex flex-col items-center w-full cursor-pointer overflow-visible transition-all duration-700 ${
                isFocused ? "z-20 opacity-100" : "z-10 opacity-90 hover:opacity-100"
              }`}
            >
              {/* Standardized Equal-Height Stage; Active/Hovered Season Smoothly Promoted */}
              <div
                className={`relative w-full h-[235px] sm:h-[365px] md:h-[435px] lg:h-[515px] flex items-end justify-center overflow-visible transition-transform duration-700 ease-out origin-bottom ${
                  isFocused
                    ? "scale-[1.15] sm:scale-[1.16] -translate-y-1"
                    : "scale-100"
                }`}
              >
                {/* Slow Minimalist Atmospheric Particles & Sunbeams */}
                <LuxurySeasonCanvas season={s.key} highlighted={isFocused} />

                {/* Layer Container: Ground Pile is 100% Stationary; Crystal Sculpture Moves Smoothly Above It */}
                <div className="relative h-full aspect-[340/720] flex items-end justify-center overflow-visible">
                  {/* Deep Ground Contact Shadow Anchoring the Mannequin to the Stage */}
                  <div className="pointer-events-none absolute bottom-[1.2%] inset-x-[16%] h-4 rounded-full bg-black/90 blur-md z-0" />

                  {/* 1. Stationary Ground Accumulation Pile (Snow / Blossom Petals / Golden Sand / Autumn Leaves) */}
                  <img
                    src={`/mannequins/${s.key}_ground.webp`}
                    alt=""
                    aria-hidden="true"
                    style={groundMask}
                    className="pointer-events-none absolute inset-0 w-full h-full object-contain object-bottom mix-blend-lighten z-20"
                  />

                  {/* 2. Living Crystal Sculpture with Ultra-Smooth Editorial Breathing & Light Sheen */}
                  <div
                    className={`${s.figureAnim} relative w-full h-full flex items-end justify-center z-10`}
                  >
                    <img
                      src={`/mannequins/${s.key}_figure.webp`}
                      alt={s.label}
                      style={figureMask}
                      className="w-full h-full object-contain object-bottom mix-blend-lighten"
                    />
                    {/* Slow Studio Light Glint Travelling Down the Crystal Form */}
                    <div
                      aria-hidden="true"
                      className={`${s.sheenAnim} pointer-events-none absolute inset-x-[24%] top-[8%] bottom-[18%] rounded-full mix-blend-screen opacity-40`}
                    />
                  </div>
                </div>
              </div>

              {/* Clean Season Caption */}
              <div
                className={`mt-2 sm:mt-3 text-center transition-all duration-500 ${
                  isFocused ? "scale-105" : "opacity-85"
                }`}
              >
                <p className="text-[10px] sm:text-sm font-bold tracking-[0.16em] text-[#F4EFE6] uppercase">
                  {s.label}
                </p>
                <p
                  className={`text-[8px] sm:text-[10px] tracking-[0.28em] uppercase font-[family-name:var(--font-sans-lux)] ${s.accentText}`}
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
