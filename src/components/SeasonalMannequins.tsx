"use client";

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
    <div className="w-full max-w-[380px] sm:max-w-2xl lg:max-w-3xl mx-auto pt-4 pb-1 select-none">
      {/* 4 Full-Body Standing Crystal-Glass Mannequins — Free on Stage (No Boxes, No Base Plates) */}
      <div className="grid grid-cols-4 gap-1 sm:gap-4 items-end">
        {/* 1. WINTER — Shivering, Rubbing Arms, Falling Crystal Snow & Snow Accumulation at Feet */}
        <div className="relative flex flex-col items-center">
          {/* Falling Crystal Snowflakes */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            <span className="animate-snow-1 absolute top-2 left-[24%] text-[8px] text-sky-100/90 drop-shadow-[0_0_4px_#fff]">
              ❄
            </span>
            <span className="animate-snow-2 absolute top-0 left-[62%] w-1.5 h-1.5 rounded-full bg-white/90 shadow-[0_0_6px_#bae6fd]" />
            <span className="animate-snow-3 absolute top-4 left-[44%] w-1 h-1 rounded-full bg-sky-200/90" />
            <span className="animate-snow-2 absolute top-6 left-[75%] text-[7px] text-white/80">
              ✦
            </span>
            <span className="animate-snow-1 absolute top-1 left-[16%] w-1 h-1 rounded-full bg-white/80" />
          </div>

          <div className="relative w-full h-44 sm:h-60 lg:h-64 flex items-end justify-center animate-winter-shiver">
            <svg viewBox="0 0 110 245" className="w-full h-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="cryst-winter-body" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="rgba(224,242,254,0.42)" />
                  <stop offset="35%" stopColor="rgba(255,255,255,0.12)" />
                  <stop offset="70%" stopColor="rgba(186,230,253,0.22)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
                </linearGradient>
                <linearGradient id="cryst-winter-rim" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
                  <stop offset="45%" stopColor="rgba(186,230,253,0.25)" />
                  <stop offset="100%" stopColor="rgba(224,242,254,0.75)" />
                </linearGradient>
              </defs>

              {/* Soft Crystal Snow Accumulated Around Feet (No Box/Base Plate) */}
              <ellipse cx="42" cy="238" rx="13" ry="3.2" fill="rgba(224,242,254,0.26)" />
              <ellipse cx="68" cy="238" rx="14" ry="3.4" fill="rgba(224,242,254,0.3)" />
              <circle cx="33" cy="237" r="1.4" fill="rgba(255,255,255,0.75)" />
              <circle cx="76" cy="237" r="1.6" fill="rgba(255,255,255,0.8)" />
              <circle cx="55" cy="239" r="1.2" fill="rgba(186,230,253,0.7)" />

              {/* Left Leg & Foot */}
              <path
                d="M42 126 L38 178 L39 228 L33 236 C32 238, 43 239, 45 236 L47 226 L51 178 L53 132 Z"
                fill="url(#cryst-winter-body)"
                stroke="url(#cryst-winter-rim)"
                strokeWidth="1.2"
              />
              {/* Right Leg & Foot */}
              <path
                d="M57 132 L59 178 L63 226 L65 236 C67 239, 78 238, 77 236 L71 228 L72 178 L68 126 Z"
                fill="url(#cryst-winter-body)"
                stroke="url(#cryst-winter-rim)"
                strokeWidth="1.2"
              />
              {/* Specular Leg Reflections */}
              <path d="M41 140 L40 218" stroke="rgba(255,255,255,0.5)" strokeWidth="1" strokeLinecap="round" />
              <path d="M68 140 L69 218" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />

              {/* Sculpted Torso & Pelvis */}
              <path
                d="M35 62 C35 55, 43 52, 49 50 L49 41 L61 41 L61 50 C67 52, 75 55, 75 62 L71 104 L69 128 C64 134, 46 134, 41 128 L39 104 Z"
                fill="url(#cryst-winter-body)"
                stroke="url(#cryst-winter-rim)"
                strokeWidth="1.3"
              />
              {/* Torso Glass Seam & Collarbone Refraction */}
              <path d="M43 56 Q55 62 67 56" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
              <line x1="55" y1="54" x2="55" y2="127" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />

              {/* Articulated Crossed Arms Rubbing Shoulders/Body from Cold */}
              <g className="animate-winter-arms" style={{ transformOrigin: "55px 76px" }}>
                {/* Left Arm Reaching Across to Right Rib/Arm */}
                <path
                  d="M35 61 C28 70, 29 83, 38 89 L64 85 C68 85, 69 80, 64 79 L42 80 C38 76, 38 69, 41 64 Z"
                  fill="url(#cryst-winter-body)"
                  stroke="url(#cryst-winter-rim)"
                  strokeWidth="1.2"
                />
                {/* Right Arm Reaching Across to Left Upper Arm */}
                <path
                  d="M75 61 C82 70, 81 80, 72 84 L44 74 C40 73, 40 68, 45 68 L69 75 C73 72, 72 67, 69 64 Z"
                  fill="url(#cryst-winter-body)"
                  stroke="url(#cryst-winter-rim)"
                  strokeWidth="1.2"
                />
              </g>

              {/* Faceless Crystal Glass Head */}
              <ellipse
                cx="55"
                cy="23"
                rx="13.5"
                ry="17.5"
                fill="url(#cryst-winter-body)"
                stroke="url(#cryst-winter-rim)"
                strokeWidth="1.4"
              />
              {/* Glass Temple Specular Highlight */}
              <path
                d="M46 13 C44 18, 44 26, 46 32"
                stroke="rgba(255,255,255,0.75)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />

              {/* Faceted Crystal-Embossed "C" Logo on Face */}
              <path
                d="M60.5 17.5 L55.5 15 L50 18.5 L50 27.5 L55.5 31 L60.5 28.5 L58.2 26.5 L55.5 28 L52.8 26 L52.8 20 L55.5 18 L58.2 19.5 Z"
                fill="rgba(255,255,255,0.35)"
                stroke="#E2E8F0"
                strokeWidth="1"
              />
            </svg>
          </div>

          <div className="text-center mt-1.5">
            <p className="text-[10px] sm:text-xs font-bold text-[#F4EFE6]/90">{labels.winter}</p>
            <p className="text-[8px] tracking-[0.2em] text-sky-200/75 uppercase font-[family-name:var(--font-sans-lux)]">
              WINTER
            </p>
          </div>
        </div>

        {/* 2. SPRING — Poised Crystal Glass Mannequin with Gentle Breeze & Blossom Petals */}
        <div className="relative flex flex-col items-center">
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            <span className="animate-petal-1 absolute top-3 left-[25%] w-1.5 h-1 rounded-full bg-pink-200/80 rotate-45" />
            <span className="animate-petal-2 absolute top-8 left-[72%] w-1.5 h-1 rounded-full bg-rose-200/75 -rotate-12" />
          </div>

          <div className="relative w-full h-44 sm:h-60 lg:h-64 flex items-end justify-center animate-season-float">
            <svg viewBox="0 0 110 245" className="w-full h-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="cryst-spring-body" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="rgba(253,230,238,0.38)" />
                  <stop offset="40%" stopColor="rgba(255,255,255,0.1)" />
                  <stop offset="75%" stopColor="rgba(244,184,208,0.2)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.05)" />
                </linearGradient>
                <linearGradient id="cryst-spring-rim" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.8)" />
                  <stop offset="50%" stopColor="rgba(251,207,232,0.25)" />
                  <stop offset="100%" stopColor="rgba(253,230,238,0.7)" />
                </linearGradient>
              </defs>

              {/* Left Leg & Foot */}
              <path
                d="M42 126 L37 178 L38 228 L32 236 C31 238, 42 239, 44 236 L46 226 L51 178 L53 132 Z"
                fill="url(#cryst-spring-body)"
                stroke="url(#cryst-spring-rim)"
                strokeWidth="1.2"
              />
              {/* Right Leg & Foot */}
              <path
                d="M57 132 L59 178 L64 226 L66 236 C68 239, 79 238, 78 236 L72 228 L73 178 L68 126 Z"
                fill="url(#cryst-spring-body)"
                stroke="url(#cryst-spring-rim)"
                strokeWidth="1.2"
              />
              <path d="M40 140 L39 218" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />
              <path d="M69 140 L70 218" stroke="rgba(255,255,255,0.4)" strokeWidth="1" strokeLinecap="round" />

              {/* Left Relaxed Editorial Arm */}
              <path
                d="M35 61 C28 74, 26 95, 29 118 C30 123, 34 123, 35 117 L37 86 L40 65 Z"
                fill="url(#cryst-spring-body)"
                stroke="url(#cryst-spring-rim)"
                strokeWidth="1.15"
              />
              {/* Right Arm Resting Elegantly Near Waist */}
              <path
                d="M75 61 C83 73, 84 90, 74 104 C71 107, 68 104, 70 100 L76 86 L70 65 Z"
                fill="url(#cryst-spring-body)"
                stroke="url(#cryst-spring-rim)"
                strokeWidth="1.15"
              />

              {/* Sculpted Torso */}
              <path
                d="M35 62 C35 55, 43 52, 49 50 L49 41 L61 41 L61 50 C67 52, 75 55, 75 62 L71 104 L69 128 C64 134, 46 134, 41 128 L39 104 Z"
                fill="url(#cryst-spring-body)"
                stroke="url(#cryst-spring-rim)"
                strokeWidth="1.3"
              />
              <path d="M43 56 Q55 62 67 56" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9" />
              <line x1="55" y1="54" x2="55" y2="127" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />

              {/* Faceless Crystal Head */}
              <ellipse
                cx="55"
                cy="23"
                rx="13.5"
                ry="17.5"
                fill="url(#cryst-spring-body)"
                stroke="url(#cryst-spring-rim)"
                strokeWidth="1.4"
              />
              <path
                d="M46 13 C44 18, 44 26, 46 32"
                stroke="rgba(255,255,255,0.72)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />

              {/* Faceted Crystal-Embossed "C" Logo on Face */}
              <path
                d="M60.5 17.5 L55.5 15 L50 18.5 L50 27.5 L55.5 31 L60.5 28.5 L58.2 26.5 L55.5 28 L52.8 26 L52.8 20 L55.5 18 L58.2 19.5 Z"
                fill="rgba(255,255,255,0.32)"
                stroke="#FBCFE8"
                strokeWidth="1"
              />
            </svg>
          </div>

          <div className="text-center mt-1.5">
            <p className="text-[10px] sm:text-xs font-bold text-[#F4EFE6]/90">{labels.spring}</p>
            <p className="text-[8px] tracking-[0.2em] text-pink-200/75 uppercase font-[family-name:var(--font-sans-lux)]">
              SPRING
            </p>
          </div>
        </div>

        {/* 3. SUMMER — Small Radiant Sun Overhead Casting Rays, Wiping Forehead Sweat & Fanning Hand */}
        <div className="relative flex flex-col items-center">
          <div className="relative w-full h-44 sm:h-60 lg:h-64 flex items-end justify-center animate-season-float-delayed">
            <svg viewBox="0 0 110 245" className="w-full h-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="cryst-summer-body" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="rgba(254,240,199,0.44)" />
                  <stop offset="40%" stopColor="rgba(255,255,255,0.12)" />
                  <stop offset="75%" stopColor="rgba(201,169,110,0.24)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
                </linearGradient>
                <linearGradient id="cryst-summer-rim" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
                  <stop offset="45%" stopColor="rgba(253,230,138,0.3)" />
                  <stop offset="100%" stopColor="rgba(201,169,110,0.85)" />
                </linearGradient>
                <radialGradient id="mini-sun-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
                  <stop offset="45%" stopColor="#C9A96E" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#C9A96E" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Small Personal Sun Orb Hovering Upper-Right + Light Rays Hitting Mannequin */}
              <g className="animate-sun-rays">
                <circle cx="91" cy="11" r="14" fill="url(#mini-sun-glow)" />
                <circle cx="91" cy="11" r="5" fill="#FDE68A" />
                <line x1="83" y1="16" x2="68" y2="26" stroke="#FDE68A" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2 2" />
                <line x1="85" y1="20" x2="73" y2="38" stroke="#FDE68A" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="2 2" />
                <line x1="80" y1="12" x2="66" y2="16" stroke="#FDE68A" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2 2" />
              </g>

              {/* Left Leg & Foot */}
              <path
                d="M42 126 L38 178 L39 228 L33 236 C32 238, 43 239, 45 236 L47 226 L51 178 L53 132 Z"
                fill="url(#cryst-summer-body)"
                stroke="url(#cryst-summer-rim)"
                strokeWidth="1.2"
              />
              {/* Right Leg & Foot */}
              <path
                d="M57 132 L59 178 L63 226 L65 236 C67 239, 78 238, 77 236 L71 228 L72 178 L68 126 Z"
                fill="url(#cryst-summer-body)"
                stroke="url(#cryst-summer-rim)"
                strokeWidth="1.2"
              />
              <path d="M41 140 L40 218" stroke="rgba(255,255,255,0.5)" strokeWidth="1" strokeLinecap="round" />
              <path d="M68 140 L69 218" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />

              {/* Sculpted Torso */}
              <path
                d="M35 62 C35 55, 43 52, 49 50 L49 41 L61 41 L61 50 C67 52, 75 55, 75 62 L71 104 L69 128 C64 134, 46 134, 41 128 L39 104 Z"
                fill="url(#cryst-summer-body)"
                stroke="url(#cryst-summer-rim)"
                strokeWidth="1.3"
              />
              <path d="M43 56 Q55 62 67 56" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
              <line x1="55" y1="54" x2="55" y2="127" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />

              {/* Left Arm Fanning Face from Summer Heat */}
              <g className="animate-summer-fan" style={{ transformOrigin: "35px 62px" }}>
                <path
                  d="M35 61 C24 67, 22 54, 34 39 C37 36, 41 39, 39 43 L31 56 L39 63 Z"
                  fill="url(#cryst-summer-body)"
                  stroke="url(#cryst-summer-rim)"
                  strokeWidth="1.2"
                />
              </g>

              {/* Right Arm Raised Wiping Forehead Sweat */}
              <g className="animate-summer-wipe" style={{ transformOrigin: "74px 60px" }}>
                <path
                  d="M75 61 C86 58, 86 35, 65 18 C61 15, 58 19, 62 22 L77 37 L71 58 Z"
                  fill="url(#cryst-summer-body)"
                  stroke="url(#cryst-summer-rim)"
                  strokeWidth="1.2"
                />
              </g>

              {/* Faceless Crystal Head */}
              <ellipse
                cx="55"
                cy="23"
                rx="13.5"
                ry="17.5"
                fill="url(#cryst-summer-body)"
                stroke="url(#cryst-summer-rim)"
                strokeWidth="1.4"
              />
              {/* Glistening Sweat Drop on Temple */}
              <path
                d="M44 21 C44 21, 42.3 23.5, 44 24.5 C45.7 23.5, 44 21, 44 21 Z"
                fill="#FDE68A"
                className="animate-sweat-drop"
              />

              {/* Faceted Crystal-Embossed "C" Logo on Face */}
              <path
                d="M60.5 17.5 L55.5 15 L50 18.5 L50 27.5 L55.5 31 L60.5 28.5 L58.2 26.5 L55.5 28 L52.8 26 L52.8 20 L55.5 18 L58.2 19.5 Z"
                fill="rgba(253,230,138,0.35)"
                stroke="#FDE68A"
                strokeWidth="1"
              />
            </svg>
          </div>

          <div className="text-center mt-1.5">
            <p className="text-[10px] sm:text-xs font-bold text-[#F4EFE6]/90">{labels.summer}</p>
            <p className="text-[8px] tracking-[0.2em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
              SUMMER
            </p>
          </div>
        </div>

        {/* 4. AUTUMN — Sculpted Amber Crystal Glass Mannequin with Drifting Leaves */}
        <div className="relative flex flex-col items-center">
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            <span className="animate-petal-1 absolute top-2 left-[28%] w-2 h-1 rounded-sm bg-amber-400/80 rotate-45" />
            <span className="animate-petal-2 absolute top-9 left-[70%] w-1.5 h-1 rounded-sm bg-orange-400/75 -rotate-45" />
          </div>

          <div className="relative w-full h-44 sm:h-60 lg:h-64 flex items-end justify-center animate-season-float">
            <svg viewBox="0 0 110 245" className="w-full h-full overflow-visible" fill="none">
              <defs>
                <linearGradient id="cryst-autumn-body" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="rgba(253,213,177,0.38)" />
                  <stop offset="40%" stopColor="rgba(255,255,255,0.1)" />
                  <stop offset="75%" stopColor="rgba(217,119,6,0.22)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.05)" />
                </linearGradient>
                <linearGradient id="cryst-autumn-rim" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.8)" />
                  <stop offset="45%" stopColor="rgba(253,186,116,0.28)" />
                  <stop offset="100%" stopColor="rgba(251,146,60,0.75)" />
                </linearGradient>
              </defs>

              {/* Left Leg & Foot */}
              <path
                d="M42 126 L38 178 L39 228 L33 236 C32 238, 43 239, 45 236 L47 226 L51 178 L53 132 Z"
                fill="url(#cryst-autumn-body)"
                stroke="url(#cryst-autumn-rim)"
                strokeWidth="1.2"
              />
              {/* Right Leg & Foot */}
              <path
                d="M57 132 L59 178 L63 226 L65 236 C67 239, 78 238, 77 236 L71 228 L72 178 L68 126 Z"
                fill="url(#cryst-autumn-body)"
                stroke="url(#cryst-autumn-rim)"
                strokeWidth="1.2"
              />
              <path d="M41 140 L40 218" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />
              <path d="M68 140 L69 218" stroke="rgba(255,255,255,0.4)" strokeWidth="1" strokeLinecap="round" />

              {/* Left Casual Runway Arm (Hand Near Pocket) */}
              <path
                d="M35 61 C27 73, 27 89, 36 103 C38 106, 42 104, 40 99 L34 86 L40 65 Z"
                fill="url(#cryst-autumn-body)"
                stroke="url(#cryst-autumn-rim)"
                strokeWidth="1.15"
              />
              {/* Right Relaxed Arm */}
              <path
                d="M75 61 C82 74, 84 95, 81 118 C80 123, 76 123, 75 117 L73 86 L70 65 Z"
                fill="url(#cryst-autumn-body)"
                stroke="url(#cryst-autumn-rim)"
                strokeWidth="1.15"
              />

              {/* Sculpted Torso */}
              <path
                d="M35 62 C35 55, 43 52, 49 50 L49 41 L61 41 L61 50 C67 52, 75 55, 75 62 L71 104 L69 128 C64 134, 46 134, 41 128 L39 104 Z"
                fill="url(#cryst-autumn-body)"
                stroke="url(#cryst-autumn-rim)"
                strokeWidth="1.3"
              />
              <path d="M43 56 Q55 62 67 56" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9" />
              <line x1="55" y1="54" x2="55" y2="127" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />

              {/* Faceless Crystal Head */}
              <ellipse
                cx="55"
                cy="23"
                rx="13.5"
                ry="17.5"
                fill="url(#cryst-autumn-body)"
                stroke="url(#cryst-autumn-rim)"
                strokeWidth="1.4"
              />
              <path
                d="M46 13 C44 18, 44 26, 46 32"
                stroke="rgba(255,255,255,0.72)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />

              {/* Faceted Crystal-Embossed "C" Logo on Face */}
              <path
                d="M60.5 17.5 L55.5 15 L50 18.5 L50 27.5 L55.5 31 L60.5 28.5 L58.2 26.5 L55.5 28 L52.8 26 L52.8 20 L55.5 18 L58.2 19.5 Z"
                fill="rgba(253,186,116,0.34)"
                stroke="#FDBA74"
                strokeWidth="1"
              />
            </svg>
          </div>

          <div className="text-center mt-1.5">
            <p className="text-[10px] sm:text-xs font-bold text-[#F4EFE6]/90">{labels.autumn}</p>
            <p className="text-[8px] tracking-[0.2em] text-amber-300/75 uppercase font-[family-name:var(--font-sans-lux)]">
              AUTUMN
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
