// Кадр «ascent» (29.75–36.17 с): подъём по тёмному тоннелю к свету → белая засветка → отражения в воде →
// вещи (деревья, трава, цветы, камни) → камера поднимается к солнцу.
// События (кадр сцены / абс. сек): выход наверх 0–68 (свет растёт 22→68, до 32.0 с), белое плавно проявляется
// в природу 64→104 (32.0→33.2 с), отражения ~85 (32.6), наклон к вещам 110→136 (33.4→34.3), к солнцу 148→174 (34.7→35.55).
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE, tween } from "../../../../src/components/Motion";
import { Dust, Figure, POSES, RockWall, Vignette, blendPose, type Pose } from "../World";
import { Birds, DriftClouds, Flowers, Grass, Hill, OUT, Ripples, Sky, Stone, Sun, Tree, Water, ridge , type CloudItem } from "../outdoor/Nature";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ───────── мир снаружи (координаты мира = кадр «вещи», c = 1) ─────────
const WATERLINE = 1450;
const SUN = { x: 760, y: -20 };
const meadowY = (x: number) => ridge(x, 1175, 22, 41, 0.002);

/** Всё, что над водой. skyDy/hillDy — параллакс дальних слоёв (в отражении 0). */
const Land: React.FC<{ skyDy?: number; hillDy?: number; refl?: boolean }> = ({ skyDy = 0, hillDy = 0, refl = false }) => (
  <>
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${skyDy}px)` }}>
      <Sky top={-1000} height={2500} colors={[OUT.skyTop, OUT.skyTop, OUT.skyMid, OUT.skyLow]} />
      <Sun x={SUN.x} y={SUN.y} r={82} seed={refl ? 9 : 3} rays={refl ? 0 : 1} />
      <DriftClouds items={CLOUDS} />
      {!refl && <Birds count={4} y0={-420} y1={-200} x0={1180} speed={-90} seed={23} />}
    </div>
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${hillDy}px)` }}>
      <Hill id={`far${refl ? "r" : ""}`} y={985} amp={70} seed={12} colors={OUT.far} bottom={1500} blur={refl ? 0 : 1.5} />
      <div style={{ position: "absolute", left: -80, width: 1240, top: 900, height: 320, background: "linear-gradient(180deg, rgba(234,247,255,0) 0%, rgba(234,247,255,0.55) 60%, rgba(234,247,255,0) 100%)" }} />
      <Hill id={`mid${refl ? "r" : ""}`} y={1085} amp={45} seed={17} colors={OUT.hill} bottom={1500} rim="#E8FFB0" rimOpacity={0.3} texture={refl ? 0 : 0.35} />
      <Tree x={420} y={1095} h={120} seed={31} shadow={false} sway={0.5} />
      <Tree x={705} y={1082} h={95} seed={32} shadow={false} sway={0.5} />
      <Tree x={160} y={1100} h={80} seed={33} shadow={false} sway={0.5} />
    </div>
    <Hill id={`meadow${refl ? "r" : ""}`} y={1175} amp={22} seed={41} freq={0.002} colors={[OUT.hillNear[0], "#4FA92F", OUT.hillNear[1]]} bottom={WATERLINE + 30} rim="#D8FF9A" rimOpacity={0.35} texture={refl ? 0 : 0.5} />
    <Tree x={590} y={1192} h={250} seed={7} light={1} />
    <Tree x={880} y={1255} h={540} seed={5} light={1} />
    <Grass id={`mg${refl ? "r" : ""}`} y={meadowY} count={refl ? 140 : 420} h={[22, 60]} depth={WATERLINE - 1190} seed={44} width={3.6} />
    <Tree x={230} y={1335} h={780} seed={3} light={1} />
    <Flowers y={1250} depth={180} count={refl ? 16 : 40} seed={47} size={13} stem={[26, 56]} />
    <Stone x={140} y={WATERLINE + 6} w={170} h={72} seed={2} />
    <Stone x={985} y={WATERLINE + 4} w={120} h={52} seed={6} />
    <Stone x={640} y={WATERLINE + 6} w={70} h={30} seed={9} />
    <Grass id={`eg${refl ? "r" : ""}`} y={WATERLINE + 8} count={refl ? 40 : 80} h={[30, 80]} seed={48} width={5} colors={[OUT.grass[0], OUT.grass[1], OUT.grass[4]]} />
  </>
);

const CLOUDS: CloudItem[] = [
  { x: 120, y: -560, w: 420, seed: 1 },
  { x: 980, y: -330, w: 360, seed: 2 },
  { x: 180, y: 140, w: 480, seed: 3 },
  { x: 900, y: 380, w: 300, seed: 4 },
  { x: -40, y: 560, w: 380, seed: 5 },
];
const World: React.FC<{ camY: number }> = ({ camY }) => (
  <div style={{ position: "absolute", inset: 0, transform: `translateY(${-camY}px)` }}>
    <Land skyDy={camY * 0.4} hillDy={camY * 0.15} />
    <Water id="asc" x={-80} y={WATERLINE} w={1240} h={1950} mirrorY={WATERLINE} ripple={20} glints={{ x: 560, y: 2720, w: 420, h: 330 }}>
      <Land refl />
    </Water>
    <Ripples spots={[{ x: 430, y: 1980, r: 150 }, { x: 780, y: 2480, r: 190, phase: 1.1 }, { x: 260, y: 2820, r: 170, phase: 0.6 }]} />
    {/* камыш по краям пруда */}
    <Grass id="reedL" y={1480} depth={950} x0={-70} x1={95} count={70} h={[90, 200]} seed={61} width={6} colors={[OUT.grass[0], OUT.grass[4], OUT.grass[1]]} />
    <Grass id="reedR" y={1480} depth={950} x0={985} x1={1150} count={70} h={[90, 200]} seed={62} width={6} colors={[OUT.grass[0], OUT.grass[4], OUT.grass[1]]} />
    {/* ближний берег внизу (виден, пока смотрим в воду) */}
    <Hill id="nearbank" y={3070} amp={40} seed={71} colors={[OUT.hillNear[0], OUT.hillNear[1]]} bottom={3500} rim="#D8FF9A" rimOpacity={0.4} />
    <Grass id="nb" y={(x) => ridge(x, 3070, 40, 71) + 10} depth={200} count={160} h={[50, 120]} seed={72} width={6} />
    <Flowers y={(x) => ridge(x, 3070, 40, 71) + 40} depth={160} count={22} seed={73} size={16} stem={[40, 80]} />
  </div>
);

// ───────── тоннель ─────────
const O = { x: 960, y: 640 }; // центр выхода
const stairY = (x: number) => (x < 820 ? 1800 - (x + 80) : 900);

const openingPath = (() => {
  const n = 28;
  const pts = Array.from({ length: n }).map((_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.12 * noise2D("open", Math.cos(a) * 1.3, Math.sin(a) * 1.3);
    const rx = 150 * k;
    const ry = 250 * k;
    return `${(O.x + Math.cos(a) * rx).toFixed(1)},${Math.min(895, O.y + Math.sin(a) * ry).toFixed(1)}`;
  });
  return `M ${pts.join(" L ")} Z`;
})();

const stairsPath = (() => {
  const pts: string[] = ["-100,2000", "-100,1820"];
  for (let x = -80; x < 820; x += 60) {
    const y = 1800 - (x + 80);
    pts.push(`${x},${y}`, `${x},${y - 60}`);
  }
  pts.push("820,900", "1180,900", "1180,2000");
  return `M ${pts.join(" L ")} Z`;
})();

const Tunnel: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const grow = tween(f, 26, 40, EASE.inOut);
  const mx = 230 + f * 2.4;
  const my = stairY(mx);
  const gx = mx + 190;
  const gy = stairY(gx);
  const cyc = (Math.sin(t * Math.PI * 2 * 0.8) + 1) / 2;
  const walk = blendPose(POSES.walk1, POSES.walk2, cyc);
  const walkG = blendPose(POSES.walk1, POSES.walk2, 1 - cyc);
  const man: Pose = { ...walk, torso: 8, head: -12, armNear: [125, 0] };
  const guide: Pose = { ...walkG, torso: 12, head: -4, armNear: [-35, 6] };
  const rim = "#FFF0D2";
  return (
    <AbsoluteFill>
      <RockWall id="asc-tunnel" light={{ x: O.x, y: O.y, z: 230, color: "#FFEBC8", intensity: 1, falloff: 1250 }} base="#4d3a29" seed={9} />
      {/* выход: пересвеченный день */}
      <svg style={{ position: "absolute", inset: 0 }} width={1080} height={1920}>
        <defs>
          <radialGradient id="asc-open" cx={O.x} cy={O.y} r={260} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.6" stopColor="#F6FCFF" />
            <stop offset="1" stopColor="#E4F6D2" />
          </radialGradient>
          <linearGradient id="asc-ray" x1={O.x} y1={O.y} x2={100} y2={1700} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFF6DE" stopOpacity={0.5} />
            <stop offset="1" stopColor="#FFF6DE" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="asc-ceil" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#050302" />
            <stop offset="0.8" stopColor="#140d08" />
            <stop offset="1" stopColor="#3a2818" />
          </linearGradient>
          <linearGradient id="asc-floor" x1={900} y1={880} x2={0} y2={1900} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#7a5a3c" />
            <stop offset="0.35" stopColor="#2c1f14" />
            <stop offset="1" stopColor="#0a0604" />
          </linearGradient>
        </defs>
        <path d={openingPath} fill="url(#asc-open)" />
        <path d="M -100 -100 L 1180 -100 L 1180 330 Q 900 290 760 420 L -100 1260 Z" fill="url(#asc-ceil)" />
        <path d="M 1180 330 Q 900 290 760 420 L -100 1260" fill="none" stroke="#C99A62" strokeWidth={5} opacity={0.35} style={{ filter: "blur(3px)" }} />
        <path d={stairsPath} fill="url(#asc-floor)" />
        {/* освещённые кромки ступеней */}
        {Array.from({ length: 15 }).map((_, i) => {
          const x = -80 + i * 60;
          const y = 1800 - (x + 80) - 60;
          return <line key={i} x1={x} y1={y} x2={x + 60} y2={y} stroke="#FFD9A0" strokeWidth={4} opacity={0.12 + (i / 15) * 0.5} />;
        })}
        <line x1={820} y1={900} x2={1180} y2={900} stroke="#FFE6B8" strokeWidth={5} opacity={0.7} />
      </svg>
      {/* лучи из выхода вниз по тоннелю */}
      <svg style={{ position: "absolute", inset: 0, filter: "blur(10px)", mixBlendMode: "screen", opacity: 0.8 + grow * 0.2 }} width={1080} height={1920}>
        <polygon points={`${O.x - 60},${O.y - 180} ${O.x + 40},${O.y + 220} 380,1950 -120,1500`} fill="url(#asc-ray)" />
        <polygon points={`${O.x - 20},${O.y - 120} ${O.x + 10},${O.y + 120} 120,1300 -120,1080`} fill="url(#asc-ray)" opacity={0.6} />
        <polygon points={`${O.x},${O.y} ${O.x + 60},${O.y + 200} 700,1950 520,1950`} fill="url(#asc-ray)" opacity={0.5} />
      </svg>
      <div style={{ position: "absolute", left: O.x - 520, top: O.y - 620, width: 1040, height: 1240, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,248,226,0.7) 0%, rgba(255,236,190,0.25) 35%, rgba(255,230,180,0) 70%)", mixBlendMode: "screen" }} />
      <Figure x={gx} y={gy} h={380} pose={guide} rim={rim} rimDir={1} rimWidth={3.5} color="#0d0806" />
      <Figure x={mx} y={my} h={380} pose={man} rim={rim} rimDir={1} rimWidth={3.5} color="#0b0705" />
      <Dust count={36} color="#FFF3D6" seed={14} area={{ x: 200, y: 500, w: 860, h: 1100 }} opacity={0.55} />
      <Vignette strength={0.7} />
      {/* свет растёт: пятно выхода расширяется до белого */}
      <div style={{ position: "absolute", left: O.x - (260 + grow * 2300), top: O.y - (260 + grow * 2300), width: (260 + grow * 2300) * 2, height: (260 + grow * 2300) * 2, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,255,255,0.92) 40%, rgba(255,252,240,0) 70%)", opacity: grow }} />
    </AbsoluteFill>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  // камера мира: 0 — вода, 1 — вещи, 2 — солнце
  const c = f < 142 ? tween(f, 110, 26, EASE.inOut) : 1 + tween(f, 148, 26, EASE.inOut);
  const camY = c <= 1 ? interpolate(c, [0, 1], [1300, 0]) : interpolate(c, [1, 2], [0, -1100]);
  const white = f < 64 ? tween(f, 46, 18, EASE.in) : 1 - tween(f, 64, 36, Easing.bezier(0.3, 0.1, 0.3, 1));
  const haze = interpolate(f, [64, 140], [0.35, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {f >= 58 && <World camY={camY} />}
      {f >= 58 && <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 45% at 68% 0%, rgba(255,226,160,0.3), rgba(255,226,160,0) 70%)", mixBlendMode: "screen", pointerEvents: "none" }} />}
      {f >= 58 && <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 70% at 60% 20%, rgba(255,250,230,0.9), rgba(255,250,235,0.5))", opacity: haze, pointerEvents: "none" }} />}
      {f < 64 && <Tunnel f={f} t={t} />}
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: white, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
export default Shot;
