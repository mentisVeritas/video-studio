// Кадр «fire» (9.17–15.88 c) — главный кадр: устройство пещеры.
// Высокий общий план из-за костра: костёр внизу, вдоль ширмы идут носильщики со статуэтками на шестах,
// за ширмой ряды узников, на дальней стене — тени статуэток (проекция из точки огня, синхронно с шагом).
// 0.0 c — склейка на общий план, огонь виден сразу («За их спинами горит огонь», 9.24–10.9);
// носильщик с лошадью уже входит слева; ~2.1 c (11.3) его тень выходит на стену («Мимо проносят» 11.6);
// 3.5 c — вторая тень (кувшин), 4.1 c (13.3) «на стене пляшут их тени» — две тени на стене, ~5 c — третья (статуя).
// Камера: медленный подъём и отъезд (параллакс слоёв), без зума всей сцены.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Dust, Vignette } from "../World";
import { CaveStage, FIRE, type Bearer } from "../a/world";
import { lerpCam, project, type Cam } from "../a/stage";

const CAM_A: Cam = { x: -0.15, y: 4.45, z: -0.7, pitch: 13.5, f: 1300, cy: 770 };
const CAM_B: Cam = { x: 0.15, y: 4.75, z: -1.3, pitch: 14.5, f: 1300, cy: 770 };

export const FIRE_BEARERS: Bearer[] = [
  { prop: "horse", t0: -0.9, speed: 0.7, seed: 0.4 },
  { prop: "amphora", t0: 0.9, speed: 0.7, seed: 1.9 },
  { prop: "statue", t0: 2.4, speed: 0.7, seed: 3.1 },
  { prop: "tree", t0: 3.9, speed: 0.7, seed: 0.8 },
];

const Shot: React.FC<SceneProps<ShotScene>> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const k = interpolate(frame, [0, durationInFrames + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut });
  const cam = lerpCam(CAM_A, CAM_B, k);
  const fp = project(cam, FIRE);
  const heat = interpolate(frame, [0, 30], [0.9, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#050302" }}>
      <CaveStage id="fire" cam={cam} bearers={FIRE_BEARERS} bt={t} wallLight={1} heat={heat} wall={{ x0: -8, x1: 8, y0: 0, y1: 10, k: 90 }}>
        {/* объёмный свет: дымный воздух над огнём светится к стене */}
        <div style={{ position: "absolute", inset: 0, filter: "blur(40px)", mixBlendMode: "screen", opacity: 0.24 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              clipPath: `polygon(${fp.x - 70}px ${fp.y}px, ${fp.x + 70}px ${fp.y}px, 1250px 220px, -170px 220px)`,
              background: `linear-gradient(0deg, rgba(255,150,70,0) ${((1920 - fp.y) / 1920) * 100}%, rgba(255,150,70,0.55) ${((1920 - fp.y) / 1920) * 100 + 6}%, rgba(255,130,60,0.14) 70%, rgba(255,130,60,0) 88%)`,
            }}
          />
        </div>
        <Dust count={26} seed={14} area={{ x: 80, y: 300, w: 920, h: 900 }} opacity={0.35} color="#FFC890" />
      </CaveStage>
      <Vignette strength={0.7} />
    </AbsoluteFill>
  );
};
export default Shot;
