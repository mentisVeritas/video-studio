// Мизансцена кадров return и threat: камера за спинами узников, огонь за камерой (низко),
// впереди стена, на ней тени голов узников; у стены стоит вернувшийся герой.
import React from "react";
import { AbsoluteFill, interpolateColors } from "remotion";
import { PAL, RockWall, Vignette, WallShadow, flicker, type Pose } from "../World";
import { BackPerson, Embers, Haze, HeadShadow, Layer, Tint } from "./kit";
import { Man } from "./man";

export const WALL_BASE = 1290; // линия стыка стены и пола у героя
export const HERO_X = 830;

export interface Prisoner {
  x: number;
  y: number;
  h: number;
  row: 0 | 1; // 0 — передний ряд
}
export const ROWS: Prisoner[] = [
  { x: 110, y: 1480, h: 215, row: 1 },
  { x: 360, y: 1470, h: 225, row: 1 },
  { x: 610, y: 1485, h: 210, row: 1 },
  { x: 1010, y: 1475, h: 215, row: 1 },
  { x: 170, y: 1790, h: 365, row: 0 },
  { x: 570, y: 1810, h: 380, row: 0 },
  { x: 965, y: 1795, h: 365, row: 0 },
];

export interface PState {
  turn: number;
  tilt: number;
  shake: number;
  jaw: number;
  rise: number;
  arm: number;
}

/** Куда падает тень узника на стене (свет из-за камеры, снизу): выше и шире. grow — рост тени. */
export const shadowPos = (p: Prisoner, grow: number, rise = 0) => {
  const m = (p.row === 0 ? 1.35 : 1.18) * (1 + grow * 0.15);
  const x = 540 + (p.x - 540) * m;
  const pull = grow * 0.3; // сходятся к герою
  return { x: x + (HERO_X - x) * pull, y: p.row === 0 ? 1150 : 1185, h: (p.row === 0 ? 560 : 400) * (1 + rise * 0.3 + grow * 0.45) };
};

export const CaveFront: React.FC<{
  f: number;
  id: string;
  hero: { x: number; h: number; pose: Pose; flip: number; dy?: number };
  states: PState[];
  /** рост теней 0..1 (угроза) */
  grow?: number;
  /** красный тон 0..1 */
  red?: number;
  /** общий свет огня (1 — норма) */
  light?: number;
  /** смещение камеры */
  pan?: number;
  extraShadows?: React.ReactNode;
}> = ({ f, id, hero, states, grow = 0, red = 0, light = 1, pan = 0, extraShadows }) => {
  const t = f / 30;
  const fl = flicker(f, 30, 17, 0.04);
  const P = (r: number) => -pan * r;
  const fireC = interpolateColors(red, [0, 1], ["#FFA050", "#FF5424"]);
  const rgb = [255, Math.round(160 - 76 * red), Math.round(80 - 44 * red)].join(",");
  const k = hero.h / 170;
  return (
    <AbsoluteFill style={{ background: PAL.cave.bg, overflow: "hidden" }}>
      <RockWall id={`front-${id}`} light={{ x: 560, y: 1750, z: 650, color: fireC, intensity: 1.05 * light * fl, falloff: 2300 }} seed={9} scale={1.1} />
      {/* тёплое пятно света на стене (огонь за камерой) */}
      <Layer dx={P(0.2)}>
        <div style={{ position: "absolute", left: -260, top: 300, width: 1600, height: 1250, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(${rgb},${0.62 * light}) 0%, rgba(${rgb},${0.26 * light}) 40%, rgba(${rgb},0) 68%)`, mixBlendMode: "screen", opacity: fl }} />
        {/* тени узников на стене */}
        {ROWS.map((p, i) => {
          const s = states[i];
          const sp = shadowPos(p, grow, s.rise);
          return <HeadShadow key={i} x={sp.x} y={sp.y} h={sp.h} turn={s.turn} jaw={s.jaw} tilt={s.tilt} dy={s.shake * 1.6} blur={p.row === 0 ? 8 : 6} opacity={(p.row === 0 ? 0.86 : 0.72) + grow * 0.08} arm={s.arm} />;
        })}
        {extraShadows}
        {/* тень героя прямо за ним */}
        <div style={{ position: "absolute", inset: 0, transform: `scaleX(${hero.flip})`, transformOrigin: `${hero.x + 30}px 0px` }}>
          <WallShadow x={hero.x + 30} y={WALL_BASE - 30 + (hero.dy ?? 0)} h={hero.h * 1.22} pose={hero.pose} softness={7} opacity={0.75} />
        </div>
      </Layer>
      {/* пол у стены */}
      <Layer dx={P(0.45)}>
        <div style={{ position: "absolute", left: -200, right: -200, top: WALL_BASE - 40, bottom: 0, background: "linear-gradient(180deg, rgba(14,9,6,0) 0%, rgba(14,9,6,0.9) 7%, #0b0705 30%, #060403 100%)" }} />
        <div style={{ position: "absolute", left: -100, top: WALL_BASE - 60, width: 1280, height: 520, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(${rgb},${0.22 * light}) 0%, rgba(${rgb},0) 65%)`, mixBlendMode: "screen" }} />
        {/* герой у стены, освещён огнём спереди */}
        <div style={{ position: "absolute", inset: 0, transform: `scaleX(${hero.flip})`, transformOrigin: `${hero.x}px 0px` }}>
          <Man x={hero.x} y={WALL_BASE + 10 + (hero.dy ?? 0)} h={hero.h} pose={hero.pose} rim={fireC} rimDir={hero.flip >= 0 ? 1 : -1} rimWidth={2.4} color="#120a06" far="#1a0f09" />
        </div>
        <div style={{ position: "absolute", left: hero.x - 70 * k, top: WALL_BASE + 2, width: 140 * k, height: 18 * k, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 70%)" }} />
      </Layer>
      {/* задний ряд узников */}
      <Layer dx={P(0.7)}>
        {ROWS.map((p, i) => (p.row === 1 ? <BackPerson key={i} id={`${id}-${i}`} x={p.x} y={p.y} h={p.h} turn={states[i].turn} tilt={states[i].tilt} shake={states[i].shake} rise={states[i].rise} armUp={states[i].arm} rim={fireC} rimA={0.35} lit={0.75 * light} blur={0.6} /> : null))}
      </Layer>
      <Haze t={t} opacity={0.08} seed={7} y={900} h={700} count={4} color={red > 0.5 ? "255,110,60" : "255,160,100"} />
      {/* передний ряд узников */}
      <Layer dx={P(1.2)}>
        {ROWS.map((p, i) => (p.row === 0 ? <BackPerson key={i} id={`${id}-${i}`} x={p.x} y={p.y} h={p.h} turn={states[i].turn} tilt={states[i].tilt} shake={states[i].shake} rise={states[i].rise} armUp={states[i].arm} rim={fireC} rimA={0.3} lit={0.9 * light} blur={3} /> : null))}
        <Embers t={t} src={{ x: 540, y: 2000 }} spread={1100} rise={1500} count={14} seed={31} size={1.4} opacity={0.75} color={red > 0.5 ? "#FF8A50" : "#FFC070"} />
      </Layer>
      {/* тон: глубокие тени, к угрозе — красно-оранжевый */}
      <Tint color="#2a3550" mode="soft-light" opacity={0.35 * (1 - red)} />
      <Tint color="#FF4A1A" mode="multiply" opacity={0.42 * red} />
      <Tint color="#FF6A2A" mode="soft-light" opacity={0.35 * red} />
      <Vignette strength={0.86 + red * 0.08} />
    </AbsoluteFill>
  );
};
