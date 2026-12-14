// Кадр «glare» (23.35–29.75 c, 192 кадра): «Он оборачивается (~23.9), и свет режет глаза (~25.3).
// Хочется назад, к привычным теням (~27.5)».
// Та же мизансцена, что в freed (продолжение плана). Герой поворачивается к костру, свет нарастает плавно
// (1.5 с, без вспышки): ореол, лучи, анаморфный блик, засветка. Он закрывается рукой и отшатывается.
// Засветка медленно спадает, он оглядывается на стену: тени манят, стена теплеет, камера тянется к ней.
import React from "react";
import { AbsoluteFill, interpolateColors, useCurrentFrame } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { blendPose, POSES, type Pose } from "../World";
import { CaveSide, STAND } from "../b/side";
import { kf, seg } from "../b/kit";

const TURN_A = 10; // 23.68 c — «Он оборачивается»
const TURN_B = 26;
const G_A = 42; // 24.75 c — свет начинает нарастать
const G_B = 86; // 26.2 c — пик (1.47 с подъёма)
const SHIELD = 50; // ~25.0 c — рука к глазам («свет режет глаза» 25.06)
const BACK_A = 108; // 26.95 c — оглядывается назад («назад» 27.14)
const BACK_B = 126;

const LOOK_BACK: Pose = { torso: 7, head: -4, armNear: [52, 18], armFar: [-6, 14], legNear: [14, -6], legFar: [-12, -8] };
const SHIELD_P: Pose = { ...POSES.shield, armNear: [72, 110], armFar: [18, 30] };
const RECOIL: Pose = { ...SHIELD_P, torso: -12, head: -10, legNear: [14, -6], legFar: [-14, -4] };

/** Поворот через профиль: 1 → −1 (и обратно) по косинусу, без резкого переключения. */
const flipAt = (f: number) => {
  const a = seg(f, TURN_A, TURN_B);
  const b = seg(f, BACK_A, BACK_B);
  return Math.cos(Math.PI * (a - b));
};

const Shot: React.FC<SceneProps<ShotScene>> = () => {
  const f = useCurrentFrame();
  // засветка: плавный подъём 1.47 с, удержание, медленный спад до 0.25 (монотонно)
  const g = kf(f, [G_A, G_B, 102, 156, 200], [0, 1, 1, 0.38, 0.22]);
  // поза: стойка → закрылся рукой (быстрый рефлекс) → отшатнулся → оглядывается, тянется к стене
  const sh = seg(f, SHIELD, SHIELD + 10);
  const rec = seg(f, SHIELD + 6, SHIELD + 30);
  const back = seg(f, BACK_A + 4, BACK_A + 40);
  let pose = blendPose(STAND, SHIELD_P, sh);
  pose = blendPose(pose, RECOIL, rec * 0.8);
  pose = blendPose(pose, LOOK_BACK, back);
  // лёгкое дыхание после отшатывания
  pose = { ...pose, torso: (pose.torso ?? 0) + Math.sin((f / 30) * ((2 * Math.PI) / 2.4)) * 1.2 * rec };
  const x = 600 + kf(f, [SHIELD + 2, SHIELD + 30], [0, 70]) + kf(f, [BACK_A + 20, 200], [0, 60]);
  const lure = seg(f, BACK_A, 170);
  const pan = kf(f, [0, BACK_A, 200], [0, 0, 70]);
  return (
    <AbsoluteFill style={{ background: "#050302" }}>
      <CaveSide f={f} id="glare" hero={{ x, h: 520, pose, up: 1, flip: flipAt(f), rimW: 3 + g * 4, rim: interpolateColors(g, [0, 1], ["#FFB060", "#FFE6C0"]) }} glare={g} lure={lure} pan={pan} />
    </AbsoluteFill>
  );
};
export default Shot;
