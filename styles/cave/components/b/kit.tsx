// Помощники кадров freed / glare / return / threat (агент «b»): цепь, кандалы, узник со спины
// (сидит/встаёт, поворот головы, смех), профильная тень головы с челюстью, засветка, дымка, искры.
// Всё детерминировано: noise2D / rand, анимация только от кадра.
import React from "react";
import { AbsoluteFill, interpolate, Easing } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../../src/engine/anim";

export const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Плавный отрезок 0..1 по времени (кадры). */
export const seg = (f: number, a: number, b: number, easing = Easing.bezier(0.65, 0, 0.35, 1)) => interpolate(f, [a, b], [0, 1], { ...cl, easing });
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Ключевые точки: значения vals в кадрах at, сглаживание inOut. */
export const kf = (f: number, at: number[], vals: number[]) => interpolate(f, at, vals, { ...cl, easing: Easing.bezier(0.45, 0, 0.55, 1) });

type Pt = { x: number; y: number };

// ───────────────────────────── ЦЕПЬ ─────────────────────────────

/** Точки квадратичной кривой. */
export const quad = (p0: Pt, c: Pt, p1: Pt, n = 40): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const d = t * t;
    return { x: a * p0.x + b * c.x + d * p1.x, y: a * p0.y + b * c.y + d * p1.y };
  });

/** Провисающая цепь заданной длины между p0 и p1, лежащая на полу floorY (ниже не опускается). */
export const sagChain = (p0: Pt, p1: Pt, length: number, floorY = Infinity, n = 48): Pt[] => {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const chord = Math.hypot(dx, dy);
  // подбираем провис так, чтобы длина кривой ≈ length
  let lo = 0;
  let hi = length * 1.5;
  let pts: Pt[] = [];
  for (let it = 0; it < 18; it++) {
    const sag = (lo + hi) / 2;
    const c = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 + sag };
    pts = quad(p0, c, p1, n).map((p) => ({ x: p.x, y: Math.min(p.y, floorY) }));
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (length <= chord) break;
    if (L < length) lo = sag;
    else hi = sag;
  }
  return pts;
};

/** Цепь из звеньев вдоль ломаной. Звенья чередуются: плашмя (кольцо) и ребром. hi — тёплый блик огня сверху. */
export const Chain: React.FC<{ pts: Pt[]; link?: number; color?: string; hi?: string; blur?: number; opacity?: number; seed?: number }> = ({ pts, link = 28, color = "#1d1712", hi = "#E8995A", blur = 0, opacity = 1, seed = 1 }) => {
  // равномерная расстановка по длине
  const out: { x: number; y: number; a: number }[] = [];
  let acc = 0;
  let next = 0;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1];
    const q = pts[i];
    const L = Math.hypot(q.x - p.x, q.y - p.y);
    while (next <= acc + L && L > 0) {
      const t = (next - acc) / L;
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, a: Math.atan2(q.y - p.y, q.x - p.x) });
      next += link * 0.78;
    }
    acc += L;
  }
  const w = link * 0.17;
  return (
    <svg style={{ position: "absolute", inset: 0, overflow: "visible", opacity, filter: blur ? `blur(${blur}px)` : undefined }} width={1} height={1}>
      {out.map((l, i) => {
        const deg = (l.a * 180) / Math.PI + (rand(seed + i) - 0.5) * 8;
        const flat = i % 2 === 0;
        return (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${deg})`}>
            {flat ? (
              <>
                <ellipse rx={link * 0.55} ry={link * 0.3} fill="none" stroke={color} strokeWidth={w} />
                <path d={`M ${-link * 0.42} ${-link * 0.22} Q 0 ${-link * 0.36} ${link * 0.42} ${-link * 0.22}`} fill="none" stroke={hi} strokeWidth={w * 0.38} strokeLinecap="round" opacity={0.75} />
              </>
            ) : (
              <>
                <rect x={-link * 0.6} y={-w * 0.65} width={link * 1.2} height={w * 1.3} rx={w * 0.65} fill={color} />
                <line x1={-link * 0.45} y1={-w * 0.45} x2={link * 0.45} y2={-w * 0.45} stroke={hi} strokeWidth={w * 0.3} strokeLinecap="round" opacity={0.6} />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
};

// ───────────────────────────── УЗНИК СО СПИНЫ ─────────────────────────────

/** Узник со спины. x — центр, y — линия сиденья (бёдра) в px, h — рост головы над бёдрами (≈ 1.0 = 100 ед.).
 *  rise 0..1 — встаёт (тело поднимается, видны ноги), turn −1..1 — поворот головы (+ вправо),
 *  tilt — наклон головы (° , − назад), shake — смещение плеч по y (px), lit — тёплый отсвет снизу 0..1, rim — контур. */
export const BackPerson: React.FC<{
  x: number;
  y: number;
  h: number;
  rise?: number;
  turn?: number;
  tilt?: number;
  shake?: number;
  lit?: number;
  rim?: string;
  rimA?: number;
  blur?: number;
  id: string;
  armUp?: number;
  tone?: string;
}> = ({ x, y, h, rise = 0, turn = 0, tilt = 0, shake = 0, lit = 0.6, rim = "#FFB060", rimA = 0.5, blur = 0, id, armUp = 0, tone = "#4a2a16" }) => {
  const k = h / 100;
  const lift = rise * 92; // ед.: бёдра поднимаются на длину бедра
  const sh = shake / k;
  const tA = turn;
  const headX = tA * 5;
  // рука (правая, поднятая в угрозе): плечо (44,-60)
  const ua = (-armUp * 150 * Math.PI) / 180;
  const elbow = { x: 46 + Math.sin(-ua) * 30, y: -58 + Math.cos(ua) * 34 };
  const hand = { x: elbow.x + Math.sin(-ua * 1.05) * 30, y: elbow.y + Math.cos(ua * 1.05) * 32 };
  return (
    <svg
      style={{ position: "absolute", left: x - 90 * k, top: y - 130 * k, width: 180 * k, height: 260 * k, overflow: "visible", filter: blur ? `blur(${blur}px)` : undefined }}
      viewBox="-90 -130 180 260"
    >
      <defs>
        <linearGradient id={`bp-body-${id}`} x1="0" y1="-1" x2="0" y2="1.2" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#0b0705" />
          <stop offset="0.55" stopColor="#120a06" />
          <stop offset="1" stopColor={tone} stopOpacity={lit} />
        </linearGradient>
        <radialGradient id={`bp-head-${id}`} cx="0.5" cy="0.85" r="0.75">
          <stop offset="0" stopColor={tone} stopOpacity={lit * 0.7} />
          <stop offset="1" stopColor="#0a0604" />
        </radialGradient>
      </defs>
      <g transform={`translate(0 ${-lift + sh})`} style={{ filter: rimA > 0 ? `drop-shadow(0 ${-1.6}px 1.2px ${rim})` : undefined }}>
        {/* подол и ноги (видны при подъёме) */}
        {rise > 0.02 && (
          <>
            <path d={`M -42 20 L -46 ${20 + lift * 0.5} L 46 ${20 + lift * 0.5} L 42 20 Z`} fill="#140b06" />
            <path d={`M -30 ${lift * 0.5} C -32 ${lift * 0.75} -28 ${lift} -26 ${lift + 24} L -8 ${lift + 24} C -8 ${lift} -6 ${lift * 0.75} -4 ${lift * 0.5} Z`} fill="#0b0604" />
            <path d={`M 4 ${lift * 0.5} C 6 ${lift * 0.75} 8 ${lift} 8 ${lift + 24} L 26 ${lift + 24} C 28 ${lift} 32 ${lift * 0.75} 30 ${lift * 0.5} Z`} fill="#0b0604" />
          </>
        )}
        {/* руки вдоль тела (видны по бокам спины) */}
        <path d="M -46 -54 C -58 -40 -58 -12 -52 16" stroke="#0e0805" strokeWidth={16} strokeLinecap="round" fill="none" />
        {armUp > 0.02 ? (
          <>
            <polyline points={`44 -56 ${elbow.x} ${elbow.y} ${hand.x} ${hand.y}`} stroke="#0e0805" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx={hand.x} cy={hand.y} r={10} fill="#0e0805" />
          </>
        ) : (
          <path d="M 46 -54 C 58 -40 58 -12 52 16" stroke="#0e0805" strokeWidth={16} strokeLinecap="round" fill="none" />
        )}
        {/* спина: покатые плечи-трапеции, сужение к поясу */}
        <path d="M -11 -74 C -20 -67 -36 -63 -45 -55 C -53 -47 -52 -30 -48 -10 L -42 24 L 42 24 L 48 -10 C 52 -30 53 -47 45 -55 C 36 -63 20 -67 11 -74 Z" fill={`url(#bp-body-${id})`} />
        {/* лопатки и позвоночник */}
        <path d="M -26 -50 C -20 -38 -14 -34 -6 -36 M 26 -50 C 20 -38 14 -34 6 -36 M 0 -62 C 1 -40 -1 -10 0 20" stroke="#000" strokeOpacity={0.3} strokeWidth={2.5} fill="none" />
        {/* шея */}
        <path d="M -9 -80 L 9 -80 L 12 -68 L -12 -68 Z" fill="#0d0805" />
        {/* голова */}
        <g transform={`translate(${headX} -92) rotate(${tilt})`}>
          {/* уши */}
          <ellipse cx={-17.5 + Math.max(0, tA) * 9} cy={3} rx={2.6 * (1 - Math.abs(tA) * 0.5)} ry={5.2} fill="#1a0e08" />
          <ellipse cx={17.5 + Math.min(0, tA) * 9} cy={3} rx={2.6 * (1 - Math.abs(tA) * 0.5)} ry={5.2} fill="#1a0e08" />
          <ellipse cx={0} cy={0} rx={18} ry={21} fill={`url(#bp-head-${id})`} />
          {/* профиль: лоб, нос, губы, подбородок выходят за контур головы при повороте; лицо ловит отсвет стены */}
          {Math.abs(tA) > 0.04 && (
            <g transform={`scale(${tA > 0 ? 1 : -1} 1)`}>
              {(() => {
                const a = Math.abs(tA);
                const d = `M 10 -14 C ${13 + 3 * a} -10 ${14 + 4 * a} -5 ${14 + 5 * a} -2 L ${15 + 11 * a} 4 L ${14 + 6 * a} 7 L ${15 + 6 * a} 10 L ${14 + 4 * a} 13 C ${14 + 4 * a} 17 ${12 + 2 * a} 20 8 21 L 2 18 Z`;
                return (
                  <>
                    <path d={d} fill="#0d0805" />
                    <path d={`M ${14 + 5 * a} -2 L ${15 + 11 * a} 4 L ${14 + 6 * a} 7 L ${15 + 6 * a} 10 L ${14 + 4 * a} 13`} fill="none" stroke={rim} strokeWidth={1.4} strokeOpacity={0.55 * a} />
                  </>
                );
              })()}
            </g>
          )}
          {/* волосы — со спины видна копна, неровный край на шее */}
          <path d="M -18.5 4 C -20 -14 -10 -23 0 -23 C 11 -23 20 -14 18.5 4 C 17 12 14 16 10 18 L 6 15 L 2 19 L -3 15 L -8 19 L -11 15 C -15 13 -18 9 -18.5 4 Z" fill="#070403" />
        </g>
      </g>
    </svg>
  );
};

// ───────────────────────────── ТЕНИ НА СТЕНЕ ─────────────────────────────

/** Тень головы и плеч на стене. turn 0 — затылок, 1 — профиль вправо (−1 влево). jaw — открытый рот (смех) 0..1.
 *  tilt — наклон головы назад (°). x,y — низ плеч, h — высота тени. */
export const HeadShadow: React.FC<{ x: number; y: number; h: number; turn?: number; jaw?: number; tilt?: number; blur?: number; opacity?: number; dy?: number; arm?: number }> = ({ x, y, h, turn = 0, jaw = 0, tilt = 0, blur = 10, opacity = 0.8, dy = 0, arm = 0 }) => {
  const k = h / 200;
  const a = Math.min(1, Math.abs(turn));
  const dir = turn >= 0 ? 1 : -1;
  return (
    <svg
      style={{ position: "absolute", left: x - 120 * k, top: y - 260 * k + dy, width: 240 * k, height: 280 * k, overflow: "visible", opacity, filter: `blur(${blur}px)`, mixBlendMode: "multiply" }}
      viewBox="-120 -260 240 280"
    >
      <g fill="#000">
        {/* плечи */}
        <path d="M -95 420 L -95 20 C -95 -40 -70 -70 -30 -78 L 30 -78 C 70 -70 95 -40 95 20 L 95 420 Z" />
        {/* рука, поднятая вверх (угроза) */}
        {arm > 0.02 && <path d={`M 60 -60 L ${70 + arm * 20} ${-60 - arm * 170} L ${92 + arm * 20} ${-66 - arm * 170} L 84 -54 Z`} />}
        <rect x={-20} y={-120} width={40} height={50} rx={10} />
        <g transform={`translate(0 -150) rotate(${tilt * dir})`}>
          <ellipse cx={0} cy={0} rx={34} ry={40} />
          {a > 0.03 && (
            <g transform={`scale(${dir * a} 1)`}>
              {/* лицо в профиль: лоб, нос, верхняя губа */}
              <path d="M 20 -30 C 34 -22 36 -12 36 -6 L 50 10 L 38 14 L 40 20 L 30 24 L 8 30 L 0 0 Z" />
              {/* челюсть открывается вокруг шарнира */}
              <g transform={`rotate(${jaw * 22} 6 22)`}>
                <path d="M 38 24 L 40 34 C 38 44 30 48 18 48 C 6 48 -6 40 -10 30 L 6 18 Z" />
              </g>
            </g>
          )}
        </g>
      </g>
    </svg>
  );
};

// ───────────────────────────── АТМОСФЕРА ─────────────────────────────

/** Слои дымки: крупные мягкие пятна, медленно плывут (без blur — только градиенты). */
export const Haze: React.FC<{ t: number; color?: string; opacity?: number; seed?: number; y?: number; h?: number; count?: number }> = ({ t, color = "255,170,100", opacity = 0.18, seed = 1, y = 0, h = 1920, count = 6 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
    {Array.from({ length: count }).map((_, i) => {
      const w = 700 + rand(seed + i * 5) * 700;
      const hh = w * (0.35 + rand(seed + i * 9) * 0.25);
      const cx = rand(seed + i * 3) * 1080 + noise2D(`hz${seed}`, i, t * 0.06) * 160 + t * (6 + rand(i) * 10);
      const cy = y + rand(seed + i * 7) * h + noise2D(`hzy${seed}`, i, t * 0.05) * 60;
      return (
        <div
          key={i}
          style={{ position: "absolute", left: cx - w / 2, top: cy - hh / 2, width: w, height: hh, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(${color},${opacity}) 0%, rgba(${color},0) 70%)` }}
        />
      );
    })}
  </AbsoluteFill>
);

/** Искры/угольки, поднимающиеся от огня (src — точка). Малая площадь, без мигания. */
export const Embers: React.FC<{ t: number; src: Pt; spread?: number; rise?: number; count?: number; seed?: number; color?: string; size?: number; opacity?: number }> = ({ t, src, spread = 300, rise = 900, count = 18, seed = 5, color = "#FFC070", size = 1, opacity = 1 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => {
      const life = 2.2 + rand(seed + i * 7) * 2;
      const tt = ((t + rand(seed + i) * life) % life) / life;
      const x = src.x + (rand(seed + i * 3) - 0.5) * spread + noise2D(`em${seed}`, i, t * 0.6) * 70 * tt + tt * 60;
      const y = src.y - tt * rise;
      const r = (1.5 + rand(seed + i * 11) * 2.5) * size;
      const a = Math.sin(Math.PI * Math.min(1, tt * 1.4)) * opacity;
      return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: color, opacity: a, boxShadow: `0 0 ${6 * size}px ${color}` }} />;
    })}
  </>
);

/** Слой с параллаксом. */
export const Layer: React.FC<{ dx?: number; dy?: number; s?: number; origin?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ dx = 0, dy = 0, s = 1, origin = "50% 50%", children, style }) => (
  <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: origin, ...style }}>{children}</AbsoluteFill>
);

/** Плёночная цветокоррекция: тонировка (soft-light) + затемнение (multiply). */
export const Tint: React.FC<{ color: string; mode?: React.CSSProperties["mixBlendMode"]; opacity: number; bg?: string }> = ({ color, mode = "soft-light", opacity, bg }) => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: mode, background: bg ?? color, opacity }} />
);
