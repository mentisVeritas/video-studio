// Кадр «hook» (0–3.29 c). Полная тьма; в 0.2 c загорается свеча (пламя вырастает за 9 кадров, малая площадь),
// свет медленно растекается по каменной стене (0.25–2.1 c, монотонно). Между свечой и стеной стоит человек в профиль,
// за ним на стене его огромная мягкая тень — центральная проекция из точки пламени, колышется вместе с пламенем.
// 0.9–2.6 c человек медленно поднимает руку к своей тени — тень повторяет жест синхронно.
// Титр: kicker «Платон · 380 до н. э.» с 0.9 c, «Мир или тени?» с 1.2 c.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Dust, Flame, POSES, RockWall, Title, Vignette, blendPose, flicker } from "../World";
import { BodyG, Sprite } from "../a/people";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const CANDLE = { x: 330, y: 1530, s: 0.78 };
const FLAME = { x: CANDLE.x, y: CANDLE.y - 220 * CANDLE.s - 40 * CANDLE.s }; // центр пламени
const MAN = { x: 500, y: 1560, h: 560 };
const M = 2.15; // увеличение тени (стена далеко за человеком)

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ign = interpolate(t, [0.2, 0.5], [0, 1], { ...cl, easing: EASE.out });
  const spread = interpolate(t, [0.25, 2.1], [0, 1], { ...cl, easing: EASE.inOut });
  const fl = flicker(frame, fps, 5, 0.04);
  // пламя колышется → источник света смещается → тень «дышит»
  const jx = noise2D("hookL", t * 1.2, 0) * 14 + noise2D("hookL2", t * 2.9, 1) * 5;
  const jy = noise2D("hookLy", t * 1.0, 3) * 6;
  const L = { x: FLAME.x + jx, y: FLAME.y + jy };
  const m = M * (1 + noise2D("hookM", t * 0.9, 5) * 0.025);

  const raise = interpolate(t, [0.9, 2.6], [0, 1], { ...cl, easing: EASE.inOut });
  const pose = blendPose(
    { ...POSES.stand, head: 14, torso: 3, armNear: [10, 12], armFar: [-4, 10] },
    { torso: -1, head: -8, armNear: [62, 62], armFar: [-4, 12], legNear: [3, -2], legFar: [-3, -2] },
    raise,
  );
  const sway = noise2D("hookMan", t * 0.35, 0) * 4;
  const man = { x: MAN.x + sway, y: MAN.y };
  // тень: каждая точка P → L + (P − L)·m
  const sx = L.x + (man.x - L.x) * m;
  const sy = L.y + (man.y - L.y) * m;

  const kp = interpolate(t, [0.9, 1.6], [0, 1], { ...cl, easing: EASE.out });
  const tp = interpolate(t, [1.2, 2.0], [0, 1], { ...cl, easing: EASE.out });

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <RockWall id="hook-wall" light={{ x: L.x + 120, y: L.y - 120, z: 300, intensity: 1.55 * spread * fl, falloff: 260 + spread * 1500, color: "#FFB466" }} seed={11} scale={0.9} />
      {/* тёплый отсвет вокруг свечи */}
      <div
        style={{
          position: "absolute",
          left: L.x - 900,
          top: L.y - 1000,
          width: 1900,
          height: 1700,
          borderRadius: "50%",
          background: "radial-gradient(ellipse at 47% 59%, rgba(255,170,80,0.55) 0%, rgba(255,130,50,0.28) 30%, rgba(255,110,40,0.08) 55%, rgba(0,0,0,0) 70%)",
          mixBlendMode: "screen",
          opacity: spread * fl,
        }}
      />
      {/* огромная тень человека на стене (под тёплым светом, multiply) */}
      <div style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", opacity: 0.93 * spread }}>
        <Sprite x={sx} y={sy} h={MAN.h * m} facing={1} filter="blur(9px)">
          <BodyG pose={pose} color="#000" />
        </Sprite>
      </div>
      {/* каменный уступ-пол */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1500, bottom: 0, background: "linear-gradient(180deg, #120a05 0%, #070402 40%, #000 100%)" }} />
      <div
        style={{
          position: "absolute",
          left: CANDLE.x - 500,
          top: 1480,
          width: 1000,
          height: 160,
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(255,150,70,0.38) 0%, rgba(255,110,40,0.1) 45%, rgba(0,0,0,0) 70%)",
          opacity: spread,
        }}
      />
      {/* человек: силуэт с тёплым контровым светом со стороны свечи */}
      <Sprite x={man.x} y={man.y} h={MAN.h} facing={1} filter={`drop-shadow(-5px -2px 3px rgba(255,170,90,${0.75 * spread}))`}>
        <BodyG pose={pose} color="#0b0604" />
      </Sprite>
      {/* полная тьма до зажигания: всё, кроме пламени, проявляется вместе со светом */}
      <AbsoluteFill style={{ background: "#000", opacity: 1 - Math.max(0.25 * ign, spread) }} />
      {/* свеча: воск проявляется в собственном свете, пламя вырастает из фитиля */}
      <div style={{ position: "absolute", inset: 0, filter: `brightness(${0.03 + 0.97 * Math.max(0.6 * ign, spread)})` }}>
        <CandleBody />
      </div>
      {ign > 0 && <Flame x={CANDLE.x} y={CANDLE.y - 220 * CANDLE.s - 16 * CANDLE.s} h={70 * CANDLE.s * ign} seed={4} />}
      <Dust count={18} seed={21} area={{ x: 100, y: 700, w: 700, h: 800 }} opacity={0.35 * spread} color="#FFD8A0" />
      <Vignette strength={0.8} />
      <Title text={(scene.data?.title as string) ?? ""} kicker={scene.data?.kicker as string | undefined} p={tp} kp={kp} top={270} size={112} />
    </AbsoluteFill>
  );
};

/** Воск без пламени (видно в отсвете ещё до зажигания — чуть-чуть). */
const CandleBody: React.FC = () => {
  const W = 70 * CANDLE.s;
  const H = 220 * CANDLE.s;
  const s = CANDLE.s;
  return (
    <>
      <div style={{ position: "absolute", left: CANDLE.x - W / 2, top: CANDLE.y - H, width: W, height: H, borderRadius: `${W * 0.12}px ${W * 0.12}px ${W * 0.08}px ${W * 0.08}px`, background: "linear-gradient(90deg,#6b5236 0%,#e9d3a8 38%,#fff1cf 52%,#c9a978 75%,#4d3a26 100%)" }} />
      {/* натёки воска */}
      <div style={{ position: "absolute", left: CANDLE.x - W / 2 + 6 * s, top: CANDLE.y - H + 4 * s, width: 9 * s, height: 46 * s, borderRadius: 6 * s, background: "linear-gradient(90deg,#f6e2b8,#d2b282)" }} />
      <div style={{ position: "absolute", left: CANDLE.x - W / 2, top: CANDLE.y - H - 4 * s, width: W, height: 14 * s, borderRadius: "50%", background: "radial-gradient(ellipse at 50% 40%,#fff4d8 0%,#d9b984 70%)" }} />
      <div style={{ position: "absolute", left: CANDLE.x - 2 * s, top: CANDLE.y - H - 20 * s, width: 4 * s, height: 18 * s, background: "#1a0f08", borderRadius: 2 * s }} />
      {/* подсвечник-камень */}
      <div style={{ position: "absolute", left: CANDLE.x - 70 * s, top: CANDLE.y - 8 * s, width: 140 * s, height: 40 * s, borderRadius: "45% 55% 30% 30%", background: "radial-gradient(ellipse at 50% 10%, #8a5a34 0%, #3a2414 45%, #0e0805 90%)" }} />
    </>
  );
};

export default Shot;
