import React from "react";
import { interpolate, interpolateColors, Easing } from "remotion";
import { rand } from "../../../src/engine/anim";
import { clamp, ramp } from "./Stick";

// Дом. Начало координат — середина основания. k1: доски стен, k2: окна и краска, k3: крыша и сад (0..1).
const ROWS = 10, RH = 44, W = 380, H = ROWS * RH;
const back = Easing.out(Easing.back(1.4));
const stag = (k: number, at: number, len = 0.35, e = back) => interpolate(k, [at * (1 - len), at * (1 - len) + len], [0, 1], { ...clamp, easing: e });

const planks = Array.from({ length: ROWS }).flatMap((_, r) => {
  const cut = -W + 180 + rand(r * 3 + 1) * 400;
  return [[-W, cut], [cut, W]].map(([a, b], c) => {
    const id = r * 2 + c;
    return { id, r, a, b, y: -H + r * RH, missing: rand(id + 40) < 0.24, ang: (rand(id + 9) - 0.5) * 11, dx: (rand(id + 70) - 0.5) * 34, dy: (rand(id + 90) - 0.5) * 16, sh: rand(id + 5) };
  });
});
const TR = 7, TH = 50, RW = 450, RHH = TR * TH;
const tiles = Array.from({ length: TR }).flatMap((_, r) => {
  const half = (RW * (r + 1)) / TR;
  const n = Math.max(2, Math.round((half * 2) / 74));
  const w = (half * 2) / n;
  return Array.from({ length: n }).map((_, c) => {
    const id = r * 20 + c;
    return { id, r, x: -half + c * w, w, y: -H - RHH + r * TH, missing: rand(id + 300) < 0.4, ang: (rand(id + 310) - 0.5) * 30, dy: rand(id + 320) * 14, sh: rand(id + 330) };
  });
});

const Win: React.FC<{ x: number; k: number }> = ({ x, k }) => (
  <g transform={`translate(${x} -262) rotate(${(1 - k) * (x < 0 ? -9 : 7)})`}>
    <rect x={-72} y={-72} width={144} height={144} rx={6} fill="#0b0d14" />
    <rect x={-72} y={-72} width={144} height={144} rx={6} fill="#ffd98a" opacity={k} />
    <rect x={-72} y={-72} width={144} height={60} fill="#fff2c9" opacity={k * 0.5} />
    <rect x={-72} y={-72} width={144} height={144} rx={6} fill="none" stroke={interpolateColors(k, [0, 1], ["#4b3c30", "#fff6e6"])} strokeWidth={15} />
    <path d="M0-72V72M-72 0H72" stroke="#fff6e6" strokeWidth={10} opacity={k} />
    <g opacity={1 - k} fill="#5a4636">
      <rect x={-95} y={-16} width={190} height={26} transform="rotate(24)" />
      <rect x={-95} y={-10} width={190} height={26} transform="rotate(-19)" />
    </g>
  </g>
);

export const House: React.FC<{ k1: number; k2: number; k3: number; door?: number; t: number; fall?: number; cut?: number; inside?: React.ReactNode }> = ({ k1, k2, k3, door = 0, t, fall = 0, cut = 0, inside }) => {
  const fix = ramp(k1, 0, 0.9);
  const cx = W + 30 - cut * (W + 30 + 70); // правый край фасада при разрезе
  const clipId = "facade";
  const doorFrame = interpolateColors(k2, [0, 1], ["#4b3c30", "#fff6e6"]);
  return (
    <g>
      <defs><clipPath id={clipId}><rect x={-600} y={-1200} width={600 + cx} height={1400} /></clipPath></defs>
      <ellipse cx={0} cy={6} rx={470} ry={24} fill="#000" opacity={0.35} />
      <g transform={`rotate(${(1 - fix) * -2.4}) skewX(${(1 - fix) * 4})`}>
        {/* труба */}
        <g transform={`translate(210 ${-H - 250 + (1 - k3) * 26}) rotate(${(1 - k3) * 12})`}>
          <rect x={-32} y={-70} width={64} height={190} fill={interpolateColors(k3, [0, 1], ["#37302f", "#8f4a3b"])} />
          <rect x={-42} y={-84} width={84} height={24} fill={interpolateColors(k3, [0, 1], ["#2f2928", "#f0dcc4"])} />
          {[0, 1, 2, 3].map((i) => { const p = (t * 0.32 + i / 4) % 1; return <circle key={i} cx={Math.sin(p * 5 + i) * 16 + p * 46} cy={-100 - p * 190} r={14 + p * 34} fill="#fff" opacity={k3 * 0.32 * Math.sin(Math.PI * p)} />; })}
        </g>
        {/* нутро: видно в дырах и в разрезе */}
        <rect x={-W} y={-H} width={W * 2} height={H} fill="#11100f" />
        <path d={`M${-RW} ${-H}L0 ${-H - RHH - 20}L${RW} ${-H}Z`} fill="#141110" />
        {[-300, -150, 0, 150, 300].map((x) => <path key={x} d={`M${x} ${-H}V${-H - RHH * (1 - Math.abs(x) / RW)}`} stroke="#3a2c22" strokeWidth={16} />)}
        {cut > 0 ? inside : null}
        <g clipPath={`url(#${clipId})`}>
          {planks.map((p) => {
            const q = stag(k1, (ROWS - p.r) / ROWS * 0.8 + p.sh * 0.2);
            const f = 1 - q;
            const paint = stag(k2, 0.1 + ((ROWS - p.r) / ROWS) * 0.75, 0.25, Easing.inOut(Easing.quad));
            const wood = interpolateColors(p.sh, [0, 1], ["#594638", "#6f5744"]);
            const good = interpolateColors(p.sh, [0, 1], ["#94673f", "#a87749"]);
            const col = interpolateColors(p.sh, [0, 1], ["#2f9c95", "#38aaa1"]);
            const c = interpolateColors(paint, [0, 1], [interpolateColors(Math.min(1, q), [0, 1], [wood, good]), col]);
            const falling = p.id === 7 ? fall : 0;
            const miss = p.missing && p.id !== 7;
            const mx = (p.a + p.b) / 2, my = p.y + RH / 2;
            const tx = f * p.dx + (miss ? f * (mx < 0 ? -160 : 160) : 0);
            const ty = f * p.dy + (miss ? f * 330 : 0) + falling * falling * (-my - 14);
            return (
              <g key={p.id} transform={`translate(${mx + tx} ${my + ty}) rotate(${f * p.ang * (miss ? 5 : 1) + falling * 14})`} opacity={miss ? Math.min(1, Math.max(0, q * 3)) : 1}>
                <rect x={-(p.b - p.a) / 2 + 1} y={-RH / 2 + 1} width={p.b - p.a - 2} height={RH - 2} rx={3} fill={c} />
                <rect x={-(p.b - p.a) / 2 + 1} y={RH / 2 - 8} width={p.b - p.a - 2} height={7} fill="#000" opacity={0.2} />
                <circle cx={-(p.b - p.a) / 2 + 16} cy={0} r={3.5} fill="#000" opacity={0.35} />
                <circle cx={(p.b - p.a) / 2 - 16} cy={0} r={3.5} fill="#000" opacity={0.35} />
              </g>
            );
          })}
          <Win x={-225} k={stag(k2, 0.45, 0.4)} />
          <Win x={225} k={stag(k2, 0.75, 0.4)} />
          {/* дверь */}
          <rect x={-78} y={-282} width={156} height={282} fill="#070708" />
          <g transform={`translate(-68 0) rotate(${(1 - fix) * 5} 0 -270) scale(${1 - door * 0.8} 1)`}>
            <rect x={0} y={-272} width={136} height={272} fill={interpolateColors(k2, [0, 1], [interpolateColors(k1, [0, 1], ["#46362b", "#7d5533"]), "#f2b441"])} />
            {[34, 68, 102].map((x) => <path key={x} d={`M${x}-272V0`} stroke="#000" opacity={0.22} strokeWidth={4} />)}
            <circle cx={116} cy={-130} r={9} fill={interpolateColors(k2, [0, 1], ["#2a211b", "#fff6e6"])} />
          </g>
          <path d="M-78 0V-282H78V0" fill="none" stroke={doorFrame} strokeWidth={16} />
          <rect x={-W} y={-H} width={16} height={H} fill="#fff6e6" opacity={k2} />
          <rect x={W - 16} y={-H} width={16} height={H} fill="#fff6e6" opacity={k2} />
        </g>
        {cut > 0.02 && cx < W ? <rect x={cx - 9} y={-H} width={18} height={H} fill="#fff6e6" /> : null}
        {/* крыша */}
        {tiles.map((p) => {
          const q = stag(k3, (1 - p.r / TR) * 0.25 + (p.id % 20) / 14 * 0.6, 0.35);
          const f = 1 - q;
          const c = interpolateColors(Math.min(1, q), [0, 1], [interpolateColors(p.sh, [0, 1], ["#3d3532", "#514640"]), interpolateColors(p.sh, [0, 1], ["#c8553d", "#dc6a4b"])]);
          const clipL = p.x + p.w / 2;
          return (
            <g key={p.id} transform={`translate(${clipL} ${p.y + f * p.dy - (p.missing ? f * 150 : 0)}) rotate(${f * p.ang * (p.missing ? 3 : 0.5)})`} opacity={p.missing ? Math.min(1, Math.max(0, q * 2)) : 1}>
              <path d={`M${-p.w / 2 + 1} 0H${p.w / 2 - 1}V${TH - 6}Q0 ${TH + 18} ${-p.w / 2 + 1} ${TH - 6}Z`} fill={c} stroke="#000" strokeOpacity={0.22} strokeWidth={3} />
            </g>
          );
        })}
        <rect x={-RW - 6} y={-H - 4} width={(RW + 6) * 2} height={18} rx={6} fill={interpolateColors(k3, [0, 1], ["#40342c", "#fff6e6"])} />
      </g>
      {/* мусор у стены → сад */}
      <g opacity={1 - ramp(k1, 0.2, 0.7)} fill="#574536">
        <rect x={-440} y={-14} width={170} height={20} transform="rotate(-7 -360 0)" />
        <rect x={250} y={-10} width={190} height={20} transform="rotate(5 340 0)" />
        <rect x={300} y={-34} width={130} height={18} transform="rotate(-18 340 -20)" />
      </g>
      {Array.from({ length: 13 }).map((_, i) => {
        const x = -440 + i * 73;
        if (Math.abs(x) < 110) return null;
        const q = stag(k3, 0.35 + rand(i + 500) * 0.6, 0.3);
        const h = 54 + rand(i + 510) * 46;
        const sway = Math.sin(t * 1.7 + i) * 4;
        const c = ["#ffd35c", "#ff8f7a", "#fff6e6", "#f7a8c4"][i % 4];
        return (
          <g key={i} transform={`translate(${x} 12) scale(${Math.max(0, q) * (x > -60 && x < 400 ? 1 - ramp(cut, 0, 0.7) : 1)}) rotate(${sway})`}>
            <path d={`M0 0V${-h}`} stroke="#4f9d5b" strokeWidth={7} />
            <ellipse cx={12} cy={-h * 0.4} rx={15} ry={7} fill="#4f9d5b" transform={`rotate(-25 12 ${-h * 0.4})`} />
            {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 13} cy={-h + Math.sin((a * Math.PI) / 180) * 13} r={10} fill={c} />)}
            <circle cx={0} cy={-h} r={9} fill="#e9a23b" />
          </g>
        );
      })}
    </g>
  );
};

/** Разрушенная комната в разрезе дома (координаты дома). */
export const CutRoom: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <g>
    {Array.from({ length: 11 }).map((_, i) => rand(i + 800) < 0.2 ? null : (
      <rect key={i} x={-W + i * 70 + 3} y={-H + 6 + rand(i + 810) * 22} width={63} height={H - 34 - rand(i + 820) * 46} fill={interpolateColors(rand(i + 830), [0, 1], ["#4a3a2e", "#5e4a3a"])} transform={`rotate(${(rand(i + 840) - 0.5) * 5} ${-W + i * 70 + 35} -200)`} />
    ))}
    <path d="M330-430L270-350L305-290L235-215L262-150L215-90M20-430L70-370L45-320L100-262" fill="none" stroke="#050505" strokeWidth={15} strokeLinejoin="bevel" />
    <path d="M150-440L330-190" stroke="#594638" strokeWidth={26} />
    <rect x={-W} y={-26} width={W * 2} height={26} fill="#2a2019" />
    <path d="M270-26l40-34 34 34zM296-26l54-18 20 18z" fill="#4e3d30" />
    {children}
  </g>
);
