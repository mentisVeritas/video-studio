// Стиль algo: общие детали — время сцены, цвета, фон, заголовок сцены, дерево, редактор кода с подсветкой Python.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { EASE } from "../../../src/components/Motion";

export const A = {
  bg: "#0B1020",
  panel: "#111830",
  panel2: "#0E1428",
  line: "rgba(140,160,220,0.16)",
  ink: "#E6EDF7",
  muted: "#8B98B5",
  dim: "#4A5578",
  cyan: "#4FD1FF",
  amber: "#FFB547",
  green: "#3DDC97",
  pink: "#FF6B8B",
  violet: "#A78BFA",
};
export const FONT = "Manrope";
export const MONO = '"JetBrains Mono", monospace';

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** 0→1 за [a, a+d] (в долях сцены или секундах — как передашь). */
export const seg = (x: number, a: number, d = 0.08, ease: (v: number) => number = EASE.out) => interpolate(x, [a, a + d], [0, 1], { ...cl, easing: ease });

/** Прогресс сцены: p — доля 0..1, t — секунды, D — длительность в секундах. */
export const useScene = (durationInFrames: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { p: frame / durationInFrames, t: frame / fps, D: durationInFrames / fps, frame };
};

/** Сквозной фон: тёмный navy, точечная сетка, мягкое пятно света. */
export const AlgoBackground: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  return (
    <AbsoluteFill style={{ background: A.bg, overflow: "hidden" }}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(140,160,220,0.13) 1.6px, transparent 1.6px)", backgroundSize: "48px 48px" }} />
      <div style={{ position: "absolute", left: 300 + noise2D("bgx", t * 0.05, 0) * 80, top: -300, width: 1400, height: 1000, borderRadius: "50%", background: "radial-gradient(circle, rgba(79,209,255,0.10), rgba(79,209,255,0) 65%)" }} />
      <div style={{ position: "absolute", right: -300, bottom: -400, width: 1200, height: 1000, borderRadius: "50%", background: "radial-gradient(circle, rgba(167,139,250,0.09), rgba(167,139,250,0) 65%)" }} />
    </AbsoluteFill>
  );
};

/** Заголовок сцены сверху слева: цветная полоска + текст. */
export const SceneTitle: React.FC<{ text: string; p: number; color?: string }> = ({ text, p, color = A.cyan }) => {
  const a = seg(p, 0, 0.06);
  return (
    <div style={{ position: "absolute", left: 110, top: 70, display: "flex", alignItems: "center", gap: 22, opacity: a, transform: `translateX(${(1 - a) * -30}px)` }}>
      <div style={{ width: 10, height: 56, borderRadius: 5, background: color, boxShadow: `0 0 20px ${color}` }} />
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 60, color: A.ink, letterSpacing: "-0.01em" }}>{text}</div>
    </div>
  );
};

/** Плашка-ответ. */
export const Chip: React.FC<{ text: string; p: number; color?: string; size?: number; style?: React.CSSProperties }> = ({ text, p, color = A.green, size = 50, style }) => (
  <div
    style={{
      display: "inline-flex",
      padding: `${size * 0.3}px ${size * 0.7}px`,
      borderRadius: size,
      border: `3px solid ${color}`,
      background: `${color}22`,
      color,
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: size,
      opacity: p,
      transform: `scale(${0.8 + 0.2 * EASE.back(Math.min(1, p))})`,
      boxShadow: `0 0 ${40 * p}px ${color}55`,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {text}
  </div>
);

/* ─────────────────────────── дерево ─────────────────────────── */

export interface TNode {
  id: string;
  val: string;
  x: number;
  y: number;
  parent?: string;
}
/** Пример из задачи: [3, 9, 20, null, null, 15, 7]. cx, top — где корень; dx, dy — шаг. */
export const exampleTree = (cx: number, top: number, dx = 270, dy = 210): TNode[] => [
  { id: "3", val: "3", x: cx, y: top },
  { id: "9", val: "9", x: cx - dx, y: top + dy, parent: "3" },
  { id: "20", val: "20", x: cx + dx, y: top + dy, parent: "3" },
  { id: "15", val: "15", x: cx + dx * 0.5, y: top + dy * 2, parent: "20" },
  { id: "7", val: "7", x: cx + dx * 1.5, y: top + dy * 2, parent: "20" },
];

export interface NodeLook {
  /** Появление 0..1. */
  on?: number;
  /** Цвет обводки/заливки (null — обычный). */
  color?: string;
  /** Подсветка (свечение) 0..1. */
  glow?: number;
  /** Плашка рядом с узлом (например «→ 1»). */
  badge?: { text: string; p: number; color?: string };
  /** Приглушить 0..1. */
  dim?: number;
}

export const Tree: React.FC<{
  nodes: TNode[];
  r?: number;
  look?: (id: string) => NodeLook;
  /** Ребро к узлу id: цвет и прогресс прорисовки. */
  edge?: (id: string) => { p: number; color?: string; w?: number };
  font?: number;
}> = ({ nodes, r = 58, look = (): NodeLook => ({}), edge, font }) => {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const fs = font ?? r * 0.78;
  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {nodes
          .filter((n) => n.parent)
          .map((n) => {
            const a = byId[n.parent!];
            const e = edge ? edge(n.id) : { p: Math.min(look(n.id).on ?? 1, look(a.id).on ?? 1) };
            if (e.p <= 0) return null;
            const ang = Math.atan2(n.y - a.y, n.x - a.x);
            const x1 = a.x + Math.cos(ang) * r;
            const y1 = a.y + Math.sin(ang) * r;
            const x2 = n.x - Math.cos(ang) * r;
            const y2 = n.y - Math.sin(ang) * r;
            return (
              <g key={n.id}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={A.line} strokeWidth={5} strokeLinecap="round" />
                <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * e.p} y2={y1 + (y2 - y1) * e.p} stroke={e.color ?? "#5C6B94"} strokeWidth={e.w ?? 5} strokeLinecap="round" style={{ filter: e.color ? `drop-shadow(0 0 8px ${e.color})` : undefined }} />
              </g>
            );
          })}
      </svg>
      {nodes.map((n) => {
        const L = look(n.id);
        const on = L.on ?? 1;
        if (on <= 0) return null;
        const c = L.color;
        const g = L.glow ?? (c ? 1 : 0);
        return (
          <React.Fragment key={n.id}>
            <div
              style={{
                position: "absolute",
                left: n.x - r,
                top: n.y - r,
                width: r * 2,
                height: r * 2,
                borderRadius: "50%",
                background: c ? `${c}26` : A.panel,
                border: `${r * 0.09}px solid ${c ?? "#5C6B94"}`,
                boxShadow: g > 0 ? `0 0 ${36 * g}px ${c ?? A.cyan}88, inset 0 0 ${20 * g}px ${c ?? A.cyan}33` : "0 10px 30px rgba(0,0,0,0.35)",
                display: "grid",
                placeItems: "center",
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: fs,
                color: c ?? A.ink,
                opacity: on * (1 - 0.6 * (L.dim ?? 0)),
                transform: `scale(${0.6 + 0.4 * EASE.back(Math.min(1, on))})`,
              }}
            >
              {n.val}
            </div>
            {L.badge && L.badge.p > 0 ? (
              <div
                style={{
                  position: "absolute",
                  left: n.x + r * 0.75,
                  top: n.y - r * 1.25,
                  padding: `${r * 0.1}px ${r * 0.22}px`,
                  borderRadius: r * 0.3,
                  background: L.badge.color ?? A.green,
                  color: "#06140D",
                  fontFamily: MONO,
                  fontWeight: 700,
                  fontSize: r * 0.5,
                  opacity: L.badge.p,
                  transform: `translateY(${(1 - L.badge.p) * 14}px) scale(${0.7 + 0.3 * EASE.back(Math.min(1, L.badge.p))})`,
                  boxShadow: `0 6px 20px ${(L.badge.color ?? A.green) + "66"}`,
                  whiteSpace: "nowrap",
                }}
              >
                {L.badge.text}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

/* ─────────────────────────── код ─────────────────────────── */

const KW = new Set(["def", "class", "return", "if", "else", "elif", "while", "for", "in", "not", "is", "None", "and", "or", "from", "import", "self", "True", "False"]);
const BUILTIN = new Set(["max", "min", "len", "range", "deque"]);

/** Простая подсветка Python: ключевые слова, встроенные функции, числа, комментарии, имена функций. */
const highlight = (line: string): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  const re = /(#.*$)|("[^"]*"|'[^']*')|(\b\d+\b)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_\d]+)/g;
  let m: RegExpExecArray | null;
  let k = 0;
  let prev = "";
  while ((m = re.exec(line))) {
    const [tok] = m;
    let color = A.ink;
    if (m[1]) color = "#6A7799";
    else if (m[2]) color = "#A5E075";
    else if (m[3]) color = "#FF9E64";
    else if (m[4]) {
      if (KW.has(tok)) color = tok === "self" || tok === "None" ? "#FF9E64" : "#C792EA";
      else if (BUILTIN.has(tok)) color = A.cyan;
      else if (prev === "def" || prev === "class") color = A.amber;
      else if (/^maxDepth$/.test(tok)) color = A.amber;
    } else if (m[6]) color = "#89DDFF";
    out.push(
      <span key={k++} style={{ color }}>
        {tok}
      </span>,
    );
    if (m[4]) prev = tok;
  }
  return out;
};

/** Окно редактора. active — подсветка строк: индекс → 0..1. */
export const Code: React.FC<{
  lines: string[];
  x: number;
  y: number;
  w: number;
  size: number;
  file?: string;
  active?: (i: number) => number;
  /** Появление строк 0..1 (печать по строкам). */
  reveal?: number;
  p?: number;
}> = ({ lines, x, y, w, size, file, active = () => 0, reveal = 1, p = 1 }) => {
  const lh = size * 1.6;
  const shown = reveal * lines.length;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, borderRadius: 22, background: A.panel2, border: `1.5px solid ${A.line}`, boxShadow: "0 30px 80px rgba(0,0,0,0.45)", overflow: "hidden", opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
      <div style={{ height: size * 1.5, display: "flex", alignItems: "center", gap: size * 0.3, padding: `0 ${size * 0.6}px`, background: "rgba(255,255,255,0.03)", borderBottom: `1px solid ${A.line}` }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: size * 0.36, height: size * 0.36, borderRadius: "50%", background: c, opacity: 0.85 }} />
        ))}
        {file ? <div style={{ marginLeft: size * 0.4, fontFamily: MONO, fontSize: size * 0.6, color: A.muted }}>{file}</div> : null}
      </div>
      <div style={{ position: "relative", padding: `${size * 0.5}px 0` }}>
        {lines.map((ln, i) => {
          const a = active(i);
          const vis = Math.max(0, Math.min(1, shown - i));
          return (
            <div key={i} style={{ position: "relative", height: lh, display: "flex", alignItems: "center", fontFamily: MONO, fontSize: size, whiteSpace: "pre", opacity: vis }}>
              <div style={{ position: "absolute", inset: 0, background: `rgba(79,209,255,${0.13 * a})`, borderLeft: `${size * 0.14}px solid rgba(79,209,255,${a})` }} />
              <div style={{ width: size * 2.2, textAlign: "right", paddingRight: size * 0.7, color: a > 0.5 ? A.cyan : A.dim, position: "relative" }}>{i + 1}</div>
              <div style={{ position: "relative" }}>{highlight(ln)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Подсветка строк по отрезкам: [[from, to, [строки]], …] (доли сцены). */
export const activeBy = (p: number, spans: [number, number, number[]][]) => (i: number) => {
  let v = 0;
  for (const [a, b, ls] of spans) {
    if (!ls.includes(i)) continue;
    v = Math.max(v, Math.min(seg(p, a, 0.02), 1 - seg(p, b, 0.02)));
  }
  return v;
};
