// Кадр «cb» (24–34 c): офис ЦБ — аналитик у большого монитора (24.0–25.6), затем экран крупно (реальный cb.html):
// клик по жалобе SHERZOD M., ~26.3 точка краснеет с ударной волной («жалоба»), ~27.5 наезд в кольцо
// (сборщик красный, 4 карты оранжевые «под наблюдением», зелёные рёбра втекают, красные вытекают), ~29.5 баннер.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { ScreenView } from "../cb/ScreenView";
import { OfficeShot } from "../cb/Analyst";
import { T } from "../cb/timeline";
import { useDashText } from "../cb/text";

const Shot: React.FC<SceneProps<ShotScene>> = ({ start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (start + frame) / fps;
  const text = useDashText();
  return <AbsoluteFill style={{ background: "#03060d" }}>{t < T.cut ? <OfficeShot t={t} text={text} /> : <ScreenView t={t} text={text} />}</AbsoluteFill>;
};
export default Shot;
