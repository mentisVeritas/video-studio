// Аудио-реактивные светящиеся визуализации для заголовков glow.
// Все получают уровни музыки (0..1 по полосам, низкие → высокие) из Spectrum и рисуют тонкие белые линии.
// Площадь маленькая и яркость умеренная: под правило «не мигает» (WCAG 2.3.1).
import React from "react";
import { interpolate } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Уровень в непрерывной позиции 0..1 (линейная интерполяция между полосами). */
export const sampleLv = (lv: number[], pos: number) => {
  if (!lv.length) return 0;
  const x = Math.max(0, Math.min(1, pos)) * (lv.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  return lv[i] * (1 - f) + (lv[Math.min(lv.length - 1, i + 1)] ?? 0) * f;
};

/** Энергия басов 0..1 — для пульса масштаба ≤ 4%. */
export const bassOf = (lv: number[]) => Math.min(1, (lv[0] ?? 0) * 0.6 + (lv[1] ?? 0) * 0.4);

const glowCss = (g: number) => `drop-shadow(0 0 ${g * 0.35}px #fff) drop-shadow(0 0 ${g}px rgba(255,255,255,0.55))`;

interface Common {
  lv: number[];
  /** Появление 0..1. */
  appear: number;
  /** Радиус свечения (px). */
  glow: number;
  u: number;
}

/** Круговой эквалайзер: тонкие лучи вокруг круга (симметрично: басы сверху). dotted — лучи из точек (LED). */
export const RadialBars: React.FC<Common & { cx: number; cy: number; r0: number; len: number; count?: number; dotted?: boolean; rotate?: number }> = ({
  lv,
  appear,
  glow,
  u,
  cx,
  cy,
  r0,
  len,
  count = 56,
  dotted = false,
  rotate = 0,
}) => {
  const size = (r0 + len) * 2 + glow * 4;
  const c = size / 2;
  const sw = (dotted ? 7 : 5) * u;
  return (
    <svg width={size} height={size} style={{ position: "absolute", left: cx - c, top: cy - c, overflow: "visible", filter: glowCss(glow) }}>
      <g transform={`rotate(${rotate} ${c} ${c})`}>
        {Array.from({ length: count }).map((_, i) => {
          // бары появляются по кругу (заметание сверху по часовой)
          const a = (i / count) * Math.PI * 2 - Math.PI / 2;
          const sweep = interpolate(appear * 1.4 - (i / count) * 0.4, [0, 1], [0, 1], clamp);
          if (sweep <= 0) return null;
          // симметрия по обеим осям: басы сверху и снизу, высокие по бокам
          const q = ((i / count) * 4) % 2;
          const pos = q <= 1 ? q : 2 - q;
          const v = Math.min(1, sampleLv(lv, pos) * (0.8 + 0.9 * pos));
          const l = (len * 0.08 + len * 0.92 * v) * sweep;
          const r1 = r0 + 10 * u;
          const x1 = c + Math.cos(a) * r1;
          const y1 = c + Math.sin(a) * r1;
          const x2 = c + Math.cos(a) * (r1 + Math.max(sw * 0.2, l));
          const y2 = c + Math.sin(a) * (r1 + Math.max(sw * 0.2, l));
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#fff"
              strokeWidth={sw}
              strokeLinecap="round"
              strokeDasharray={dotted ? `0.1 ${sw * 1.9}` : undefined}
              opacity={(0.45 + 0.55 * v) * sweep}
            />
          );
        })}
      </g>
    </svg>
  );
};

/** Зеркальные столбики слева и справа от иконки (басы ближе к центру), отражены вверх и вниз. */
export const SideBars: React.FC<Common & { cx: number; cy: number; inner: number; outer: number; height: number; count?: number }> = ({
  lv,
  appear,
  glow,
  u,
  cx,
  cy,
  inner,
  outer,
  height,
  count = 11,
}) => {
  const step = (outer - inner) / count;
  const bw = Math.max(6 * u, step * 0.42);
  const w = outer * 2 + glow * 4;
  const h = height + glow * 4;
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: cx - w / 2, top: cy - h / 2, overflow: "visible", filter: glowCss(glow) }}>
      {[-1, 1].map((side) =>
        Array.from({ length: count }).map((_, i) => {
          const grow = interpolate(appear * 1.5 - (i / count) * 0.5, [0, 1], [0, 1], clamp);
          if (grow <= 0) return null;
          const v = Math.min(1, sampleLv(lv, i / (count - 1)) * (0.85 + 0.6 * (i / count)));
          const edge = 1 - Math.pow(i / count, 2) * 0.55; // к краям ниже
          const bh = Math.max(bw, height * (0.1 + 0.9 * v) * edge * grow);
          const x = w / 2 + side * (inner + step * (i + 0.5)) - bw / 2;
          return <rect key={`${side}${i}`} x={x} y={h / 2 - bh / 2} width={bw} height={bh} rx={bw / 2} fill="#fff" opacity={(0.4 + 0.6 * v) * (1 - (i / count) * 0.45) * grow} />;
        }),
      )}
    </svg>
  );
};

/** Шипастое кольцо-осциллограмма: замкнутая ломаная r(θ) = r0 + уровень·amp. Два слоя со сдвигом. */
export const SpikeRing: React.FC<Common & { cx: number; cy: number; r0: number; amp: number; points?: number; rotate?: number }> = ({
  lv,
  appear,
  glow,
  u,
  cx,
  cy,
  r0,
  amp,
  points = 72,
  rotate = 0,
}) => {
  const size = (r0 + amp) * 2 + glow * 4;
  const c = size / 2;
  const path = (k: number, phase: number) => {
    let d = "";
    for (let i = 0; i <= points; i++) {
      const t = i / points;
      const a = t * Math.PI * 2 - Math.PI / 2 + phase;
      const q = ((i / points) * 4) % 2;
      const pos = q <= 1 ? q : 2 - q;
      const v = Math.min(1, sampleLv(lv, pos) * (0.8 + 0.9 * pos));
      const spike = i % 2 === 0 ? 1 : 0.35; // зубцы
      const r = r0 + amp * k * v * spike * appear;
      d += `${i ? "L" : "M"}${(c + Math.cos(a) * r).toFixed(1)} ${(c + Math.sin(a) * r).toFixed(1)}`;
    }
    return d + "Z";
  };
  const len = 2 * Math.PI * r0;
  return (
    <svg width={size} height={size} style={{ position: "absolute", left: cx - c, top: cy - c, overflow: "visible", filter: glowCss(glow) }}>
      <g transform={`rotate(${rotate} ${c} ${c})`}>
        <path d={path(0.7, Math.PI / points)} fill="none" stroke="#fff" strokeWidth={2.5 * u} strokeLinejoin="round" opacity={0.35 * appear} />
        <path d={path(1, 0)} fill="none" stroke="#fff" strokeWidth={4 * u} strokeLinejoin="round" strokeDasharray={`${len * 1.6 * appear} ${len * 2}`} opacity={0.9} />
      </g>
    </svg>
  );
};

/** Волна-осциллограмма вдоль горизонтали. Огибающая — уровни музыки (басы в центре, высокие к краям).
 *  calm — доля ширины в центре, где волна стихает (там стоит герой). lines — несколько «шёлковых» линий. */
export const WaveLines: React.FC<
  Common & { x: number; y: number; width: number; amp: number; t: number; calm?: number; lines?: number; cycles?: number; thickness?: number; base?: number }
> = ({ lv, appear, glow, u, x, y, width, amp, t, calm = 0, lines = 1, cycles = 5, thickness = 4, base = 0.12 }) => {
  const n = 140;
  const h = amp * 2 + glow * 4;
  const path = (li: number) => {
    const ph = t * (1.6 + li * 0.35) + li * 1.9;
    const cyc = cycles * (1 + li * 0.18);
    const k = 1 - li * 0.22;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const p = i / n;
      const dist = Math.abs(p - 0.5) * 2; // 0 в центре, 1 по краям
      const env = sampleLv(lv, dist * 0.9 + li * 0.05);
      const edge = Math.pow(Math.sin(Math.PI * p), 0.9);
      const quiet = calm > 0 ? interpolate(dist, [calm * 0.6, calm * 1.6], [0, 1], clamp) : 1;
      // появление: волна «раскатывается» от центра к краям
      const reveal = interpolate(appear * 1.3 - dist * 0.3, [0, 1], [0, 1], clamp);
      const yy = h / 2 + amp * k * (base + (1 - base) * Math.min(1, env * 1.2)) * edge * quiet * reveal * Math.sin(p * Math.PI * 2 * cyc - ph);
      d += `${i ? "L" : "M"}${(p * width).toFixed(1)} ${yy.toFixed(1)}`;
    }
    return d;
  };
  return (
    <svg width={width} height={h} style={{ position: "absolute", left: x, top: y - h / 2, overflow: "visible", filter: glowCss(glow) }}>
      {Array.from({ length: lines }).map((_, li) => (
        <path
          key={li}
          d={path(li)}
          fill="none"
          stroke="#fff"
          strokeWidth={(thickness - li * 1.2) * u}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={(li === 0 ? 0.95 : 0.45 - li * 0.1) * Math.min(1, appear * 2)}
          pathLength={1}
          strokeDasharray={appear < 1 ? `${appear} 1` : undefined}
          strokeDashoffset={appear < 1 ? -(1 - appear) / 2 : undefined}
        />
      ))}
    </svg>
  );
};

/** Тонкая окружность, которая прорисовывается (дуга 0→360°), можно пунктиром и с вращением. */
export const DrawCircle: React.FC<{ cx: number; cy: number; r: number; p: number; width: number; opacity?: number; dash?: number; rotate?: number; glow?: number }> = ({
  cx,
  cy,
  r,
  p,
  width,
  opacity = 1,
  dash,
  rotate = -90,
  glow = 0,
}) => {
  const s = r * 2 + width * 2;
  const L = 2 * Math.PI * r;
  return (
    <svg width={s} height={s} style={{ position: "absolute", left: cx - s / 2, top: cy - s / 2, overflow: "visible", filter: glow ? glowCss(glow) : undefined }}>
      <g transform={`rotate(${rotate} ${s / 2} ${s / 2})`}>
        {dash ? (
          <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke="#fff" strokeWidth={width} strokeDasharray={`${dash} ${dash * 1.6}`} opacity={opacity * p} strokeLinecap="round" />
        ) : (
          <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke="#fff" strokeWidth={width} strokeDasharray={`${L * p} ${L}`} opacity={opacity} strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
};
