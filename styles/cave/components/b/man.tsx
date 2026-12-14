// Более живой силуэт человека в профиль (агент «b»): та же система поз, что у Figure (World.skeleton),
// но конечности сужаются, есть кисти и стопы, рваный хитон с поясом, волосы, борода, профиль лица.
import React from "react";
import { skeleton, type Pose } from "../World";

type Pt = { x: number; y: number };

/** Сужающийся сегмент конечности a→b шириной w1→w2 (со скруглёнными концами). */
const seg = (a: Pt, b: Pt, w1: number, w2: number) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const h1 = w1 / 2;
  const h2 = w2 / 2;
  return `M ${a.x + nx * h1} ${a.y + ny * h1} L ${b.x + nx * h2} ${b.y + ny * h2} A ${h2} ${h2} 0 0 1 ${b.x - nx * h2} ${b.y - ny * h2} L ${a.x - nx * h1} ${a.y - ny * h1} A ${h1} ${h1} 0 0 1 ${a.x + nx * h1} ${a.y + ny * h1} Z`;
};

/** Сглаженный замкнутый контур (Catmull-Rom → Безье). */
const smooth = (p: Pt[]) => {
  const n = p.length;
  let d = `M ${p[0].x} ${p[0].y}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[(i + 2) % n];
    d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`;
  }
  return d + " Z";
};

export const Man: React.FC<{
  x: number;
  y: number;
  h: number;
  pose: Pose;
  color?: string;
  far?: string;
  rim?: string;
  /** сторона света в собственной системе фигуры: −1 сзади, 1 спереди */
  rimDir?: -1 | 1;
  rimWidth?: number;
  glow?: number;
  blur?: number;
  opacity?: number;
  /** открытый рот (смех/крик) 0..1 */
  mouth?: number;
}> = ({ x, y, h, pose, color = "#0b0705", far = "#160d08", rim, rimDir = -1, rimWidth = 3, glow = 0, blur = 0, opacity = 1 }) => {
  const s = skeleton(pose);
  const k = h / 170;
  const tA = ((pose.torso ?? 0) * Math.PI) / 180;
  const u = { x: Math.sin(tA), y: -Math.cos(tA) }; // вверх по корпусу
  const n = { x: Math.cos(tA), y: Math.sin(tA) }; // вперёд
  const P = s.pelvis;
  const at = (along: number, fwd: number): Pt => ({ x: P.x + u.x * along + n.x * fwd, y: P.y + u.y * along + n.y * fwd });
  const torso = smooth([at(58, -9), at(54, 6), at(46, 13), at(32, 14), at(14, 11), at(0, 12), at(-8, 4), at(-6, -13), at(14, -11), at(36, -12), at(52, -13)]);
  // хитон: от плеч до колен, рваный подол
  const kn = s.legNear[1];
  const kf = s.legFar[1];
  const front = kn.x > kf.x ? kn : kf;
  const back = kn.x > kf.x ? kf : kn;
  const hemF = { x: Math.max(front.x + 8, P.x + 21), y: Math.max(front.y + 4, P.y + 40) };
  const hemB = { x: Math.min(back.x - 6, P.x - 21), y: Math.max(back.y, P.y + 40) + 4 };
  const hemPts: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const tt = i / 6;
    hemPts.push({ x: hemF.x + (hemB.x - hemF.x) * tt, y: hemF.y + (hemB.y - hemF.y) * tt + (i % 2 ? 5 : -1) });
  }
  const tunicPts = [at(56, -10), at(55, 7), at(44, 14), at(26, 13.5), at(10, 11.5), at(2, 14), ...hemPts, at(0, -15), at(10, -12), at(30, -13), at(46, -15)];
  const tunic = `M ${tunicPts.map((p) => `${p.x} ${p.y}`).join(" L ")} Z`;
  const belt = [at(9, -15), at(11, 15)];
  const hA = (((pose.torso ?? 0) + (pose.head ?? 0)) * 180) / 180;
  const H = s.head;
  const limb = (l: readonly [Pt, Pt, Pt], w: [number, number, number], fill: string) => (
    <>
      <path d={seg(l[0], l[1], w[0], w[1])} fill={fill} />
      <path d={seg(l[1], l[2], w[1] * 0.92, w[2])} fill={fill} />
    </>
  );
  const hand = (l: readonly [Pt, Pt, Pt], fill: string) => {
    const a = Math.atan2(l[2].y - l[1].y, l[2].x - l[1].x);
    return <ellipse cx={l[2].x + Math.cos(a) * 4} cy={l[2].y + Math.sin(a) * 4} rx={6} ry={4.4} transform={`rotate(${(a * 180) / Math.PI} ${l[2].x + Math.cos(a) * 4} ${l[2].y + Math.sin(a) * 4})`} fill={fill} />;
  };
  const foot = (l: readonly [Pt, Pt, Pt], fill: string) => <path d={`M ${l[2].x - 5} ${l[2].y - 4} C ${l[2].x + 4} ${l[2].y - 5} ${l[2].x + 13} ${l[2].y - 1} ${l[2].x + 13} ${l[2].y + 2} L ${l[2].x - 6} ${l[2].y + 2} Z`} fill={fill} />;
  const rimF = rim ? `drop-shadow(${rimDir * rimWidth * k}px ${-rimWidth * 0.35 * k}px ${rimWidth * 0.55 * k}px ${rim})` : "";
  const glowF = rim && glow > 0 ? ` drop-shadow(${rimDir * 6 * k}px 0px ${18 * glow * k}px ${rim})` : "";
  const vb = 130;
  return (
    <svg
      style={{ position: "absolute", left: x - vb * k, top: y - (vb + 80) * k, width: vb * 2 * k, height: (vb + 100) * k, overflow: "visible", opacity, filter: `${rimF}${glowF} ${blur ? `blur(${blur}px)` : ""}`.trim() || undefined }}
      viewBox={`${-vb} ${-(vb + 80)} ${vb * 2} ${vb + 100}`}
    >
      {limb(s.legFar, [15, 11.5, 7.5], far)}
      {foot(s.legFar, far)}
      {limb(s.armFar, [9.5, 7.6, 5.8], far)}
      {hand(s.armFar, far)}
      <path d={torso} fill={color} />
      <path d={tunic} fill={color} />
      <line x1={belt[0].x} y1={belt[0].y} x2={belt[1].x} y2={belt[1].y} stroke="#1e130c" strokeWidth={2.4} />
      {limb(s.legNear, [16, 12, 8], color)}
      {foot(s.legNear, color)}
      <path d={seg(s.neck, { x: H.x - 1, y: H.y + 4 }, 10, 9)} fill={color} />
      <g transform={`translate(${H.x} ${H.y - 2}) rotate(${hA})`}>
        <ellipse cx={-1} cy={-1} rx={11.5} ry={12.8} fill={color} />
        {/* лицо */}
        <path d="M 6 -10 C 10 -8 11 -5 10.6 -2 L 14.6 3.4 L 10.8 4.6 L 11.4 7.2 L 9.8 8.6 C 10 11.5 8 14.5 3.5 15 L -3 12 Z" fill={color} />
        {/* волосы до шеи */}
        <path d="M -12.5 3 C -15 -10 -6 -15.5 2 -15 C 8.5 -14.6 12 -11 11 -7.5 C 5 -9.5 -1 -8 -3 -3 C -5 2 -7 8 -9.5 11 C -12 9 -12.8 6 -12.5 3 Z" fill={color} />
        {/* борода */}
        <path d="M 1 7 C 6 12 10.5 15 7 19.5 C 2 21 -5 18 -7 11 Z" fill={color} />
      </g>
      {limb(s.armNear, [10.5, 8.4, 6.2], color)}
      {hand(s.armNear, color)}
    </svg>
  );
};
