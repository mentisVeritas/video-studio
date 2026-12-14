// Помощники «современной пещеры» (кадры modern, question): тёмная комната, холодный свет экранов,
// зрители со спины с телефонами, провода зарядок вместо цепей, лента «теней» на стене.
// Без мигания: яркость крупных областей постоянна, картинки меняются кроссфейдом ≥ 0.5 c на малой площади.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../../src/engine/anim";
import { blendPose, Figure, POSES, PropShape, type Pose } from "../World";

export const COLD = {
  room: "#03060C",
  wall: "#0A1626",
  wallLit: "#16304F",
  screen: "#3F8FE6",
  screenHi: "#8FD0FF",
  glow: "#3D8BFF",
  rim: "#A8DAFF",
  phone: "#D8EEFF",
  cable: "#0E1622",
  cableHi: "#4D7FB0",
  body: "#05080E",
} as const;

export const HEART = "M50 88 C 20 66 6 50 6 32 C 6 18 17 8 30 8 C 39 8 46 13 50 20 C 54 13 61 8 70 8 C 83 8 94 18 94 32 C 94 50 80 66 50 88 Z";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Штукатурка комнаты: тихая фактура (feTurbulence без освещения, дёшево) + пятно холодного света. */
export const PlasterWall: React.FC<{ id: string; lit: { x: number; y: number; r: number; opacity?: number }; base?: string }> = ({ id, lit, base = COLD.wall }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: base }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id={`plaster-${id}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves={4} seed={11} />
            <feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.55  0 0 0 0 0.85  0 0 0 0.22 0" />
          </filter>
          <radialGradient id={`plit-${id}`} cx={lit.x} cy={lit.y} r={lit.r} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={COLD.wallLit} stopOpacity={lit.opacity ?? 1} />
            <stop offset="0.6" stopColor={COLD.wallLit} stopOpacity={(lit.opacity ?? 1) * 0.35} />
            <stop offset="1" stopColor={COLD.wallLit} stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect width={width} height={height} fill={`url(#plit-${id})`} />
        <rect width={width} height={height} filter={`url(#plaster-${id})`} style={{ mixBlendMode: "overlay" }} />
      </svg>
    </AbsoluteFill>
  );
};

/** Мягкое световое пятно (screen-смешение), постоянной яркости. */
export const Glow: React.FC<{ x: number; y: number; rx: number; ry?: number; color?: string; opacity?: number }> = ({ x, y, rx, ry, color = COLD.glow, opacity = 0.5 }) => (
  <div style={{ position: "absolute", left: x - rx, top: y - (ry ?? rx), width: rx * 2, height: (ry ?? rx) * 2, borderRadius: "50%", background: `radial-gradient(ellipse, ${color} 0%, ${color}00 70%)`, opacity, mixBlendMode: "screen", pointerEvents: "none" }} />
);

const DANCE: Pose[] = [POSES.arms_up, POSES.walk1, POSES.reach, POSES.walk2, POSES.point, POSES.stand];

/** Карточка ленты: тёмный силуэт-«тень» (танцующая марионетка или предмет) на светлом холодном фоне. */
const FeedCard: React.FC<{ k: number; w: number; h: number; t: number }> = ({ k, w, h, t }) => {
  const kind = Math.floor(rand(k * 7.3 + 1) * 5);
  const sil = "#06101E";
  let content: React.ReactNode;
  if (kind <= 1) {
    // марионетка, медленно меняет позу (полный цикл ≥ 2.4 c)
    const ph = t / 2.4 + rand(k + 3) * 6;
    const i = Math.floor(ph);
    const a = DANCE[(i + k) % DANCE.length];
    const b = DANCE[(i + k + 1) % DANCE.length];
    const tt = interpolate(ph - i, [0.3, 1], [0, 1], { ...clamp });
    content = <Figure x={w / 2} y={h - 38} h={h * 0.68} pose={blendPose(a, b, tt * tt * (3 - 2 * tt))} facing={k % 2 ? 1 : -1} color={sil} />;
  } else if (kind === 2) {
    content = null; // сердце рисуется ниже
  } else {
    const name = ["horse", "amphora", "tree", "bird"][k % 4];
    content = <PropShape name={name} x={w / 2} y={h * 0.45} size={w * 0.62} color={sil} flip={k % 2 === 0} />;
  }
  return (
    <div style={{ position: "relative", width: w, height: h, borderRadius: 22, overflow: "hidden", background: `linear-gradient(170deg, ${COLD.screenHi} 0%, #5CA6EE 100%)`, opacity: 0.9 }}>
      {kind === 2 ? (
        <svg viewBox="0 0 100 100" style={{ position: "absolute", left: w * 0.25, top: h * 0.45 - w * 0.25, width: w * 0.5, height: w * 0.5 }}>
          <path d={HEART} fill={sil} />
        </svg>
      ) : (
        content
      )}
      {/* подпись поста: тёмные полоски */}
      <div style={{ position: "absolute", left: 18, bottom: 14, width: w * 0.55, height: 10, borderRadius: 5, background: sil, opacity: 0.35 }} />
      <div style={{ position: "absolute", right: 18, bottom: 10, width: 18, height: 18 }}>
        <svg viewBox="0 0 100 100" width={18} height={18}>
          <path d={HEART} fill={sil} opacity={0.45} />
        </svg>
      </div>
    </div>
  );
};

/** Огромный экран на стене: лента теней медленно ползёт вверх (≈ 36 px/c), сердечки всплывают сбоку.
 *  Общая яркость экрана постоянна; меняются только позы и положение карточек. */
export const FeedScreen: React.FC<{ x: number; y: number; w: number; h: number; t: number }> = ({ x, y, w, h, t }) => {
  const cols = 3;
  const pad = 26;
  const gap = 24;
  const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
  const ch = cw * 1.25;
  const step = ch + gap;
  const scroll = t * 36;
  const cards: React.ReactNode[] = [];
  for (let c = 0; c < cols; c++) {
    const off = c === 1 ? step * 0.5 : c === 2 ? step * 0.2 : 0;
    const first = Math.floor((scroll - off) / step) - 1;
    for (let r = first; r < first + Math.ceil(h / step) + 3; r++) {
      const cy = pad + r * step + off - scroll;
      if (cy > h || cy + ch < 0) continue;
      const k = r * 3 + c + 40;
      cards.push(
        <div key={`${c}-${r}`} style={{ position: "absolute", left: pad + c * (cw + gap), top: cy }}>
          <FeedCard k={k} w={cw} h={ch} t={t} />
        </div>,
      );
    }
  }
  // всплывающие сердечки (малая площадь), жизнь 2.6 c
  const hearts = Array.from({ length: 6 }).map((_, i) => {
    const life = 2.6;
    const u = ((t + i * 0.47 + rand(i * 5) * 0.3) % life) / life;
    const hx = w - 70 + noise2D(`hx${i}`, i, t * 0.4) * 22;
    const hy = h - 40 - u * h * 0.55;
    const op = interpolate(u, [0, 0.15, 0.7, 1], [0, 0.85, 0.85, 0]);
    const s = 34 + rand(i * 3 + 1) * 18;
    return (
      <svg key={i} viewBox="0 0 100 100" style={{ position: "absolute", left: hx - s / 2, top: hy - s / 2, width: s, height: s, opacity: op }}>
        <path d={HEART} fill="#FFE3EE" />
      </svg>
    );
  });
  return (
    <>
      {/* ореол экрана */}
      <Glow x={x + w / 2} y={y + h / 2} rx={w * 0.95} ry={h * 1.1} opacity={0.55} />
      <div style={{ position: "absolute", left: x - 16, top: y - 16, width: w + 32, height: h + 32, borderRadius: 14, background: "#04070C", boxShadow: `0 0 60px ${COLD.glow}88` }} />
      <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", background: `linear-gradient(180deg, #2E74C8 0%, ${COLD.screen} 55%, #2A64B4 100%)` }}>
        {cards}
        {hearts}
        {/* блик стекла и мягкая неравномерность подсветки */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 38%, rgba(0,0,0,0) 70%, rgba(0,10,30,0.25) 100%)" }} />
      </div>
    </>
  );
};

/** Человек со спины (свой силуэт; hair 0.66 — гладкая голова … 0.84 — кудри): покатые плечи, шея, уши, неровные волосы). Те же координаты, что у BackFigure:
 *  x,y — низ силуэта, h — высота (голова в y − 84·h/100). turn −1..1 — поворот головы (виден нос), headTilt — наклон. */
const HAIR = [[-110, -95, 42], [-70, -138, 46], [-20, -158, 48], [35, -152, 46], [85, -125, 44], [118, -80, 36], [-125, -40, 30], [128, -30, 28]] as const;
export const Viewer: React.FC<{ x: number; y: number; h: number; color?: string; rim?: string; turn?: number; headTilt?: number; blur?: number; hair?: number }> = ({ x, y, h, color = COLD.body, rim, turn = 0, headTilt = 0, blur = 0, hair = 0.84 }) => {
  const k = h / 100;
  const filter = `${rim ? `drop-shadow(0 ${-2.2 * k}px ${1.4 * k}px ${rim})` : ""} ${blur ? `blur(${blur}px)` : ""}`.trim() || undefined;
  return (
    <svg style={{ position: "absolute", left: x - 64 * k, top: y - 110 * k, width: 128 * k, height: 114 * k, overflow: "visible", filter }} viewBox="-64 -110 128 114">
      <path d="M -7.3 -70.5 C -7.6 -63.2 -10.4 -58.7 -22.4 -54.2 C -37.1 -49.8 -48 -43.4 -52.7 -31.4 L -57.9 4 L 57.9 4 L 53.2 -31.4 C 49.6 -42 40.2 -49.3 23.1 -54.2 C 11.3 -58.2 8.2 -63.2 7.8 -70.5 Z" fill={color} />
      <g transform={`rotate(${headTilt} 0 -70)`}>
        <ellipse cx={-15} cy={-81.6} rx={2.8} ry={5.4} fill={color} />
        <ellipse cx={15} cy={-81.6} rx={2.8} ry={5.4} fill={color} />
        <ellipse cx={0} cy={-84} rx={15.5} ry={18.6} fill={color} />
        {HAIR.map(([dx, dy, r], i) => (
          <circle key={i} cx={(dx * hair) / 8.5} cy={-84 + (dy * hair) / 8.5} r={r / 8.5} fill={color} />
        ))}
        {Math.abs(turn) > 0.05 && <ellipse cx={turn * 15.5} cy={-80} rx={4.5 * Math.abs(turn)} ry={5} fill={color} />}
      </g>
    </svg>
  );
};

/** Зритель со спины с телефоном: ореол экрана телефона вокруг головы/плеч, уголок телефона сбоку, контровой свет.
 *  side — в какой руке телефон (−1 слева, 1 справа). */
export const PhoneViewer: React.FC<{ x: number; y: number; h: number; side?: -1 | 1; seed?: number; turn?: number; blur?: number; showPhone?: boolean; rim?: string }> = ({
  x,
  y,
  h,
  side = 1,
  seed = 1,
  turn = 0,
  blur = 0,
  showPhone = true,
  rim = COLD.rim,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = h / 100;
  const t = frame / fps;
  // голова опущена к телефону, едва заметно покачивается (шум, медленно)
  const tilt = side * 4 + noise2D(`pv${seed}`, t * 0.25, 0) * 3;
  const px = x + side * 46 * k;
  const py = y - 34 * k;
  return (
    <>
      <Glow x={x + side * 14 * k} y={y - 62 * k} rx={78 * k} ry={70 * k} color="#5AA8FF" opacity={0.55} />
      <Viewer x={x} y={y} h={h * (0.95 + 0.1 * rand(seed * 3.1))} color={COLD.body} rim={rim} turn={turn} headTilt={tilt} blur={blur} hair={[0.84, 0.7, 0.78, 0.66][seed % 4]} />
      {showPhone && (
        <>
          <Glow x={px} y={py} rx={30 * k} color="#9AD2FF" opacity={0.7} />
          <div
            style={{
              position: "absolute",
              left: px - 7 * k,
              top: py - 11 * k,
              width: 14 * k,
              height: 22 * k,
              borderRadius: 2.4 * k,
              background: `linear-gradient(160deg, ${COLD.phone} 0%, #7FBFFF 100%)`,
              transform: `rotate(${side * 18}deg)`,
              boxShadow: `0 0 ${8 * k}px #8CCBFF`,
              filter: blur ? `blur(${blur * 0.6}px)` : undefined,
            }}
          />
          {/* рука, держащая телефон */}
          <div style={{ position: "absolute", left: px - side * 4 * k - 6 * k, top: py + 4 * k, width: 12 * k, height: 9 * k, borderRadius: 5 * k, background: COLD.body, transform: `rotate(${side * 18}deg)`, filter: blur ? `blur(${blur}px)` : undefined }} />
        </>
      )}
    </>
  );
};

/** Провод зарядки: от телефона провисает к точке на полу. Едва колышется. */
export const Cable: React.FC<{ x1: number; y1: number; x2: number; y2: number; sag?: number; w?: number; seed?: number }> = ({ x1, y1, x2, y2, sag = 120, w = 5, seed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sway = noise2D(`cb${seed}`, (frame / fps) * 0.3, 0) * 10;
  const mx = (x1 + x2) / 2 + sway;
  const my = Math.max(y1, y2) + sag;
  const d = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
  return (
    <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width="100%" height="100%">
      <path d={d} fill="none" stroke={COLD.cable} strokeWidth={w} strokeLinecap="round" />
      <path d={d} fill="none" stroke={COLD.cableHi} strokeWidth={w * 0.3} strokeLinecap="round" opacity={0.55} transform={`translate(0 ${-w * 0.3})`} />
    </svg>
  );
};

/** Сетевой фильтр на полу с огоньками (к нему сходятся провода, как цепи к кольцу в полу). */
export const PowerStrip: React.FC<{ x: number; y: number; w?: number }> = ({ x, y, w = 240 }) => (
  <>
    <div style={{ position: "absolute", left: x - w / 2, top: y - 20, width: w, height: 40, borderRadius: 12, background: "linear-gradient(180deg,#1A2636 0%,#070B12 100%)", boxShadow: "0 10px 30px rgba(0,0,0,0.7)" }} />
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} style={{ position: "absolute", left: x - w / 2 + 34 + i * ((w - 68) / 3) - 8, top: y - 8, width: 16, height: 16, borderRadius: 4, background: "#03050A" }} />
    ))}
    <div style={{ position: "absolute", left: x + w / 2 - 22, top: y - 14, width: 8, height: 8, borderRadius: 4, background: "#FF4D4D", boxShadow: "0 0 10px #FF4D4D" }} />
  </>
);
