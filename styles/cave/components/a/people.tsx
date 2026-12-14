// Силуэты людей и предметов для кадров агента «a»: органичный профиль (носильщик), узник со спины,
// цепи, предметы-статуэтки на шестах. Скелет и позы — из кита (World.tsx: skeleton/POSES).
import React from "react";
import { skeleton, type Pose } from "../World";

type P2 = { x: number; y: number };

/** Конусная «капсула» между точками a (радиус ra) и b (радиус rb) — путь SVG. */
const taper = (a: P2, b: P2, ra: number, rb: number) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const f = (n: number) => n.toFixed(2);
  return `M ${f(a.x + nx * ra)} ${f(a.y + ny * ra)} L ${f(b.x + nx * rb)} ${f(b.y + ny * rb)} A ${f(rb)} ${f(rb)} 0 0 1 ${f(b.x - nx * rb)} ${f(b.y - ny * rb)} L ${f(a.x - nx * ra)} ${f(a.y - ny * ra)} A ${f(ra)} ${f(ra)} 0 0 1 ${f(a.x + nx * ra)} ${f(a.y + ny * ra)} Z`;
};
const limbPath = (pts: readonly P2[], r: [number, number, number]) => taper(pts[0], pts[1], r[0], r[1]) + " " + taper(pts[1], pts[2], r[1], r[2]);

/** Поза ходьбы с ношей: ноги по фазе шага φ (рад), руки из armsPose. */
export const walkPose = (phase: number, arms: Pose, torso = 3): Pose => {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return {
    torso,
    head: 0,
    armNear: arms.armNear,
    armFar: arms.armFar,
    legNear: [24 * s, -(6 + 30 * Math.max(0, c))],
    legFar: [-24 * s, -(6 + 30 * Math.max(0, -c))],
  };
};

/** Профиль человека (живой силуэт, не палочки). Единицы: рост 170, стопы в (0,0), смотрит вправо (+x).
 *  Рисует <g> — вставляй внутрь своего <svg>. cloth — отставание подола (−1..1). */
export const BodyG: React.FC<{ pose: Pose; color: string; cloth?: number; beard?: boolean }> = ({ pose, color, cloth = 0, beard = true }) => {
  const s = skeleton(pose);
  const tA = Math.atan2(s.neck.x - s.pelvis.x, -(s.neck.y - s.pelvis.y));
  const up = { x: Math.sin(tA), y: -Math.cos(tA) };
  const fw = { x: Math.cos(tA), y: Math.sin(tA) };
  const at = (k: number, off: number) => ({ x: s.pelvis.x + up.x * 56 * k + fw.x * off, y: s.pelvis.y + up.y * 56 * k + fw.y * off });
  const f = (p: P2) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  // корпус: спина (−) и грудь (+)
  const back = [at(1.0, -5), at(0.9, -10), at(0.7, -11.5), at(0.45, -9.5), at(0.2, -10.5), at(0.0, -12)];
  const front = [at(0.0, 9), at(0.25, 9.5), at(0.5, 10), at(0.72, 12.5), at(0.9, 9), at(1.0, 4.5)];
  // туника до колен
  const kn = s.legNear[1];
  const kf = s.legFar[1];
  const hemY = Math.max(kn.y, kf.y) - 2;
  const hemF = Math.max(kn.x, kf.x, s.pelvis.x + 6) + 7 + cloth * 3;
  const hemB = Math.min(kn.x, kf.x, s.pelvis.x - 6) - 7 + cloth * 5;
  const tunic = `M ${f(at(0.95, -10))} Q ${f(at(0.5, -13))} ${f(at(0.0, -14))} Q ${hemB - 2} ${hemY - 18} ${hemB} ${hemY} L ${(hemB + hemF) / 2 - 3} ${hemY + 3} L ${hemF} ${hemY + 1} Q ${hemF + 1} ${hemY - 20} ${f(at(0.05, 12))} L ${f(at(0.72, 13.5))} L ${f(at(0.95, 9))} Z`;
  const torso = `M ${back.map(f).join(" L ")} L ${front.map(f).join(" L ")} Z`;
  // голова в профиль: центр, поворот по корпусу и наклону головы
  const hA = ((pose.torso ?? 0) + (pose.head ?? 0));
  const head = s.head;
  const headPath =
    "M -11 -6 C -10 -14 -1 -17 6 -13 C 10 -10 11 -6 11 -2 L 14.5 3.5 L 11.2 5 C 12 6.5 11.4 7.6 11 8.6 C 11.5 11.8 9 14 5 14 C 1 14 -3 12.5 -5.5 10 C -9 8 -12.5 3 -11 -6 Z" +
    (beard ? " M 4 9 C 9 10 11 13 9 17 C 5 18 1 16 -1 12 Z" : "");
  const foot = (leg: readonly P2[]) => {
    const a = leg[2];
    return `M ${a.x - 4} ${a.y - 3} L ${a.x + 11} ${a.y + 1.5} C ${a.x + 12} ${a.y + 3.5} ${a.x + 9} ${a.y + 4} ${a.x + 6} ${a.y + 4} L ${a.x - 5} ${a.y + 4} Z`;
  };
  const hand = (arm: readonly P2[]) => <circle cx={arm[2].x} cy={arm[2].y} r={4.6} fill={color} />;
  return (
    <g>
      {/* дальние конечности */}
      <path d={limbPath(s.legFar, [7.5, 5.6, 3.8])} fill={color} />
      <path d={foot(s.legFar)} fill={color} />
      <path d={limbPath(s.armFar, [5.4, 4.2, 3.2])} fill={color} />
      {hand(s.armFar)}
      {/* корпус, шея, туника */}
      <path d={torso} fill={color} />
      <path d={taper(s.neck, { x: head.x, y: head.y + 6 }, 5.4, 5.4)} fill={color} />
      <path d={tunic} fill={color} />
      {/* ближние конечности */}
      <path d={limbPath(s.legNear, [8, 5.8, 4])} fill={color} />
      <path d={foot(s.legNear)} fill={color} />
      <g transform={`translate(${head.x} ${head.y - 1}) rotate(${hA})`}>
        <path d={headPath} fill={color} />
      </g>
      <path d={limbPath(s.armNear, [5.6, 4.4, 3.3])} fill={color} />
      {hand(s.armNear)}
    </g>
  );
};

/** Кисть ближней руки в единицах фигуры (для шеста). */
export const handOf = (pose: Pose, near = true) => {
  const s = skeleton(pose);
  return (near ? s.armNear : s.armFar)[2];
};

// ───────────────────────────── ПРЕДМЕТЫ ─────────────────────────────
/** Силуэты статуэток в боксе 100×100, низ подставки в (50, 100), смотрят вправо. */
export const PROP_PATHS: Record<string, string> = {
  horse:
    "M 24 44 C 30 36 50 38 62 38 C 66 30 72 20 80 14 L 82 7 L 85 12 C 90 15 95 23 97 30 C 97.5 33 94 35 91 34 C 86 32 80 32 77 36 C 74 44 72 50 72 56 L 74 74 L 76 94 L 72 94 L 70 76 L 67 64 L 66 76 L 67 94 L 63 94 L 62 76 L 61 64 C 50 66 40 66 34 64 L 34 76 L 37 94 L 33 94 L 30 78 L 28 66 L 25 78 L 27 94 L 23 94 L 21 78 C 20 70 20 62 22 56 C 16 58 12 66 9 76 C 8 70 11 56 20 48 Z M 18 94 H 82 V 100 H 18 Z",
  amphora:
    "M 41 4 H 59 V 9 H 56 V 18 C 56 20 58 21 60 22 C 75 28 82 42 82 58 C 82 76 72 87 64 92 L 66 98 H 34 L 36 92 C 28 87 18 76 18 58 C 18 42 25 28 40 22 C 42 21 44 20 44 18 V 9 H 41 Z M 44 13 C 30 13 24 19 26 32 L 30.5 32 C 29.5 22 34 18 44 18 Z M 56 13 C 70 13 76 19 74 32 L 69.5 32 C 70.5 22 66 18 56 18 Z",
  tree:
    "M 46 100 L 47.5 64 C 40 66 28 64 22 56 C 11 54 7 41 15 33 C 13 21 25 12 36 16 C 40 6 58 3 64 13 C 76 11 89 21 85 33 C 93 42 89 57 77 57 C 71 63 59 65 53 63 L 55 100 Z",
  bird:
    "M 50 42 C 44 31 30 22 4 21 C 15 28 26 32 33 37 C 25 37 17 41 12 47 C 27 45 37 45 44 49 L 46 60 L 41 71 L 50 67 L 59 71 L 54 60 L 56 49 C 63 45 73 45 88 47 C 83 41 75 37 67 37 C 74 32 85 28 96 21 C 70 22 56 31 50 42 Z M 50 28 A 6 6 0 1 1 49.9 28 Z M 54 30 L 62 32 L 55 35 Z M 46 86 H 54 V 100 H 46 Z M 44 70 H 56 V 86 H 44 Z",
};

/** Статуэтка человека на подставке (тоже бокс 100×100). */
const StatueG: React.FC<{ color: string }> = ({ color }) => (
  <g>
    <rect x={30} y={93} width={40} height={7} fill={color} />
    <g transform="translate(50 93) scale(0.52)">
      <BodyG pose={{ torso: -2, head: -6, armNear: [150, 20], armFar: [-20, 30], legNear: [14, -4], legFar: [-12, -6] }} color={color} beard={false} />
    </g>
  </g>
);

export const PropG: React.FC<{ name: string; color: string }> = ({ name, color }) =>
  name === "statue" ? <StatueG color={color} /> : <path d={PROP_PATHS[name] ?? PROP_PATHS.amphora} fill={color} />;

// ───────────────────────────── НОСИЛЬЩИК ─────────────────────────────
/** Носильщик со статуэткой на шесте. Единицы фигуры (рост 170, стопы в 0,0).
 *  prop — имя предмета, propSize — его размер в единицах (170 = рост), poleTop — высота верха шеста над стопами. */
export const BearerG: React.FC<{ pose: Pose; color: string; prop: string; propSize: number; poleTop: number; propTilt?: number; cloth?: number; propColor?: string }> = ({
  pose,
  color,
  prop,
  propSize,
  poleTop,
  propTilt = 0,
  cloth = 0,
  propColor,
}) => {
  const h = handOf(pose, true);
  const hf = handOf(pose, false);
  const px = (h.x + hf.x) / 2;
  return (
    <g>
      <path d={`M ${px - 2.2} ${Math.max(h.y, hf.y) + 22} L ${px - 1.6} ${-poleTop} L ${px + 1.6} ${-poleTop} L ${px + 2.2} ${Math.max(h.y, hf.y) + 22} Z`} fill={color} />
      <g transform={`translate(${px} ${-poleTop}) rotate(${propTilt}) translate(${-propSize / 2} ${-propSize}) scale(${propSize / 100})`}>
        <PropG name={prop} color={propColor ?? color} />
      </g>
      <BodyG pose={pose} color={color} cloth={cloth} />
    </g>
  );
};

/** Обёртка: рисует фигуру (в единицах 170) в кадре. x,y — стопы, h — рост в px. */
export const Sprite: React.FC<{
  x: number;
  y: number;
  h: number;
  facing?: 1 | -1;
  filter?: string;
  opacity?: number;
  box?: { l: number; t: number; r: number; b: number };
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ x, y, h, facing = 1, filter, opacity = 1, box = { l: -120, t: -360, r: 120, b: 30 }, style, children }) => {
  const k = h / 170;
  return (
    <svg
      style={{ position: "absolute", left: x + box.l * k, top: y + box.t * k, width: (box.r - box.l) * k, height: (box.b - box.t) * k, overflow: "visible", opacity, filter, ...style }}
      viewBox={`${box.l} ${box.t} ${box.r - box.l} ${box.b - box.t}`}
    >
      <g transform={`scale(${facing},1)`}>{children}</g>
    </svg>
  );
};

// ───────────────────────────── ЦЕПИ ─────────────────────────────
/** Цепь по квадратичной кривой a→b с провисом sag (вниз, в тех же единицах). link — длина звена. */
export const ChainG: React.FC<{ a: P2; b: P2; sag?: number; link?: number; color?: string; hi?: string; width?: number }> = ({ a, b, sag = 10, link = 6, color = "#2a2119", hi = "#B8743E", width = 1.6 }) => {
  const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag };
  const at = (t: number) => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
  const approx = Math.hypot(b.x - a.x, b.y - a.y) + Math.abs(sag) * 0.8;
  const n = Math.max(2, Math.round(approx / (link * 0.78)));
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const p = at(t);
    const q = at(Math.min(1, t + 0.01));
    const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    out.push(
      i % 2 === 0 ? (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${ang})`}>
          <ellipse rx={link * 0.55} ry={link * 0.3} fill="none" stroke={color} strokeWidth={width} />
          <path d={`M ${-link * 0.45} ${-link * 0.18} Q 0 ${-link * 0.36} ${link * 0.45} ${-link * 0.18}`} fill="none" stroke={hi} strokeWidth={width * 0.45} strokeLinecap="round" />
        </g>
      ) : (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${ang})`}>
          <rect x={-link * 0.55} y={-width * 0.7} width={link * 1.1} height={width * 1.4} rx={width * 0.7} fill={color} />
          <rect x={-link * 0.4} y={-width * 0.7} width={link * 0.8} height={width * 0.45} fill={hi} opacity={0.7} />
        </g>
      ),
    );
  }
  return <g>{out}</g>;
};

// ───────────────────────────── УЗНИК СО СПИНЫ ─────────────────────────────
/** Сидящий узник со спины. Единицы: 100 = от пола до макушки, (0,0) — пол под центром, вверх −y.
 *  slump — сутулость (голова ниже и вперёд), tilt — наклон головы (град), reach — точка кисти поднятой правой руки,
 *  chain — показать ошейник и цепь к кольцу в полу (stake — точка кольца), rim — цвет контрового света (рисуется отдельно фильтром). */
export const PrisonerG: React.FC<{
  color: string;
  slump?: number;
  tilt?: number;
  lean?: number;
  reach?: P2 | null;
  chain?: boolean;
  stake?: P2;
  iron?: string;
  ironHi?: string;
  seed?: number;
}> = ({ color, slump = 0.3, tilt = 0, lean = 0, reach = null, chain = true, stake = { x: 30, y: 14 }, iron = "#1d1611", ironHi = "#C27A40", seed = 0 }) => {
  const hy = -86 + slump * 6;
  const hx = lean;
  const sh = -60 + slump * 3;
  const asym = ((seed * 37) % 7) - 3;
  // плечо правой руки и IK к reach
  const shoulderR = { x: 25 + lean * 0.4, y: sh - 4 };
  let arm: React.ReactNode = null;
  if (reach) {
    const L1 = 30;
    const L2 = 30;
    const dx = reach.x - shoulderR.x;
    const dy = reach.y - shoulderR.y;
    const d = Math.min(L1 + L2 - 0.5, Math.hypot(dx, dy));
    const base = Math.atan2(dy, dx);
    const cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
    const A = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const elbow = { x: shoulderR.x + Math.cos(base - A) * L1, y: shoulderR.y + Math.sin(base - A) * L1 };
    const hand = { x: shoulderR.x + Math.cos(base) * d, y: shoulderR.y + Math.sin(base) * d };
    const fa = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
    arm = (
      <g>
        <path d={taper(shoulderR, elbow, 5.4, 4.2)} fill={color} />
        <path d={taper(elbow, hand, 4.2, 3)} fill={color} />
        <g transform={`translate(${hand.x} ${hand.y}) rotate(${(fa * 180) / Math.PI}) scale(0.7)`}>
          {/* раскрытая ладонь: пальцы вместе, чуть веером, большой палец сбоку */}
          <path d="M -1 -3.8 C 6 -5.2 13 -5.4 17.5 -3.2 C 20.5 -1.4 20.5 1.6 17.5 3 C 13 4.8 6 4.6 -1 3.6 Z" fill={color} />
        </g>
      </g>
    );
  }
  const body = `M -50 2 C -52 -10 -44 -18 -38 -22 C -42 -30 -44 -40 -42 -48 C -42 ${sh - 4} -40 ${sh - 7} -32 ${sh - 9} C -24 ${sh - 12} -14 ${sh - 14} -8 ${sh - 17} L 8 ${sh - 17} C 14 ${sh - 14} 24 ${sh - 12} ${32 + asym * 0.3} ${sh - 9} C 40 ${sh - 7} 42 ${sh - 4} 42 -48 C 44 -40 42 -30 38 -22 C 44 -18 52 -10 50 2 Z`;
  return (
    <g>
      {chain && (
        <>
          {/* кандалы: цепь от щиколоток (спереди) выходит сбоку к тому же кольцу */}
          <ChainG a={{ x: 34, y: -3 }} b={stake} sag={3} link={4.2} color={iron} hi={ironHi} width={1.3} />
        </>
      )}
      <g transform="scale(0.74 1)">
        <path d={body} fill={color} />
        <path d={`M -8 ${sh - 16} L -7.5 ${hy + 10} L 7.5 ${hy + 10} L 8 ${sh - 16} Z`} fill={color} />
      </g>
      <g transform={`translate(${hx} ${hy}) rotate(${tilt})`}>
        <ellipse cx={0} cy={1} rx={10.8} ry={13.2} fill={color} />
        <ellipse cx={-10.4} cy={3} rx={1.6} ry={3.2} fill={color} />
        <ellipse cx={10.4} cy={3} rx={1.6} ry={3.2} fill={color} />
      </g>
      {arm}
      {chain && (
        <g>
          {/* цепь от ошейника по спине к кольцу в полу (поверх спины — мы смотрим сзади) */}
          <ChainG a={{ x: hx * 0.5 + 3, y: sh - 12 }} b={stake} sag={-4} link={5.5} color={iron} hi={ironHi} width={1.8} />
          {/* железный ошейник */}
          <ellipse cx={hx * 0.5} cy={sh - 15} rx={7.6} ry={2.6} fill="none" stroke={iron} strokeWidth={3} />
          <path d={`M ${hx * 0.5 - 6.8} ${sh - 16.3} Q ${hx * 0.5} ${sh - 18.8} ${hx * 0.5 + 6.8} ${sh - 16.3}`} fill="none" stroke={ironHi} strokeWidth={1} strokeLinecap="round" opacity={0.45} />
          {/* кольцо, вбитое в пол */}
          <ellipse cx={stake.x} cy={stake.y} rx={5} ry={2.4} fill="none" stroke={iron} strokeWidth={2.2} />
          <ellipse cx={stake.x} cy={stake.y + 1.5} rx={3} ry={1.4} fill={iron} />
          <path d={`M ${stake.x - 4} ${stake.y - 1} Q ${stake.x} ${stake.y - 3} ${stake.x + 4} ${stake.y - 1}`} fill="none" stroke={ironHi} strokeWidth={0.8} />
        </g>
      )}
    </g>
  );
};

/** Обёртка для узника в кадре: x,y — точка пола под центром, h — высота (пол→макушка) в px. */
export const PrisonerSprite: React.FC<React.ComponentProps<typeof PrisonerG> & { x: number; y: number; h: number; rim?: string; rimK?: number; blur?: number; flip?: boolean }> = ({
  x,
  y,
  h,
  rim,
  rimK = 1,
  blur = 0,
  flip = false,
  ...g
}) => {
  const k = h / 100;
  const filt = [rim ? `drop-shadow(0 ${-1.3 * k * rimK}px ${0.7 * k * rimK}px ${rim})` : "", blur ? `blur(${blur}px)` : ""].join(" ").trim();
  return (
    <svg style={{ position: "absolute", left: x - 90 * k, top: y - 130 * k, width: 180 * k, height: 160 * k, overflow: "visible", filter: filt || undefined }} viewBox="-90 -130 180 160">
      <g transform={flip ? "scale(-1,1)" : undefined}>
        <PrisonerG {...g} />
      </g>
    </svg>
  );
};
