import React from "react";
import { interpolate, Easing } from "remotion";

// Стикмен: белый, без лица. Поза = цели для кистей и стоп, суставы считает IK. Персонаж смотрит вправо (+x), face=-1 — влево.
export type V = [number, number];
export interface Pose { hip: V; lean: number; head: number; lh: V; rh: V; lf: V; rf: V }
const HIP = -186, TORSO = 112, ARM = 70, LEG = 95;

const P = (p: Partial<Pose>): Pose => ({ hip: [0, 0], lean: 0, head: 0, lh: [-26, 128], rh: [28, 128], lf: [-24, 0], rf: [24, 0], ...p });
export const POSE = {
  stand: P({}),
  slump: P({ lean: 12, head: 30, lh: [4, 134], rh: [18, 134], hip: [0, 4] }),
  proud: P({ lean: -5, head: -8, lh: [-22, 74], rh: [26, 74], lf: [-36, 0], rf: [36, 0] }),
  reach: P({ lean: 10, lh: [84, 30], rh: [112, 12], hip: [6, 3] }),
  give: P({ lean: 8, lh: [-14, 124], rh: [124, -28], hip: [6, 2] }),
  hold: P({ lean: -4, lh: [72, 52], rh: [84, 56] }),
  bend: P({ hip: [-34, 58], lean: 62, head: 10, lh: [44, 104], rh: [62, 104], lf: [-34, 0], rf: [34, 0] }),
  fling: P({ hip: [-14, 10], lean: -20, head: -14, lh: [-70, -90], rh: [96, -80], lf: [-10, 0], rf: [52, 34] }),
  kneel: P({ hip: [-20, 76], lean: 40, head: 8, lh: [56, 92], rh: [78, 84], lf: [-70, 0], rf: [40, 0] }),
  clapA: P({ lean: 5, lh: [54, -4], rh: [104, 0] }),
  clapB: P({ lean: 5, lh: [80, -8], rh: [86, -4] }),
  cheer: P({ lean: -3, head: -10, lh: [-62, -112], rh: [62, -112] }),
  show: P({ lean: -4, lh: [-20, 126], rh: [104, -14] }),
  point: P({ lean: 14, lh: [-20, 74], rh: [134, -6], hip: [4, 0] }),
  cold: P({ hip: [0, 16], lean: 20, head: 22, lh: [46, 40], rh: [24, 54], lf: [-12, 0], rf: [14, 0] }),
  clutch: P({ hip: [0, 14], lean: 16, head: 26, lh: [-34, -62], rh: [46, -58] }),
  sit: P({ hip: [-30, 168], lean: 24, head: 42, lh: [84, 56], rh: [92, 62], lf: [62, 0], rf: [84, 0] }),
  asleep: P({ hip: [-30, 168], lean: -14, head: 44, lh: [40, 100], rh: [66, 92], lf: [104, 0], rf: [130, 0] }),
  lying: P({ hip: [-10, 168], lean: 84, head: 12, lh: [66, 16], rh: [90, 6], lf: [-150, 0], rf: [-168, -6] }),
  crossed: P({ lean: -7, head: -12, lh: [46, 50], rh: [-22, 46], lf: [-34, 0], rf: [34, 0] }),
  umb: P({ lh: [-24, 128], rh: [58, 22] }),
  umbGive: P({ lean: 10, hip: [8, 2], lh: [-14, 126], rh: [128, 4] }),
  lookUp: P({ lean: -7, head: -22, lh: [-28, 126], rh: [28, 126] }),
  high: P({ lean: 6, head: -10, lh: [92, -58], rh: [106, -60], hip: [6, -2] }),
} satisfies Record<string, Pose>;

const L = (a: number, b: number, t: number) => a + (b - a) * t;
const LV = (a: V, b: V, t: number): V => [L(a[0], b[0], t), L(a[1], b[1], t)];
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  hip: LV(a.hip, b.hip, t), lean: L(a.lean, b.lean, t), head: L(a.head, b.head, t),
  lh: LV(a.lh, b.lh, t), rh: LV(a.rh, b.rh, t), lf: LV(a.lf, b.lf, t), rf: LV(a.rf, b.rf, t),
});
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Плавный ход 0→1 между секундами a и b. */
export const ramp = (t: number, a: number, b: number, e = Easing.inOut(Easing.cubic)) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
/** Ключевые позы: [секунда, поза]. */
export const poseAt = (t: number, keys: [number, Pose][]): Pose => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t < keys[i + 1][0]) return mixPose(keys[i][1], keys[i + 1][1], ramp(t, keys[i][0], keys[i + 1][0]));
  }
  return keys[keys.length - 1][1];
};
/** Ходьба по ключам [секунда, x]: стопа не скользит — фаза шага берётся из пройденного пути. */
export const walk = (t: number, keys: [number, number][], base: Pose, s: number, arms = true): { x: number; pose: Pose } => {
  const at = (q: number) => {
    if (q <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) if (q < keys[i + 1][0]) return L(keys[i][1], keys[i + 1][1], ramp(q, keys[i][0], keys[i + 1][0], Easing.inOut(Easing.quad)));
    return keys[keys.length - 1][1];
  };
  const x = at(t);
  const v = Math.abs(at(t + 0.05) - at(t - 0.05)) / 0.1 / s;
  const k = Math.min(1, v / 130);
  const S = 58;
  const ph = Math.abs(x - keys[0][1]) / s / (S * 4);
  const foot = (p: number): V => {
    const q = ((p % 1) + 1) % 1;
    return q < 0.5 ? [S - q * 4 * S, 0] : [-S + (q - 0.5) * 4 * S, -Math.sin((q - 0.5) * 2 * Math.PI) * 34];
  };
  const sw = Math.cos(ph * 2 * Math.PI);
  const w: Pose = {
    ...base, hip: [0, 8 - Math.abs(Math.sin(ph * 2 * Math.PI)) * 9], lean: base.lean + 6,
    lf: foot(ph), rf: foot(ph + 0.5),
    lh: arms ? [-sw * 54, 116] : base.lh, rh: arms ? [sw * 54 + 8, 116] : base.rh,
  };
  return { x, pose: mixPose(base, w, k) };
};

const ik = (a: V, b: V, l: number, bend: number): { j: V; e: V } => {
  let dx = b[0] - a[0], dy = b[1] - a[1];
  let d = Math.hypot(dx, dy) || 1;
  const m = l * 2 - 0.5;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const h = Math.sqrt(Math.max(0, l * l - (d * d) / 4));
  return { j: [a[0] + dx / 2 + (-dy / d) * h * bend, a[1] + dy / 2 + (dx / d) * h * bend], e: [a[0] + dx, a[1] + dy] };
};
const rot = (v: V, deg: number): V => { const r = (deg * Math.PI) / 180; return [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)]; };
export const joints = (p: Pose) => {
  const hip: V = [p.hip[0], HIP + p.hip[1]];
  const up = rot([0, -TORSO], p.lean);
  const sh: V = [hip[0] + up[0], hip[1] + up[1]];
  const hd = rot([0, -56], p.lean * 0.6 + p.head);
  const nk = rot([0, -10], p.lean);
  return {
    hip, sh, head: [sh[0] + hd[0] + nk[0], sh[1] + hd[1] + nk[1]] as V,
    la: ik(sh, [sh[0] + p.lh[0], sh[1] + p.lh[1]], ARM, 1), ra: ik(sh, [sh[0] + p.rh[0], sh[1] + p.rh[1]], ARM, 1),
    ll: ik(hip, p.lf, LEG, -1), rl: ik(hip, p.rf, LEG, -1),
  };
};
/** Положение кисти в координатах сцены. */
export const handPos = (pose: Pose, x: number, y: number, s: number, face = 1, which: "ra" | "la" = "ra"): V => {
  const h = joints(pose)[which].e;
  return [x + h[0] * s * face, y + h[1] * s];
};
export const headPos = (pose: Pose, x: number, y: number, s: number, face = 1): V => {
  const h = joints(pose).head;
  return [x + h[0] * s * face, y + h[1] * s];
};

export const Stick: React.FC<{ x: number; y: number; s?: number; face?: number; pose: Pose; hero?: boolean; color?: string; opacity?: number; shadow?: boolean; t?: number }> = ({ x, y, s = 1, face = 1, pose, hero, color = "#fff", opacity = 1, shadow = true, t = 0 }) => {
  // лёгкое дыхание, чтобы никто не замирал намертво
  const b = Math.sin((t * 2 * Math.PI) / 2.6 + x) * 1.6;
  const J = joints({ ...pose, hip: [pose.hip[0], pose.hip[1] + b] });
  const d = (a: V, q: { j: V; e: V }) => `M${a[0]} ${a[1]}L${q.j[0]} ${q.j[1]}L${q.e[0]} ${q.e[1]}`;
  return (
    <g opacity={opacity}>
      {shadow ? <ellipse cx={x} cy={y + 6 * s} rx={78 * s} ry={13 * s} fill="#000" opacity={0.35} /> : null}
      {hero ? <circle cx={x + J.hip[0] * s * face} cy={y + (J.hip[1] - 60) * s} r={290 * s} fill="url(#heroGlow)" /> : null}
      <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`} fill="none" stroke={color} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round">
        <path d={d(J.sh, J.la)} />
        <path d={d(J.hip, J.ll)} />
        <path d={d(J.hip, J.rl)} />
        <path d={`M${J.hip[0]} ${J.hip[1]}L${J.sh[0]} ${J.sh[1]}L${J.head[0]} ${J.head[1]}`} />
        <path d={d(J.sh, J.ra)} />
        <circle cx={J.head[0]} cy={J.head[1]} r={41} fill={color} stroke="none" />
      </g>
    </g>
  );
};
