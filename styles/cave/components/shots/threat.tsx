// Кадр «threat» (45.84–49.78 c, 118 кадров): «А тех, кто тянет их к свету, они готовы убить».
// Та же мизансцена, что в return. Смех стихает, узники поднимаются (с ~46.6 c), их тени на стене вырастают
// огромными, сходятся и нависают над маленькой фигурой героя; поднимаются руки, у одной тени — дубина (~48.2 c).
// Свет огня густеет до красно-оранжевого, стена темнеет плавно. Сверху мелкая подпись data.sub.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { blendPose, type Pose } from "../World";
import { CaveFront, HERO_X, ROWS, shadowPos, type PState } from "../b/front";
import { kf, seg } from "../b/kit";
import { SANS } from "../World";

const RISE = 20; // 46.5 c — начинают вставать
const ARMS = 66; // 48.0 c — поднимают руки («готовы убить» 48.2)

const SLUMP: Pose = { torso: 8, head: 16, armNear: [6, 10], armFar: [-4, 12], legNear: [6, -3], legFar: [-6, -3] };
const COWER: Pose = { torso: -8, head: -14, armNear: [72, 110], armFar: [25, 40], legNear: [16, -16], legFar: [-14, -10] };

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const sub = (scene.data?.sub as string | undefined) ?? "";
  const grow = seg(f, RISE, 96);
  const red = seg(f, 0, 70);
  const light = kf(f, [RISE, 100], [1, 0.72]);
  // герой: поникший → вскидывает голову, отступает к стене, закрывается
  const cower = seg(f, RISE + 16, RISE + 50);
  const pose = blendPose(SLUMP, COWER, cower);
  const x = HERO_X + kf(f, [RISE + 16, 100], [0, 40]);
  const states: PState[] = ROWS.map((p, i) => {
    const dir = Math.max(-1, Math.min(1, (HERO_X - p.x) / 380));
    // смех из return затухает за ~0.5 с
    const l = 1 - seg(f, 0, 16);
    const per = 0.3 + (i % 3) * 0.03;
    const ph = ((f + 184 - 140) / 30) * ((Math.PI * 2) / per) + i * 1.7;
    const shake = l * Math.sin(ph) * (p.row === 0 ? 5 : 3);
    const jaw = l * (0.55 + 0.45 * Math.sin(ph));
    const rise = seg(f, RISE + (i % 4) * 5 + (p.row === 0 ? 4 : 0), RISE + 34 + (i % 4) * 5) * (i === 6 ? 0.35 : 1);
    const arm = i === 1 || i === 5 || i === 4 ? seg(f, ARMS + (i % 3) * 4, ARMS + 18 + (i % 3) * 4) : 0;
    const sway = noise2D(`sw${i}`, t * 0.5, 0) * 3 * rise;
    return { turn: dir * 0.95, tilt: -12 * l + sway, shake, jaw, rise, arm };
  });
  // дубина в поднятой руке одной из теней
  const club = (() => {
    const i = 5;
    const sp = shadowPos(ROWS[i], grow, states[i].rise);
    const a = states[i].arm;
    if (a < 0.02) return null;
    const k = sp.h / 200;
    const hx = sp.x + (70 + a * 20 + 11) * k;
    const hy = sp.y - 260 * k + (260 - 60 - a * 170) * k;
    return <div style={{ position: "absolute", left: hx - 18 * k, top: hy - 150 * k, width: 36 * k, height: 170 * k, borderRadius: `${18 * k}px ${18 * k}px ${8 * k}px ${8 * k}px`, background: "#000", filter: "blur(8px)", opacity: 0.8 * a, transform: `rotate(${-18 + a * 10}deg)`, transformOrigin: "50% 100%", mixBlendMode: "multiply" }} />;
  })();
  const subA = seg(f, 16, 40);
  return (
    <AbsoluteFill style={{ background: "#050302" }}>
      <CaveFront f={f} id="threat" hero={{ x, h: 470, pose, flip: -1 }} states={states} grow={grow} red={red} light={light} pan={kf(f, [0, 118], [25, 45])} extraShadows={club} />
      {sub && (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 260, left: 90, right: 90, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 42, lineHeight: 1.35, letterSpacing: "0.1em", whiteSpace: "nowrap", transform: `translateY(${(1 - subA) * 12}px)`, textTransform: "uppercase", color: "#F3D2B0", opacity: subA * 0.95, textShadow: "0 2px 14px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.8)" }}>{sub}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
export default Shot;
