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

interface WeatherItem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  phase: number;
  variant: number;
}

/**
 * Clean 60fps Atmospheric Weather Layer:
 * Draws crisp 6-pointed crystalline snowflakes (Winter), cherry blossom petals (Spring),
 * sweeping golden sunbeams & warm droplets (Summer), and maple leaves (Autumn)
 * falling cleanly in front of the spotless, un-distorted crystal mannequins.
 */
function RealWeatherCanvas({
  season,
  highlighted,
  active
}: {
  season: SeasonKey;
  highlighted: boolean;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!active) return;

    let animId = 0;
    const dpr = 1;
    const W = 250;
    const H = 510;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const count = season === "winter" ? 16 : season === "summer" ? 8 : 12;
    const items: WeatherItem[] = Array.from({ length: count }, (_, i) => ({
      x: 36 + ((i * 41) % (W - 72)),
      y: ((i * 61) % (H - 85)),
      vx: (Math.random() - 0.5) * 0.2,
      vy:
        season === "winter"
          ? 0.48 + Math.random() * 0.4
          : season === "summer"
          ? 0.36 + Math.random() * 0.25
          : 0.44 + Math.random() * 0.35,
      size:
        season === "winter"
          ? 2.8 + Math.random() * 3.0
          : season === "summer"
          ? 1.6 + Math.random() * 1.2
          : 4.2 + Math.random() * 2.8,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.03,
      alpha: 0.62 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      variant: i % 3
    }));

    function drawIceCrystal(c: CanvasRenderingContext2D, r: number) {
      c.strokeStyle = "#E0F2FE";
      c.lineWidth = Math.max(0.8, r * 0.18);
      c.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        c.save();
        c.rotate((k * Math.PI) / 3);
        c.beginPath();
        c.moveTo(-r, 0);
        c.lineTo(r, 0);
        c.moveTo(r * 0.45, 0);
        c.lineTo(r * 0.75, r * 0.3);
        c.moveTo(r * 0.45, 0);
        c.lineTo(r * 0.75, -r * 0.3);
        c.moveTo(-r * 0.45, 0);
        c.lineTo(-r * 0.75, r * 0.3);
        c.moveTo(-r * 0.45, 0);
        c.lineTo(-r * 0.75, -r * 0.3);
        c.stroke();
        c.restore();
      }
      c.fillStyle = "#FFFFFF";
      c.beginPath();
      c.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      c.fill();
    }

    function drawBlossomPetal(c: CanvasRenderingContext2D, r: number, variant: number) {
      const grad = c.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(0.55, variant === 0 ? "#FBCFE8" : "#FCE7F3");
      grad.addColorStop(1, "#F472B6");
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(0, -r);
      c.bezierCurveTo(r * 0.9, -r * 0.4, r * 0.7, r * 0.7, 0, r);
      c.bezierCurveTo(-r * 0.7, r * 0.7, -r * 0.9, -r * 0.4, 0, -r);
      c.fill();
    }

    function drawAutumnLeaf(c: CanvasRenderingContext2D, r: number, variant: number) {
      c.fillStyle = variant === 0 ? "#D97706" : variant === 1 ? "#EA580C" : "#B45309";
      c.beginPath();
      c.moveTo(0, -r * 1.15);
      c.lineTo(r * 0.45, -r * 0.35);
      c.lineTo(r * 1.05, -r * 0.25);
      c.lineTo(r * 0.55, r * 0.3);
      c.lineTo(r * 0.75, r * 0.95);
      c.lineTo(0, r * 0.65);
      c.lineTo(-r * 0.75, r * 0.95);
      c.lineTo(-r * 0.55, r * 0.3);
      c.lineTo(-r * 1.05, -r * 0.25);
      c.lineTo(-r * 0.45, -r * 0.35);
      c.closePath();
      c.fill();
    }

    let t = 0;
    const render = () => {
      t += 0.022;
      ctx.clearRect(0, 0, W, H);
      const boost = highlighted ? 1.15 : 0.88;

      if (season === "summer") {
        const sunX = W * 0.81;
        const sunY = H * 0.105;
        const pulse = 1 + Math.sin(t * 1.4) * 0.09;

        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(Math.sin(t * 0.7) * 0.06);

        const beamGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 235);
        beamGrad.addColorStop(0, `rgba(254, 240, 138, ${0.4 * boost})`);
        beamGrad.addColorStop(0.38, `rgba(201, 169, 110, ${0.15 * boost})`);
        beamGrad.addColorStop(1, "rgba(201, 169, 110, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 235, Math.PI * 0.62, Math.PI * 0.95);
        ctx.closePath();
        ctx.fill();

        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 24 * pulse);
        coreGrad.addColorStop(0, `rgba(255, 252, 224, ${0.9 * boost})`);
        coreGrad.addColorStop(0.5, `rgba(253, 224, 71, ${0.36 * boost})`);
        coreGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const it of items) {
        it.y += it.vy;
        it.x += it.vx + Math.sin(t + it.phase) * (season === "winter" ? 0.25 : 0.6);
        it.rot += it.vrot;

        if (it.y > H - 64) {
          it.y = 4;
          it.x = 36 + Math.random() * (W - 72);
        }
        if (it.x < 26) it.x = W - 30;
        if (it.x > W - 26) it.x = 30;

        const topFade = Math.min(1, it.y / 32);
        const botFade = it.y > H - 106 ? Math.max(0, (H - 64 - it.y) / 42) : 1;

        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        ctx.globalAlpha = it.alpha * topFade * botFade * boost;

        if (season === "winter") {
          drawIceCrystal(ctx, it.size);
        } else if (season === "spring") {
          drawBlossomPetal(ctx, it.size, it.variant);
        } else if (season === "summer") {
          ctx.fillStyle = "#FEF08A";
          ctx.beginPath();
          ctx.ellipse(0, 0, it.size * 0.65, it.size * 1.35, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawAutumnLeaf(ctx, it.size, it.variant);
        }

        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [season, highlighted, active]);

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
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setDefaultSeason(getCurrentSeason());
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);

    const el = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setInView(entry.isIntersecting);
        },
        { rootMargin: "400px 0px", threshold: 0 }
      );
      observer.observe(el);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (observer) observer.disconnect();
    };
  }, []);

  const isAnimating = inView && tabVisible;

  const focusedSeason = hoveredSeason ?? defaultSeason;

  const seasons: {
    key: SeasonKey;
    label: string;
    en: string;
    accentText: string;
    sheenAnim: string;
  }[] = [
    {
      key: "winter",
      label: labels.winter,
      en: "WINTER",
      accentText: "text-sky-200/85",
      sheenAnim: "animate-crystal-sheen-cool"
    },
    {
      key: "spring",
      label: labels.spring,
      en: "SPRING",
      accentText: "text-pink-200/85",
      sheenAnim: "animate-crystal-sheen-soft"
    },
    {
      key: "summer",
      label: labels.summer,
      en: "SUMMER",
      accentText: "text-[#C9A96E]",
      sheenAnim: "animate-crystal-sheen-warm"
    },
    {
      key: "autumn",
      label: labels.autumn,
      en: "AUTUMN",
      accentText: "text-amber-400/85",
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
      ref={sectionRef}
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
                {/* Independent 60fps Atmospheric Weather Layer */}
                <RealWeatherCanvas season={s.key} highlighted={isFocused} active={isAnimating} />

                <div className="relative h-full aspect-[340/720] flex items-end justify-center overflow-visible">
                  {/* Deep Ground Contact Shadow */}
                  <div className="pointer-events-none absolute bottom-[1.2%] inset-x-[16%] h-4 rounded-full bg-black/90 blur-md z-0" />

                  {/* Stationary Ground Accumulation Pile */}
                  <img
                    src={`/mannequins/${s.key}_ground.webp`}
                    alt=""
                    aria-hidden="true"
                    style={groundMask}
                    className="pointer-events-none absolute inset-0 w-full h-full object-contain object-bottom mix-blend-lighten z-20"
                  />

                  {/* Crisp, Un-Distorted Spotless Crystal Sculpture + Slow Studio Light Sheen */}
                  <div className="relative w-full h-full flex items-end justify-center z-10">
                    <img
                      src={`/mannequins/${s.key}_figure.webp`}
                      alt={s.label}
                      style={figureMask}
                      className="w-full h-full object-contain object-bottom mix-blend-lighten"
                    />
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
