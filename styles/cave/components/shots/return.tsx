// Кадр «return» (39.70–45.84 c, 184 кадра): «Он возвращается, чтобы рассказать остальным.
// Но ему не верят (~43.0). Над ним смеются (~44.4)».
// Снова тёмная пещера — резкий контраст с солнцем. Камера за спинами узников. Герой входит справа из темноты,
// встаёт у стены и показывает к выходу. Узники по очереди поворачивают головы (~42.4 c), на «не верят»
// качают головами, на «смеются» трясутся плечи, головы запрокидываются; на стене — тени смеющихся голов.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { blendPose, POSES, type Pose } from "../World";
import { CaveFront, HERO_X, ROWS, type PState } from "../b/front";
import { kf, seg } from "../b/kit";
import { STAND } from "../b/side";

const WALK_END = 58; // 41.63 c — остановился
const POINT = 60; // 41.70 c — показывает к выходу («рассказать остальным»)
const TURN = 66; // 41.9 c — головы начинают поворачиваться
const DOUBT = 96; // 42.9 c — «не верят»
const LAUGH = 140; // 44.37 c — «смеются»

const POINT_UP: Pose = { torso: 2, head: -8, armNear: [138, 6], armFar: [10, 16], legNear: [10, -3], legFar: [-8, -3] };
const SLUMP: Pose = { torso: 8, head: 16, armNear: [6, 10], armFar: [-4, 12], legNear: [6, -3], legFar: [-6, -3] };

const Shot: React.FC<SceneProps<ShotScene>> = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  // шаги: от правого края к стене, походка гаснет к остановке
  const walk = 1 - seg(f, WALK_END - 14, WALK_END);
  const phase = Math.sin(t * Math.PI * 2 * 0.95);
  const walkPose = blendPose(POSES.walk1, POSES.walk2, (phase + 1) / 2);
  let pose = blendPose(STAND, walkPose, walk);
  pose = blendPose(pose, POINT_UP, seg(f, POINT, POINT + 14));
  // жест настойчивее на «не верят», потом рука медленно опускается
  pose = { ...pose, armNear: [(pose.armNear?.[0] ?? 0) + Math.sin(Math.max(0, f - POINT - 14) / 30 * Math.PI * 2 / 1.1) * 6 * seg(f, POINT + 14, POINT + 24) * (1 - seg(f, LAUGH, LAUGH + 10)), pose.armNear?.[1] ?? 0] };
  pose = blendPose(pose, SLUMP, seg(f, LAUGH + 8, 184));
  const x = kf(f, [0, WALK_END], [1220, HERO_X]);
  const bob = walk * Math.abs(Math.sin(t * Math.PI * 0.95 * 2)) * -6;

  const states: PState[] = ROWS.map((p, i) => {
    const dir = Math.max(-1, Math.min(1, (HERO_X - p.x) / 380));
    const turn0 = seg(f, TURN + i * 3, TURN + i * 3 + 14) * dir * 0.95;
    // «не верят»: часть качает головой (мелко, малая площадь)
    const doubt = i % 2 === 0 ? seg(f, DOUBT, DOUBT + 6) * (1 - seg(f, LAUGH - 6, LAUGH)) : 0;
    const shakeNo = doubt * Math.sin(((f - DOUBT) / 30) * Math.PI * 2 * 1.6 + i) * 0.35;
    // смех: плечи трясутся (период 0.32 с), голова запрокидывается, рот открыт
    const l = seg(f, LAUGH + (i % 4) * 2, LAUGH + 8 + (i % 4) * 2);
    const per = 0.3 + (i % 3) * 0.03;
    const shake = l * Math.sin(((f - LAUGH) / 30) * ((Math.PI * 2) / per) + i * 1.7) * (p.row === 0 ? 5 : 3);
    const jaw = l * (0.55 + 0.45 * Math.sin(((f - LAUGH) / 30) * ((Math.PI * 2) / per) + i * 1.7));
    const tilt = -l * (12 + noise2D(`lt${i}`, t * 0.8, 0) * 5) + (1 - l) * seg(f, DOUBT, DOUBT + 10) * (i % 2 ? 6 : 0);
    return { turn: Math.max(-1, Math.min(1, turn0 + shakeNo)), tilt, shake, jaw, rise: 0, arm: 0 };
  });
  return (
    <AbsoluteFill style={{ background: "#050302" }}>
      <CaveFront f={f} id="return" hero={{ x, h: 470, pose, flip: -1, dy: bob }} states={states} pan={kf(f, [0, 184], [-30, 25])} />
    </AbsoluteFill>
  );
};
export default Shot;
