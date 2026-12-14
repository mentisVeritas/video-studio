// Кадры ролика «глубина бинарного дерева». Тайминг — в долях сцены p (длительность задаёт озвучка).
import React from "react";
import { AbsoluteFill } from "remotion";
import type { SceneProps } from "../../../src/engine/style";
import type { ShotScene } from "../../../src/engine/types";
import { EASE, MaskWords } from "../../../src/components/Motion";
import { A, activeBy, Chip, Code, exampleTree, FONT, MONO, SceneTitle, seg, Tree, TNode, useScene } from "./kit";

type P = SceneProps<ShotScene>;
const dataOf = (scene: ShotScene) => (scene.data ?? {}) as Record<string, string>;

export const SOLUTION = [
  "class Solution:",
  "    def maxDepth(self, root):",
  "        if root is None:",
  "            return 0",
  "        left = self.maxDepth(root.left)",
  "        right = self.maxDepth(root.right)",
  "        return 1 + max(left, right)",
];

const BFS = [
  "def maxDepth(root):",
  "    if not root:",
  "        return 0",
  "    queue, depth = deque([root]), 0",
  "    while queue:",
  "        depth += 1",
  "        for _ in range(len(queue)):",
  "            node = queue.popleft()",
  "            if node.left: queue.append(node.left)",
  "            if node.right: queue.append(node.right)",
  "    return depth",
];

const LEVEL: Record<string, number> = { "3": 0, "9": 1, "20": 1, "15": 2, "7": 2 };

/* 1 — крючок */
export const Hook: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const nodes = exampleTree(1420, 250, 220, 220);
  const k = seg(p, 0.02, 0.12);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 300, width: 900 }}>
        <div style={{ display: "inline-block", fontFamily: MONO, fontSize: 34, fontWeight: 700, color: A.amber, padding: "10px 22px", borderRadius: 14, border: `2px solid ${A.amber}66`, background: `${A.amber}14`, opacity: k, transform: `translateY(${(1 - k) * 16}px)` }}>{d.kicker}</div>
        <div style={{ height: 34 }} />
        <MaskWords text={d.title} delay={6} stagger={4} dur={16} style={{ fontFamily: FONT, fontWeight: 800, fontSize: 108, lineHeight: 1.05, color: A.ink, letterSpacing: "-0.02em" }} />
        <div style={{ height: 30 }} />
        <div style={{ fontFamily: MONO, fontSize: 32, color: A.muted, opacity: seg(p, 0.3, 0.12) }}>{d.sub}</div>
      </div>
      <Tree nodes={nodes} r={56} look={(id) => ({ on: seg(p, 0.12 + LEVEL[id] * 0.12, 0.1), color: id === "3" ? A.cyan : undefined, glow: id === "3" ? 0.6 : 0 })} />
    </AbsoluteFill>
  );
};

/* 2 — что такое глубина */
export const Define: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const top = 280;
  const dy = 200;
  const nodes = exampleTree(1080, top, 290, dy);
  const PATH = ["3", "20", "15"];
  const pathAt: Record<string, number> = { "3": 0.61, "20": 0.65, "15": 0.71 };
  return (
    <AbsoluteFill>
      <SceneTitle text={d.title} p={p} />
      {/* уровни */}
      {[0, 1, 2].map((i) => {
        const a = seg(p, 0.06 + i * 0.06, 0.08);
        return (
          <div key={i} style={{ position: "absolute", left: 120, top: top + i * dy - 62, width: 1680, height: 124, borderRadius: 24, background: `rgba(79,209,255,${0.05 * a})`, border: `1.5px dashed rgba(79,209,255,${0.25 * a})`, opacity: a }}>
            <div style={{ position: "absolute", left: 30, top: 34, fontFamily: MONO, fontSize: 40, fontWeight: 700, color: A.cyan }}>
              {d.level} {i + 1}
            </div>
          </div>
        );
      })}
      <Tree
        nodes={nodes}
        r={60}
        look={(id) => {
          const on = seg(p, 0.02 + LEVEL[id] * 0.05, 0.08);
          const hit = PATH.includes(id) ? seg(p, pathAt[id], 0.05) : 0;
          return { on, color: hit > 0.5 ? A.amber : undefined, glow: hit, dim: p > 0.74 && !PATH.includes(id) ? 1 : 0 };
        }}
        edge={(id) => {
          const isPath = id === "20" || id === "15";
          const hp = isPath ? seg(p, pathAt[id] - 0.05, 0.06) : 0;
          return hp > 0 ? { p: 1, color: A.amber, w: 8 } : { p: seg(p, 0.06 + LEVEL[id] * 0.05, 0.08) };
        }}
      />
      <div style={{ position: "absolute", left: 0, width: 1920, top: 880, display: "flex", justifyContent: "center", gap: 40, alignItems: "center" }}>
        <div style={{ fontFamily: MONO, fontSize: 38, color: A.amber, opacity: seg(p, 0.72, 0.06) }}>{d.path}</div>
        <Chip text={d.answer} p={seg(p, 0.86, 0.06)} />
      </div>
    </AbsoluteFill>
  );
};

/* 3 — формула */
const Tri: React.FC<{ x: number; y: number; h: number; label: string; tag: string; p: number; hot: number }> = ({ x, y, h, label, tag, p, hot }) => {
  const c = hot > 0.5 ? A.amber : A.violet;
  return (
    <div style={{ position: "absolute", left: x - 200, top: y, width: 400, height: h, opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
      <svg width={400} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d={`M200 6 L394 ${h - 6} L6 ${h - 6} Z`} fill={`${c}1F`} stroke={c} strokeWidth={5} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 ${12 + 18 * hot}px ${c}88)` }} />
      </svg>
      <div style={{ position: "absolute", left: 0, width: 400, top: h * 0.5, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 70, color: c }}>{tag}</div>
      <div style={{ position: "absolute", left: -60, width: 520, top: h + 16, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 36, color: A.muted }}>{label}</div>
    </div>
  );
};

export const Formula: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const root = { id: "r", val: "•", x: 960, y: 270 };
  const hotR = seg(p, 0.62, 0.06);
  const fp = seg(p, 0.42, 0.1);
  return (
    <AbsoluteFill>
      <SceneTitle text={d.title} p={p} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {[
          [600, 0.14],
          [1320, 0.2],
        ].map(([x, a], i) => {
          const e = seg(p, a, 0.08);
          return <line key={i} x1={960} y1={270} x2={960 + (x - 960) * e} y2={270 + (400 - 270) * e} stroke={i === 1 && hotR > 0.5 ? A.amber : "#5C6B94"} strokeWidth={6} strokeLinecap="round" />;
        })}
      </svg>
      <Tree nodes={[root as TNode]} r={62} look={() => ({ on: seg(p, 0.04, 0.08), color: A.cyan })} />
      <Tri x={600} y={400} h={250} label={d.left} tag="L" p={seg(p, 0.16, 0.08)} hot={0} />
      <Tri x={1320} y={400} h={330} label={d.right} tag="R" p={seg(p, 0.22, 0.08)} hot={hotR} />
      <div style={{ position: "absolute", left: 0, width: 1920, top: 880, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 76, color: A.ink, padding: "16px 44px", borderRadius: 24, background: "rgba(255,255,255,0.04)", border: `2px solid ${A.line}`, opacity: fp, transform: `scale(${0.9 + 0.1 * fp})` }}>
          {d.formula.split(/(1 \+|max)/).map((s, i) => (
            <span key={i} style={{ color: s === "1 +" ? A.cyan : s === "max" ? A.amber : A.ink }}>
              {s}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* 4 — база рекурсии */
const NoneSlot: React.FC<{ x: number; y: number; r: number; p: number; label?: string }> = ({ x, y, r, p, label = "None" }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `4px dashed ${A.dim}`, display: "grid", placeItems: "center", fontFamily: MONO, fontSize: r * 0.42, color: A.muted, opacity: p }}>{label}</div>
);

export const Base: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const c1 = seg(p, 0.05, 0.08);
  const c2 = seg(p, 0.42, 0.06);
  const card = (x: number, a: number): React.CSSProperties => ({ position: "absolute", left: x, top: 210, width: 780, height: 720, borderRadius: 36, background: "rgba(255,255,255,0.035)", border: `2px solid ${A.line}`, opacity: a, transform: `translateY(${(1 - a) * 30}px)` });
  const zero = (x: number, y: number, at: number) => {
    const a = seg(p, at, 0.06);
    return <div style={{ position: "absolute", left: x - 40, top: y - 120 + (1 - a) * 30, width: 80, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 56, color: A.cyan, opacity: a }}>0</div>;
  };
  return (
    <AbsoluteFill>
      <SceneTitle text={d.title} p={p} />
      <div style={card(120, c1)}>
        <div style={{ position: "absolute", top: 40, width: 780, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 46, color: A.muted }}>{d.empty}</div>
      </div>
      <NoneSlot x={510} y={540} r={110} p={c1} />
      <div style={{ position: "absolute", left: 120, width: 780, top: 760, display: "flex", justifyContent: "center" }}>
        <Chip text={d.emptyRes} p={seg(p, 0.3, 0.06)} color={A.cyan} />
      </div>
      <div style={card(1020, c2)}>
        <div style={{ position: "absolute", top: 40, width: 780, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 46, color: A.muted }}>{d.leaf}</div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: c2 }}>
        <line x1={1370} y1={440} x2={1250} y2={570} stroke={A.dim} strokeWidth={5} strokeDasharray="12 10" />
        <line x1={1450} y1={440} x2={1570} y2={570} stroke={A.dim} strokeWidth={5} strokeDasharray="12 10" />
      </svg>
      <Tree nodes={[{ id: "l", val: "9", x: 1410, y: 390 }]} r={64} look={() => ({ on: c2, color: seg(p, 0.87, 0.04) > 0.5 ? A.green : undefined, badge: { text: "→ 1", p: seg(p, 0.89, 0.05) } })} />
      <NoneSlot x={1230} y={630} r={62} p={seg(p, 0.5, 0.05)} />
      <NoneSlot x={1590} y={630} r={62} p={seg(p, 0.53, 0.05)} />
      {zero(1230, 630, 0.76)}
      {zero(1590, 630, 0.8)}
      <div style={{ position: "absolute", left: 1020, width: 780, top: 760, display: "flex", justifyContent: "center" }}>
        <Chip text={d.leafRes} p={seg(p, 0.84, 0.06)} size={46} />
      </div>
    </AbsoluteFill>
  );
};

/* 5 — код */
export const CodeShot: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const notes: [number, number, number, string, string][] = [
    [0.22, 0.47, 2, "пусто → 0", A.cyan],
    [0.48, 0.76, 4, "глубина слева и справа", A.violet],
    [0.77, 1.1, 6, "1 + большее из двух", A.amber],
  ];
  const size = 40;
  const y0 = 220;
  const lh = size * 1.6;
  return (
    <AbsoluteFill>
      <SceneTitle text={d.title} p={p} />
      <Code
        lines={SOLUTION}
        x={150}
        y={y0}
        w={1120}
        size={size}
        file={d.file}
        reveal={seg(p, 0.0, 0.12, (x) => x)}
        active={activeBy(p, [
          [0.22, 0.47, [2, 3]],
          [0.48, 0.76, [4, 5]],
          [0.77, 1.1, [6]],
        ])}
      />
      {notes.map(([a, b, line, text, c], i) => {
        const v = Math.min(seg(p, a, 0.05), 1 - seg(p, b, 0.04));
        return (
          <div key={i} style={{ position: "absolute", left: 1320, top: y0 + size * 1.5 + size * 0.5 + line * lh + (line === 4 ? lh * 0.5 : line === 2 ? lh * 0.5 : 0) - 34, display: "flex", alignItems: "center", gap: 18, opacity: v, transform: `translateX(${(1 - v) * 30}px)` }}>
            <div style={{ width: 40, height: 4, background: c, borderRadius: 2 }} />
            <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, color: c, maxWidth: 520, lineHeight: 1.1 }}>{text}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* 6 — трассировка рекурсии */
type Ev = { at: number; id: string; kind: "call" | "ret"; val?: number };
const EVENTS: Ev[] = [
  { at: 0.1, id: "3", kind: "call" },
  { at: 0.17, id: "9", kind: "call" },
  { at: 0.29, id: "9", kind: "ret", val: 1 },
  { at: 0.33, id: "20", kind: "call" },
  { at: 0.35, id: "15", kind: "call" },
  { at: 0.4, id: "15", kind: "ret", val: 1 },
  { at: 0.41, id: "7", kind: "call" },
  { at: 0.46, id: "7", kind: "ret", val: 1 },
  { at: 0.66, id: "20", kind: "ret", val: 2 },
  { at: 0.86, id: "3", kind: "ret", val: 3 },
];

export const Trace: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const nodes = exampleTree(560, 290, 240, 220);
  const past = EVENTS.filter((e) => p >= e.at);
  const stack: string[] = [];
  for (const e of past) {
    if (e.kind === "call") stack.push(e.id);
    else stack.pop();
  }
  const last = past[past.length - 1];
  const retOf = (id: string) => EVENTS.find((e) => e.id === id && e.kind === "ret")!;
  const callOf = (id: string) => EVENTS.find((e) => e.id === id && e.kind === "call")!;
  // строка кода: после вызова — проверка и спуск (2 → 4/5), после возврата — return (6)
  const sinceLast = last ? p - last.at : 0;
  const line = !last ? -1 : last.kind === "ret" ? 6 : sinceLast < 0.025 ? 2 : 4;
  return (
    <AbsoluteFill>
      <SceneTitle text={d.title} p={p} />
      <Tree
        nodes={nodes}
        r={58}
        look={(id) => {
          const c = callOf(id);
          const r = retOf(id);
          const called = p >= c.at;
          const done = p >= r.at;
          const top = stack[stack.length - 1] === id;
          return {
            on: 1,
            color: done ? A.green : called ? A.cyan : undefined,
            glow: done ? 0.5 : top ? 1 : called ? 0.4 : 0,
            dim: called ? 0 : 0.5,
            badge: done ? { text: `→ ${r.val}`, p: seg(p, r.at, 0.04), color: id === "3" ? A.amber : A.green } : undefined,
          };
        }}
        edge={(id) => {
          const c = callOf(id);
          return { p: 1, color: p >= c.at ? (p >= retOf(id).at ? A.green : A.cyan) : undefined, w: p >= c.at ? 6 : 5 };
        }}
      />
      {/* пустые дети у листьев на миг: None → 0 */}
      {(["9", "15", "7"] as const).map((id) => {
        const n = nodes.find((x) => x.id === id)!;
        const c = callOf(id).at;
        const r = retOf(id).at;
        const v = Math.min(seg(p, c + 0.01, 0.015), 1 - seg(p, r + 0.02, 0.02));
        if (v <= 0) return null;
        return (
          <React.Fragment key={id}>
            {[-1, 1].map((s) => (
              <div key={s} style={{ position: "absolute", left: n.x + s * 80 - 34, top: n.y + 130 - 34, width: 68, height: 68, borderRadius: "50%", border: `3px dashed ${A.dim}`, display: "grid", placeItems: "center", fontFamily: MONO, fontSize: 30, fontWeight: 700, color: A.cyan, opacity: v }}>
                0
              </div>
            ))}
          </React.Fragment>
        );
      })}
      {/* код справа */}
      <Code lines={SOLUTION.slice(1)} x={1080} y={190} w={760} size={25} active={(i) => (i + 1 === line || (line === 2 && i + 1 === 3) ? 1 : 0)} />
      {/* стек вызовов */}
      <div style={{ position: "absolute", left: 1080, top: 560, width: 760 }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 30, color: A.muted, textTransform: "uppercase", letterSpacing: 3, marginBottom: 14 }}>{d.stack}</div>
        <div style={{ display: "flex", flexDirection: "column-reverse", gap: 10, minHeight: 300, justifyContent: "flex-start" }}>
          {stack.map((id, i) => {
            const top = i === stack.length - 1;
            const a = seg(p, callOf(id).at, 0.02);
            return (
              <div key={id} style={{ fontFamily: MONO, fontSize: 34, fontWeight: 700, padding: "12px 22px", borderRadius: 14, background: top ? `${A.cyan}22` : "rgba(255,255,255,0.04)", border: `2px solid ${top ? A.cyan : A.line}`, color: top ? A.cyan : A.muted, opacity: a, transform: `translateY(${(1 - a) * -16}px)` }}>
                maxDepth({id})
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: "absolute", left: 120, width: 880, top: 900, display: "flex", justifyContent: "center" }}>
        <Chip text={d.answer} p={seg(p, 0.93, 0.04)} color={A.amber} />
      </div>
    </AbsoluteFill>
  );
};

/* 7 — сложность */
export const Complexity: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const card = (x: number, a: number, label: string, val: string, sub: string, c: string) => (
    <div style={{ position: "absolute", left: x, top: 200, width: 790, height: 280, borderRadius: 32, background: "rgba(255,255,255,0.035)", border: `2px solid ${c}55`, padding: "34px 44px", boxSizing: "border-box", opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 38, color: A.muted }}>{label}</div>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 104, color: c, lineHeight: 1.15 }}>{val}</div>
      <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 36, color: A.ink }}>{sub}</div>
    </div>
  );
  // сбалансированное (7 узлов) и «линия» (4 узла)
  const bal: TNode[] = [
    { id: "a", val: "", x: 520, y: 600 },
    { id: "b", val: "", x: 400, y: 700, parent: "a" },
    { id: "c", val: "", x: 640, y: 700, parent: "a" },
    { id: "d", val: "", x: 340, y: 800, parent: "b" },
    { id: "e", val: "", x: 460, y: 800, parent: "b" },
    { id: "f", val: "", x: 580, y: 800, parent: "c" },
    { id: "g", val: "", x: 700, y: 800, parent: "c" },
  ];
  const chain: TNode[] = [0, 1, 2, 3].map((i) => ({ id: `c${i}`, val: "", x: 1250 + i * 110, y: 580 + i * 85, parent: i ? `c${i - 1}` : undefined }));
  const b = seg(p, 0.64, 0.07);
  const c = seg(p, 0.8, 0.07);
  return (
    <AbsoluteFill>
      <SceneTitle text={d.title} p={p} />
      {card(120, seg(p, 0.04, 0.08), d.time, d.timeVal, d.timeSub, A.cyan)}
      {card(1010, seg(p, 0.35, 0.07), d.mem, d.memVal, d.memSub, A.violet)}
      <Tree nodes={bal} r={26} look={() => ({ on: b, color: A.violet, glow: 0.4 })} />
      <Tree nodes={chain} r={26} look={() => ({ on: c, color: A.pink, glow: 0.4 })} />
      <div style={{ position: "absolute", left: 120, width: 800, top: 870, textAlign: "center", fontFamily: MONO, fontSize: 38, color: A.violet, opacity: b }}>{d.balanced}</div>
      <div style={{ position: "absolute", left: 1010, width: 790, top: 900, textAlign: "center", fontFamily: MONO, fontSize: 38, color: A.pink, opacity: c }}>{d.chain}</div>
    </AbsoluteFill>
  );
};

/* 8 — обход по уровням (BFS) */
export const Bfs: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const top = 300;
  const dy = 200;
  const nodes = exampleTree(560, top, 230, dy);
  const LV = [0.3, 0.42, 0.54];
  const lvl = LV.filter((a) => p >= a).length;
  const queue = [["3"], ["9", "20"], ["15", "7"], []][Math.min(3, lvl)];
  return (
    <AbsoluteFill>
      <SceneTitle text={d.title} p={p} />
      {[0, 1, 2].map((i) => {
        const a = seg(p, LV[i], 0.05);
        return <div key={i} style={{ position: "absolute", left: 120, top: top + i * dy - 60, width: 900, height: 120, borderRadius: 24, background: `rgba(255,181,71,${0.1 * a})`, border: `2px solid rgba(255,181,71,${0.5 * a})` }} />;
      })}
      <Tree nodes={nodes} r={54} look={(id) => ({ on: 1, color: p >= LV[LEVEL[id]] ? A.amber : undefined, glow: p >= LV[LEVEL[id]] ? 0.6 : 0 })} />
      {/* счётчик уровней */}
      <div style={{ position: "absolute", left: 120, top: 860, display: "flex", alignItems: "baseline", gap: 24 }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 44, color: A.muted }}>{d.levels}:</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 110, color: A.amber, lineHeight: 1 }}>{lvl}</div>
      </div>
      {/* очередь */}
      <div style={{ position: "absolute", left: 520, top: 885, display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, fontSize: 40, color: A.muted }}>
        queue = [
        {queue.map((q) => (
          <span key={q} style={{ color: A.cyan, fontWeight: 700 }}>
            {q}
          </span>
        ))}
        ]
      </div>
      <Code
        lines={BFS}
        x={1080}
        y={200}
        w={780}
        size={24}
        file={d.file}
        p={seg(p, 0.04, 0.08)}
        active={activeBy(p, [
          [0.28, 0.68, [4, 5, 6]],
          [0.7, 1.1, [10]],
        ])}
      />
    </AbsoluteFill>
  );
};

/* 9 — финал */
export const Outro: React.FC<P> = ({ scene, durationInFrames }) => {
  const { p } = useScene(durationInFrames);
  const d = dataOf(scene);
  const a = seg(p, 0.05, 0.12);
  const n = seg(p, 0.4, 0.1);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 150, color: A.ink, padding: "36px 80px", borderRadius: 40, border: `3px solid ${A.cyan}`, background: `${A.cyan}12`, boxShadow: `0 0 ${80 * a}px ${A.cyan}44`, opacity: a, transform: `scale(${0.85 + 0.15 * EASE.back(Math.min(1, a))})` }}>
        <span style={{ color: A.cyan }}>1 + </span>
        <span style={{ color: A.amber }}>max</span>
        (L, R)
      </div>
      <div style={{ height: 60 }} />
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 50, color: A.muted, opacity: n, transform: `translateY(${(1 - n) * 20}px)` }}>{d.note}</div>
    </AbsoluteFill>
  );
};
