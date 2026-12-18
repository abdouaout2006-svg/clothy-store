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

function SeasonParticlesCanvas({ season }: { season: SeasonKey }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 260;
    const H = 520;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const count = season === "winter" ? 42 : season === "summer" ? 26 : 24;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: 24 + ((i * 53) % (W - 48)),
      y: ((i * 71) % (H - 40)) - 20,
      vx: (Math.random() - 0.5) * 0.45,
      vy:
        season === "winter"
          ? 0.9 + Math.random() * 1.1
          : season === "summer"
          ? 0.55 + Math.random() * 0.7
          : 0.75 + Math.random() * 0.85,
      size:
        season === "winter"
          ? 1.8 + Math.random() * 2.8
          : season === "summer"
          ? 1.4 + Math.random() * 2.2
          : 3.5 + Math.random() * 3.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.05,
      alpha: 0.55 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2
    }));

    let t = 0;
    const render = () => {
      t += 0.035;
      ctx.clearRect(0, 0, W, H);

      // Summer animated sunrays & pulsing golden corona
      if (season === "summer") {
        const sunX = W * 0.82;
        const sunY = H * 0.1;
        const pulse = 1 + Math.sin(t * 1.8) * 0.12;

        // Sweeping volumetric sunbeams hitting mannequin
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(Math.sin(t * 0.9) * 0.07);
        const beamGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 240);
        beamGrad.addColorStop(0, "rgba(254, 240, 138, 0.52)");
        beamGrad.addColorStop(0.35, "rgba(201, 169, 110, 0.20)");
        beamGrad.addColorStop(1, "rgba(201, 169, 110, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 240, Math.PI * 0.62, Math.PI * 0.96);
        ctx.closePath();
        ctx.fill();

        // Sun core glow
        const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28 * pulse);
        coreGrad.addColorStop(0, "rgba(255, 251, 214, 0.95)");
        coreGrad.addColorStop(0.45, "rgba(253, 224, 71, 0.45)");
        coreGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const p of particles) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(t + p.phase) * (season === "winter" ? 0.35 : 0.75);
        p.rot += p.vrot;

        if (p.y > H - 24) {
          p.y = -10;
          p.x = 24 + Math.random() * (W - 48);
        }
        if (p.x < 12) p.x = W - 16;
        if (p.x > W - 12) p.x = 16;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha * (p.y > H - 65 ? Math.max(0, (H - 24 - p.y) / 41) : 1);

        if (season === "winter") {
          // Crisp crystalline snowflake / ice bead
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.6);
          g.addColorStop(0, "#FFFFFF");
          g.addColorStop(0.55, "#BAE6FD");
          g.addColorStop(1, "rgba(186,230,253,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (season === "spring") {
          // Delicate sakura petal
          ctx.fillStyle = "#FCE7F3";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (season === "summer") {
          // Glistening sweat / golden light droplet
          ctx.fillStyle = "#FDE68A";
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.75, p.size * 1.25, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Amber / burnt-copper autumn leaf
          ctx.fillStyle = p.size > 5 ? "#D97706" : "#EA580C";
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size * 0.9, 0, 0, p.size);
          ctx.quadraticCurveTo(-p.size * 0.9, 0, 0, -p.size);
          ctx.fill();
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [season]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-30"
    />
  );
}

export default function SeasonalMannequins({ labels }: SeasonalMannequinsProps) {
  const [activeSeason, setActiveSeason] = useState<SeasonKey>("winter");

  useEffect(() => {
    setActiveSeason(getCurrentSeason());
  }, []);

  const seasons: {
    key: SeasonKey;
    label: string;
    en: string;
    accentText: string;
  }[] = [
    { key: "winter", label: labels.winter, en: "WINTER", accentText: "text-sky-200/85" },
    { key: "spring", label: labels.spring, en: "SPRING", accentText: "text-pink-200/85" },
    { key: "summer", label: labels.summer, en: "SUMMER", accentText: "text-[#C9A96E]" },
    { key: "autumn", label: labels.autumn, en: "AUTUMN", accentText: "text-amber-400/85" }
  ];

  const maskStyle: React.CSSProperties = {
    WebkitMaskImage: "radial-gradient(ellipse 86% 94% at 50% 52%, #000 74%, transparent 100%)",
    maskImage: "radial-gradient(ellipse 86% 94% at 50% 52%, #000 74%, transparent 100%)"
  };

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
              {/* Standardized Equal-Height Stage; Current Season Automatically Promoted */}
              <div
                className={`relative w-full h-[235px] sm:h-[365px] md:h-[435px] lg:h-[515px] flex items-end justify-center overflow-visible transition-transform duration-700 origin-bottom ${
                  isCurrent
                    ? "scale-[1.15] sm:scale-[1.16] -translate-y-1"
                    : "scale-100 group-hover:scale-[1.04]"
                }`}
              >
                {/* Independent Real-Time 60fps Canvas Falling Snow / Petals / Sunrays / Leaves */}
                <SeasonParticlesCanvas season={s.key} />

                {/* Articulated Living Crystal Figure */}
                <div className="relative h-full aspect-[340/720] flex items-end justify-center overflow-visible">
                  {s.key === "winter" && (
                    <>
                      {/* Shivering Crystal Body + Ground Snow Pile */}
                      <img
                        src="/mannequins/winter_body.webp"
                        alt={s.label}
                        style={maskStyle}
                        className="animate-winter-shiver relative z-10 w-full h-full object-contain object-bottom mix-blend-lighten"
                      />
                      {/* Independent Articulated Crystal Arms Crossing & Rubbing Shoulders from Cold */}
                      <img
                        src="/mannequins/crystal_arm_l.webp"
                        alt=""
                        aria-hidden="true"
                        style={{ transformOrigin: "52% 10%" }}
                        className="animate-winter-arm-left pointer-events-none absolute left-[14%] top-[23%] w-[18%] h-[30%] object-contain mix-blend-lighten z-20"
                      />
                      <img
                        src="/mannequins/crystal_arm_r.webp"
                        alt=""
                        aria-hidden="true"
                        style={{ transformOrigin: "48% 10%" }}
                        className="animate-winter-arm-right pointer-events-none absolute right-[14%] top-[23%] w-[18%] h-[30%] object-contain mix-blend-lighten z-20"
                      />
                    </>
                  )}

                  {s.key === "spring" && (
                    <img
                      src="/mannequins/spring.webp"
                      alt={s.label}
                      style={maskStyle}
                      className="animate-breeze-sway relative z-10 w-full h-full object-contain object-bottom mix-blend-lighten"
                    />
                  )}

                  {s.key === "summer" && (
                    <>
                      {/* Heat-Swaying Crystal Body + Golden Sun Sand */}
                      <img
                        src="/mannequins/summer_body.webp"
                        alt={s.label}
                        style={maskStyle}
                        className="animate-summer-heat relative z-10 w-full h-full object-contain object-bottom mix-blend-lighten"
                      />
                      {/* Right Crystal Arm Raised Wiping Sweat Across Forehead */}
                      <img
                        src="/mannequins/crystal_arm_l.webp"
                        alt=""
                        aria-hidden="true"
                        style={{ transformOrigin: "55% 12%" }}
                        className="animate-summer-arm-wipe pointer-events-none absolute left-[14%] top-[23%] w-[18%] h-[30%] object-contain mix-blend-lighten z-20"
                      />
                      {/* Left Crystal Arm Raised Fanning Cool Air Toward Face */}
                      <img
                        src="/mannequins/crystal_arm_r.webp"
                        alt=""
                        aria-hidden="true"
                        style={{ transformOrigin: "45% 12%" }}
                        className="animate-summer-arm-fan pointer-events-none absolute right-[14%] top-[23%] w-[18%] h-[30%] object-contain mix-blend-lighten z-20"
                      />
                    </>
                  )}

                  {s.key === "autumn" && (
                    <img
                      src="/mannequins/autumn.webp"
                      alt={s.label}
                      style={maskStyle}
                      className="animate-breeze-sway-alt relative z-10 w-full h-full object-contain object-bottom mix-blend-lighten"
                    />
                  )}
                </div>
              </div>

              {/* Clean Season Caption */}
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
