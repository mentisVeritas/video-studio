// Холст сети из cb.html (draw()), перенесённый в SVG/HTML и посчитанный покадрово от абсолютной секунды t.
// Узлы ● человек, ■ ИП/трейдер, ▲ банкомат; у карт кольца зелёные рёбра — деньги пришли, красные — ушли дальше.
import React from "react";
import { rand } from "../../../../src/engine/anim";
import { EDGES, NAMED, NODES, RING } from "./data";
import { CANVAS, COL, HOT, T, bgFadeAt, graphCamAt, nodeAt, ringSet, type NodeState } from "./timeline";

const CW = CANVAS.w;
const CH = CANVAS.h;
const FONT = "Inter, -apple-system, 'Segoe UI', Roboto, sans-serif";
const colOf = (s: NodeState) => (s === "base" ? COL.base : COL[s]);
const baseR = (k: number) => (k === 1 ? 5.2 : k === 2 ? 5.5 : 3.8);

const hotKey = new Map<string, { st: NodeState; at: number; burst: number }>();
for (const [a, b, st, at, burst] of HOT) {
  const k = `${a}>${b}`;
  if (EDGES.some(([x, y]) => x === a && y === b) && !hotKey.has(k)) hotKey.set(k, { st, at, burst });
}
const HOT_EDGES = [...hotKey.entries()].map(([k, v]) => ({ a: +k.split(">")[0], b: +k.split(">")[1], ...v }));

interface Ripple { n: number; at: number; life: number; max: number; c: string }
const RIPPLES = (freezeT: number, warnT: number): Ripple[] => {
  const r: Ripple[] = [
    { n: RING.complaint, at: T.s1, life: 0.9, max: 40, c: COL.red },
    { n: RING.complaint, at: T.s1, life: 1.4, max: 160, c: COL.red },
    ...RING.collectors.map((n) => ({ n, at: T.s2, life: 0.9, max: 40, c: COL.red })),
  ];
  // ❄ Заморозить: мягкий голубой импульс по картам кольца и посреднику (шаг 150 мс)
  [...RING.ring, ...RING.intermediaries].forEach((n, i) => r.push({ n, at: freezeT + 0.05 + i * 0.15, life: 1.6, max: 70, c: COL.ice }));
  // 📣 Предупредить банки: импульс по 6 картам кольца (шаг 160 мс)
  RING.ring.forEach((n, i) => r.push({ n, at: warnT + 0.05 + i * 0.16, life: 1.4, max: 90, c: COL.base }));
  return r;
};

export const Graph: React.FC<{ t: number; watch: string; complaint: string; freezeT?: number; warnT?: number }> = ({ t, watch, complaint, freezeT = T.freeze, warnT = T.warn }) => {
  const cam = graphCamAt(t);
  const bgFade = bgFadeAt(t);
  const analyzing = t >= T.s1;
  const toS = (i: number): [number, number] => [(NODES[i][0] - cam.x) * cam.s + CW / 2, (NODES[i][1] - cam.y) * cam.s + CH / 2];
  const pos = NODES.map((_, i) => toS(i));
  const info = NODES.map((_, i) => nodeAt(i, t, watch, complaint));
  const nodeR = (i: number) => (baseR(NODES[i][2]) + (info[i].state !== "base" ? 3 : 0)) * Math.max(0.9, Math.min(cam.s, 2.2));
  const frozen = (i: number) => (t >= freezeT && (RING.ring.includes(i) || RING.intermediaries.includes(i)) ? Math.min(1, Math.max(0, (t - freezeT - 0.05 - [...RING.ring, ...RING.intermediaries].indexOf(i) * 0.15) / 0.6)) : 0);

  // сетка 40 мировых px
  const st = 40 * cam.s;
  const ox = (((CW / 2 - cam.x * cam.s) % st) + st) % st;
  const oy = (((CH / 2 - cam.y * cam.s) % st) + st) % st;
  const grid: React.ReactNode[] = [];
  for (let x = ox; x < CW; x += st) grid.push(<line key={`gx${x}`} x1={x} y1={0} x2={x} y2={CH} />);
  for (let y = oy; y < CH; y += st) grid.push(<line key={`gy${y}`} x1={0} y1={y} x2={CW} y2={y} />);

  // рёбра
  const hotNow = new Map<string, NodeState>();
  for (const e of HOT_EDGES) if (t >= e.at) hotNow.set(`${e.a}>${e.b}`, e.st);
  const baseLines: React.ReactNode[] = [];
  const ringLines: React.ReactNode[] = [];
  const hotLines: React.ReactNode[] = [];
  EDGES.forEach(([a, b], k) => {
    const hs = hotNow.get(`${a}>${b}`);
    const [x1, y1] = pos[a];
    const [x2, y2] = pos[b];
    if (hs) {
      const c = colOf(hs);
      hotLines.push(<g key={k}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={`rgba(${c},0.85)`} strokeWidth={2.4} />{arrow(x1, y1, x2, y2, nodeR(b), `rgba(${c},0.95)`, 10)}</g>);
      return;
    }
    const inRing = analyzing && ringSet.has(a) && ringSet.has(b);
    const al = 0.06 * bgFade + (inRing ? 0.25 : 0);
    if (al < 0.02) return;
    const ln = <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={`rgba(${COL.base},${al.toFixed(3)})`} strokeWidth={1} />;
    if (inRing) ringLines.push(<g key={k}>{ln}{arrow(x1, y1, x2, y2, nodeR(b), `rgba(${COL.base},0.4)`, 6)}</g>);
    else baseLines.push(ln);
  });

  // частицы: фоновый поток (пока фон не погашен) + всплески и ручейки по горячим рёбрам
  const parts: React.ReactNode[] = [];
  const pSize = 2.1 * Math.max(0.8, Math.min(cam.s, 1.6) * 0.6);
  if (bgFade > 0.2) {
    const P = 0.035;
    const k1 = Math.floor(t / P);
    for (let k = k1 - 60; k <= k1; k++) {
      const t0 = k * P;
      const v = 0.5 + rand(k * 3.1 + 7) * 0.6;
      const q = (t - t0) * v;
      if (q < 0 || q >= 1) continue;
      const [a, b] = EDGES[Math.floor(rand(k * 1.7 + 3) * EDGES.length)];
      const white = rand(k * 5.3) < 0.12;
      const [x1, y1] = pos[a];
      const [x2, y2] = pos[b];
      parts.push(<circle key={`p${k}`} cx={x1 + (x2 - x1) * q} cy={y1 + (y2 - y1) * q} r={white ? 2.6 * 0.75 : pSize} fill={`rgba(${white ? "255,255,255" : COL.base},${white ? 0.9 : 0.85 * bgFade + 0.1})`} />);
    }
  }
  HOT_EDGES.forEach((e, ei) => {
    if (t < e.at) return;
    const c = colOf(e.st);
    const [x1, y1] = pos[e.a];
    const [x2, y2] = pos[e.b];
    const emit = (t0: number, key: string, size: number) => {
      const q = (t - t0) * 0.84;
      if (q < 0 || q >= 1) return;
      parts.push(<circle key={key} cx={x1 + (x2 - x1) * q} cy={y1 + (y2 - y1) * q} r={size * Math.max(0.8, Math.min(cam.s, 1.6) * 0.6)} fill={`rgb(${c})`} />);
    };
    for (let i = 0; i < e.burst; i++) emit(e.at + i * 0.09, `b${ei}_${i}`, 2.6);
    // ручеёк: деньги продолжают течь (период 0.55–0.85 c)
    const per = 0.55 + rand(ei * 9.7) * 0.3;
    const start = e.at + e.burst * 0.09 + 0.3;
    const k1 = Math.floor((t - start) / per);
    for (let k = Math.max(0, k1 - 2); k <= k1; k++) emit(start + k * per + rand(ei + k * 2.3) * 0.1, `r${ei}_${k}`, 2.2);
  });

  // ударные волны
  const rings: React.ReactNode[] = [];
  RIPPLES(freezeT, warnT).forEach((r, k) => {
    const q = (t - r.at) / r.life;
    if (q < 0 || q >= 1) return;
    const [x, y] = pos[r.n];
    rings.push(<circle key={`w${k}`} cx={x} cy={y} r={8 + q * r.max * cam.s} fill="none" stroke={`rgba(${r.c},${(0.9 * (1 - q)).toFixed(3)})`} strokeWidth={2.5} />);
  });

  // узлы
  const glow: React.ReactNode[] = [];
  const dots: React.ReactNode[] = [];
  const labels: React.ReactNode[] = [];
  NODES.forEach(([, , kind], i) => {
    const [x, y] = pos[i];
    if (x < -80 || y < -60 || x > CW + 80 || y > CH + 60) return;
    const { state: s, since, tag, reveal } = info[i];
    const c = colOf(s);
    const inRing = analyzing && ringSet.has(i);
    const a = s !== "base" ? 1 : inRing ? 0.9 : 0.75 * bgFade + 0.08;
    const r = nodeR(i);
    const flash = since >= 0 ? Math.max(0, 0.6 - (t - since)) : 0;
    const fz = frozen(i);
    if (s !== "base") glow.push(<g key={`g${i}`} opacity={0.75 + flash * 0.4}>{shape(kind, x, y, r * (1.5 + flash), `rgba(${c},0.9)`)}</g>);
    dots.push(<g key={`n${i}`}>{shape(kind, x, y, r, `rgba(${c},${a.toFixed(3)})`)}</g>);
    if (s !== "base" && s !== "victim") dots.push(<circle key={`h${i}`} cx={x} cy={y} r={r + 5} fill="none" stroke={`rgba(${c},0.35)`} strokeWidth={1.5} />);
    if (fz > 0) {
      glow.push(<circle key={`fg${i}`} cx={x} cy={y} r={r + 9} fill={`rgba(${COL.ice},${(0.35 * fz).toFixed(3)})`} />);
      dots.push(<circle key={`fz${i}`} cx={x} cy={y} r={r + 9} fill="none" stroke={`rgba(${COL.ice},${(0.85 * fz).toFixed(3)})`} strokeWidth={1.6} />);
    }
    if (reveal > 0.02) {
      const nm = NAMED[i];
      const label = nm?.name ?? "";
      const sub = tag ?? (nm ? `${nm.bank} ••${nm.last4}` : "");
      const w = Math.max(label.length * 7.6, sub.length * 6.2) + 18;
      const flip = x + r + 8 + w > CW - 6;
      labels.push(
        <div
          key={`l${i}`}
          style={{
            position: "absolute",
            top: y - 17,
            ...(flip ? { right: CW - (x - r - 8) } : { left: x + r + 8 }),
            height: 34,
            boxSizing: "border-box",
            padding: "3px 8px 0",
            borderRadius: 8,
            background: "rgba(10,16,34,.9)",
            border: `1px solid rgba(${c},.8)`,
            opacity: Math.min(1, reveal),
            whiteSpace: "nowrap",
            fontFamily: FONT,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 12, lineHeight: "14px", color: "#e8eefc" }}>{label}</div>
          <div style={{ fontWeight: 600, fontSize: 10.5, lineHeight: "13px", color: s === "base" ? "#8592b3" : `rgb(${c})` }}>{sub}</div>
        </div>,
      );
    }
  });

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH, overflow: "hidden" }}>
      <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <filter id="cbglow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={5} />
          </filter>
        </defs>
        <g stroke="rgba(120,150,220,0.05)" strokeWidth={1}>{grid}</g>
        <g>{baseLines}</g>
        <g>{ringLines}</g>
        <g>{hotLines}</g>
        <g filter="url(#cbglow)">{hotLines.length ? HOT_EDGES.filter((e) => t >= e.at).map((e, k) => <line key={k} x1={pos[e.a][0]} y1={pos[e.a][1]} x2={pos[e.b][0]} y2={pos[e.b][1]} stroke={`rgba(${colOf(e.st)},0.7)`} strokeWidth={2.4} />) : null}</g>
        <g>{parts}</g>
        <g>{rings}</g>
        <g filter="url(#cbglow)">{glow}</g>
        <g>{dots}</g>
      </svg>
      {labels}
    </div>
  );
};

function arrow(x1: number, y1: number, x2: number, y2: number, rTo: number, color: string, size: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const ex = x2 - Math.cos(a) * (rTo + 3);
  const ey = y2 - Math.sin(a) * (rTo + 3);
  const p = (dx: number, dy: number) => `${(ex - dx).toFixed(1)},${(ey - dy).toFixed(1)}`;
  return <polygon points={`${ex.toFixed(1)},${ey.toFixed(1)} ${p(Math.cos(a - 0.42) * size, Math.sin(a - 0.42) * size)} ${p(Math.cos(a + 0.42) * size, Math.sin(a + 0.42) * size)}`} fill={color} />;
}

function shape(kind: number, x: number, y: number, r: number, fill: string) {
  if (kind === 1) return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} fill={fill} />;
  if (kind === 2) return <polygon points={`${x},${y - r - 2} ${x + r + 2},${y + r} ${x - r - 2},${y + r}`} fill={fill} />;
  return <circle cx={x} cy={y} r={r} fill={fill} />;
}
