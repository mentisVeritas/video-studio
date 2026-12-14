// Общая мизансцена кадров freed и glare: вид сбоку на ряд узников.
// Слева в глубине за низкой стенкой горит костёр, справа — стена, на которую падают тени.
// Узники сидят в профиль лицом к стене (вправо). Герой — в центре; может встать, обернуться, закрыться рукой.
import React from "react";
import { AbsoluteFill } from "remotion";
import { noise2D } from "@remotion/noise";
import { Campfire, PAL, POSES, PropShape, RockWall, Vignette, WallShadow, flicker, type Pose } from "../World";
import { Man } from "./man";
import { Chain, Embers, Haze, Layer, sagChain } from "./kit";

export const FIRE = { x: 250, y: 1175 };
export const GROUND = 1470; // линия пола под героем
const PARAPET_TOP = 1150;

export interface Hero {
  x: number;
  h: number;
  pose: Pose;
  /** сидя → стоя: 0..1 (подъём таза) */
  up: number;
  /** зеркальный поворот: 1 — лицом к стене (вправо), −1 — к огню (влево) */
  flip: number;
  rimW?: number;
  rim?: string;
}

/** Высота таза в позе: сидя на камне — ниже. */
const heroY = (ground: number, k: number, up: number) => ground + 39 * k * (1 - up);

/** Стойка героя: чуть вперёд, руки не прижаты. */
export const STAND: Pose = { torso: 3, head: 4, armNear: [10, 16], armFar: [-8, 12], legNear: [7, -3], legFar: [-6, -3] };

/** Камень-сиденье. */
export const Seat: React.FC<{ x: number; ground: number; k: number; blur?: number }> = ({ x, ground, k, blur = 0 }) => (
  <svg style={{ position: "absolute", left: x - 60 * k, top: ground - 52 * k, overflow: "visible", filter: blur ? `blur(${blur}px)` : undefined }} width={1} height={1}>
    <path d={`M ${4 * k} ${54 * k} C ${-2 * k} ${30 * k} ${8 * k} ${6 * k} ${34 * k} ${2 * k} C ${58 * k} ${-2 * k} ${86 * k} ${8 * k} ${92 * k} ${30 * k} C ${96 * k} ${44 * k} ${94 * k} ${52 * k} ${92 * k} ${56 * k} Z`} fill="#0e0906" />
    <path d={`M ${10 * k} ${24 * k} C ${16 * k} ${8 * k} ${30 * k} ${3 * k} ${44 * k} ${3 * k}`} stroke="#B86A34" strokeOpacity={0.55} strokeWidth={2.2 * k} fill="none" />
  </svg>
);

const SitPrisoner: React.FC<{ x: number; ground: number; h: number; blur?: number; seed: number; chain?: boolean; color?: string; f: number }> = ({ x, ground, h, blur = 0, seed, chain = true, color = "#0b0705", f }) => {
  const k = h / 170;
  const breathe = Math.sin((f / 30) * ((2 * Math.PI) / 3.2) + seed) * 1.2;
  const pose: Pose = { ...POSES.sit, torso: 4 + breathe, head: 8 + noise2D(`sp${seed}`, f / 90, 0) * 4 };
  const ankle = { x: x + 40 * k, y: ground - 2 * k };
  const stake = { x: x + 10 * k, y: ground + 6 * k };
  return (
    <>
      <Seat x={x} ground={ground} k={k} blur={blur} />
      <Man x={x} y={heroY(ground, k, 0)} h={h} pose={pose} color={color} far={color} rim="#FF9C48" rimDir={-1} rimWidth={2.6} blur={blur} />
      {chain && <Chain pts={sagChain(ankle, stake, 60 * k, ground + 4 * k)} link={9 * k} blur={blur * 0.8} seed={seed} />}
    </>
  );
};

export const CaveSide: React.FC<{
  f: number;
  id: string;
  hero: Hero;
  /** засветка от огня 0..1 */
  glare?: number;
  /** манящий тёплый отсвет на стене с тенями 0..1 */
  lure?: number;
  /** смещение камеры (px), положительное — камера вправо */
  pan?: number;
  /** цепь героя: лежит на полу (true) или на нём */
  freedChain?: boolean;
  children?: React.ReactNode;
}> = ({ f, id, hero, glare = 0, lure = 0, pan = 0, freedChain = true, children }) => {
  const t = f / 30;
  const fl = flicker(f, 30, 11, 0.04);
  const k = hero.h / 170;
  const hy = heroY(GROUND, k, hero.up);
  const rimW = hero.rimW ?? 3;
  const g = glare;
  // параллакс слоёв
  const P = (rate: number) => -pan * rate;
  // тени на стене: проекция из точки огня, масштаб m
  const shadowOf = (x: number, y: number, m: number) => ({ x: FIRE.x + (x - FIRE.x) * m, y: FIRE.y - 120 + (y - FIRE.y + 120) * m * 0.62 });
  const hs = shadowOf(hero.x, hy, 1.55);
  // плывущие тени предметов (носильщики вне кадра)
  const propX = (sp: number, off: number) => 1240 - ((t * sp + off) % 900);
  return (
    <AbsoluteFill style={{ background: PAL.cave.bg, overflow: "hidden" }}>
      {/* стена и свод: свет из точки огня */}
      <RockWall id={`side-${id}`} light={{ x: FIRE.x, y: FIRE.y - 80, z: 240 + g * 160, intensity: (0.95 + g * 0.5) * fl, falloff: 1500 + g * 700 }} seed={6} />
      {/* тёплый отсвет на «экране» стены справа */}
      <Layer dx={P(0.25)}>
        <div style={{ position: "absolute", left: 340, top: 260, width: 1100, height: 1100, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,150,70,${0.34 + lure * 0.22}) 0%, rgba(255,120,50,${0.12 + lure * 0.1}) 45%, rgba(0,0,0,0) 70%)`, mixBlendMode: "screen", opacity: fl }} />
        {/* тени предметов на стене: лошадь и кувшин на шестах проплывают */}
        {[
          { name: "horse", sp: 70, off: 0, y: 640, size: 380, pole: 360 },
          { name: "amphora", sp: 70, off: 470, y: 600, size: 260, pole: 420 },
        ].map((p, i) => {
          const px = propX(p.sp, p.off);
          const bob = Math.sin(t * 2.4 + i) * 10;
          return (
            <div key={i} style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", opacity: 0.62 + g * 0.2 }}>
              <PropShape name={p.name} x={px} y={p.y + bob} size={p.size} blur={9 - g * 4} flip />
              <div style={{ position: "absolute", left: px - 7, top: p.y + bob + p.size * 0.4, width: 14, height: p.pole, background: "#000", filter: `blur(${8 - g * 3}px)` }} />
            </div>
          );
        })}
        {/* тень героя (растёт, когда он встаёт) */}
        <div style={{ position: "absolute", inset: 0, transform: `scaleX(${hero.flip})`, transformOrigin: `${hs.x}px 0px` }}>
          <WallShadow x={hs.x} y={hs.y} h={hero.h * 1.55} pose={hero.pose} softness={11 - g * 6} opacity={0.72 + g * 0.2} />
        </div>
        {/* тени двух сидящих */}
        <WallShadow x={shadowOf(430, 1400, 1.5).x} y={shadowOf(430, 1400, 1.5).y + 40} h={300 * 1.5} pose={POSES.sit} softness={12} opacity={0.6} />
      </Layer>

      {/* костёр за низкой стенкой */}
      <Layer dx={P(0.5)}>
        <div style={{ position: "absolute", left: FIRE.x - 520, top: FIRE.y - 620, width: 1040, height: 900, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(255,140,50,${0.42 * fl}) 0%, rgba(255,110,30,0.12) 40%, rgba(0,0,0,0) 70%)`, mixBlendMode: "screen" }} />
        <Campfire x={FIRE.x} y={FIRE.y} s={0.72} seed={9} />
        <Embers t={t} src={{ x: FIRE.x, y: FIRE.y - 140 }} spread={180} rise={700} count={12} seed={21} />
        {/* стенка-ширма: камни, верх подсвечен огнём со спины, лицевая сторона в тени */}
        <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1080} height={1920}>
          <defs>
            <linearGradient id={`par-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2b1a10" />
              <stop offset="0.12" stopColor="#120a06" />
              <stop offset="1" stopColor="#060403" />
            </linearGradient>
          </defs>
          <path d={`M -60 ${PARAPET_TOP + 8} L 80 ${PARAPET_TOP - 4} L 200 ${PARAPET_TOP + 4} L 330 ${PARAPET_TOP - 6} L 470 ${PARAPET_TOP + 2} L 600 ${PARAPET_TOP + 12} L 660 ${PARAPET_TOP + 40} L 680 1300 L -60 1300 Z`} fill={`url(#par-${id})`} />
          <path d={`M -60 ${PARAPET_TOP + 8} L 80 ${PARAPET_TOP - 4} L 200 ${PARAPET_TOP + 4} L 330 ${PARAPET_TOP - 6} L 470 ${PARAPET_TOP + 2} L 600 ${PARAPET_TOP + 12} L 660 ${PARAPET_TOP + 40}`} fill="none" stroke="#FFB060" strokeWidth={3} opacity={0.55 * fl} style={{ filter: "blur(1.5px)" }} />
        </svg>
      </Layer>

      {/* пол */}
      <Layer dx={P(0.85)}>
        <div style={{ position: "absolute", left: -200, top: 1250, width: 1480, height: 700, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 200, top: 0, width: 1080, height: 1920, transform: "perspective(1400px) rotateX(55deg) scaleX(1.5)", transformOrigin: "50% 0%" }}>
            <RockWall id={`floor-${id}`} light={{ x: FIRE.x + 100, y: 10, z: 200, intensity: (0.85 + g * 0.4) * fl, falloff: 1000 }} seed={12} scale={0.7} base="#2e2016" />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(10,6,4,0.75) 0%, rgba(10,6,4,0) 18%, rgba(5,3,2,0) 55%, rgba(5,3,2,0.85) 100%)" }} />
        </div>
        <div style={{ position: "absolute", left: FIRE.x - 600, top: 1180, width: 1500, height: 620, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(255,130,60,${0.26 * fl + g * 0.2}) 0%, rgba(0,0,0,0) 65%)`, mixBlendMode: "screen" }} />
        <SitPrisoner x={420} ground={1400} h={300} seed={3} f={f} blur={1.2} />
        {/* герой */}
        <Seat x={hero.x} ground={GROUND} k={k} />
        {freedChain && <Chain pts={[{ x: hero.x - 60, y: GROUND + 10 }, { x: hero.x - 10, y: GROUND + 16 }, { x: hero.x + 40, y: GROUND + 12 }, { x: hero.x + 90, y: GROUND + 20 }, { x: hero.x + 130, y: GROUND + 14 }]} link={14} seed={8} />}
        {children}
      </Layer>

      {/* засветка (герой поверх ореола — остаётся силуэтом в контровом свете) */}
      {g > 0.001 && <GlareFx g={g} t={t} />}
      <Layer dx={P(0.85)}>
        <div style={{ position: "absolute", inset: 0, transform: `scaleX(${hero.flip})`, transformOrigin: `${hero.x}px 0px` }}>
          <Man x={hero.x} y={hy} h={hero.h} pose={hero.pose} rim={hero.rim ?? "#FFB060"} rimDir={hero.flip >= 0 ? -1 : 1} rimWidth={rimW} glow={g} />
        </div>
      </Layer>
      {g > 0.001 && <AbsoluteFill style={{ background: "#FFE7C4", mixBlendMode: "screen", opacity: g * 0.14, pointerEvents: "none" }} />}

      {/* передний план: ближний узник вне фокуса */}
      <Layer dx={P(1.5)}>
        <SitPrisoner x={1000} ground={2330} h={1300} seed={5} f={f} blur={10} color="#040201" chain={false} />
      </Layer>
      <Haze t={t} opacity={0.1 + g * 0.06} seed={4} y={700} h={900} count={5} />
      <Vignette strength={0.82 - g * 0.3} />
    </AbsoluteFill>
  );
};

/** Засветка от огня: ореол, лучи, анаморфный блик, общий подъём экспозиции. g 0..1 меняется только плавно. */
export const GlareFx: React.FC<{ g: number; t: number; at?: { x: number; y: number } }> = ({ g, t, at = { x: FIRE.x, y: FIRE.y - 110 } }) => {
  const R = 380 + g * 1500;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* лучи */}
      <AbsoluteFill
        style={{
          mixBlendMode: "screen",
          opacity: g * 0.55,
          background: `repeating-conic-gradient(from ${t * 3}deg at ${at.x}px ${at.y}px, rgba(255,220,160,0) 0deg, rgba(255,226,170,0.55) 2.5deg, rgba(255,220,160,0) 6deg, rgba(255,220,160,0) 11deg)`,
          WebkitMaskImage: `radial-gradient(circle at ${at.x}px ${at.y}px, #000 0%, rgba(0,0,0,0.6) ${R * 0.4}px, rgba(0,0,0,0) ${R}px)`,
          maskImage: `radial-gradient(circle at ${at.x}px ${at.y}px, #000 0%, rgba(0,0,0,0.6) ${R * 0.4}px, rgba(0,0,0,0) ${R}px)`,
        }}
      />
      {/* ореол */}
      <AbsoluteFill style={{ mixBlendMode: "screen", background: `radial-gradient(circle at ${at.x}px ${at.y}px, rgba(255,250,232,${0.95 * g}) 0px, rgba(255,226,170,${0.8 * g}) ${R * 0.22}px, rgba(255,160,80,${0.42 * g}) ${R * 0.55}px, rgba(255,120,40,0) ${R}px)` }} />
      {/* анаморфный блик */}
      <div style={{ position: "absolute", left: at.x - 900, top: at.y - 14, width: 1800, height: 28, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,240,215,0.9) 0%, rgba(255,190,120,0.35) 40%, rgba(255,160,80,0) 70%)", opacity: g * 0.8, mixBlendMode: "screen" }} />
      {/* общий подъём экспозиции */}
      <AbsoluteFill style={{ background: "#FFE7C4", mixBlendMode: "screen", opacity: g * 0.24 }} />
    </AbsoluteFill>
  );
};
