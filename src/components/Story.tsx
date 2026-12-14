// Сцена `story`: мультик — персонажи в декорации, говорят по репликам (lines), пузыри с текстом.
// Кто говорит — определяется по lines[].speaker и таймингам озвучки (voice.py заполняет start/end).
// Поза/настроение меняются по ходу сцены через beats: [{ at, pose, mood, x, facing }].
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Theme } from "../engine/style";
import type { Layout } from "../engine/layout";
import type { StoryCharacter, StoryScene } from "../engine/types";
import { Character, resolveLook } from "./Character";
import { EASE, tween } from "./Motion";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Декорации: плоские, мягкие, без мелкой ряби. ground — доля высоты, где стоят ноги. */
export const SETTINGS = ["room", "street", "park", "office", "night", "kitchen", "plain"] as const;

const Setting: React.FC<{ kind: string; w: number; h: number; ground: number; theme: Theme; t: number }> = ({ kind, w, h, ground, theme, t }) => {
  const gy = h * ground;
  const sky = (a: string, b: string) => (
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={a} />
        <stop offset="1" stopColor={b} />
      </linearGradient>
    </defs>
  );
  const cloud = (x: number, y: number, s: number, k: number) => (
    <g key={k} transform={`translate(${((x + t * 12 * s) % (w + 400)) - 200} ${y}) scale(${s})`} fill="#FFFFFF" opacity={0.9}>
      <ellipse cx={0} cy={0} rx={90} ry={34} />
      <ellipse cx={-50} cy={8} rx={56} ry={26} />
      <ellipse cx={56} cy={10} rx={60} ry={24} />
    </g>
  );
  let body: React.ReactNode;
  switch (kind) {
    case "street":
      body = (
        <>
          {sky("#8FD3FF", "#DDF3FF")}
          <rect width={w} height={h} fill="url(#sky)" />
          {cloud(w * 0.2, h * 0.12, 1, 1)}
          {cloud(w * 0.7, h * 0.2, 0.8, 2)}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const bw = w / 6.2;
            const bh = h * (0.32 + ((i * 37) % 23) / 60);
            const c = ["#F6B27A", "#9CC5A1", "#F28C8C", "#A9B7F0", "#F4D58D", "#8FC1E3", "#E6A6C7"][i];
            return (
              <g key={i}>
                <rect x={i * bw - 20} y={gy - bh} width={bw - 18} height={bh} fill={c} rx={8} />
                {Array.from({ length: 8 }).map((_, j) => (
                  <rect key={j} x={i * bw + (j % 2) * (bw * 0.38)} y={gy - bh + 30 + Math.floor(j / 2) * (bh / 5)} width={bw * 0.24} height={bh / 9} rx={4} fill="#FFFFFF" opacity={0.55} />
                ))}
              </g>
            );
          })}
          <rect y={gy} width={w} height={h - gy} fill="#B9BEC9" />
          <rect y={gy} width={w} height={h * 0.02} fill="#9EA4B2" />
        </>
      );
      break;
    case "park":
      body = (
        <>
          {sky("#9EDCFF", "#E9F8FF")}
          <rect width={w} height={h} fill="url(#sky)" />
          <circle cx={w * 0.85} cy={h * 0.16} r={h * 0.07} fill="#FFD66B" />
          {cloud(w * 0.15, h * 0.14, 1, 1)}
          {cloud(w * 0.55, h * 0.24, 0.7, 2)}
          <ellipse cx={w * 0.2} cy={gy + h * 0.06} rx={w * 0.55} ry={h * 0.2} fill="#9FD38A" />
          <ellipse cx={w * 0.85} cy={gy + h * 0.08} rx={w * 0.5} ry={h * 0.18} fill="#8BC77A" />
          {[0.08, 0.9, 0.62].map((x, i) => (
            <g key={i} transform={`translate(${w * x} ${gy})`}>
              <rect x={-12} y={-h * 0.2} width={24} height={h * 0.2} fill="#8A5A3B" rx={6} />
              <circle cx={0} cy={-h * 0.26} r={h * 0.1} fill="#5DAA5B" />
              <circle cx={-h * 0.06} cy={-h * 0.21} r={h * 0.07} fill="#6CBB66" />
            </g>
          ))}
          <rect y={gy} width={w} height={h - gy} fill="#7DBE6A" />
        </>
      );
      break;
    case "office":
      body = (
        <>
          <rect width={w} height={h} fill="#EEF1F6" />
          <rect x={w * 0.08} y={h * 0.12} width={w * 0.3} height={h * 0.34} rx={14} fill="#CFE8FF" stroke="#D7DCE6" strokeWidth={10} />
          <rect x={w * 0.62} y={h * 0.16} width={w * 0.22} height={h * 0.16} rx={10} fill="#FFFFFF" stroke="#D7DCE6" strokeWidth={4} />
          <rect x={w * 0.64} y={h * 0.2} width={w * 0.12} height={10} rx={5} fill={theme.accent} opacity={0.6} />
          <rect x={w * 0.64} y={h * 0.24} width={w * 0.17} height={10} rx={5} fill="#D7DCE6" />
          <rect y={gy} width={w} height={h - gy} fill="#D9DEE8" />
          <g transform={`translate(${w * 0.44} ${gy})`}>
            <rect x={0} y={-h * 0.2} width={w * 0.14} height={14} rx={6} fill="#B78B62" />
            <rect x={w * 0.02} y={-h * 0.2} width={12} height={h * 0.2} fill="#9C7552" />
            <rect x={w * 0.115} y={-h * 0.2} width={12} height={h * 0.2} fill="#9C7552" />
            <rect x={w * 0.03} y={-h * 0.31} width={w * 0.08} height={h * 0.1} rx={8} fill="#2B3140" />
          </g>
          <g transform={`translate(${w * 0.93} ${gy})`}>
            <path d={`M-30,0 L-24,${-h * 0.08} L24,${-h * 0.08} L30,0 Z`} fill="#E07A5F" />
            <ellipse cx={0} cy={-h * 0.14} rx={34} ry={h * 0.07} fill="#5DAA5B" />
          </g>
        </>
      );
      break;
    case "night":
      body = (
        <>
          {sky("#1B2350", "#3B3F7A")}
          <rect width={w} height={h} fill="url(#sky)" />
          {Array.from({ length: 40 }).map((_, i) => (
            <circle key={i} cx={(i * 197) % w} cy={((i * 113) % (gy * 0.7)) + 10} r={(i % 3) + 1.5} fill="#FFFFFF" opacity={0.5 + 0.4 * Math.sin(t * 1.2 + i)} />
          ))}
          <circle cx={w * 0.8} cy={h * 0.18} r={h * 0.07} fill="#FFF3C4" />
          <circle cx={w * 0.8 + h * 0.03} cy={h * 0.16} r={h * 0.065} fill="#2A3166" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={i * (w / 5)} y={gy - h * (0.18 + (i % 3) * 0.07)} width={w / 5 - 16} height={h * (0.18 + (i % 3) * 0.07)} fill="#232A5C" rx={6} />
          ))}
          <rect y={gy} width={w} height={h - gy} fill="#2A2F4F" />
        </>
      );
      break;
    case "kitchen":
      body = (
        <>
          <rect width={w} height={h} fill="#FFF4E6" />
          {Array.from({ length: Math.ceil(w / 60) * 4 }).map((_, i) => (
            <rect key={i} x={(i % Math.ceil(w / 60)) * 60} y={gy - h * 0.34 + Math.floor(i / Math.ceil(w / 60)) * 50} width={58} height={48} fill="#FFFFFF" opacity={0.7} />
          ))}
          <rect x={0} y={h * 0.1} width={w} height={h * 0.16} fill="#F2C38B" />
          {[0.1, 0.3, 0.5, 0.7].map((x, i) => (
            <rect key={i} x={w * x} y={h * 0.11} width={w * 0.18} height={h * 0.14} rx={8} fill="#E8AE6E" />
          ))}
          <rect y={gy - h * 0.16} width={w} height={h * 0.03} fill="#C9D3DE" />
          <rect y={gy - h * 0.13} width={w} height={h * 0.13} fill="#E2A766" />
          <rect y={gy} width={w} height={h - gy} fill="#E9D8C4" />
        </>
      );
      break;
    case "plain":
      body = (
        <>
          <rect width={w} height={h} fill={theme.surface} />
          <rect y={gy} width={w} height={h - gy} fill={theme.accent} opacity={0.08} />
        </>
      );
      break;
    default:
      // room
      body = (
        <>
          <rect width={w} height={h} fill="#F7EBDD" />
          <rect x={w * 0.62} y={h * 0.12} width={w * 0.24} height={h * 0.36} rx={12} fill="#BFE6FF" stroke="#FFFFFF" strokeWidth={14} />
          <line x1={w * 0.74} y1={h * 0.12} x2={w * 0.74} y2={h * 0.48} stroke="#FFFFFF" strokeWidth={10} />
          <rect x={w * 0.1} y={h * 0.18} width={w * 0.16} height={h * 0.2} rx={8} fill={theme.accent} opacity={0.25} />
          <rect y={gy} width={w} height={h - gy} fill="#D9B48F" />
          <rect y={gy} width={w} height={h * 0.015} fill="#C49A73" />
          <g transform={`translate(${w * 0.06} ${gy})`}>
            <path d={`M-26,0 L-20,${-h * 0.07} L20,${-h * 0.07} L26,0 Z`} fill="#E07A5F" />
            <ellipse cx={0} cy={-h * 0.13} rx={30} ry={h * 0.07} fill="#5DAA5B" />
          </g>
        </>
      );
  }
  return (
    <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
      {body}
    </svg>
  );
};

/** Пузырь с репликой над головой говорящего. */
const Bubble: React.FC<{ text: string; x: number; y: number; theme: Theme; layout: Layout; p: number; tail: "left" | "right" }> = ({ text, x, y, theme, layout, p, tail }) => {
  const maxW = layout.vertical ? layout.width * 0.7 : layout.width * 0.34;
  const fs = layout.text.small * (layout.vertical ? 1 : 0.95);
  const left = Math.min(Math.max(x - maxW / 2, layout.safe.left * 0.5), layout.width - maxW - layout.safe.right * 0.5);
  const tailX = Math.min(Math.max(x - left, 40), maxW - 40);
  return (
    <div style={{ position: "absolute", left, bottom: layout.height - y, width: maxW, display: "flex", justifyContent: tailX < maxW / 2 ? "flex-start" : "flex-end", opacity: p, transform: `translateY(${(1 - p) * 20}px) scale(${0.9 + 0.1 * p})`, transformOrigin: `${tailX}px 100%` }}>
      <div style={{ position: "relative", background: "#FFFFFF", color: "#1F2430", fontFamily: theme.fontBody, fontWeight: 600, fontSize: fs, lineHeight: 1.25, padding: `${fs * 0.5}px ${fs * 0.75}px`, borderRadius: fs * 0.9, boxShadow: "0 10px 30px rgba(0,0,0,0.15)", border: "3px solid #1F2430" }}>
        {text}
        <svg width={40} height={30} style={{ position: "absolute", bottom: -27, [tail === "left" ? "left" : "right"]: Math.max(24, Math.min(tailX < maxW / 2 ? tailX - 20 : maxW - tailX - 20, 80)) }}>
          <path d="M2,0 L38,0 L8,28 Z" fill="#FFFFFF" stroke="#1F2430" strokeWidth={3} strokeLinejoin="round" />
          <rect x={4} y={-3} width={33} height={5} fill="#FFFFFF" />
        </svg>
      </div>
    </div>
  );
};

interface P {
  scene: StoryScene;
  theme: Theme;
  layout: Layout;
  start: number;
  durationInFrames: number;
}

const beatAt = (c: StoryCharacter, t: number) => {
  const st = { pose: c.pose ?? "stand", mood: c.mood ?? "calm", x: c.x ?? 0.5, facing: c.facing, holding: c.holding };
  let fromX = st.x;
  let xAt = 0;
  for (const b of c.beats ?? []) {
    if (b.at > t) break;
    if (b.x !== undefined && b.x !== st.x) {
      fromX = st.x;
      xAt = b.at;
      st.x = b.x;
    }
    if (b.pose) st.pose = b.pose;
    if (b.mood) st.mood = b.mood;
    if (b.facing) st.facing = b.facing;
    if (b.holding !== undefined) st.holding = b.holding || undefined;
  }
  return { ...st, fromX, xAt };
};

export const Story: React.FC<P> = ({ scene, theme, layout, start, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const absT = (start + frame) / fps;
  const { width: w, height: h } = layout;
  const ground = scene.ground ?? (layout.vertical ? 0.76 : 0.86);
  const gy = h * ground;
  const charH = scene.characterHeight ?? (layout.vertical ? h * 0.42 : h * 0.6);
  const zoom = interpolate(frame, [0, durationInFrames], [1, scene.camera === "static" ? 1 : 1.05], cl);

  // активная реплика (абсолютные тайминги из voice.py; если их нет — по at/fit от начала сцены)
  const lines = scene.lines ?? [];
  const active = lines.find((l) => {
    const s0 = l.start ?? start / fps + l.at;
    const s1 = l.end ?? s0 + (l.fit ?? Math.max(1.2, l.text.length / 14));
    return absT >= s0 && absT <= s1;
  });

  const chars = scene.characters ?? [];
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 70%" }}>
        <Setting kind={scene.setting ?? "room"} w={w} h={h} ground={ground} theme={theme} t={t} />
        {chars.map((c, i) => {
          const b = beatAt(c, t);
          const enterDur = 0.9;
          const enter = c.enter ?? "rise";
          const ep = tween(frame, (c.delay ?? i * 0.15) * fps, enterDur * fps, EASE.out);
          // движение по x: вход сбоку или переход по beats (0.9 с)
          let x = b.x;
          if (b.xAt > 0) x = b.fromX + (b.x - b.fromX) * tween(frame, b.xAt * fps, 0.9 * fps, EASE.inOut);
          let pose = b.pose;
          let dx = 0;
          let dy = 0;
          let sc = 1;
          let op = 1;
          if (enter === "left" || enter === "right") {
            dx = (1 - ep) * (enter === "left" ? -1 : 1) * (x * w + charH);
            if (ep < 0.98) pose = "walk";
          } else if (enter === "pop") {
            sc = spring({ frame: frame - (c.delay ?? i * 0.15) * fps, fps, config: { damping: 12, stiffness: 140 } });
          } else if (enter === "none") {
            // стоит с начала
          } else {
            dy = (1 - ep) * 60 * layout.u;
            op = ep;
          }
          if (b.xAt > 0 && t >= b.xAt && t < b.xAt + 0.9) pose = "walk";
          const talking = !!active && active.speaker === (c.speaker ?? c.id);
          const facing = b.facing ?? (x < 0.5 ? "right" : "left");
          const hPx = charH;
          const cx = x * w + dx;
          return (
            <div key={c.id} style={{ position: "absolute", left: cx, top: gy, transform: `translate(-50%, -97%) translateY(${dy}px) scale(${sc})`, transformOrigin: "50% 100%", opacity: op }}>
              <Character look={c.look} height={hPx} mood={b.mood} pose={pose} talking={talking} facing={facing} holding={b.holding} seed={i * 3 + 1} />
            </div>
          );
        })}
      </AbsoluteFill>
      {/* пузыри поверх (не масштабируются) */}
      {scene.bubbles !== false && active
        ? (() => {
            const c = chars.find((k) => (k.speaker ?? k.id) === active.speaker);
            if (!c) return null;
            const b = beatAt(c, t);
            const s0 = active.start ?? start / fps + active.at;
            const p = interpolate(absT, [s0, s0 + 0.25], [0, 1], cl);
            const sc = resolveLook(c.look).scale ?? 1;
            const headY = gy - charH * sc * 0.97 - 18 * layout.u;
            return <Bubble text={active.text} x={b.x * w} y={headY} theme={theme} layout={layout} p={p} tail={b.x < 0.5 ? "left" : "right"} />;
          })()
        : null}
      {scene.title ? (
        <div style={{ position: "absolute", top: layout.safe.top * 0.6, left: 0, right: 0, textAlign: "center", fontFamily: theme.fontDisplay, fontWeight: theme.weightDisplay, fontSize: layout.text.body, color: "#1F2430", opacity: interpolate(frame, [4, 16, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], cl) }}>
          <span style={{ background: "rgba(255,255,255,0.85)", padding: "0.2em 0.6em", borderRadius: 999 }}>{scene.title}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
