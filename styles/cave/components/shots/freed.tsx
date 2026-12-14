// Кадр «freed» (20.74–23.35 c, 78 кадров): «Но однажды одного освобождают».
// Крупно: запястья в железных браслетах, между ними цепь. ~21.3 c выбивается штифт, браслеты раскрываются,
// руки уходят вверх, кандалы с цепью падают вниз. Камера поднимается вслед за руками (панорама вверх)
// в общий план сбоку: узник встаёт во весь рост, его тень вырастает на стене.
import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { blendPose, POSES, type Pose } from "../World";
import { CaveSide, STAND } from "../b/side";
import { Chain, Embers, kf, sagChain, seg } from "../b/kit";
import { useCurrentFrame } from "remotion";
import { rand } from "../../../../src/engine/anim";

const OPEN = 18; // кадр раскрытия браслетов (21.34 c)
const TILT_A = 36;
const TILT_B = 64;

/** Поза подъёма: сидя → наклон вперёд → стоя. */
export const risePose = (p: number): Pose => {
  const lean: Pose = { torso: 30, head: 10, armNear: [40, 30], armFar: [30, 36], legNear: [52, -58], legFar: [46, -52] };
  return p < 0.5 ? blendPose(POSES.sit, lean, p / 0.5) : blendPose(lean, STAND, (p - 0.5) / 0.5);
};

// ───── крупный план ─────

const IRON = { dark: "#120d0a", mid: "#3a2d24", hi: "#C8874E" };

/** Предплечье и кулак. side −1 левая рука (кулак правее основания), 1 — правая. Координаты: W — запястье. */
const Arm: React.FC<{ W: { x: number; y: number }; base: { x: number; y: number }; side: -1 | 1; rot: number; id: string }> = ({ W, base, side, rot, id }) => {
  const ang = Math.atan2(W.y - base.y, W.x - base.x);
  const nx = Math.cos(ang + Math.PI / 2);
  const ny = Math.sin(ang + Math.PI / 2);
  // освещённая сторона — верхняя (огонь слева сверху)
  const lit = ny < 0 || (ny === 0 && nx < 0) ? 1 : -1;
  const wB = 100;
  const wW = 54;
  const arm = `M ${base.x + nx * wB} ${base.y + ny * wB} Q ${(base.x + W.x) / 2 + nx * 96} ${(base.y + W.y) / 2 + ny * 96} ${W.x + nx * wW} ${W.y + ny * wW} L ${W.x - nx * wW} ${W.y - ny * wW} Q ${(base.x + W.x) / 2 - nx * 84} ${(base.y + W.y) / 2 - ny * 84} ${base.x - nx * wB} ${base.y - ny * wB} Z`;
  return (
    <svg style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(-4px -2px 3px rgba(255,170,90,0.75))" }} width={1080} height={1920}>
      <defs>
        <linearGradient id={`skin-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9a5730" />
          <stop offset="0.3" stopColor="#4a2614" />
          <stop offset="0.75" stopColor="#1a0c06" />
          <stop offset="1" stopColor="#0a0503" />
        </linearGradient>
        <linearGradient id={`arm-${id}`} x1={W.x + lit * nx * wW} y1={W.y + lit * ny * wW} x2={W.x - lit * nx * wW} y2={W.y - lit * ny * wW} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#a35d32" />
          <stop offset="0.22" stopColor="#5a2f17" />
          <stop offset="0.6" stopColor="#24120a" />
          <stop offset="1" stopColor="#090403" />
        </linearGradient>
      </defs>
      <path d={arm} fill={`url(#arm-${id})`} />
      {/* блик вдоль освещённой стороны и сухожилия у запястья */}
      <path d={`M ${base.x + lit * nx * wB * 0.7} ${base.y + lit * ny * wB * 0.7} Q ${(base.x + W.x) / 2 + lit * nx * 74} ${(base.y + W.y) / 2 + lit * ny * 74} ${W.x + lit * nx * wW * 0.7} ${W.y + lit * ny * wW * 0.7}`} stroke="#E09060" strokeOpacity={0.35} strokeWidth={8} fill="none" style={{ filter: "blur(4px)" }} />
      {[-0.3, 0.12].map((o, i) => {
        const L = Math.hypot(base.x - W.x, base.y - W.y) || 1;
        const ax = (base.x - W.x) / L;
        const ay = (base.y - W.y) / L;
        const p = (d: number, w: number) => `${W.x + ax * d + nx * w} ${W.y + ay * d + ny * w}`;
        return <path key={i} d={`M ${p(110, wW * o)} Q ${p(220, wW * (o + 0.15))} ${p(340, wW * o * 1.5)}`} stroke="#000" strokeOpacity={0.28} strokeWidth={5} fill="none" style={{ filter: "blur(2px)" }} />;
      })}
      {/* кулак */}
      <g transform={`translate(${W.x} ${W.y}) rotate(${rot}) scale(${(side === -1 ? 1 : -1) * 1.22} 1.22)`}>
        <path d="M -50 6 C -58 -40 -62 -84 -54 -112 C -46 -138 -20 -150 2 -146 C 28 -150 52 -138 56 -112 C 62 -84 56 -40 48 6 Z" fill={`url(#skin-${id})`} />
        {/* костяшки и пальцы */}
        {[-30, -8, 14, 34].map((x, i) => (
          <path key={i} d={`M ${x} -138 C ${x - 3} -122 ${x - 2} -108 ${x + 2} -96`} stroke="#050201" strokeOpacity={0.7} strokeWidth={3.5} fill="none" strokeLinecap="round" />
        ))}
        <path d="M -44 -96 C -20 -88 22 -88 50 -96" stroke="#050201" strokeOpacity={0.6} strokeWidth={3} fill="none" />
        {/* большой палец поверх пальцев */}
        <path d="M 52 -40 C 30 -46 4 -60 -10 -82 C -2 -92 16 -90 26 -80 C 38 -70 50 -62 58 -60 Z" fill="#2a140a" stroke="#050201" strokeOpacity={0.5} strokeWidth={2} />
        <path d="M -54 -112 C -46 -138 -20 -150 2 -146" stroke="#FFC890" strokeWidth={2.5} fill="none" opacity={0.6} />
      </g>
    </svg>
  );
};

/** Железный браслет вокруг запястья (вид чуть сверху). open 0..1 — половинки распахиваются на боковых шарнирах. */
const Cuff: React.FC<{ c: { x: number; y: number }; open: number; part: "back" | "front"; id: string; rot?: number }> = ({ c, open, part, id, rot = 0 }) => {
  const rx = 86;
  const ry = 27;
  const H = 76;
  const a = open * 38;
  const half = (s: -1 | 1) => {
    // половина цилиндра от края (s*rx) к центру
    const x0 = s * rx;
    const d = `M ${x0} 0 A ${rx} ${ry} 0 0 ${s === -1 ? 0 : 1} 0 ${ry} L 0 ${ry + H} A ${rx} ${ry} 0 0 ${s === -1 ? 1 : 0} ${x0} ${H} Z`;
    return (
      <g transform={`rotate(${-s * a} ${x0} ${H / 2})`}>
        <path d={d} fill={`url(#iron-${id})`} stroke={IRON.dark} strokeWidth={2} />
        <path d={`M ${x0} 2 A ${rx} ${ry} 0 0 ${s === -1 ? 0 : 1} 0 ${ry + 2}`} fill="none" stroke={IRON.hi} strokeWidth={3} opacity={s === -1 ? 0.85 : 0.35} />
        {/* заклёпка */}
        <circle cx={s * rx * 0.55} cy={ry * 0.8 + H * 0.5} r={5} fill="#5a463a" stroke={IRON.dark} strokeWidth={1.5} />
        {/* ушко замка у центра */}
        <rect x={s === -1 ? -10 : 0} y={ry + H * 0.25} width={10} height={H * 0.5} fill={IRON.mid} stroke={IRON.dark} strokeWidth={1.5} />
      </g>
    );
  };
  return (
    <svg style={{ position: "absolute", left: c.x, top: c.y, overflow: "visible" }} width={1} height={1}>
      <defs>
        <linearGradient id={`iron-${id}`} x1="-1" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#8a5a38" />
          <stop offset="0.25" stopColor="#4a3628" />
          <stop offset="0.6" stopColor="#1e1611" />
          <stop offset="1" stopColor="#0a0706" />
        </linearGradient>
      </defs>
      <g transform={`rotate(${rot})`}>
        {part === "back" ? (
          // внутренняя (задняя) стенка браслета — видна сверху
          <path d={`M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0 L ${rx} ${H * 0.4} A ${rx} ${ry} 0 0 0 ${-rx} ${H * 0.4} Z`} fill="#0d0907" stroke="#2a2018" strokeWidth={2} />
        ) : (
          <>
            {half(-1)}
            {half(1)}
          </>
        )}
      </g>
    </svg>
  );
};

const CloseUp: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  // напряжение: руки тянут цепь до раскрытия
  const strain = f < OPEN ? noise2D("strain", t * 7, 0) * 2.5 * seg(f, 0, OPEN) : 0;
  const pull = seg(f, OPEN + 2, OPEN + 26, Easing.bezier(0.3, 0, 0.2, 1)); // руки уходят
  const open = seg(f, OPEN, OPEN + 6, Easing.bezier(0.34, 1.56, 0.64, 1));
  const WL = { x: 400 - 6 * seg(f, 0, OPEN) + strain - pull * 150, y: 1060 - pull * 620 };
  const WR = { x: 680 + 6 * seg(f, 0, OPEN) - strain + pull * 150, y: 1060 - pull * 620 };
  // браслеты: до раскрытия на запястьях, потом падают (ускорение свободного падения)
  const ft = Math.max(0, f - (OPEN + 3));
  const fall = 0.5 * 4.2 * ft * ft;
  const cuffL = f < OPEN + 3 ? { x: WL.x, y: WL.y + 8 } : { x: 400 - 6 - 18 * Math.min(1, ft / 10), y: 1068 + fall };
  const cuffR = f < OPEN + 3 ? { x: WR.x, y: WR.y + 8 } : { x: 680 + 6 + 14 * Math.min(1, ft / 10), y: 1068 + fall * 1.04 };
  const rotL = ft * 1.8;
  const rotR = -ft * 1.4;
  const eL = { x: cuffL.x + 10, y: cuffL.y + 100 };
  const eR = { x: cuffR.x - 10, y: cuffR.y + 100 };
  const mid = { x: (eL.x + eR.x) / 2, y: Math.max(eL.y, eR.y) + 50 };
  const sparkOn = f >= OPEN && f < OPEN + 12;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 60% at 22% 30%, #3a1d0c 0%, #140a05 45%, #050302 100%)" }}>
      {/* фон вне фокуса: отсветы костра, камни */}
      {Array.from({ length: 9 }).map((_, i) => {
        const r = 50 + rand(i * 7 + 1) * 110;
        const x = rand(i * 3 + 2) * 1080 * 0.7 + noise2D("bk", i, t * 0.1) * 20;
        const y = 220 + rand(i * 5 + 3) * 700;
        const c = i % 3 === 0 ? "255,200,120" : "255,140,60";
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, rgba(${c},0.32) 0%, rgba(${c},0.18) 55%, rgba(${c},0) 72%)`, border: `2px solid rgba(${c},0.12)` }} />;
      })}
      <div style={{ position: "absolute", left: -200, top: 1250, width: 1500, height: 900, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(20,10,6,0.9) 0%, rgba(5,3,2,0) 70%)" }} />
      <Embers t={t} src={{ x: 200, y: 900 }} spread={500} rise={700} count={10} seed={44} size={1.8} opacity={0.6} />
      {/* задние стенки браслетов */}
      <Cuff c={cuffL} open={open} part="back" id="L" rot={rotL} />
      <Cuff c={cuffR} open={open} part="back" id="R" rot={rotR} />
      {/* руки */}
      <Arm W={WL} base={{ x: -60 - pull * 160, y: 1800 - pull * 500 }} side={-1} rot={22 - pull * 10} id="L" />
      <Arm W={WR} base={{ x: 1140 + pull * 160, y: 1800 - pull * 500 }} side={1} rot={-22 + pull * 10} id="R" />
      {/* цепь между браслетами и вниз, к кольцу в полу */}
      <Chain pts={sagChain(eL, eR, 360 + pull * 40)} link={30} seed={2} />
      <Chain pts={[mid, { x: mid.x + 20, y: mid.y + 500 }, { x: mid.x + 60, y: mid.y + 1100 }]} link={30} seed={5} />
      {/* передние половины браслетов */}
      <Cuff c={cuffL} open={open} part="front" id="L2" rot={rotL} />
      <Cuff c={cuffR} open={open} part="front" id="R2" rot={rotR} />
      {/* выбитый штифт и искры (малая площадь) */}
      {sparkOn && (
        <>
          <div style={{ position: "absolute", left: 400 - 70 - (f - OPEN) * 14, top: 1100 - (f - OPEN) * 18 + (f - OPEN) ** 2 * 1.4, width: 34, height: 8, borderRadius: 4, background: "#6a5444", transform: `rotate(${(f - OPEN) * 40}deg)`, boxShadow: "0 0 6px rgba(255,190,120,0.6)" }} />
          {Array.from({ length: 7 }).map((_, i) => {
            const a = -Math.PI * (0.15 + rand(i + 3) * 0.7);
            const d = (f - OPEN) * (10 + rand(i) * 10);
            const o = 1 - (f - OPEN) / 12;
            return <div key={i} style={{ position: "absolute", left: 470 + Math.cos(a) * d, top: 1110 + Math.sin(a) * d + (f - OPEN) ** 2 * 0.8, width: 5, height: 5, borderRadius: 3, background: "#FFD9A0", opacity: o, boxShadow: "0 0 6px #FF9A40" }} />;
          })}
        </>
      )}
    </AbsoluteFill>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = () => {
  const f = useCurrentFrame();
  const tilt = seg(f, TILT_A, TILT_B, Easing.bezier(0.6, 0, 0.3, 1));
  const riseP = seg(f, 46, 74, Easing.bezier(0.45, 0, 0.3, 1));
  const pose = risePose(riseP);
  const D = 2300;
  return (
    <AbsoluteFill style={{ background: "#050302", overflow: "hidden" }}>
      {/* общий план (сверху, входит при панораме) */}
      {tilt > 0 && (
        <AbsoluteFill style={{ transform: `translateY(${-700 * (1 - tilt)}px)` }}>
          <CaveSide f={f} id="freed" hero={{ x: 600, h: 520, pose, up: riseP, flip: 1 }} pan={kf(f, [TILT_A, 90], [-30, 0])} />
        </AbsoluteFill>
      )}
      {/* крупный план (уходит вниз при панораме) */}
      {tilt < 1 && (
        <AbsoluteFill style={{ transform: `translateY(${tilt * D}px)`, filter: tilt > 0.02 && tilt < 0.98 ? `blur(${Math.sin(tilt * Math.PI) * 5}px)` : undefined }}>
          <CloseUp f={f} />
          {/* мягкий верхний край слоя */}
          <div style={{ position: "absolute", left: 0, right: 0, top: -500, height: 500, background: "linear-gradient(180deg, rgba(5,3,2,0) 0%, #050302 100%)" }} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
export default Shot;
