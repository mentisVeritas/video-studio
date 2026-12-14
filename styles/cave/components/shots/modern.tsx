// Кадр «modern» (сцена 10, 49.78–54.56 c): «Прошло две тысячи четыреста лет. Пещера никуда не делась.»
// Та же композиция, что у узников, но сегодня: тёмная комната, ряды людей со спины (стулья, диван),
// у каждого телефон, провода зарядок сходятся к фильтру на полу, как цепи. На стене огромный экран
// с лентой «теней». Холодный голубой свет. Камера движка + параллакс слоёв (стена −1.5 %, ряды ±3 %).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { tween } from "../../../../src/components/Motion";
import { Dust, Title, Vignette } from "../World";
import { Cable, COLD, FeedScreen, Glow, PhoneViewer, PlasterWall, PowerStrip } from "../d/Modern";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Спинка стула перед дальним зрителем (закрывает низ спины). */
const ChairBack: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <div style={{ position: "absolute", left: x - 38 * k, top: y - 40 * k, width: 76 * k, height: 70 * k, borderRadius: `${10 * k}px ${10 * k}px ${4 * k}px ${4 * k}px`, background: "linear-gradient(180deg,#132238 0%,#060A12 40%)", boxShadow: `inset 0 ${2 * k}px ${2 * k}px rgba(140,200,255,0.35)` }} />
);

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const u = interpolate(frame, [0, durationInFrames + 14], [0, 1], clamp);
  const title = (scene.data?.title as string | undefined) ?? "";
  const kicker = scene.data?.kicker as string | undefined;
  const tp = tween(frame, 10, 24);

  // параллакс: дальний план влево, ближний вправо
  const farX = -16 * u;
  const midX = -4 * u;
  const nearX = 30 * u;

  const S = { x: 110, y: 450, w: 860, h: 560 }; // экран на стене

  const backRow = [150, 330, 540, 750, 930];
  const sofa = [330, 540, 750];
  const front = [{ x: 150, side: 1 as const }, { x: 560, side: -1 as const }, { x: 960, side: 1 as const }];

  return (
    <AbsoluteFill style={{ background: COLD.room, overflow: "hidden" }}>
      {/* ── дальний план: стена, экран, свет на полу ── */}
      <AbsoluteFill style={{ transform: `translateX(${farX}px)` }}>
        <PlasterWall id="modern" lit={{ x: 540, y: 730, r: 900, opacity: 0.9 }} />
        {/* пол: темнее, с отражением экрана */}
        <div style={{ position: "absolute", left: -60, right: -60, top: 1180, bottom: -40, background: "linear-gradient(180deg,#07101C 0%,#03060B 55%,#020306 100%)" }} />
        <div style={{ position: "absolute", left: S.x + 60, top: 1190, width: S.w - 120, height: 260, background: `linear-gradient(180deg, ${COLD.screen}55 0%, ${COLD.screen}00 100%)`, filter: "blur(18px)", opacity: 0.6 }} />
        <FeedScreen x={S.x} y={S.y} w={S.w} h={S.h} t={t + 3} />
        {/* луч экрана в комнату и пыль в нём */}
        <div style={{ position: "absolute", left: 0, top: S.y + S.h - 60, width: 1080, height: 900, background: `radial-gradient(ellipse 60% 70% at 50% 0%, ${COLD.glow}30 0%, ${COLD.glow}00 70%)`, mixBlendMode: "screen" }} />
        {/* объёмные лучи от экрана к зрителям */}
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen", filter: "blur(26px)" }}>
          <defs>
            <linearGradient id="beam-modern" x1="0" y1={S.y + S.h} x2="0" y2={1700} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#6FB2FF" stopOpacity={0.32} />
              <stop offset="1" stopColor="#6FB2FF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <polygon points={`${S.x + 40},${S.y + S.h} ${S.x + 300},${S.y + S.h} ${S.x + 120},1700 ${S.x - 260},1700`} fill="url(#beam-modern)" />
          <polygon points={`${S.x + 360},${S.y + S.h} ${S.x + 520},${S.y + S.h} ${S.x + 620},1700 ${S.x + 300},1700`} fill="url(#beam-modern)" opacity={0.8} />
          <polygon points={`${S.x + S.w - 300},${S.y + S.h} ${S.x + S.w - 40},${S.y + S.h} ${S.x + S.w + 260},1700 ${S.x + S.w - 120},1700`} fill="url(#beam-modern)" />
        </svg>
        <Dust count={28} color="#BFE2FF" seed={21} area={{ x: 120, y: 1000, w: 840, h: 520 }} opacity={0.35} />
      </AbsoluteFill>

      {/* ── дальний ряд на стульях ── */}
      <AbsoluteFill style={{ transform: `translateX(${farX * 0.6 + midX}px)` }}>
        {backRow.map((x, i) => (
          <React.Fragment key={i}>
            <PhoneViewer x={x} y={1250} h={190} side={i % 2 ? -1 : 1} seed={i + 1} blur={1.8} showPhone={i === 0 || i === 4} />
            <ChairBack x={x} y={1262} k={1.9} />
          </React.Fragment>
        ))}
      </AbsoluteFill>

      {/* дымка воздуха между рядами (глубина) */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1000, height: 420, background: "linear-gradient(180deg, rgba(40,90,160,0) 0%, rgba(40,90,160,0.16) 55%, rgba(40,90,160,0) 100%)", pointerEvents: "none" }} />

      {/* ── средний ряд на диване, провода к фильтру на полу ── */}
      <AbsoluteFill style={{ transform: `translateX(${midX}px)` }}>
        {sofa.map((x, i) => (
          <PhoneViewer key={i} x={x} y={1500} h={290} side={i === 1 ? 1 : i === 0 ? -1 : 1} seed={10 + i} turn={i === 2 ? 0.55 : 0} />
        ))}
        {/* свет телефона на щеке повернувшегося зрителя */}
        <Glow x={812} y={1268} rx={30} color="#BFE4FF" opacity={0.35} />
        {/* диван */}
        <div style={{ position: "absolute", left: 160, top: 1420, width: 760, height: 170, borderRadius: "46px 46px 18px 18px", background: "linear-gradient(180deg,#16263D 0%,#0A121E 30%,#05080E 100%)", boxShadow: "inset 0 3px 3px rgba(150,205,255,0.35), 0 30px 60px rgba(0,0,0,0.6)" }} />
        <div style={{ position: "absolute", left: 120, top: 1470, width: 80, height: 150, borderRadius: 30, background: "linear-gradient(180deg,#14233A 0%,#05080E 60%)" }} />
        <div style={{ position: "absolute", left: 880, top: 1470, width: 80, height: 150, borderRadius: 30, background: "linear-gradient(180deg,#14233A 0%,#05080E 60%)" }} />
        {/* провода: от рук через спинку дивана вниз к фильтру */}
        {sofa.map((x, i) => (
          <Cable key={i} x1={x + (i === 0 ? -133 : 133)} y1={1410} x2={540 + (i - 1) * 40} y2={1660} sag={60} w={6} seed={i + 3} />
        ))}
        <PowerStrip x={540} y={1672} w={230} />
      </AbsoluteFill>

      {/* ── ближний ряд: крупные силуэты, края кадра, провода уходят вниз ── */}
      <AbsoluteFill style={{ transform: `translateX(${nearX}px)` }}>
        {front.map((f, i) => (
          <React.Fragment key={i}>
            <PhoneViewer x={f.x} y={2000} h={440} side={f.side} seed={20 + i} blur={3.5} />
            <Cable x1={f.x + f.side * 202} y1={1850} x2={f.x + f.side * 120} y2={1990} sag={60} w={10} seed={i + 9} />
          </React.Fragment>
        ))}
      </AbsoluteFill>

      <Vignette strength={0.7} color="0,2,8" />
      {title && <Title text={title} kicker={kicker} p={tp} top={250} size={104} color="#EAF5FF" />}
    </AbsoluteFill>
  );
};

export default Shot;
