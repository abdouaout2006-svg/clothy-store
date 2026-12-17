"use client";

interface SeasonalMannequinsProps {
  labels: {
    winter: string;
    spring: string;
    summer: string;
    autumn: string;
  };
}

interface SeasonCardDef {
  key: "winter" | "spring" | "summer" | "autumn";
  label: string;
  enTag: string;
  glassStop1: string;
  glassStop2: string;
  rimColor: string;
  glowBg: string;
  borderTint: string;
  motionClass: string;
}

export default function SeasonalMannequins({ labels }: SeasonalMannequinsProps) {
  const seasons: SeasonCardDef[] = [
    {
      key: "winter",
      label: labels.winter,
      enTag: "WINTER",
      glassStop1: "rgba(219, 234, 254, 0.34)",
      glassStop2: "rgba(147, 197, 253, 0.08)",
      rimColor: "#BAE6FD",
      glowBg: "radial-gradient(circle at 50% 35%, rgba(186,230,253,0.18), transparent 70%)",
      borderTint: "border-sky-200/20",
      motionClass: "animate-winter-shiver"
    },
    {
      key: "spring",
      label: labels.spring,
      enTag: "SPRING",
      glassStop1: "rgba(253, 230, 238, 0.32)",
      glassStop2: "rgba(244, 184, 208, 0.08)",
      rimColor: "#FBCFE8",
      glowBg: "radial-gradient(circle at 50% 35%, rgba(251,207,232,0.16), transparent 70%)",
      borderTint: "border-pink-200/20",
      motionClass: "animate-season-float"
    },
    {
      key: "summer",
      label: labels.summer,
      enTag: "SUMMER",
      glassStop1: "rgba(254, 240, 199, 0.36)",
      glassStop2: "rgba(201, 169, 110, 0.1)",
      rimColor: "#FDE68A",
      glowBg: "radial-gradient(circle at 50% 30%, rgba(253,230,138,0.22), transparent 70%)",
      borderTint: "border-[#C9A96E]/30",
      motionClass: "animate-season-float-delayed"
    },
    {
      key: "autumn",
      label: labels.autumn,
      enTag: "AUTUMN",
      glassStop1: "rgba(253, 213, 177, 0.32)",
      glassStop2: "rgba(217, 119, 6, 0.09)",
      rimColor: "#FDBA74",
      glowBg: "radial-gradient(circle at 50% 35%, rgba(253,186,116,0.17), transparent 70%)",
      borderTint: "border-amber-300/20",
      motionClass: "animate-season-float"
    }
  ];

  return (
    <div className="w-full max-w-[360px] sm:max-w-xl lg:max-w-2xl mx-auto pt-3 pb-1">
      <div className="grid grid-cols-4 gap-2 sm:gap-3.5">
        {seasons.map((s) => {
          const gradId = `glass-grad-${s.key}`;
          const shineId = `glass-shine-${s.key}`;
          return (
            <div
              key={s.key}
              className={`relative overflow-hidden rounded-2xl bg-[#111115]/80 backdrop-blur-md border ${s.borderTint} px-1.5 pt-2.5 pb-2 sm:px-3 sm:pt-3.5 sm:pb-2.5 flex flex-col items-center justify-between shadow-[0_10px_28px_rgba(0,0,0,0.5)]`}
            >
              {/* Ambient seasonal backlight */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{ background: s.glowBg }}
              />

              {/* Seasonal Atmospheric Particles */}
              {s.key === "winter" && (
                <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
                  <span className="animate-snow-1 absolute top-0 left-[22%] w-1 h-1 rounded-full bg-sky-100/90 shadow-[0_0_4px_#fff]" />
                  <span className="animate-snow-2 absolute top-0 left-[55%] w-1.5 h-1.5 rounded-full bg-white/85 shadow-[0_0_5px_#bae6fd]" />
                  <span className="animate-snow-3 absolute top-0 left-[78%] w-1 h-1 rounded-full bg-sky-200/80" />
                  <span className="animate-snow-2 absolute top-0 left-[38%] w-1 h-1 rounded-full bg-white/75" />
                </div>
              )}

              {s.key === "spring" && (
                <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
                  <span className="animate-petal-1 absolute top-1 left-[24%] w-1.5 h-1 rounded-full bg-pink-200/75 rotate-45" />
                  <span className="animate-petal-2 absolute top-2 left-[72%] w-1.5 h-1 rounded-full bg-rose-200/70 -rotate-12" />
                </div>
              )}

              {s.key === "summer" && (
                <div
                  aria-hidden="true"
                  className="animate-sun-pulse absolute -top-4 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full bg-amber-300/20 blur-md pointer-events-none"
                />
              )}

              {s.key === "autumn" && (
                <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
                  <span className="animate-petal-1 absolute top-1 left-[30%] w-1.5 h-1 rounded-sm bg-amber-400/75 rotate-45" />
                  <span className="animate-petal-2 absolute top-2 left-[68%] w-1.5 h-1 rounded-sm bg-orange-400/70 -rotate-45" />
                </div>
              )}

              {/* Faceless Translucent Glass Mannequin with C Emblem on Face */}
              <div className={`relative z-10 w-14 h-20 sm:w-20 sm:h-28 ${s.motionClass}`}>
                <svg
                  viewBox="0 0 100 135"
                  className="w-full h-full overflow-visible drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                  fill="none"
                >
                  <defs>
                    <linearGradient id={gradId} x1="20%" y1="0%" x2="80%" y2="100%">
                      <stop offset="0%" stopColor={s.glassStop1} />
                      <stop offset="55%" stopColor="rgba(255,255,255,0.06)" />
                      <stop offset="100%" stopColor={s.glassStop2} />
                    </linearGradient>
                    <linearGradient id={shineId} x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
                      <stop offset="40%" stopColor="rgba(255,255,255,0.05)" />
                      <stop offset="100%" stopColor={s.rimColor} stopOpacity="0.45" />
                    </linearGradient>
                  </defs>

                  {/* Glass Pedestal Base */}
                  <ellipse
                    cx="50"
                    cy="126"
                    rx="24"
                    ry="4.5"
                    fill={`url(#${gradId})`}
                    stroke={s.rimColor}
                    strokeOpacity="0.4"
                    strokeWidth="1"
                  />

                  {/* Sculptural Glass Bust / Shoulders / Torso */}
                  <path
                    d="M23 76 C23 62, 33 56, 43 53 L43 44 L57 44 L57 53 C67 56, 77 62, 77 76 L73 116 C73 120, 63 123, 50 123 C37 123, 27 120, 27 116 Z"
                    fill={`url(#${gradId})`}
                    stroke={`url(#${shineId})`}
                    strokeWidth="1.4"
                  />

                  {/* Subtle Collar / Couture Seam Line */}
                  <path
                    d="M39 55 Q50 64 61 55"
                    stroke={s.rimColor}
                    strokeOpacity="0.38"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                  <line
                    x1="50"
                    y1="61"
                    x2="50"
                    y2="118"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="0.9"
                  />

                  {/* Faceless Translucent Glass Head */}
                  <ellipse
                    cx="50"
                    cy="25"
                    rx="14.5"
                    ry="18.5"
                    fill={`url(#${gradId})`}
                    stroke={`url(#${shineId})`}
                    strokeWidth="1.5"
                  />

                  {/* Specular Glass Highlight on Head */}
                  <path
                    d="M41 14 C39 19, 39 27, 41 33"
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />

                  {/* Signature Gold C Emblem on Faceless Glass Face */}
                  <path
                    d="M54.5 20.5 A6.2 6.2 0 1 0 54.5 29.5"
                    stroke="#C9A96E"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle cx="55.3" cy="25" r="1.1" fill="#C9A96E" />
                </svg>
              </div>

              {/* Season Label */}
              <div className="relative z-10 text-center mt-1">
                <p className="text-[10px] sm:text-xs font-bold text-[#F4EFE6]/90 leading-tight">
                  {s.label}
                </p>
                <p className="text-[8px] tracking-[0.18em] text-[#C9A96E]/80 uppercase font-[family-name:var(--font-sans-lux)]">
                  {s.enTag}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
