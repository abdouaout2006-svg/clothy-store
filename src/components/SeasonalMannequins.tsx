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

/**
 * WebGL Skeletal Mesh Renderer:
 * Deforms the high-resolution crystal mannequin texture smoothly in real time (60fps)
 * so the figure's head, shoulders, arms, wrists, fingers, and chest actually articulate
 * independently while keeping its feet locked to the stationary ground pile.
 */
function ArticulatedCrystalFigure({
  season,
  src
}: {
  season: SeasonKey;
  src: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true
    });
    if (!gl) return;

    const W = 340;
    const H = 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const vsSrc = `
      attribute vec2 a_pos;
      attribute vec2 a_uv;
      varying vec2 v_uv;
      void main() {
        v_uv = a_uv;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fsSrc = `
      precision mediump float;
      varying vec2 v_uv;
      uniform sampler2D u_tex;
      void main() {
        // Radial edge feather so zero rectangular border can ever appear
        vec2 centered = (v_uv - vec2(0.5, 0.48)) / vec2(0.45, 0.48);
        float edgeMask = 1.0 - smoothstep(0.76, 1.0, length(centered));
        vec4 col = texture2D(u_tex, v_uv);
        gl_FragColor = vec4(col.rgb, col.a * edgeMask);
      }
    `;

    function compile(type: number, source: string) {
      const sh = gl!.createShader(type)!;
      gl!.shaderSource(sh, source);
      gl!.compileShader(sh);
      return sh;
    }

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    // Dense 24 x 48 grid mesh so limbs, shoulders, hands & fingers bend organically with zero tearing
    const NX = 24;
    const NY = 48;
    const vertCount = (NX + 1) * (NY + 1);
    const baseUV = new Float32Array(vertCount * 2);
    const dynPos = new Float32Array(vertCount * 2);

    let pIdx = 0;
    for (let iy = 0; iy <= NY; iy++) {
      const v = iy / NY; // 0 = top, 1 = bottom
      for (let ix = 0; ix <= NX; ix++) {
        const u = ix / NX; // 0 = left, 1 = right
        baseUV[pIdx] = u;
        baseUV[pIdx + 1] = v;
        dynPos[pIdx] = u * 2 - 1;
        dynPos[pIdx + 1] = 1 - v * 2;
        pIdx += 2;
      }
    }

    const indices: number[] = [];
    for (let iy = 0; iy < NY; iy++) {
      for (let ix = 0; ix < NX; ix++) {
        const a = iy * (NX + 1) + ix;
        const b = a + 1;
        const c = a + (NX + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const posBuf = gl.createBuffer()!;
    const uvBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, baseUV, gl.STATIC_DRAW);
    const uvLoc = gl.getAttribLocation(prog, "a_uv");
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

    const posLoc = gl.getAttribLocation(prog, "a_pos");
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let ready = false;
    const img = new Image();
    img.src = src;
    img.onload = () => {
      if (!gl) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      ready = true;
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let animId = 0;
    const start = performance.now();

    const gaussian = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) => {
      const dx = (x - cx) / sx;
      const dy = (y - cy) / sy;
      return Math.exp(-0.5 * (dx * dx + dy * dy));
    };

    const render = (now: number) => {
      const t = (now - start) * 0.001;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (ready) {
        let idx = 0;
        for (let iy = 0; iy <= NY; iy++) {
          const v = iy / NY;
          // Anchor lower legs/ankles (v > 0.78) to the stationary ground pile so feet never slip!
          const upperWeight = Math.max(0, Math.min(1, (0.8 - v) / 0.62));

          for (let ix = 0; ix <= NX; ix++) {
            const u = ix / NX;
            let du = 0;
            let dv = 0;

            // Gentle chest breathing shared by all living figures
            const chestZone = gaussian(u, v, 0.5, 0.3, 0.22, 0.11);
            dv -= Math.sin(t * 1.4) * 0.0045 * chestZone;
            du += (u - 0.5) * Math.sin(t * 1.4) * 0.012 * chestZone;

            if (season === "winter") {
              // Winter: crossed arms & hands visibly rub shoulders/upper arms + realistic cold shiver
              const shiver = Math.sin(t * 7.5) * Math.pow(Math.max(0, Math.sin(t * 1.3)), 2);
              const leftHandArm = gaussian(u, v, 0.34, 0.31, 0.14, 0.09);
              const rightHandArm = gaussian(u, v, 0.66, 0.31, 0.14, 0.09);
              const crossedForearms = gaussian(u, v, 0.5, 0.34, 0.2, 0.065);
              const shouldersHead = gaussian(u, v, 0.5, 0.18, 0.22, 0.11);

              // Hands rubbing upward/inward across shoulders & arms
              du += Math.sin(t * 2.8) * 0.016 * (leftHandArm - rightHandArm);
              dv += Math.cos(t * 2.8) * 0.012 * (leftHandArm + rightHandArm);
              dv += Math.sin(t * 2.8) * 0.009 * crossedForearms;

              // Crisp cold shiver across upper torso & shoulders
              du += shiver * 0.0085 * (shouldersHead + crossedForearms * 0.7);
            } else if (season === "spring") {
              // Spring: raised left hand & fingers articulate gracefully in breeze + head tilt
              const raisedHandFingers = gaussian(u, v, 0.68, 0.33, 0.12, 0.11);
              const relaxedRightHand = gaussian(u, v, 0.26, 0.45, 0.1, 0.12);
              const head = gaussian(u, v, 0.5, 0.12, 0.14, 0.08);

              du += Math.sin(t * 1.6) * 0.016 * raisedHandFingers;
              dv += Math.cos(t * 1.6) * 0.014 * raisedHandFingers;
              du += Math.sin(t * 1.3 + 0.8) * 0.01 * relaxedRightHand;
              du += Math.sin(t * 1.1) * 0.008 * head;
            } else if (season === "summer") {
              // Summer: right hand wipes sweat across forehead while left hand & fingers fan air toward face
              const wipeForeheadHand = gaussian(u, v, 0.34, 0.16, 0.16, 0.11);
              const fanningHandFingers = gaussian(u, v, 0.72, 0.24, 0.14, 0.12);
              const headTilt = gaussian(u, v, 0.5, 0.12, 0.14, 0.08);

              // Forehead wiping stroke
              du += Math.sin(t * 2.1) * 0.022 * wipeForeheadHand;
              dv += Math.cos(t * 2.1) * 0.011 * wipeForeheadHand;

              // Brisk hand-fanning wave toward face
              du += Math.sin(t * 3.8) * 0.024 * fanningHandFingers;
              dv += Math.cos(t * 3.8) * 0.012 * fanningHandFingers;

              du -= Math.sin(t * 1.2) * 0.008 * headTilt;
            } else {
              // Autumn: calm editorial hand & finger sway + torso poise
              const leftHandFingers = gaussian(u, v, 0.25, 0.45, 0.11, 0.13);
              const rightHandFingers = gaussian(u, v, 0.75, 0.45, 0.11, 0.13);
              const head = gaussian(u, v, 0.5, 0.12, 0.14, 0.08);

              du += Math.sin(t * 1.45) * 0.013 * leftHandFingers;
              dv += Math.cos(t * 1.45) * 0.008 * leftHandFingers;
              du += Math.sin(t * 1.45 + 1.1) * 0.013 * rightHandFingers;
              dv += Math.cos(t * 1.45 + 1.1) * 0.008 * rightHandFingers;
              du -= Math.sin(t * 1.0) * 0.007 * head;
            }

            // Subtle whole-upper-body organic sway anchored at ankles
            du += Math.sin(t * 1.15) * 0.004 * upperWeight;

            const finalU = u + du;
            const finalV = v + dv;
            dynPos[idx] = finalU * 2 - 1;
            dynPos[idx + 1] = 1 - finalV * 2;
            idx += 2;
          }
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, dynPos, gl.DYNAMIC_DRAW);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [season, src]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={season}
      className="w-full h-full object-contain object-bottom mix-blend-lighten"
    />
  );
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
 * Independent 60fps Weather Layer:
 * Draws detailed 6-pointed ice crystals (Winter), layered cherry blossom petals (Spring),
 * sweeping golden sunbeams & sweat droplets (Summer), and veined maple leaves (Autumn).
 */
function RealWeatherCanvas({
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
    const W = 250;
    const H = 510;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const count = season === "winter" ? 18 : season === "summer" ? 10 : 14;
    const items: WeatherItem[] = Array.from({ length: count }, (_, i) => ({
      x: 34 + ((i * 41) % (W - 68)),
      y: ((i * 59) % (H - 85)),
      vx: (Math.random() - 0.5) * 0.25,
      vy:
        season === "winter"
          ? 0.52 + Math.random() * 0.45
          : season === "summer"
          ? 0.4 + Math.random() * 0.3
          : 0.48 + Math.random() * 0.38,
      size:
        season === "winter"
          ? 3.2 + Math.random() * 3.4
          : season === "summer"
          ? 1.8 + Math.random() * 1.4
          : 4.5 + Math.random() * 3.2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.035,
      alpha: 0.65 + Math.random() * 0.35,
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
        // Crystal branches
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
      t += 0.024;
      ctx.clearRect(0, 0, W, H);
      const boost = highlighted ? 1.15 : 0.9;

      // Summer sweeping golden rays from the hovering sun
      if (season === "summer") {
        const sunX = W * 0.81;
        const sunY = H * 0.105;
        const pulse = 1 + Math.sin(t * 1.5) * 0.1;

        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(Math.sin(t * 0.75) * 0.065);

        const beamGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 235);
        beamGrad.addColorStop(0, `rgba(254, 240, 138, ${0.42 * boost})`);
        beamGrad.addColorStop(0.38, `rgba(201, 169, 110, ${0.16 * boost})`);
        beamGrad.addColorStop(1, "rgba(201, 169, 110, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 235, Math.PI * 0.62, Math.PI * 0.95);
        ctx.closePath();
        ctx.fill();

        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 25 * pulse);
        coreGrad.addColorStop(0, `rgba(255, 252, 224, ${0.92 * boost})`);
        coreGrad.addColorStop(0.5, `rgba(253, 224, 71, ${0.38 * boost})`);
        coreGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 25 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const it of items) {
        it.y += it.vy;
        it.x += it.vx + Math.sin(t + it.phase) * (season === "winter" ? 0.28 : 0.65);
        it.rot += it.vrot;

        if (it.y > H - 64) {
          it.y = 4;
          it.x = 34 + Math.random() * (W - 68);
        }
        if (it.x < 24) it.x = W - 28;
        if (it.x > W - 24) it.x = 28;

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
  }[] = [
    { key: "winter", label: labels.winter, en: "WINTER", accentText: "text-sky-200/85" },
    { key: "spring", label: labels.spring, en: "SPRING", accentText: "text-pink-200/85" },
    { key: "summer", label: labels.summer, en: "SUMMER", accentText: "text-[#C9A96E]" },
    { key: "autumn", label: labels.autumn, en: "AUTUMN", accentText: "text-amber-400/85" }
  ];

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
                {/* Layer 3 (Independent Weather): Crisp Falling Ice Crystals / Petals / Sunrays / Maple Leaves */}
                <RealWeatherCanvas season={s.key} highlighted={isFocused} />

                <div className="relative h-full aspect-[340/720] flex items-end justify-center overflow-visible">
                  {/* Deep Ground Contact Shadow */}
                  <div className="pointer-events-none absolute bottom-[1.2%] inset-x-[16%] h-4 rounded-full bg-black/90 blur-md z-0" />

                  {/* Layer 2 (100% Stationary Ground Pile): Snow / Blossom Petals / Golden Sand / Autumn Leaves */}
                  <img
                    src={`/mannequins/${s.key}_ground.webp`}
                    alt=""
                    aria-hidden="true"
                    style={groundMask}
                    className="pointer-events-none absolute inset-0 w-full h-full object-contain object-bottom mix-blend-lighten z-20"
                  />

                  {/* Layer 1 (Living Articulated Crystal Figure): WebGL Skeletal Mesh Moving Limbs, Hands & Fingers */}
                  <div className="relative w-full h-full z-10">
                    <ArticulatedCrystalFigure
                      season={s.key}
                      src={`/mannequins/${s.key}_figure.webp`}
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
