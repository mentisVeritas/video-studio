// Кадр «cta» (56.55–59.68 с): тёмная пещера, в проёме — солнечный зелёный мир. Человек с телефоном стоит лицом к нам
// (синий отсвет экрана на лице), на «Обернись» (~56.8) опускает телефон и оборачивается к свету 8→34 (56.8→57.7 с).
// Свет из проёма плавно усиливается 10→60. Титр «Обернись» 6→28. Финал держится: пыль в луче, трава и облака снаружи.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE, tween } from "../../../../src/components/Motion";
import { Dust, RockWall, Title } from "../World";
import { DriftClouds, Flowers, Grass, Hill, OUT, Sky, Sun, Tree, type CloudItem } from "../outdoor/Nature";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const C = { x: 540, top: 530, bottom: 1330, half: 285 };

/** Неровный арочный проём пещеры. */
const archPath = (() => {
  const pts: string[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI; // слева направо по верху
    const j = 1 + 0.07 * noise2D("arch", Math.cos(a) * 2, Math.sin(a) * 2);
    const x = C.x + Math.cos(a) * C.half * j;
    const ry = (C.bottom - C.top) * 0.62;
    const yTop = C.top + ry;
    const y = yTop + Math.sin(a) * ry * j;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  // правая и левая стенки вниз до пола, с неровностью
  const rightWall = [0.25, 0.5, 0.75, 1].map((k) => `${(C.x + C.half * (1.0 + 0.05 * noise2D("aw", k * 3, 1)) + k * 25).toFixed(1)},${(C.top + (C.bottom - C.top) * (0.62 + 0.38 * k)).toFixed(1)}`);
  const leftWall = [1, 0.75, 0.5, 0.25].map((k) => `${(C.x - C.half * (1.0 + 0.05 * noise2D("aw", k * 3, 2)) - k * 25).toFixed(1)},${(C.top + (C.bottom - C.top) * (0.62 + 0.38 * k)).toFixed(1)}`);
  return `M ${pts.join(" L ")} L ${rightWall.join(" L ")} L ${leftWall.join(" L ")} Z`;
})();

const CLOUDS: CloudItem[] = [
  { x: 380, y: 660, w: 200, seed: 31 },
  { x: 720, y: 820, w: 150, seed: 32, opacity: 0.85 },
];

/** Вид наружу (в координатах кадра; обрезается проёмом). */
const Outside: React.FC = () => {
  const hillY = 1185;
  return (
    <>
      <Sky top={500} height={850} colors={["#4C9EEC", "#8CCBF7", "#E2F5FF"]} />
      <Sun x={650} y={700} r={46} seed={6} rayLen={600} />
      <DriftClouds items={CLOUDS} speed={8} />
      <Hill id="cta-far" y={1130} amp={40} seed={91} colors={OUT.far} bottom={1400} blur={1.5} />
      <Hill id="cta-mid" y={hillY} amp={30} seed={92} colors={OUT.hill} bottom={1400} rim="#EFFFB8" rimOpacity={0.35} />
      <Tree x={360} y={1262} h={300} seed={17} light={1} />
      <Tree x={780} y={1220} h={150} seed={18} light={1} />
      <Hill id="cta-near" y={1270} amp={14} seed={93} colors={[OUT.hillNear[0], OUT.hillNear[1]]} bottom={1400} rim="#EFFFB8" rimOpacity={0.4} />
      <Grass id="cta-g" y={1275} x0={220} x1={860} count={160} h={[16, 40]} depth={60} seed={94} width={3} />
      <Flowers y={1290} x0={240} x1={840} depth={40} count={14} seed={95} size={9} stem={[16, 32]} />
    </>
  );
};

/** Стоящий человек (силуэт анфас/со спины). turn 0 — лицом к нам, 1 — спиной (к свету). phone 0..1 — держит телефон. */
const Person: React.FC<{ x: number; y: number; h: number; turn: number; phone: number; glow: number; head: number }> = ({ x, y, h, turn, phone, glow, head }) => {
  const k = h / 170;
  const sw = 0.6 + 0.4 * Math.abs(Math.cos(turn * Math.PI));
  const prof = Math.sin(turn * Math.PI);
  const col = "#0b0705";
  const sh = { l: { x: -22 * sw, y: -138 }, r: { x: 22 * sw, y: -138 } };
  const hang = 1 - phone;
  const elbow = (s: number) => ({ x: s * (29 - 1 * hang) * sw, y: -103 - 2 * hang });
  const hand = (s: number) => ({ x: s * (4 + 26 * hang) * sw + prof * 3, y: -112 + 36 * hang });
  const arm = (s: number) => {
    const o = s < 0 ? sh.l : sh.r;
    const e = elbow(s);
    const hd = hand(s);
    return <polyline points={`${o.x},${o.y} ${e.x},${e.y} ${hd.x},${hd.y}`} fill="none" stroke={col} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />;
  };
  const hx = prof * 2;
  const hy = -160 + head;
  return (
    <svg
      style={{ position: "absolute", left: x - 80 * k, top: y - 190 * k, width: 160 * k, height: 200 * k, overflow: "visible", filter: `drop-shadow(0 0 ${2.5 * k}px rgba(255,218,160,0.95)) drop-shadow(0 0 ${12 * k}px rgba(255,205,140,0.45))` }}
      viewBox="-80 -190 160 200"
    >
      {/* ноги */}
      <path d={`M ${-17 * sw} -88 L ${-1.5 * sw} -88 L ${-3.5 * sw} -3 L ${-12 * sw} -3 Z`} fill={col} />
      <path d={`M ${17 * sw} -88 L ${1.5 * sw} -88 L ${3.5 * sw} -3 L ${12 * sw} -3 Z`} fill={col} />
      <ellipse cx={-8 * sw + prof * 4} cy={-2} rx={5.5 + prof * 3} ry={3} fill={col} />
      <ellipse cx={8 * sw + prof * 4} cy={-2} rx={5.5 + prof * 3} ry={3} fill={col} />
      {/* корпус: покатые плечи, талия, бёдра */}
      <path
        d={`M -5 -150 C ${-14 * sw} -149 ${-22 * sw} -147 ${-24 * sw} -140 C ${-26 * sw} -134 ${-24 * sw} -122 ${-20 * sw} -112 C ${-17 * sw} -102 ${-16 * sw} -96 ${-17.5 * sw} -86 L ${17.5 * sw} -86 C ${16 * sw} -96 ${17 * sw} -102 ${20 * sw} -112 C ${24 * sw} -122 ${26 * sw} -134 ${24 * sw} -140 C ${22 * sw} -147 ${14 * sw} -149 5 -150 Z`}
        fill={col}
      />
      {prof > 0.05 && <ellipse cx={prof * 9 * (turn < 0.5 ? 1 : -1)} cy={-122} rx={9 * prof} ry={15} fill={col} />}
      <rect x={-4.5} y={-158} width={9} height={14} rx={4} fill={col} />
      {arm(-1)}
      {arm(1)}
      <circle cx={hand(-1).x} cy={hand(-1).y} r={4} fill={col} />
      <circle cx={hand(1).x} cy={hand(1).y} r={4} fill={col} />
      <ellipse cx={hx} cy={hy} rx={10.5} ry={12.5} fill={col} />
      {prof > 0.08 && <path d={`M ${hx + 9.8 * prof} ${hy} L ${hx + 12.5 * prof} ${hy + 3.5} L ${hx + 9.5 * prof} ${hy + 5}`} fill={col} />}
      {/* отсвет экрана телефона на лице и руках (виден, пока он лицом к нам) */}
      {glow > 0.01 && (
        <g opacity={glow}>
          <ellipse cx={hx} cy={hy + 5} rx={7} ry={6} fill="url(#cta-face)" />
          <rect x={hand(-1).x - 1} y={hand(-1).y - 9} width={hand(1).x - hand(-1).x + 2} height={13} rx={2} fill="#141c2a" />
          <ellipse cx={(hand(-1).x + hand(1).x) / 2} cy={hand(-1).y - 5} rx={11} ry={7} fill="url(#cta-ph)" />
        </g>
      )}
      <defs>
        <radialGradient id="cta-face" cx="50%" cy="80%" r="70%">
          <stop offset="0" stopColor="#9FD4FF" stopOpacity={0.5} />
          <stop offset="1" stopColor="#4F8FFF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="cta-ph" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#CFE8FF" stopOpacity={0.55} />
          <stop offset="1" stopColor="#5C9BFF" stopOpacity={0} />
        </radialGradient>
      </defs>
    </svg>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const turn = tween(f, 8, 26, EASE.inOut);
  const phone = 1 - tween(f, 8, 20, EASE.inOut);
  const glow = 1 - tween(f, 8, 16, EASE.inOut);
  const head = interpolate(f, [0, 10, 28], [5, 5, -2], { ...clamp, easing: EASE.inOut });
  const light = interpolate(f, [10, 60], [0.82, 1], { ...clamp, easing: EASE.inOut });
  const step = tween(f, 34, 60, EASE.inOut);
  const title = (scene.data?.title as string | undefined) ?? "";
  const tp = tween(f, 6, 22);
  const feetY = 1765 - step * 18;
  const ph = 730 * (1 - step * 0.03);
  return (
    <AbsoluteFill style={{ background: "#050302", overflow: "hidden" }}>
      <RockWall id="cta-rock" light={{ x: C.x, y: 980, z: 250, color: "#FFE4B0", intensity: 1, falloff: 1250 }} base="#4d3a29" seed={21} />
      {/* пол пещеры: полоса света из проёма */}
      <svg style={{ position: "absolute", inset: 0 }} width={1080} height={1920}>
        <defs>
          <linearGradient id="cta-floor" x1="0" y1={C.bottom} x2="0" y2={1920} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFE2A8" stopOpacity={0.75 * light} />
            <stop offset="0.5" stopColor="#E8A860" stopOpacity={0.32 * light} />
            <stop offset="1" stopColor="#A06A30" stopOpacity={0.08} />
          </linearGradient>
          <linearGradient id="cta-shadow" x1="0" y1={feetY} x2="0" y2={1960} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#050302" stopOpacity={0.9} />
            <stop offset="1" stopColor="#050302" stopOpacity={0.4} />
          </linearGradient>
        </defs>
        <path d={`M 0 ${C.bottom - 10} L 1080 ${C.bottom - 10} L 1080 1920 L 0 1920 Z`} fill="#140d08" opacity={0.6} />
        <path d={`M ${C.x - C.half - 20} ${C.bottom} L ${C.x + C.half + 20} ${C.bottom} L 1240 1920 L -160 1920 Z`} fill="url(#cta-floor)" />
        {/* его тень к зрителю */}
        <path d={`M ${C.x - 38} ${feetY} L ${C.x + 38} ${feetY} L ${C.x + 120} 1960 L ${C.x - 120} 1960 Z`} fill="url(#cta-shadow)" style={{ filter: "blur(6px)" }} />
      </svg>
      {/* мир снаружи в проёме */}
      <div style={{ position: "absolute", inset: 0, clipPath: `path('${archPath}')` }}>
        <Outside />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 55% at 55% 40%, rgba(255,252,238,0.55), rgba(255,250,235,0.18) 75%)", opacity: light }} />
      </div>
      {/* свет на кромке проёма и ореол */}
      <svg style={{ position: "absolute", inset: 0, filter: "blur(10px)", mixBlendMode: "screen" }} width={1080} height={1920}>
        <path d={archPath} fill="none" stroke="#FFE9BE" strokeWidth={34} opacity={0.55 * light} />
      </svg>
      <div style={{ position: "absolute", left: C.x - 760, top: 930 - 860, width: 1520, height: 1720, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,240,205,0.5) 0%, rgba(255,226,170,0.22) 30%, rgba(255,220,160,0) 62%)", mixBlendMode: "screen", opacity: light }} />
      {/* объёмные лучи к зрителю */}
      <svg style={{ position: "absolute", inset: 0, filter: "blur(16px)", mixBlendMode: "screen", opacity: 0.55 * light }} width={1080} height={1920}>
        <defs>
          <linearGradient id="cta-ray" x1="0" y1={900} x2="0" y2={1920} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFF4DA" stopOpacity={0.6} />
            <stop offset="1" stopColor="#FFF4DA" stopOpacity={0} />
          </linearGradient>
        </defs>
        {[
          [-0.9, -0.55],
          [-0.35, -0.12],
          [0.08, 0.3],
          [0.5, 0.85],
        ].map(([a, b], i) => {
          const sway = noise2D("ctaray", i, t * 0.15) * 0.04;
          return <polygon key={i} points={`${C.x + (a + sway) * C.half * 0.9},${C.top + 300} ${C.x + (b + sway) * C.half * 0.9},${C.top + 300} ${C.x + (b + sway) * 900},1960 ${C.x + (a + sway) * 900},1960`} fill="url(#cta-ray)" opacity={i % 2 ? 0.7 : 1} />;
        })}
      </svg>
      <Dust count={46} color="#FFF0D0" seed={33} area={{ x: 180, y: 560, w: 720, h: 1250 }} opacity={0.7} />
      <Person x={C.x} y={feetY} h={ph} turn={turn} phone={phone} glow={glow} head={head} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 62% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.7) 100%)", pointerEvents: "none" }} />
      {title && <Title text={title} p={tp} top={270} size={120} />}
    </AbsoluteFill>
  );
};
export default Shot;
