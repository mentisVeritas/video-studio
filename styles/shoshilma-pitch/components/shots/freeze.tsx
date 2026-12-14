// Кадр «freeze» (34–41 c): через плечо аналитика: решение за человеком, курсор идёт к кнопке (34.0–35.0), затем экран ЦБ: курсор к «❄ Заморозить»,
// клик ~36.0, мягкий голубой импульс по картам кольца, ~37.0 тост с data.result, ~39.0 клик «📣 Предупредить банки».
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { ScreenView } from "../cb/ScreenView";
import { DecideShot } from "../cb/Analyst";
import { T } from "../cb/timeline";
import { useDashText } from "../cb/text";

const Shot: React.FC<SceneProps<ShotScene>> = ({ start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (start + frame) / fps;
  const text = useDashText();
  return <AbsoluteFill style={{ background: "#03060d" }}>{t < T.screen2 ? <DecideShot t={t} text={text} /> : <ScreenView t={t} text={text} />}</AbsoluteFill>;
};
export default Shot;
