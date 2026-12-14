// Кадр «question» (сцена 11, 54.56–56.55 c): «Какие тени видишь ты?»
// Крупно: человек со спины с телефоном (видна тёмная спинка телефона в ореоле экрана). Свет из-за камеры
// отбрасывает на стену его огромную мягкую тень. Наезд: тень растёт быстрее человека (параллакс слоёв).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE, tween } from "../../../../src/components/Motion";
import { Dust, Title, Vignette } from "../World";
import { COLD, Glow, PlasterWall } from "../d/Modern";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Человек с телефоном у лица (свой силуэт крупного плана: покатые плечи, волосы, уши).
 *  shadow — версия для тени на стене (чёрная, без света). */
const HAIR = [
  [-110, -95, 42], [-70, -138, 46], [-20, -158, 48], [35, -152, 46], [85, -125, 44], [118, -80, 36], [-125, -40, 30], [128, -30, 28],
] as const;
const Person: React.FC<{ shadow?: boolean; tilt: number }> = ({ shadow = false, tilt }) => {
  const body = shadow ? "#000" : COLD.body;
  const P = { x: 745, y: 1300 }; // телефон
  const H = { x: 520, y: 1315 }; // центр головы
  return (
    <>
      {!shadow && <Glow x={640} y={1330} rx={320} ry={270} color="#5AA8FF" opacity={0.6} />}
      {!shadow && <Glow x={P.x - 60} y={P.y + 10} rx={210} color="#A6D8FF" opacity={0.7} />}
      <svg style={{ position: "absolute", inset: 0, overflow: "visible", filter: shadow ? undefined : `drop-shadow(0 -4px 3px ${COLD.rim})` }} width="100%" height="100%">
        {/* плечи и шея */}
        <path d="M 458 1430 C 455 1492 432 1530 330 1568 C 205 1606 112 1660 72 1762 L 28 1990 L 1012 1990 L 972 1762 C 942 1672 862 1610 716 1568 C 616 1534 590 1492 586 1430 Z" fill={body} />
        {/* голова: уши, овал, волосы */}
        <g transform={`rotate(${tilt} ${H.x} ${H.y + 120})`}>
          <ellipse cx={H.x - 128} cy={H.y + 20} rx={24} ry={46} fill={body} />
          <ellipse cx={H.x + 128} cy={H.y + 20} rx={24} ry={46} fill={body} />
          <ellipse cx={H.x} cy={H.y} rx={132} ry={158} fill={body} />
          {HAIR.map(([dx, dy, r], i) => (
            <circle key={i} cx={H.x + dx * 0.84} cy={H.y + dy * 0.84} r={r} fill={body} />
          ))}
        </g>
        {/* предплечье и кисть */}
        <path d={`M 905 1990 Q 835 1620 ${P.x + 4} ${P.y + 96}`} fill="none" stroke={body} strokeWidth={80} strokeLinecap="round" />
        <ellipse cx={P.x + 2} cy={P.y + 72} rx={46} ry={54} fill={body} />
      </svg>
      {/* телефон: к нам тёмной спинкой, по краям светится экран */}
      <div
        style={{
          position: "absolute",
          left: P.x - 52,
          top: P.y - 92,
          width: 104,
          height: 184,
          borderRadius: 18,
          background: shadow ? "#000" : "linear-gradient(160deg,#1C2C44 0%,#070C16 70%)",
          transform: "rotate(-10deg)",
          boxShadow: shadow ? undefined : `0 0 0 3px #9CD4FF, 0 0 36px 6px #6FB6FF`,
        }}
      >
        {!shadow && <div style={{ position: "absolute", left: 14, top: 14, width: 26, height: 26, borderRadius: 8, background: "#03060B", boxShadow: "inset 0 0 0 2px #22344E" }} />}
      </div>
    </>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const u = interpolate(frame, [0, durationInFrames + 14], [0, 1], { ...clamp, easing: EASE.inOut });
  const title = (scene.data?.title as string | undefined) ?? "";
  const tp = tween(frame, 6, 22);
  const tilt = 5 + noise2D("qtilt", t * 0.3, 0) * 2.5;

  // тень: масштаб 1.77 относительно точки проекции (468, 1824) → голова тени ≈ (560, 930); растёт до 1.88
  const ss = 1.77 + 0.11 * u;
  const ps = 1 + 0.03 * u;

  return (
    <AbsoluteFill style={{ background: COLD.room, overflow: "hidden" }}>
      <PlasterWall id="question" lit={{ x: 520, y: 1050, r: 1150, opacity: 1 }} base="#0B1828" />
      {/* свет из-за камеры на стене */}
      <Glow x={540} y={950} rx={760} ry={820} color="#2F5F95" opacity={0.55} />
      {/* огромная тень на стене */}
      <AbsoluteFill style={{ transform: `scale(${ss})`, transformOrigin: "468px 1824px", filter: "blur(9px)", opacity: 0.88, mixBlendMode: "multiply" }}>
        <Person shadow tilt={tilt} />
      </AbsoluteFill>
      {/* отсвет телефона на стене перед ним, внутри тени */}
      <Glow x={900} y={980} rx={220} color="#4E9BFF" opacity={0.22} />
      <Dust count={22} color="#CFE8FF" seed={33} area={{ x: 80, y: 500, w: 920, h: 900 }} opacity={0.3} />
      {/* человек */}
      <AbsoluteFill style={{ transform: `scale(${ps})`, transformOrigin: "520px 1950px" }}>
        <Person tilt={tilt} />
      </AbsoluteFill>
      <Vignette strength={0.72} color="0,2,8" />
      {/* узкий контейнер: перенос «Какие тени / видишь ты?» без висячего слова */}
      {title && (
        <div style={{ position: "absolute", left: 100, right: 100, top: 0, bottom: 0 }}>
          <Title text={title} p={tp} top={250} size={108} color="#EAF5FF" />
        </div>
      )}
    </AbsoluteFill>
  );
};

export default Shot;
