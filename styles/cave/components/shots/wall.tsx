// Кадр «wall» (15.88–20.74 c). Крупно стена снизу, из-за спин узников: по ней проплывают большие мягкие тени
// лошади, кувшина и статуи человека (носильщики за кадром, та же геометрия огня и ширмы, что в «fire»).
// На переднем плане затылки узников; правый ~1.3–2.4 c (17.2–18.3) медленно тянет руку к тени лошади и ведёт за ней.
// Титр «Тени — весь их мир» проявляется в 2.4 c (18.3, «Для них тени…»).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Dust, Title, Vignette } from "../World";
import { CaveStage, type Bearer, type Prisoner } from "../a/world";
import { lerpCam, type Cam } from "../a/stage";

const CAM_A: Cam = { x: 0.02, y: 0.5, z: 7.88, pitch: -33, f: 1000, cy: 960 };
const CAM_B: Cam = { x: 0.2, y: 0.52, z: 7.98, pitch: -33.5, f: 1000, cy: 960 };

// x0 = −3.4 м при t0; скорость 0.4 м/с → тень плывёт ~250 px/с
const BEARERS: Bearer[] = [
  { prop: "amphora", t0: -7.3, speed: 0.4, seed: 2.2 },
  { prop: "horse", t0: -4.8, speed: 0.4, seed: 0.4 },
  { prop: "statue", t0: -2.3, speed: 0.4, seed: 1.3 },
];

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const k = interpolate(frame, [0, durationInFrames + 14], [0, 1], { ...cl, easing: EASE.inOut });
  const cam = lerpCam(CAM_A, CAM_B, k);
  // рука: из покоя вверх-влево к тени, потом медленно ведёт за ней
  const up = interpolate(t, [1.3, 2.4], [0, 1], { ...cl, easing: EASE.inOut });
  const follow = interpolate(t, [2.4, 4.9], [0, 1], cl);
  const rest = { x: 33, y: -18 };
  const target = { x: 4 + follow * 38 + noise2D("reach", t * 0.6, 0) * 2, y: -118 + follow * 4 };
  const reach = { x: rest.x + (target.x - rest.x) * up, y: rest.y + (target.y - rest.y) * up };
  const look = interpolate(t, [0.6, 2.0], [0, 1], { ...cl, easing: EASE.inOut });
  const prisoners: Prisoner[] = [
    { x: -0.85, z: 9.45, slump: 0.3, tilt: -2 + look * 6, seed: 1, stake: { x: 30, y: 16 } },
    { x: 1.0, z: 9.5, slump: 0.35, tilt: 4 - look * 5, seed: 3, stake: { x: 32, y: 16 } },
    { x: 0.12, z: 9.4, slump: 0.05 - up * 0.1, tilt: 2 - up * 5, lean: 2 * up, seed: 2, reach, stake: { x: 24, y: 16 } },
    ...[-1.5, -0.65, 0.9, 1.7].map((x, i) => ({ x, z: 10.3, slump: 0.2 + (i % 2) * 0.2, tilt: ((i * 5) % 7) - 3, seed: 10 + i })),
  ];
  const title = (scene.data?.title as string) ?? "";
  const tp = interpolate(t, [2.4, 3.3], [0, 1], { ...cl, easing: EASE.out });
  return (
    <AbsoluteFill style={{ background: "#050302" }}>
      <CaveStage
        id="wall"
        cam={cam}
        bearers={BEARERS}
        bt={t}
        wallLight={1}
        showFire={false}
        showParapet={false}
        wall={{ x0: -4.5, x1: 4.5, y0: 0, y1: 9, k: 150 }}
        prisoners={prisoners}
        prisonerRim="rgba(255,170,95,0.55)"
        wallLz={1.4}
      >
        <Dust count={24} seed={9} area={{ x: 40, y: 500, w: 1000, h: 800 }} opacity={0.32} color="#FFC890" />
      </CaveStage>
      <Vignette strength={0.7} />
      {title && <Title text={title} p={tp} top={270} size={104} />}
    </AbsoluteFill>
  );
};
export default Shot;
