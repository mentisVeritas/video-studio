// Кадр «prisoners» (3.29–9.17 c). Общий план со спины: два ряда узников, ошейники и цепи к кольцам в полу,
// перед ними огромная пустая стена в тусклом тёплом отсвете (огонь за кадром, сзади — его ещё не показываем).
// 0–3.4 c — медленный боковой проезд камеры (параллакс рядов относительно стены).
// 3.4–5.4 c — кран вверх и вперёд над головами: узники уходят вниз, к «только стену» (7.4–7.9 абс., 4.1–4.6 лок.) стена заполняет кадр.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Dust, Vignette } from "../World";
import { CaveStage } from "../a/world";
import { lerpCam, type Cam } from "../a/stage";

const CAM_A: Cam = { x: -0.7, y: 1.2, z: 7.3, pitch: -4, f: 1150, cy: 960 };
const CAM_B: Cam = { x: 0.35, y: 1.25, z: 7.45, pitch: -5, f: 1150, cy: 960 };
const CAM_C: Cam = { x: 0.5, y: 3.0, z: 8.6, pitch: -21, f: 1050, cy: 960 };

const Shot: React.FC<SceneProps<ShotScene>> = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const a = interpolate(t, [0, 3.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut });
  const c = interpolate(t, [3.3, 5.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut });
  const cam = lerpCam(lerpCam(CAM_A, CAM_B, a), CAM_C, c);
  // стена чуть «просыпается» к концу (монотонно, медленно)
  const light = interpolate(t, [0, 5.5], [0.6, 0.78], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#050302" }}>
      <CaveStage id="prisoners" cam={cam} wallLight={light} showFire={false} showBearers={false} wall={{ x0: -6, x1: 6, y0: 0, y1: 9.5, k: 110 }} prisonerRim="rgba(255,160,85,0.5)" wallLz={0.9} bandDark={0.6}>
        <Dust count={22} seed={5} area={{ x: 60, y: 200, w: 960, h: 1100 }} opacity={0.28} color="#FFC890" />
      </CaveStage>
      <Vignette strength={0.75} />
    </AbsoluteFill>
  );
};
export default Shot;
