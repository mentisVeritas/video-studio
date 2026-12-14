// Кит «мир снаружи» (агент c): яркое небо, солнце с лучами и ореолом, облака, слоистые зелёные холмы,
// трава и цветы на ветру, деревья, камни, вода с отражением и рябью, птицы.
// Все координаты — px кадра (или мира, если слой сдвигается камерой). Всё детерминировано: rand / noise2D.
// Правило мигания: яркость крупных областей не пульсирует; колебания медленные (≥ 2 c) или малой площади.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../../src/engine/anim";

/** Палитра солнечного мира: ярко, сочно, зелено. */
export const OUT = {
  skyTop: "#2A86E6",
  skyMid: "#63B6F4",
  skyLow: "#D4F0FF",
  haze: "#EAF7FF",
  sun: "#FFFDF2",
  sunGlow: "#FFE68A",
  sunWarm: "#FFD36A",
  far: ["#9CC9DE", "#B9DCEB"],
  hill: ["#7CC85A", "#4E9E37"],
  hillNear: ["#6CCB3E", "#2F7F22"],
  grass: ["#3F9A2A", "#5DBB3A", "#7FD24C", "#A6E35E", "#2E7D23"],
  leaf: { dark: "#1E5A16", mid: "#3C8F28", light: "#7CC94A", high: "#C4F07A" },
  trunk: "#5A3B22",
  flowers: ["#FFFFFF", "#FFD23F", "#FF6B8B", "#C77DFF", "#FF8C42"],
  water: { far: "#7EC8EE", near: "#1F6F9E", deep: "#0E4A70" },
  stone: "#9A968C",
} as const;

export const useT = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};

/** Порыв ветра в точке x в момент t: волна бежит по траве, −1..1. */
export const windAt = (x: number, t: number, seed = 0) => 0.75 * noise2D(`wind${seed}`, x * 0.0018 - t * 0.45, t * 0.07) + 0.25 * noise2D(`wnd${seed}`, x * 0.006 - t * 0.9, 1);

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: 1, height: 1, overflow: "visible", pointerEvents: "none" };

// ───────────────────────────── НЕБО ─────────────────────────────

/** Небо: вертикальный градиент в полосе [top, top+height] (по ширине с запасом под дрейф камеры). */
export const Sky: React.FC<{ top?: number; height?: number; colors?: readonly string[]; x?: number; w?: number }> = ({ top = 0, height = 1920, colors = [OUT.skyTop, OUT.skyMid, OUT.skyLow], x = -80, w = 1240 }) => (
  <div style={{ position: "absolute", left: x, top, width: w, height, background: `linear-gradient(180deg, ${colors.map((c, i) => `${c} ${Math.round((i / (colors.length - 1)) * 100)}%`).join(", ")})` }} />
);

/** Солнце: диск, ореол, большой bloom и медленно вращающиеся лучи. power 0..1 — общая сила (меняй только медленно). */
export const Sun: React.FC<{ x: number; y: number; r?: number; rays?: number; bloom?: number; seed?: number; spin?: number; rayLen?: number }> = ({ x, y, r = 70, rays = 1, bloom = 1, seed = 1, spin = 1.6, rayLen }) => {
  const t = useT();
  const L = rayLen ?? r * 11;
  const rot = t * spin + seed * 17;
  const breath = 1 + 0.06 * Math.sin((t * 2 * Math.PI) / 4.5 + seed); // период 4.5 с, ±6 % только у лучей
  const rayPoly = (n: number, width: number, s: number, lenK: number) =>
    Array.from({ length: n }).map((_, i) => {
      const a = (i / n) * Math.PI * 2 + rand(s + i) * 0.25;
      const w = width * (0.6 + rand(s + i * 3) * 0.8);
      const l = L * lenK * (0.55 + rand(s + i * 7) * 0.45);
      return <polygon key={i} points={`0,0 ${Math.cos(a - w) * l},${Math.sin(a - w) * l} ${Math.cos(a + w) * l},${Math.sin(a + w) * l}`} />;
    });
  return (
    <>
      {bloom > 0 && (
        <>
          <div style={{ position: "absolute", left: x - r * 14, top: y - r * 14, width: r * 28, height: r * 28, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,240,190,${0.6 * bloom}) 0%, rgba(255,236,180,${0.28 * bloom}) 22%, rgba(255,236,170,${0.08 * bloom}) 45%, rgba(255,236,170,0) 65%)` }} />
          <div style={{ position: "absolute", left: x - r * 5, top: y - r * 5, width: r * 10, height: r * 10, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,255,248,${bloom}) 0%, rgba(255,253,235,${0.9 * bloom}) 22%, rgba(255,246,205,${0.35 * bloom}) 45%, rgba(255,240,190,0) 70%)` }} />
        </>
      )}
      {rays > 0 && (
        <svg style={{ position: "absolute", left: x - L, top: y - L, width: L * 2, height: L * 2, overflow: "visible", opacity: rays * breath, filter: `blur(${Math.max(3, r * 0.08)}px)`, mixBlendMode: "screen" }} viewBox={`${-L} ${-L} ${L * 2} ${L * 2}`}>
          <defs>
            <radialGradient id={`sunray${seed}`} cx={0} cy={0} r={L} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#FFFBE6" stopOpacity={0.55} />
              <stop offset="0.35" stopColor="#FFF2C4" stopOpacity={0.22} />
              <stop offset="1" stopColor="#FFF2C4" stopOpacity={0} />
            </radialGradient>
          </defs>
          <g fill={`url(#sunray${seed})`} transform={`rotate(${rot})`}>{rayPoly(18, 0.035, seed * 31, 1)}</g>
          <g fill={`url(#sunray${seed})`} opacity={0.6} transform={`rotate(${-rot * 0.7 + 9})`}>{rayPoly(9, 0.07, seed * 57, 0.75)}</g>
        </svg>
      )}
      <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: "#FFFFFF", boxShadow: `0 0 ${r * 0.8}px ${r * 0.45}px rgba(255,255,250,1), 0 0 ${r * 2}px ${r * 0.6}px rgba(255,248,220,0.8)` }} />
    </>
  );
};

/** Пушистое облако из мягких «клубов». */
export const Cloud: React.FC<{ x: number; y: number; w: number; seed?: number; opacity?: number; shade?: string }> = ({ x, y, w, seed = 1, opacity = 1, shade = "#CFE0F0" }) => {
  const puffs = Array.from({ length: 13 }).map((_, i) => {
    const row = i < 8 ? 0 : 1;
    const k = row === 0 ? i / 7 : (i - 8) / 4;
    const spread = row === 0 ? 0.8 : 0.45;
    const px = (k - 0.5) * w * spread + (rand(seed + i) - 0.5) * w * 0.08;
    const mid = 1 - Math.abs(k - 0.5) * 1.6;
    const pr = w * (row === 0 ? 0.08 + 0.07 * mid : 0.1 + 0.06 * mid) * (0.85 + rand(seed + i * 5) * 0.4);
    const py = row === 0 ? -pr * 0.35 : -w * 0.1 - pr * 0.4 - mid * w * 0.04;
    return { px, py, pr, i };
  });
  return (
    <div style={{ position: "absolute", left: x - w, top: y - w * 0.6, width: w * 2, height: w, opacity, filter: `blur(${Math.max(2, w * 0.01)}px)` }}>
      <div style={{ position: "absolute", left: w, top: w * 0.6 }}>
        <div style={{ position: "absolute", left: -w * 0.48, top: -w * 0.07, width: w * 0.96, height: w * 0.16, borderRadius: "50%", background: `radial-gradient(ellipse at 50% 30%, #F4F9FF 0%, ${shade} 55%, rgba(207,224,240,0) 72%)` }} />
        {puffs.map((p) => (
          <div key={p.i} style={{ position: "absolute", left: p.px - p.pr, top: p.py - p.pr, width: p.pr * 2, height: p.pr * 2, borderRadius: "50%", background: `radial-gradient(circle at 45% 28%, #FFFFFF 0%, #FFFFFF 30%, #F2F7FD 48%, ${shade} 62%, rgba(207,224,240,0) 71%)` }} />
        ))}
      </div>
    </div>
  );
};

/** Облака плывут горизонтально (speed px/с). Перенос по кругу происходит за краями кадра. */
export const Clouds: React.FC<{ count?: number; y0: number; y1: number; w?: [number, number]; speed?: number; seed?: number; opacity?: number; x0?: number; x1?: number }> = ({ count = 5, y0, y1, w = [260, 480], speed = 14, seed = 5, opacity = 0.95, x0 = -520, x1 = 1600 }) => {
  const t = useT();
  const span = x1 - x0;
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const cw = w[0] + rand(seed + i * 9) * (w[1] - w[0]);
        const x = x0 + ((((rand(seed + i * 3) * span + t * speed * (0.6 + rand(seed + i) * 0.8)) % span) + span) % span);
        const y = y0 + rand(seed + i * 13) * (y1 - y0);
        return <Cloud key={i} x={x} y={y} w={cw} seed={seed * 10 + i} opacity={opacity * (0.75 + rand(i + seed) * 0.25)} />;
      })}
    </>
  );
};

export type CloudItem = { x: number; y: number; w: number; seed: number; opacity?: number };
/** Облака по списку, плывут вправо со скоростью speed px/с (каждое чуть по-своему). */
export const DriftClouds: React.FC<{ items: CloudItem[]; speed?: number }> = ({ items, speed = 14 }) => {
  const t = useT();
  return (
    <>
      {items.map((c, i) => (
        <Cloud key={i} x={c.x + t * speed * (0.7 + (i % 3) * 0.25)} y={c.y} w={c.w} seed={c.seed * 7} opacity={c.opacity ?? 0.95} />
      ))}
    </>
  );
};

// ───────────────────────────── ЗЕМЛЯ ─────────────────────────────

/** Линия гребня холма: y(x) из статичного шума + необязательная форма. */
export const ridge = (x: number, y: number, amp: number, seed: number, freq = 0.0016, shape?: (x: number) => number) =>
  y + amp * (0.7 * noise2D(`ridge${seed}`, x * freq, 0) + 0.3 * noise2D(`ridge2${seed}`, x * freq * 3.1, 5)) + (shape ? shape(x) : 0);

/** Холм: заливка под гребнем, градиент от освещённого верха к тёмному низу, светлая кромка по гребню. */
export const Hill: React.FC<{ y: number; amp?: number; seed?: number; freq?: number; colors?: readonly string[]; bottom?: number; rim?: string; rimOpacity?: number; shape?: (x: number) => number; x0?: number; x1?: number; id: string; texture?: number; blur?: number }> = ({ y, amp = 60, seed = 1, freq = 0.0016, colors = OUT.hill, bottom = 2000, rim, rimOpacity = 0.55, shape, x0 = -120, x1 = 1200, id, texture = 0, blur = 0 }) => {
  const pts: string[] = [];
  let minY = Infinity;
  for (let x = x0; x <= x1; x += 20) {
    const yy = ridge(x, y, amp, seed, freq, shape);
    minY = Math.min(minY, yy);
    pts.push(`${x},${yy.toFixed(1)}`);
  }
  const top = `M ${pts.join(" L ")}`;
  return (
    <svg style={{ ...abs, filter: blur ? `blur(${blur}px)` : undefined }}>
      <defs>
        {texture > 0 && (
          <filter id={`htex-${id}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.009 0.028" numOctaves={3} seed={seed} result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.07  0 0 0 0 0.26  0 0 0 0 0.04  2.2 0 0 0 -0.95" result="c" />
            <feComposite in="c" in2="SourceGraphic" operator="in" />
          </filter>
        )}
        <linearGradient id={`hill-${id}`} x1={0} y1={minY} x2={0} y2={bottom} gradientUnits="userSpaceOnUse">
          {colors.map((c, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />)}
        </linearGradient>
      </defs>
      <path d={`${top} L ${x1} ${bottom} L ${x0} ${bottom} Z`} fill={`url(#hill-${id})`} />
      {texture > 0 && <path d={`${top} L ${x1} ${bottom} L ${x0} ${bottom} Z`} fill="#000" filter={`url(#htex-${id})`} opacity={texture} />}
      {rim && <path d={top} fill="none" stroke={rim} strokeWidth={4} opacity={rimOpacity} style={{ filter: "blur(1.5px)" }} />}
    </svg>
  );
};

type YFn = number | ((x: number) => number);
const yAt = (y: YFn, x: number) => (typeof y === "function" ? y(x) : y);

/** Трава: травинки качаются волнами ветра. Одна SVG, без blur. */
export const Grass: React.FC<{ y: YFn; x0?: number; x1?: number; count?: number; h?: [number, number]; seed?: number; colors?: readonly string[]; wind?: number; width?: number; depth?: number; id: string; opacity?: number }> = ({ y, x0 = -60, x1 = 1140, count = 160, h = [40, 90], seed = 3, colors = OUT.grass, wind = 1, width = 5, depth = 0, id, opacity = 1 }) => {
  const t = useT();
  const blades = Array.from({ length: count }).map((_, i) => {
    const x = x0 + rand(seed + i * 1.37) * (x1 - x0);
    const base = yAt(y, x) + rand(seed + i * 2.11) * depth;
    return { x, base, i };
  });
  blades.sort((a, b) => a.base - b.base);
  return (
    <svg style={{ ...abs, opacity }}>
      <defs>
        {colors.map((c, k) => (
          <linearGradient key={k} id={`gr-${id}-${k}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#1F5A16" />
            <stop offset="0.55" stopColor={c} />
            <stop offset="1" stopColor={c} />
          </linearGradient>
        ))}
      </defs>
      {blades.map(({ x, base, i }) => {
        const hh = h[0] + rand(seed + i * 3.3) * (h[1] - h[0]);
        const w = width * (0.6 + rand(seed + i * 4.7) * 0.8);
        const lean = (rand(seed + i * 5.9) - 0.5) * 0.7;
        const bend = (lean + windAt(x, t, seed) * 0.55 * wind) * hh * 0.45;
        const c = Math.floor(rand(seed + i * 6.1) * colors.length);
        const mx = x + bend * 0.4;
        const my = base - hh * 0.55;
        return <path key={i} d={`M ${x - w} ${base} Q ${mx - w * 0.35} ${my} ${x + bend} ${base - hh} Q ${mx + w * 0.35} ${my} ${x + w} ${base} Z`} fill={`url(#gr-${id}-${c})`} />;
      })}
    </svg>
  );
};

/** Полевые цветы на стеблях, качаются вместе с травой. */
export const Flowers: React.FC<{ y: YFn; x0?: number; x1?: number; count?: number; seed?: number; size?: number; stem?: [number, number]; colors?: readonly string[]; wind?: number; depth?: number }> = ({ y, x0 = 0, x1 = 1080, count = 24, seed = 11, size = 12, stem = [30, 70], colors = OUT.flowers, wind = 1, depth = 0 }) => {
  const t = useT();
  const items = Array.from({ length: count }).map((_, i) => {
    const x = x0 + rand(seed + i * 1.9) * (x1 - x0);
    return { x, base: yAt(y, x) + rand(seed + i * 2.3) * depth, i };
  });
  items.sort((a, b) => a.base - b.base);
  return (
    <svg style={abs}>
      {items.map(({ x, base, i }) => {
        const sh = stem[0] + rand(seed + i * 3.1) * (stem[1] - stem[0]);
        const k = 0.75 + rand(seed + i * 8.3) * 0.5;
        const s = size * k * (0.7 + (sh / stem[1]) * 0.5);
        const bend = (windAt(x, t, seed) * 0.5 * wind + (rand(seed + i * 4.4) - 0.5) * 0.3) * sh * 0.45;
        const hx = x + bend;
        const hy = base - sh;
        const col = colors[Math.floor(rand(seed + i * 5.5) * colors.length)];
        const rot = rand(seed + i) * 72 + bend;
        return (
          <g key={i}>
            <path d={`M ${x} ${base} Q ${x + bend * 0.3} ${base - sh * 0.5} ${hx} ${hy}`} stroke="#2E7D23" strokeWidth={Math.max(1.5, s * 0.18)} fill="none" />
            <g transform={`translate(${hx} ${hy}) rotate(${rot})`}>
              {[0, 1, 2, 3, 4].map((p) => (
                <ellipse key={p} cx={0} cy={-s * 0.55} rx={s * 0.36} ry={s * 0.6} fill={col} transform={`rotate(${p * 72})`} />
              ))}
              <circle r={s * 0.32} fill={col === "#FFD23F" ? "#B5651D" : "#FFC21A"} />
            </g>
          </g>
        );
      })}
    </svg>
  );
};

/** Лиственное дерево: ствол с ветвями, крона из множества листовых клубов, освещённых со стороны light
 *  (−1 слева, 1 справа), рваный «лиственный» край (feDisplacementMap). Крона качается на ветру. */
export const Tree: React.FC<{ x: number; y: number; h: number; seed?: number; light?: -1 | 1; sway?: number; colors?: { dark: string; mid: string; light: string; high: string }; shadow?: boolean; leafy?: boolean }> = ({ x, y, h, seed = 1, light = 1, sway = 1, colors = OUT.leaf, shadow = true, leafy = true }) => {
  const t = useT();
  const R = h * 0.3;
  const cy = y - h * 0.66;
  const a = (windAt(x, t, seed + 4) * 1.1 + 0.25 * Math.sin((t * 2 * Math.PI) / 3.2 + seed)) * sway;
  const id = `tr${seed}-${Math.round(x)}-${Math.round(y)}`;
  const tones = [colors.dark, colors.mid, colors.light, colors.high];
  const N = h > 150 ? 54 : 22;
  const clumps = Array.from({ length: N }).map((_, i) => {
    const ang = rand(seed + i * 3.7) * Math.PI * 2;
    const rr = Math.sqrt(rand(seed + i * 5.3)) * 0.86;
    const dx = Math.cos(ang) * rr;
    const dy = Math.sin(ang) * rr;
    const lit = Math.max(0, Math.min(0.999, 0.42 + dx * light * 0.38 - dy * 0.42 + (rand(seed + i * 9.1) - 0.5) * 0.35 + (rr - 0.5) * 0.15));
    return { cx: x + dx * R * 1.15, cy: cy + dy * R * 0.9, r: R * (h > 150 ? 0.17 + rand(seed + i * 7.1) * 0.12 : 0.28 + rand(seed + i * 7.1) * 0.14), lit, i };
  });
  clumps.sort((p, q) => p.lit - q.lit);
  const dabs = Array.from({ length: h > 150 ? 18 : 0 }).map((_, i) => {
    const ang = -Math.PI / 2 + light * (rand(seed + i * 2.9) * 1.6 - 0.3);
    const rr = 0.45 + rand(seed + i * 4.1) * 0.45;
    return { cx: x + Math.cos(ang) * rr * R * 1.05, cy: cy + Math.sin(ang) * rr * R * 0.85, r: R * (0.06 + rand(seed + i * 6.3) * 0.05), i };
  });
  const tw = h * 0.055;
  const freq = Math.min(0.22, 13 / R);
  return (
    <svg style={abs}>
      <defs>
        {tones.map((c, k) => (
          <radialGradient key={k} id={`${id}-c${k}`} cx={light === 1 ? "62%" : "38%"} cy="32%" r="70%">
            <stop offset="0" stopColor={k < 3 ? tones[k + 1] : "#E8FFB0"} />
            <stop offset="0.55" stopColor={c} />
            <stop offset="1" stopColor={k > 0 ? tones[k - 1] : "#103A0C"} />
          </radialGradient>
        ))}
        <linearGradient id={`${id}-t`} x1={light === 1 ? "1" : "0"} y1="0" x2={light === 1 ? "0" : "1"} y2="0">
          <stop offset="0" stopColor="#A87A4E" />
          <stop offset="0.45" stopColor={OUT.trunk} />
          <stop offset="1" stopColor="#24150A" />
        </linearGradient>
        <radialGradient id={`${id}-s`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#0F3A0C" stopOpacity={0.5} />
          <stop offset="1" stopColor="#0F3A0C" stopOpacity={0} />
        </radialGradient>
        {leafy && (
          <filter id={`${id}-f`} x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={seed} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={R * 0.16} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        )}
      </defs>
      {shadow && <ellipse cx={x - light * h * 0.2} cy={y + 4} rx={h * 0.36} ry={h * 0.055} fill={`url(#${id}-s)`} />}
      <g transform={`rotate(${a} ${x} ${y})`}>
        <path d={`M ${x - tw} ${y} C ${x - tw * 0.7} ${y - h * 0.25} ${x - tw * 0.2} ${y - h * 0.45} ${x - tw * 0.35} ${cy} L ${x + tw * 0.35} ${cy} C ${x + tw * 0.4} ${y - h * 0.45} ${x + tw * 0.7} ${y - h * 0.25} ${x + tw} ${y} Z`} fill={`url(#${id}-t)`} />
        <path d={`M ${x} ${y - h * 0.4} Q ${x + R * 0.4} ${y - h * 0.5} ${x + R * 0.7} ${cy - R * 0.1}`} stroke={OUT.trunk} strokeWidth={tw * 0.45} fill="none" strokeLinecap="round" />
        <path d={`M ${x} ${y - h * 0.46} Q ${x - R * 0.4} ${y - h * 0.55} ${x - R * 0.6} ${cy - R * 0.2}`} stroke={OUT.trunk} strokeWidth={tw * 0.4} fill="none" strokeLinecap="round" />
        <g filter={leafy ? `url(#${id}-f)` : undefined}>
          {/* тёмная задняя масса кроны */}
          <ellipse cx={x} cy={cy + R * 0.05} rx={R * 1.08} ry={R * 0.88} fill={colors.dark} />
          {clumps.map((c) => (
            <circle key={c.i} cx={c.cx} cy={c.cy} r={c.r} fill={`url(#${id}-c${Math.floor(c.lit * 4)})`} />
          ))}
          {dabs.map((d) => (
            <circle key={`d${d.i}`} cx={d.cx} cy={d.cy} r={d.r} fill="#E2FF9C" opacity={0.55} />
          ))}
        </g>
      </g>
    </svg>
  );
};

/** Камень: неровный, освещён сверху, с мхом. */
export const Stone: React.FC<{ x: number; y: number; w: number; h: number; seed?: number; color?: string; light?: -1 | 1 }> = ({ x, y, w, h, seed = 2, color = OUT.stone, light = 1 }) => {
  const id = `st${seed}-${Math.round(x)}`;
  const n = 14;
  const pts = Array.from({ length: n }).map((_, i) => {
    const a = Math.PI + (i / (n - 1)) * Math.PI; // верхняя полуокружность
    const k = 0.85 + rand(seed + i * 2.7) * 0.25;
    return `${(x + Math.cos(a) * w * 0.5 * k).toFixed(1)},${(y + Math.sin(a) * h * k).toFixed(1)}`;
  });
  return (
    <svg style={abs}>
      <defs>
        <linearGradient id={id} x1={light === 1 ? "0.8" : "0.2"} y1="0" x2={light === 1 ? "0.2" : "0.8"} y2="1">
          <stop offset="0" stopColor="#E9E5D8" />
          <stop offset="0.35" stopColor={color} />
          <stop offset="1" stopColor="#3E3B35" />
        </linearGradient>
      </defs>
      <ellipse cx={x - light * w * 0.15} cy={y + 2} rx={w * 0.6} ry={h * 0.16} fill="#123d0e" opacity={0.35} />
      <path d={`M ${pts.join(" L ")} Q ${x} ${y + h * 0.12} ${pts[0]} Z`} fill={`url(#${id})`} />
      <path d={`M ${x - w * 0.42} ${y - h * 0.25} Q ${x - w * 0.15} ${y - h * 0.05} ${x + w * 0.1} ${y - h * 0.12}`} stroke="#5E9B36" strokeWidth={h * 0.12} fill="none" opacity={0.7} strokeLinecap="round" />
    </svg>
  );
};

/** Скальный выступ (освещён солнцем со стороны light) с тёмным входом в пещеру mouth (x — центр входа, по низу y). */
export const RockOutcrop: React.FC<{ id: string; x: number; y: number; w: number; h: number; seed?: number; light?: -1 | 1; mouth?: { x: number; w: number; h: number } }> = ({ id, x, y, w, h, seed = 3, light = 1, mouth }) => {
  const n = 18;
  const top = Array.from({ length: n + 1 }).map((_, i) => {
    const k = i / n;
    const env = Math.pow(Math.sin(Math.PI * k), 0.55);
    const jag = 0.72 + 0.28 * noise2D(`rk${seed}`, k * 4.2, 0) + (i % 2 ? 0.06 : -0.04);
    return { px: x - w / 2 + k * w, py: y - h * env * jag };
  });
  const body = `M ${x - w / 2 - 10} ${y + 12} ${top.map((p) => `L ${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(" ")} L ${x + w / 2 + 10} ${y + 12} Z`;
  const facets = top.slice(2, n - 1).filter((_, i) => i % 3 === 0).map((p, i) => {
    const dx = light * (16 + rand(seed + i) * 24);
    return `M ${p.px} ${p.py} L ${p.px + dx} ${p.py + h * 0.25} L ${p.px + dx * 0.3} ${p.py + h * 0.5} Z`;
  });
  return (
    <svg style={abs}>
      <defs>
        <linearGradient id={`rk-${id}`} x1={light === 1 ? "1" : "0"} y1="0" x2={light === 1 ? "0" : "1"} y2="1">
          <stop offset="0" stopColor="#D9CDB4" />
          <stop offset="0.35" stopColor="#A49680" />
          <stop offset="0.8" stopColor="#6B5F50" />
          <stop offset="1" stopColor="#3F372E" />
        </linearGradient>
        <radialGradient id={`rkm-${id}`} cx="50%" cy="70%" r="65%">
          <stop offset="0" stopColor="#020101" />
          <stop offset="0.7" stopColor="#0E0906" />
          <stop offset="1" stopColor="#2A2018" />
        </radialGradient>
      </defs>
      <path d={body} fill={`url(#rk-${id})`} />
      {facets.map((d, i) => <path key={i} d={d} fill={light === 1 ? "#EFE6D2" : "#4A4136"} opacity={0.28} />)}
      {top.slice(3, n - 2).filter((_, i) => i % 4 === 1).map((p, i) => (
        <path key={`c${i}`} d={`M ${p.px} ${p.py + 10} q ${-light * 8} ${h * 0.2} ${light * 4} ${h * 0.38}`} stroke="#3A3028" strokeWidth={3} fill="none" opacity={0.5} />
      ))}
      {mouth && (
        <>
          <path d={`M ${mouth.x - mouth.w / 2} ${y + 4} L ${mouth.x - mouth.w / 2} ${y - mouth.h * 0.55} Q ${mouth.x - mouth.w / 2} ${y - mouth.h} ${mouth.x} ${y - mouth.h} Q ${mouth.x + mouth.w / 2} ${y - mouth.h} ${mouth.x + mouth.w / 2} ${y - mouth.h * 0.55} L ${mouth.x + mouth.w / 2} ${y + 4} Z`} fill={`url(#rkm-${id})`} />
          <path d={`M ${mouth.x - mouth.w / 2 - 4} ${y - mouth.h * 0.55} Q ${mouth.x - mouth.w / 2 - 4} ${y - mouth.h - 6} ${mouth.x} ${y - mouth.h - 6} Q ${mouth.x + mouth.w / 2 + 4} ${y - mouth.h - 6} ${mouth.x + mouth.w / 2 + 4} ${y - mouth.h * 0.55}`} stroke="#F2E8D0" strokeWidth={4} fill="none" opacity={0.5} />
        </>
      )}
      <polyline points={top.map((p) => `${p.px},${p.py}`).join(" ")} fill="none" stroke="#FFF6DC" strokeWidth={3} opacity={0.3} />
    </svg>
  );
};

/** Птицы: «галочки» машут крыльями, летят через небо. */
export const Birds: React.FC<{ count?: number; seed?: number; y0: number; y1: number; x0?: number; speed?: number; size?: number; color?: string; spacing?: number }> = ({ count = 4, seed = 21, y0, y1, x0 = 1150, speed = -70, size = 22, color = "#24323E", spacing = 120 }) => {
  const t = useT();
  return (
    <svg style={abs}>
      {Array.from({ length: count }).map((_, i) => {
        const s = size * (0.7 + rand(seed + i * 2) * 0.6);
        const x = x0 + i * spacing * (0.8 + rand(seed + i) * 0.4) + t * speed * (0.85 + rand(seed + i * 5) * 0.3);
        const y = y0 + rand(seed + i * 3) * (y1 - y0) + Math.sin(t * 1.1 + i * 1.7) * 10 - t * 6;
        const flap = Math.sin(t * Math.PI * 2 * (2.2 + rand(seed + i * 7) * 0.8) + i * 2.1);
        const wy = -s * 0.55 * flap;
        return <path key={i} d={`M ${x - s} ${y + wy * 0.4} Q ${x - s * 0.45} ${y + wy - s * 0.15} ${x} ${y} Q ${x + s * 0.45} ${y + wy - s * 0.15} ${x + s} ${y + wy * 0.4}`} stroke={color} strokeWidth={Math.max(2.5, s * 0.16)} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
      })}
    </svg>
  );
};

// ───────────────────────────── ВОДА ─────────────────────────────

/** Кольца ряби от капель/рыб: период ≥ 2.4 с, тонкие линии малой площади. */
export const Ripples: React.FC<{ spots: { x: number; y: number; r?: number; phase?: number }[]; period?: number; color?: string }> = ({ spots, period = 2.6, color = "#FFFFFF" }) => {
  const t = useT();
  return (
    <svg style={abs}>
      {spots.map((s, i) =>
        [0, 0.5].map((off) => {
          const p = (((t + (s.phase ?? 0)) / period + off) % 1 + 1) % 1;
          const R = (s.r ?? 120) * p;
          return <ellipse key={`${i}-${off}`} cx={s.x} cy={s.y} rx={R} ry={R * 0.28} fill="none" stroke={color} strokeWidth={3 * (1 - p) + 1} opacity={0.55 * Math.sin(Math.PI * p) * (1 - p * 0.5)} />;
        }),
      )}
    </svg>
  );
};

/** Вода: прямоугольник [x,y,w,h] с отражением children (в тех же координатах, зеркально относительно mirrorY),
 *  рябь искажает отражение (feTurbulence, сдвиг шума во времени), блики и затемнение ближней воды. */
export const Water: React.FC<{ id: string; x: number; y: number; w: number; h: number; mirrorY: number; children?: React.ReactNode; ripple?: number; speed?: number; glints?: { x: number; y: number; w: number; h: number } }> = ({ id, x, y, w, h, mirrorY, children, ripple = 22, speed = 28, glints }) => {
  const t = useT();
  const off = t * speed;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", background: `linear-gradient(180deg, ${OUT.water.far} 0%, ${OUT.water.near} 70%, ${OUT.water.deep} 100%)` }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={`wr-${id}`} x="-5%" y="-40%" width="110%" height="180%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.042" numOctaves={2} seed={7} result="n" />
          <feOffset in="n" dx={0} dy={off} result="m" />
          <feDisplacementMap in="SourceGraphic" in2="m" scale={ripple} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="1.2 2.4" />
        </filter>
      </svg>
      <div style={{ position: "absolute", inset: 0, filter: `url(#wr-${id})` }}>
        <div style={{ position: "absolute", left: -x, top: -y, width: 1, height: 1, transform: `translateY(${2 * mirrorY}px) scaleY(-1)`, transformOrigin: "0 0" }}>{children}</div>
      </div>
      {/* ближняя вода темнее и прозрачнее (меньше отражает) */}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(30,110,165,0.22) 0%, rgba(20,90,140,0.38) 40%, rgba(8,50,85,0.62) 100%)" }} />
      {/* блики-полосы на поверхности: медленно ползут к зрителю, появляются и гаснут плавно */}
      <svg style={{ position: "absolute", inset: 0, width: w, height: h, overflow: "visible", mixBlendMode: "screen" }}>
        {Array.from({ length: 16 }).map((_, i) => {
          const ph = ((rand(i * 3 + 1) + t / (5 + rand(i) * 3)) % 1 + 1) % 1;
          const yy = ph * h;
          const ww = (60 + rand(i * 7) * 220) * (0.4 + ph);
          const xx = rand(i * 11) * w;
          return <ellipse key={i} cx={xx} cy={yy} rx={ww} ry={1.5 + ph * 4} fill="#FFFFFF" opacity={0.28 * Math.sin(Math.PI * ph)} />;
        })}
        {glints &&
          Array.from({ length: 22 }).map((_, i) => {
            const gx = glints.x - x + rand(i * 5 + 2) * glints.w;
            const gy = glints.y - y + rand(i * 9 + 4) * glints.h;
            const tw = Math.pow(Math.max(0, Math.sin((t * 2 * Math.PI) / (2.2 + rand(i) * 1.2) + i * 1.3)), 3);
            const r = 3 + rand(i * 13) * 6;
            return <ellipse key={`g${i}`} cx={gx} cy={gy} rx={r * 2.2} ry={r * 0.5} fill="#FFFBE0" opacity={0.85 * tw} />;
          })}
      </svg>
      {/* кромка берега */}
      <div style={{ position: "absolute", left: 0, right: 0, top: mirrorY - y - 4, height: 14, background: "linear-gradient(180deg, rgba(20,50,20,0.55), rgba(20,50,20,0))" }} />
    </div>
  );
};
