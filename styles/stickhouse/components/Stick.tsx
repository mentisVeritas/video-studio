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

export type Mood = "calm" | "happy" | "sad" | "surprised" | "smug" | "sleep" | "worried";
export interface Look { skin: string; hair: string; style: "messy" | "cap" | "beret" | "bun" | "pigtails" | "afro"; top: string; top2: string; legs: string; shoes: string; w?: number; dress?: boolean; glasses?: boolean; stache?: boolean }
/** Актёры: у каждого свой силуэт, цвет и причёска — их нельзя перепутать. */
export const CAST = {
  hero: { skin: "#ffd9b8", hair: "#6b3f22", style: "messy", top: "#ffc42e", top2: "#e39f12", legs: "#3d5a94", shoes: "#ffffff" },
  courier: { skin: "#f2bd92", hair: "#e2463f", style: "cap", top: "#e2463f", top2: "#2f4a86", legs: "#2f4a86", shoes: "#4a2f22", w: 84, stache: true },
  artist: { skin: "#ffe0cc", hair: "#ef6fa8", style: "beret", top: "#8a55d8", top2: "#6d3dbb", legs: "#f4e4ff", shoes: "#5a2f9a", dress: true },
  granny: { skin: "#f6cfb0", hair: "#e9edf4", style: "bun", top: "#3f9a63", top2: "#2f7a4d", legs: "#caa98c", shoes: "#6b3d2e", w: 76, dress: true, glasses: true },
  fan1: { skin: "#ffdcbf", hair: "#f6b73c", style: "pigtails", top: "#4aa8ea", top2: "#2f87c6", legs: "#ffdcbf", shoes: "#d4456a", dress: true },
  fan2: { skin: "#96603c", hair: "#2b1c16", style: "afro", top: "#ff7f3f", top2: "#d95f24", legs: "#4a4f63", shoes: "#f4f4f4" },
} satisfies Record<string, Look>;
export type Who = keyof typeof CAST;

const Face: React.FC<{ look: Look; mood: Mood; talk: boolean; t: number }> = ({ look, mood, talk, t }) => {
  const ink = "#2a1a18";
  const blink = (t + look.hair.charCodeAt(2) * 0.13) % 3.1 < 0.12 || mood === "sleep";
  const open = talk ? 5 + 9 * Math.abs(Math.sin(t * 13) * Math.cos(t * 5.3)) : 0;
  const brow = { calm: [0, 0], happy: [-3, 0], sad: [2, -16], worried: [0, -14], surprised: [-9, 0], smug: [3, 15], sleep: [4, 0] }[mood];
  const eye = mood === "surprised" ? 9 : 7;
  return (
    <g>
      <circle cx={-16} cy={16} r={10} fill="#ff7d6e" opacity={0.3} /><circle cx={48} cy={14} r={8} fill="#ff7d6e" opacity={0.3} />
      {[4, 36].map((x, i) => (
        <g key={x}>
          {blink ? <path d={`M${x - 8} -3q8 6 16 0`} stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" /> : <><ellipse cx={x} cy={-4} rx={eye * 0.86} ry={mood === "smug" ? 5 : eye} fill={ink} /><circle cx={x + 2.5} cy={-7} r={2.6} fill="#fff" /></>}
          <path d={`M${x - 10} ${-22 + brow[0]}h20`} stroke={look.style === "bun" ? "#b9bfca" : look.style === "cap" ? "#4a2f22" : look.hair} strokeWidth={6} strokeLinecap="round" transform={`rotate(${(i ? -1 : 1) * brow[1]} ${x} ${-22 + brow[0]})`} />
        </g>
      ))}
      {look.glasses ? <g fill="#fff" fillOpacity={0.25} stroke="#7d5a3a" strokeWidth={4}><circle cx={3} cy={-3} r={15} /><circle cx={38} cy={-3} r={14} /><path d="M18-4h6" /></g> : null}
      {look.stache ? <path d="M-4 17q12-12 24-2q12-10 24 2q-12 6-24 1q-12 5-24-1z" fill="#4a2f22" /> : null}
      <g transform={`translate(20 ${look.stache ? 27 : 23})`}>
        {open > 0 ? <ellipse cx={0} cy={0} rx={11} ry={open} fill="#7a1f27" />
          : mood === "happy" ? <path d="M-14-4Q0 18 14-4Z" fill="#7a1f27" />
          : mood === "surprised" ? <ellipse rx={7} ry={9} fill="#7a1f27" />
          : <path d={mood === "smug" ? "M-10 3Q4 8 13-6" : mood === "sad" || mood === "worried" ? "M-11 6Q0-6 11 6" : "M-10 0Q0 7 10 0"} fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />}
      </g>
      {mood === "sad" ? <path d={`M-2 ${10 + ((t * 26) % 34)}q-7 11 0 14q7-3 0-14z`} fill="#8fd0ff" opacity={0.9} /> : null}
    </g>
  );
};
const HairBack: React.FC<{ look: Look }> = ({ look: l }) => l.style === "afro" ? <circle cx={-6} cy={-16} r={72} fill={l.hair} />
  : l.style === "beret" ? <path d="M-50-30Q-84 40-58 84Q-30 96-8 60L20-30Z" fill={l.hair} />
  : l.style === "bun" ? <circle cx={-46} cy={-46} r={28} fill={l.hair} />
  : l.style === "pigtails" ? <g fill={l.hair}><path d="M-44-20Q-104-10-92 56Q-62 48-40 14Z" /><path d="M40-30Q86-40 88 10Q66 14 48-4Z" /></g> : null;
const HairTop: React.FC<{ look: Look }> = ({ look: l }) => {
  const cap = "M-56 6Q-62-60 0-60Q58-58 55-18Q30-22 10-38Q-10-16-34-14Q-40 4-56 6Z";
  if (l.style === "messy") return <path d="M-57 12Q-72-28-50-42L-60-66L-30-58L-22-86L2-64L26-84L30-58L58-56Q62-36 54-18L36-34L22-20L4-38L-14-18L-30-20Q-40 6-57 12Z" fill={l.hair} />;
  if (l.style === "cap") return <g><path d="M-56-6Q-62-66 0-66Q56-64 55-22Z" fill={l.hair} /><path d="M20-30Q80-34 92-14Q60-8 22-14Z" fill="#b5322d" /><circle cx={24} cy={-44} r={11} fill="#fff" /></g>;
  if (l.style === "beret") return <g><path d={cap} fill={l.hair} /><path d="M-66-32Q-74-86-8-86Q62-84 60-42Q0-62-66-32Z" fill="#e2463f" /><path d="M-10-84l6-16" stroke="#e2463f" strokeWidth={9} strokeLinecap="round" /></g>;
  if (l.style === "afro") return <path d="M-56-4Q-60-62 0-60Q56-58 54-24Q20-40-20-32Q-44-24-56-4Z" fill={l.hair} />;
  return <path d={cap} fill={l.hair} />;
};

export const Stick: React.FC<{ x: number; y: number; s?: number; face?: number; pose: Pose; who?: Who; mood?: Mood; talk?: boolean; opacity?: number; shadow?: boolean; t?: number }> = ({ x, y, s = 1, face = 1, pose, who = "hero", mood = "calm", talk = false, opacity = 1, shadow = true, t = 0 }) => {
  const b = Math.sin((t * 2 * Math.PI) / 2.6 + x) * 1.8; // дыхание
  const nod = talk ? Math.sin(t * 11) * 3 : 0;
  const J = joints({ ...pose, hip: [pose.hip[0], pose.hip[1] + b] });
  const l: Look = CAST[who], w = l.w ?? 64;
  const tilt = pose.lean * 0.45 + pose.head * 0.75 + nod;
  const leg = (q: { j: V; e: V }, dx: number, dark: boolean) => (
    <g>
      <path d={`M${J.hip[0] + dx} ${J.hip[1]}L${q.j[0]} ${q.j[1]}L${q.e[0]} ${q.e[1] - 10}`} fill="none" stroke={l.legs} strokeWidth={l.dress ? 20 : 29} />
      {dark ? <path d={`M${J.hip[0] + dx} ${J.hip[1]}L${q.j[0]} ${q.j[1]}L${q.e[0]} ${q.e[1] - 10}`} fill="none" stroke="#000" strokeOpacity={0.18} strokeWidth={l.dress ? 20 : 29} /> : null}
      <path d={`M${q.e[0] - 15} ${q.e[1]}q-2-26 16-26q12 6 30 10q10 8 6 16z`} fill={l.shoes} stroke="#000" strokeOpacity={0.15} strokeWidth={3} />
    </g>
  );
  const arm = (q: { j: V; e: V }, dark: boolean) => {
    const m: V = [q.j[0] + (q.e[0] - q.j[0]) * 0.72, q.j[1] + (q.e[1] - q.j[1]) * 0.72];
    return (
      <g>
        <circle cx={q.e[0]} cy={q.e[1]} r={15} fill={l.skin} />
        <path d={`M${J.sh[0]} ${J.sh[1] + 12}L${q.j[0]} ${q.j[1]}L${m[0]} ${m[1]}`} fill="none" stroke={dark ? l.top2 : l.top} strokeWidth={26} />
        {dark ? null : <path d={`M${J.sh[0]} ${J.sh[1] + 12}L${q.j[0]} ${q.j[1]}L${m[0]} ${m[1]}`} fill="none" stroke="#000" strokeOpacity={0.1} strokeWidth={26} />}
      </g>
    );
  };
  const [hx, hy] = J.hip, [sx, sy] = J.sh;
  const nx = -(sy - hy), ny = sx - hx, nl = Math.hypot(nx, ny) || 1, ux = nx / nl, uy = ny / nl;
  const kn: V = [(J.ll.j[0] + J.rl.j[0]) / 2, (J.ll.j[1] + J.rl.j[1]) / 2];
  return (
    <g opacity={opacity}>
      {shadow ? <ellipse cx={x} cy={y + 6 * s} rx={92 * s} ry={15 * s} fill="#000" opacity={0.25} /> : null}
      <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`} strokeLinecap="round" strokeLinejoin="round">
        {arm(J.la, true)}
        {leg(J.ll, -10, true)}
        {leg(J.rl, 10, false)}
        {l.dress ? <path d={`M${hx - ux * w * 0.4} ${hy - uy * w * 0.4 - 20}L${hx + ux * w * 0.4} ${hy + uy * w * 0.4 - 20}L${kn[0] + w * 0.62} ${kn[1] - 4}Q${kn[0]} ${kn[1] + 14} ${kn[0] - w * 0.68} ${kn[1] - 4}Z`} fill={l.top} stroke={l.top} strokeWidth={10} /> : null}
        <path d={`M${hx} ${hy - 6}L${sx} ${sy + 24}`} stroke={l.top} strokeWidth={w} />
        {who === "hero" ? <><path d={`M${sx - 30} ${sy + 4}Q${sx - 6} ${sy + 26} ${sx + 30} ${sy + 2}`} stroke={l.top2} strokeWidth={17} fill="none" /><path d={`M${hx - ux * 20} ${hy - 12}L${hx + ux * 22} ${hy - 12}`} stroke={l.top2} strokeWidth={13} /></> : null}
        {who === "courier" ? <path d={`M${hx} ${hy - 4}L${hx + (sx - hx) * 0.45} ${hy + (sy - hy) * 0.45}`} stroke={l.top2} strokeWidth={w} /> : null}
        {who === "granny" ? <path d={`M${sx - 24} ${sy + 8}L${sx + 28} ${sy + 8}`} stroke="#f4c95d" strokeWidth={20} /> : null}
        {who === "artist" ? <g><circle cx={hx + 8} cy={hy - 30} r={7} fill="#ffc42e" /><circle cx={hx - 10} cy={hy - 6} r={6} fill="#5fd0a8" /></g> : null}
        <g transform={`translate(${J.head[0]} ${J.head[1] - 10}) rotate(${tilt})`}>
          <HairBack look={l} />
          <circle r={57} fill={l.skin} />
          <circle cx={-34} cy={6} r={11} fill={l.skin} stroke="#000" strokeOpacity={0.12} strokeWidth={4} />
          <Face look={l} mood={mood} talk={talk} t={t} />
          <HairTop look={l} />
        </g>
        {arm(J.ra, false)}
      </g>
    </g>
  );
};
