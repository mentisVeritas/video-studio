// Общий кит фильма «Пещера»: огонь/свеча, каменная стена со светом, фигуры-марионетки (силуэты),
// фигуры со спины, тень на стене, титры. Всё детерминировано (noise/rand), без CSS-анимаций.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../src/engine/anim";

export const SERIF = "Cormorant Garamond";
export const SANS = "Manrope";

/** Палитры миров. */
export const PAL = {
  cave: { bg: "#050302", rock: "#3a2a1e", rockDark: "#120c08", fire: "#FF8A2A", fireHot: "#FFD27A", core: "#FFF6DA", glow: "#FF7A1A", shadow: "#0a0604" },
  sun: { skyTop: "#2F8FE8", skyBottom: "#BFE6FF", sun: "#FFF8D6", sunGlow: "#FFE27A", grass: "#5DBB3A", grassDark: "#2E7D23", grassLight: "#9BE05A", tree: "#2D6B1F", water: "#4AA8E0" },
  modern: { screen: "#7FC8FF", screenGlow: "#3D8BFF", bg: "#03060C" },
} as const;

/** Медленное мерцание огня: 1 ± amp. Для крупных областей amp ≤ 0.05 (правило мигания), частота ~1 Гц. */
export const flicker = (frame: number, fps: number, seed = 1, amp = 0.04, speed = 1) =>
  1 + amp * (0.65 * noise2D(`fl${seed}`, (frame / fps) * 1.1 * speed, 0) + 0.35 * noise2D(`fl2${seed}`, (frame / fps) * 2.3 * speed, 3));

// ───────────────────────────── ОГОНЬ ─────────────────────────────

/** Язык пламени (SVG). x,y — основание пламени (px кадра), h — высота. Форма колышется, яркость почти постоянна. */
export const Flame: React.FC<{ x: number; y: number; h: number; seed?: number; speed?: number; glow?: number }> = ({ x, y, h, seed = 1, speed = 1, glow = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame / fps) * speed;
  const sway = noise2D(`fs${seed}`, t * 1.6, 0) * h * 0.16;
  const stretch = 1 + noise2D(`fh${seed}`, t * 2.1, 1) * 0.08;
  const w = h * 0.36;
  const layer = (k: number, color: string, blur: number, dx = 0) => {
    const hh = h * k * stretch;
    const ww = w * k;
    const tip = sway * k + dx;
    const d = `M ${-ww} 0 C ${-ww} ${-hh * 0.35} ${-ww * 0.45 + tip * 0.3} ${-hh * 0.62} ${tip} ${-hh} C ${ww * 0.45 + tip * 0.3} ${-hh * 0.62} ${ww} ${-hh * 0.35} ${ww} 0 C ${ww} ${hh * 0.22} ${-ww} ${hh * 0.22} ${-ww} 0 Z`;
    return <path d={d} fill={color} style={{ filter: blur ? `blur(${blur}px)` : undefined }} />;
  };
  const pad = h * 1.6;
  return (
    <svg style={{ position: "absolute", left: x - pad, top: y - pad * 1.4, overflow: "visible" }} width={pad * 2} height={pad * 1.8} viewBox={`${-pad} ${-pad * 1.4} ${pad * 2} ${pad * 1.8}`}>
      <circle cx={0} cy={-h * 0.35} r={h * 1.1} fill={PAL.cave.glow} opacity={0.22 * glow} style={{ filter: `blur(${h * 0.5}px)` }} />
      {layer(1, PAL.cave.fire, h * 0.04)}
      {layer(0.72, PAL.cave.fireHot, h * 0.03, noise2D(`fd${seed}`, t * 2, 2) * h * 0.04)}
      {layer(0.42, PAL.cave.core, h * 0.025)}
    </svg>
  );
};

/** Свеча: восковой цилиндр + фитиль + пламя. x,y — низ свечи, s — масштаб (1 ≈ 220 px высоты свечи). */
export const Candle: React.FC<{ x: number; y: number; s?: number; seed?: number }> = ({ x, y, s = 1, seed = 3 }) => {
  const W = 70 * s;
  const H = 220 * s;
  return (
    <>
      <div style={{ position: "absolute", left: x - W / 2, top: y - H, width: W, height: H, borderRadius: `${W * 0.12}px ${W * 0.12}px ${W * 0.08}px ${W * 0.08}px`, background: "linear-gradient(90deg,#6b5236 0%,#e9d3a8 38%,#fff1cf 52%,#c9a978 75%,#4d3a26 100%)", boxShadow: `0 0 ${40 * s}px rgba(255,170,80,0.25)` }} />
      <div style={{ position: "absolute", left: x - W / 2, top: y - H - 4 * s, width: W, height: 14 * s, borderRadius: "50%", background: "radial-gradient(ellipse at 50% 40%,#fff4d8 0%,#d9b984 70%)" }} />
      <div style={{ position: "absolute", left: x - 2 * s, top: y - H - 20 * s, width: 4 * s, height: 18 * s, background: "#1a0f08", borderRadius: 2 * s }} />
      <Flame x={x} y={y - H - 16 * s} h={70 * s} seed={seed} />
    </>
  );
};

/** Костёр: поленья + несколько языков пламени + искры. x,y — центр основания, s — масштаб (1 ≈ 300 px ширины). */
export const Campfire: React.FC<{ x: number; y: number; s?: number; seed?: number; sparks?: boolean }> = ({ x, y, s = 1, seed = 7, sparks = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flames = [
    { dx: -70, h: 150, sd: 1 },
    { dx: 60, h: 170, sd: 2 },
    { dx: -20, h: 260, sd: 3 },
    { dx: 25, h: 220, sd: 4 },
    { dx: -110, h: 90, sd: 5 },
    { dx: 105, h: 100, sd: 6 },
  ];
  return (
    <>
      <div style={{ position: "absolute", left: x - 260 * s, top: y - 200 * s, width: 520 * s, height: 320 * s, borderRadius: "50%", background: `radial-gradient(ellipse, ${PAL.cave.glow}66 0%, ${PAL.cave.glow}00 70%)`, filter: `blur(${20 * s}px)` }} />
      {/* поленья */}
      {[-25, 25, 0].map((a, i) => (
        <div key={i} style={{ position: "absolute", left: x - 150 * s, top: y - 22 * s - i * 6 * s, width: 300 * s, height: 34 * s, borderRadius: 17 * s, background: "linear-gradient(180deg,#5a3a22 0%,#2a180c 60%,#120904 100%)", transform: `rotate(${a}deg)`, boxShadow: `inset 0 ${6 * s}px ${10 * s}px rgba(255,140,50,0.45)` }} />
      ))}
      <div style={{ position: "absolute", left: x - 120 * s, top: y - 30 * s, width: 240 * s, height: 40 * s, borderRadius: "50%", background: "radial-gradient(ellipse,#FFB347 0%,#E8562088 50%,#00000000 75%)" }} />
      {flames.map((f) => (
        <Flame key={f.sd} x={x + f.dx * s} y={y - 14 * s} h={f.h * s} seed={seed * 10 + f.sd} glow={0.6} />
      ))}
      {sparks &&
        Array.from({ length: 14 }).map((_, i) => {
          const life = 1.6 + rand(seed + i * 7) * 1.4;
          const tt = ((frame / fps + rand(seed + i) * life) % life) / life;
          const sx = x + (rand(seed + i * 3) - 0.5) * 160 * s + noise2D(`sp${i}`, frame / fps, 0) * 40 * s;
          const sy = y - 60 * s - tt * 520 * s;
          const r = (2 + rand(i + 9) * 3) * s;
          return <div key={i} style={{ position: "absolute", left: sx - r, top: sy - r, width: r * 2, height: r * 2, borderRadius: "50%", background: PAL.cave.fireHot, opacity: (1 - tt) * 0.9, boxShadow: `0 0 ${6 * s}px ${PAL.cave.fire}` }} />;
        })}
    </>
  );
};

// ───────────────────────────── КАМЕНЬ И СВЕТ ─────────────────────────────

/** Каменная стена/свод пещеры с объёмным освещением от точечного источника (feDiffuseLighting).
 *  light: позиция источника в px кадра, z — высота над стеной (меньше = резче рельеф), color, intensity 0..1.
 *  falloff: радиус освещённого пятна в px. Сам источник не рисует — добавь Flame/Campfire сверху. */
export const RockWall: React.FC<{
  id: string;
  light: { x: number; y: number; z?: number; color?: string; intensity?: number; falloff?: number };
  seed?: number;
  scale?: number;
  base?: string;
  style?: React.CSSProperties;
}> = ({ id, light, seed = 4, scale = 1, base = PAL.cave.rock, style }) => {
  const { width, height } = useVideoConfig();
  const { x, y, z = 260, color = "#FFB060", intensity = 1, falloff = 900 } = light;
  return (
    <AbsoluteFill style={{ background: PAL.cave.bg, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id={`rock-${id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={`${0.0045 / scale} ${0.007 / scale}`} numOctaves={5} seed={seed} result="n" />
            <feDiffuseLighting in="n" surfaceScale={9} diffuseConstant={1.15 * intensity} lightingColor={color} result="lit">
              <fePointLight x={x} y={y} z={z} />
            </feDiffuseLighting>
            <feFlood floodColor={base} result="b" />
            <feBlend in="lit" in2="b" mode="multiply" />
          </filter>
          <radialGradient id={`fall-${id}`} cx={x} cy={y} r={falloff} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#000" stopOpacity={0} />
            <stop offset="0.55" stopColor="#000" stopOpacity={0.45} />
            <stop offset="1" stopColor="#000" stopOpacity={0.96} />
          </radialGradient>
        </defs>
        <rect width={width} height={height} filter={`url(#rock-${id})`} />
        <rect width={width} height={height} fill={`url(#fall-${id})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Тёплое световое пятно (screen) — отсвет огня на сцене. Яркость колышется медленно и слабо. */
export const LightPool: React.FC<{ x: number; y: number; r: number; color?: string; opacity?: number; seed?: number; amp?: number }> = ({ x, y, r, color = PAL.cave.glow, opacity = 0.5, seed = 1, amp = 0.04 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = flicker(frame, fps, seed, amp);
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, ${color} 0%, ${color}00 68%)`, opacity: opacity * f, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

/** Пыль в луче света: медленно плывущие частицы. */
export const Dust: React.FC<{ count?: number; color?: string; seed?: number; area?: { x: number; y: number; w: number; h: number }; opacity?: number }> = ({ count = 40, color = "#FFE2B0", seed = 2, area, opacity = 0.6 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const A = area ?? { x: 0, y: 0, w: width, h: height };
  const t = frame / fps;
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const px = A.x + rand(seed + i * 3) * A.w + noise2D(`dx${seed}`, i, t * 0.15) * 60;
        const py = A.y + ((rand(seed + i * 5) * A.h - t * (8 + rand(i) * 14)) % A.h + A.h) % A.h + noise2D(`dy${seed}`, i, t * 0.15) * 40;
        const r = 1.5 + rand(seed + i * 11) * 3.5;
        return <div key={i} style={{ position: "absolute", left: px, top: py, width: r * 2, height: r * 2, borderRadius: "50%", background: color, opacity: opacity * (0.3 + rand(i * 7 + seed) * 0.7), filter: r > 3.5 ? "blur(1.5px)" : undefined }} />;
      })}
    </>
  );
};

export const Vignette: React.FC<{ strength?: number; color?: string }> = ({ strength = 0.75, color = "0,0,0" }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 80% 65% at 50% 48%, rgba(${color},0) 45%, rgba(${color},${strength}) 100%)` }} />
);

// ───────────────────────────── ФИГУРЫ ─────────────────────────────

/** Поза марионетки. Углы в градусах. Руки/ноги: 0 = висит вниз, + = вперёд (в сторону взгляда).
 *  torso: наклон корпуса вперёд (+) / назад (−). head: наклон головы (+ вниз-вперёд, − вверх).
 *  arm: [плечо, локоть] (локоть + сгиб вперёд), leg: [бедро, колено] (колено − сгиб назад). */
export interface Pose {
  torso?: number;
  head?: number;
  armNear?: [number, number];
  armFar?: [number, number];
  legNear?: [number, number];
  legFar?: [number, number];
}
export const POSES = {
  stand: { torso: 0, head: 0, armNear: [6, 8], armFar: [-6, 10], legNear: [3, -2], legFar: [-3, -2] },
  sit: { torso: 4, head: 6, armNear: [30, 50], armFar: [24, 56], legNear: [88, -92], legFar: [84, -88] },
  walk1: { torso: 4, head: 0, armNear: [-28, 20], armFar: [28, 25], legNear: [28, -12], legFar: [-22, -30] },
  walk2: { torso: 4, head: 0, armNear: [28, 25], armFar: [-28, 20], legNear: [-22, -30], legFar: [28, -12] },
  shield: { torso: -6, head: -6, armNear: [150, 70], armFar: [10, 20], legNear: [6, -4], legFar: [-10, -4] },
  reach: { torso: 6, head: -4, armNear: [100, 10], armFar: [70, 20], legNear: [10, -4], legFar: [-12, -6] },
  carry: { torso: 2, head: 0, armNear: [170, 10], armFar: [165, 15], legNear: [20, -10], legFar: [-18, -20] },
  arms_up: { torso: -4, head: -14, armNear: [155, 10], armFar: [150, 12], legNear: [6, -2], legFar: [-6, -2] },
  point: { torso: 2, head: 0, armNear: [95, 0], armFar: [8, 14], legNear: [6, -2], legFar: [-6, -2] },
} satisfies Record<string, Pose>;

/** Плавное смешение двух поз (t 0..1). */
export const blendPose = (a: Pose, b: Pose, t: number): Pose => {
  const L = (p?: number, q?: number) => (p ?? 0) + ((q ?? 0) - (p ?? 0)) * t;
  const L2 = (p?: [number, number], q?: [number, number]): [number, number] => [L(p?.[0], q?.[0]), L(p?.[1], q?.[1])];
  return { torso: L(a.torso, b.torso), head: L(a.head, b.head), armNear: L2(a.armNear, b.armNear), armFar: L2(a.armFar, b.armFar), legNear: L2(a.legNear, b.legNear), legFar: L2(a.legFar, b.legFar) };
};

const D2R = Math.PI / 180;
/** Скелет фигуры в собственных единицах (рост ≈ 170, начало координат — ступни при стойке, y вниз). */
export const skeleton = (pose: Pose) => {
  const p = { ...POSES.stand, ...pose } as Required<Pose>;
  const hipH = 84;
  const pelvis = { x: 0, y: -hipH };
  const tA = p.torso * D2R;
  const neck = { x: pelvis.x + Math.sin(tA) * 56, y: pelvis.y - Math.cos(tA) * 56 };
  const shoulder = { x: pelvis.x + Math.sin(tA) * 50, y: pelvis.y - Math.cos(tA) * 50 };
  const hA = (p.torso + p.head) * D2R;
  const head = { x: neck.x + Math.sin(hA) * 15, y: neck.y - Math.cos(hA) * 15 };
  const limb = (o: { x: number; y: number }, [a1, a2]: [number, number], l1: number, l2: number) => {
    const A1 = a1 * D2R;
    const A2 = (a1 + a2) * D2R;
    const j = { x: o.x + Math.sin(A1) * l1, y: o.y + Math.cos(A1) * l1 };
    const e = { x: j.x + Math.sin(A2) * l2, y: j.y + Math.cos(A2) * l2 };
    return [o, j, e] as const;
  };
  return {
    pelvis,
    neck,
    head,
    armNear: limb(shoulder, p.armNear, 31, 29),
    armFar: limb(shoulder, p.armFar, 31, 29),
    legNear: limb(pelvis, p.legNear, 43, 43),
    legFar: limb(pelvis, p.legFar, 43, 43),
  };
};

/** Силуэт человека сбоку (марионетка). x,y — точка стоп в px кадра, h — рост в px, facing 1 = вправо.
 *  color — заливка (обычно почти чёрный), rim — цвет контрового света, rimDir — сторона света (−1 слева, 1 справа). */
export const Figure: React.FC<{
  x: number;
  y: number;
  h: number;
  pose: Pose;
  facing?: 1 | -1;
  color?: string;
  rim?: string;
  rimDir?: -1 | 1;
  rimWidth?: number;
  blur?: number;
  opacity?: number;
  robe?: boolean;
}> = ({ x, y, h, pose, facing = 1, color = "#0b0705", rim, rimDir = 1, rimWidth = 3, blur = 0, opacity = 1, robe = true }) => {
  const s = skeleton(pose);
  const k = h / 170;
  const P = (pt: { x: number; y: number }) => `${pt.x} ${pt.y}`;
  const line = (pts: readonly { x: number; y: number }[], w: number) => <polyline points={pts.map(P).join(",")} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
  // хитон/туника: трапеция от плеч до колен
  const robePath = (() => {
    const kneeN = s.legNear[1];
    const kneeF = s.legFar[1];
    const sh = { x: (s.neck.x + s.pelvis.x * 0.1) / 1.1, y: s.neck.y + 6 };
    const left = Math.min(kneeN.x, kneeF.x, s.pelvis.x) - 12;
    const right = Math.max(kneeN.x, kneeF.x, s.pelvis.x) + 12;
    const bottom = Math.max(kneeN.y, kneeF.y) - 4;
    return `M ${sh.x - 13} ${sh.y} L ${sh.x + 13} ${sh.y} L ${right} ${bottom} Q ${(left + right) / 2} ${bottom + 6} ${left} ${bottom} Z`;
  })();
  const rimFilter = rim ? `drop-shadow(${rimDir * facing * rimWidth * k}px ${-rimWidth * 0.4 * k}px ${rimWidth * 0.6 * k}px ${rim})` : "";
  const vb = 130;
  return (
    <svg
      style={{ position: "absolute", left: x - vb * k, top: y - (vb + 80) * k, width: vb * 2 * k, height: (vb + 100) * k, overflow: "visible", opacity, filter: `${rimFilter} ${blur ? `blur(${blur}px)` : ""}`.trim() || undefined }}
      viewBox={`${-vb} ${-(vb + 80)} ${vb * 2} ${vb + 100}`}
    >
      <g transform={`scale(${facing},1)`}>
        {line(s.legFar, 14)}
        {line(s.armFar, 10.5)}
        {line([s.pelvis, s.neck], 27)}
        {robe && <path d={robePath} fill={color} />}
        {line(s.legNear, 14.5)}
        <circle cx={s.head.x} cy={s.head.y - 2} r={12.5} fill={color} />
        {line(s.armNear, 11)}
      </g>
    </svg>
  );
};

/** Человек со спины, сидит (узник): голова + плечи + спина. x,y — низ спины, h — высота силуэта.
 *  turn −1..1 — поворот головы (профиль), rim — контровой свет по контуру сверху. */
export const BackFigure: React.FC<{ x: number; y: number; h: number; color?: string; rim?: string; turn?: number; headTilt?: number; blur?: number }> = ({ x, y, h, color = "#080503", rim, turn = 0, headTilt = 0, blur = 0 }) => {
  const k = h / 100;
  return (
    <svg style={{ position: "absolute", left: x - 60 * k, top: y - 105 * k, width: 120 * k, height: 110 * k, overflow: "visible", filter: `${rim ? `drop-shadow(0 ${-2.5 * k}px ${1.5 * k}px ${rim})` : ""} ${blur ? `blur(${blur}px)` : ""}`.trim() || undefined }} viewBox="-60 -105 120 110">
      <path d="M -52 5 C -52 -30 -44 -50 -24 -56 L 24 -56 C 44 -50 52 -30 52 5 Z" fill={color} />
      <rect x={-9} y={-70} width={18} height={18} rx={6} fill={color} />
      <g transform={`translate(${turn * 6} ${-84}) rotate(${headTilt})`}>
        <ellipse cx={0} cy={0} rx={17} ry={20} fill={color} />
        {Math.abs(turn) > 0.05 && <ellipse cx={turn * 15} cy={4} rx={5 * Math.abs(turn)} ry={6} fill={color} />}
      </g>
    </svg>
  );
};

/** Тень фигуры на стене: та же марионетка, тёмная, мягкая, увеличенная. Рисуй ПОД светом (до LightPool). */
export const WallShadow: React.FC<{ x: number; y: number; h: number; pose: Pose; facing?: 1 | -1; softness?: number; opacity?: number; skewX?: number }> = ({ x, y, h, pose, facing = 1, softness = 6, opacity = 0.85, skewX = 0 }) => (
  <div style={{ position: "absolute", inset: 0, transform: skewX ? `skewX(${skewX}deg)` : undefined, transformOrigin: `${x}px ${y}px`, mixBlendMode: "multiply" }}>
    <Figure x={x} y={y} h={h} pose={pose} facing={facing} color="#000" blur={softness} opacity={opacity} />
  </div>
);

/** Произвольный силуэт-предмет для теней (кувшин, лошадь, дерево, птица) — SVG path в боксе 100×100. */
export const PROPS: Record<string, string> = {
  amphora: "M42 8 h16 v8 c0 4 -4 6 -4 10 c14 8 22 22 22 38 c0 16 -10 28 -20 34 h-12 c-10 -6 -20 -18 -20 -34 c0 -16 8 -30 22 -38 c0 -4 -4 -6 -4 -10 z M30 30 c-10 -4 -14 6 -6 14 M70 30 c10 -4 14 6 6 14",
  horse: "M18 52 c2 -14 14 -20 30 -20 h18 c4 -10 10 -18 20 -22 l4 4 c-2 4 -2 8 0 12 l-6 6 c2 8 0 14 -6 18 v30 h-6 v-26 h-28 v26 h-6 v-26 c-6 0 -10 4 -12 10 l-6 -2 c2 -6 2 -10 -2 -10 z",
  tree: "M47 98 v-30 c-14 2 -30 -6 -30 -22 c0 -10 8 -16 14 -18 c0 -12 10 -22 20 -22 c12 0 20 10 20 20 c8 2 14 10 14 20 c0 16 -16 24 -30 22 v30 z",
  bird: "M10 50 c10 -6 22 -6 32 2 c4 -14 14 -22 28 -24 c-6 6 -8 12 -8 18 c8 0 16 2 24 8 c-12 0 -22 2 -30 8 c-10 8 -26 8 -36 0 c-4 -4 -6 -8 -10 -12 z",
  sword: "M48 4 h4 v62 h14 v6 h-14 v10 c2 2 2 8 -2 10 c-4 -2 -4 -8 -2 -10 v-10 h-14 v-6 h14 z",
};
export const PropShape: React.FC<{ name: keyof typeof PROPS | string; x: number; y: number; size: number; color?: string; blur?: number; opacity?: number; rotate?: number; flip?: boolean }> = ({ name, x, y, size, color = "#000", blur = 0, opacity = 1, rotate = 0, flip = false }) => (
  <svg style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, overflow: "visible", opacity, filter: blur ? `blur(${blur}px)` : undefined, transform: `rotate(${rotate}deg) scaleX(${flip ? -1 : 1})` }} viewBox="0 0 100 100">
    <path d={PROPS[name] ?? PROPS.amphora} fill={color} fillRule="evenodd" />
  </svg>
);

// ───────────────────────────── ТИТРЫ ─────────────────────────────

/** Титр фильма: антиква, крупно, мягкая тень. p 0..1 — проявление (из размытия + подъём). top — px от верха (≥ 240 в 9:16). */
export const Title: React.FC<{ text: string; p: number; top?: number; size?: number; color?: string; kicker?: string; kp?: number; dark?: boolean }> = ({ text, p, top = 260, size = 104, color, kicker, kp, dark = false }) => {
  const c = Math.max(0, Math.min(1, p));
  const kc = Math.max(0, Math.min(1, kp ?? p));
  const fg = color ?? (dark ? "#16210f" : "#FFF4E2");
  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none" }}>
      <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center" }}>
        {kicker && (
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, letterSpacing: `${0.22 + (1 - kc) * 0.2}em`, textTransform: "uppercase", color: dark ? "#2b3a1e" : "#E8C9A0", opacity: kc * 0.9, marginBottom: 22, textShadow: dark ? undefined : "0 2px 12px rgba(0,0,0,0.8)" }}>{kicker}</div>
        )}
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: size, lineHeight: 1.05, color: fg, opacity: c, filter: `blur(${(1 - c) * 10}px)`, transform: `translateY(${(1 - c) * 26}px)`, textShadow: dark ? "0 2px 18px rgba(255,255,255,0.5)" : "0 4px 26px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)" }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};
