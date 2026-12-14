// Кадр «chat» (25–33 c): чат Shoshilma на экране — вопрос AI (25.4), голосовой ответ Дилором (28.6–33.2)
// с волной записи и расшифровкой по словам. Короткая вставка: Дилором говорит в телефон (29.5–30.7).
import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { LightLeak, Vignette } from "../Cinema";
import { Dilorom } from "../Characters";
import { ChatStage } from "../phone-shots/ChatStage";
import { Kitchen, kf, otherShotData, seg, useTime } from "../phone-shots/common";

/** Вставка с Дилором (можно отключить, если не нужна). */
const INSERT: [number, number] | null = [29.5, 30.7];

const DiloromInsert: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#2A1A0E" }}>
    <Kitchen blur={kf(t, [29.5, 30.7], [9, 11])} dx={-120 - (t - 29.5) * 20} scale={1.08 + (t - 29.5) * 0.015} mood={1} bokeh={0.6} />
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "flex-start", paddingLeft: 560, transform: `scale(${1 + (t - 29.5) * 0.02})`, transformOrigin: "40% 60%" }}>
      <Dilorom height={900} mood="worried" holding="phone-hand" talking facing="right" />
    </AbsoluteFill>
    <LightLeak x={0.85} y={0.2} size={1.1} opacity={0.4} />
    <Vignette strength={0.55} />
  </AbsoluteFill>
);

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const { fps } = useVideoConfig();
  const t = useTime(start);
  const d = (scene.data ?? {}) as Record<string, string>;
  const s0 = start / fps;
  // фокус-перевод в начале: фон резче → фокус на телефон
  const bgBlur = 9 + 7 * seg(t, 25.0, 25.9);
  const insFrom = INSERT ? Math.round((INSERT[0] - s0) * fps) : 0;
  const insDur = INSERT ? Math.round((INSERT[1] - s0) * fps) - insFrom : 0;
  return (
    <AbsoluteFill>
      <ChatStage t={t} bgBlur={bgBlur} data={{ greeting: otherShotData("rewind", { greeting: "давайте убедимся, что всё в порядке" }).greeting, question: d.question, answer: d.answer }} />
      {INSERT ? (
        <Sequence from={insFrom} durationInFrames={insDur} layout="none">
          <DiloromInsert t={t} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
export default Shot;
