import React from "react";
import { interpolate, spring, useCurrentFrame } from "remotion";
import { Icon } from "../../../src/components";
import { EASE, tween } from "../../../src/components/Motion";

export const INK = "#16161D";
export const RED = "#FF4B3E";
export const GREEN = "#17A663";
export const YELLOW = "#FFC928";
export const BLUE = "#2F6BFF";
export const SKY = "#BFE3FF";
export const B = 6;

export interface VP {
  /** Кадр сцены и метки действий (в кадрах). */
  f: number;
  c: number[];
}

export const pop = (f: number, at: number, soft = false) =>
  spring({ frame: f - at, fps: 30, config: soft ? { damping: 20, stiffness: 110, mass: 0.8 } : { damping: 12, stiffness: 160, mass: 0.6 } });
export const tw = (f: number, at: number, dur = 16) => tween(f, at, dur, EASE.inOut);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const wob = (f: number, period = 80, amp = 1, ph = 0) => Math.sin((f / period) * Math.PI * 2 + ph) * amp;
export const ramp = (f: number, a: number[], b: number[]) => interpolate(f, a, b, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** Абсолютный слой по координатам картинки. */
export const At: React.FC<{ x: number; y: number; w?: number; h?: number; s?: number; r?: number; o?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, s = 1, r = 0, o = 1, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `rotate(${r}deg) scale(${Math.max(0, s)})`, ...style }}>{children}</div>
);

/** Наклейка: карточка с контуром и жёсткой тенью. at — кадр появления. */
export const Box: React.FC<{ x: number; y: number; w: number; h: number; at?: number; bg?: string; r?: number; rad?: number; sh?: number; s?: number; o?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, at = -99, bg = "#fff", r = 0, rad = 30, sh = 9, s = 1, o = 1, children, style }) => {
  const f = useCurrentFrame();
  const p = at < 0 ? 1 : pop(f, at);
  if (p <= 0.001) return null;
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: w, height: h, background: bg, border: `${B}px solid ${INK}`, borderRadius: rad, boxSizing: "border-box",
        boxShadow: sh ? `${sh}px ${sh}px 0 ${INK}` : undefined, transform: `rotate(${r + (1 - p) * -8}deg) scale(${p * s})`, opacity: o,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", ...style,
      }}
    >
      {children}
    </div>
  );
};

export const Slot: React.FC<{ x: number; y: number; w: number; h: number; rad?: number; o?: number }> = ({ x, y, w, h, rad = 30, o = 0.35 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: `5px dashed ${INK}`, borderRadius: rad, boxSizing: "border-box", opacity: o }} />
);

export const T: React.FC<{ size?: number; color?: string; w?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ size = 44, color = INK, w = 800, children, style }) => (
  <div style={{ fontSize: size, color, fontWeight: w, lineHeight: 1.12, letterSpacing: "-0.01em", ...style }}>{children}</div>
);

/** Круглый значок. */
export const Dot: React.FC<{ x: number; y: number; d: number; icon: string; bg?: string; color?: string; at?: number; s?: number; r?: number }> = ({ x, y, d, icon, bg = YELLOW, color = INK, at, s, r }) => (
  <Box x={x - d / 2} y={y - d / 2} w={d} h={d} rad={d} bg={bg} at={at} s={s} r={r} sh={5}>
    <Icon name={icon} size={d * 0.54} color={color} strokeWidth={2.6} />
  </Box>
);

/** Рамка-иллюстрация на всю картинку. */
export const Panel: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: 40, border: `${B}px solid ${INK}`, background: bg, overflow: "hidden", boxShadow: `9px 9px 0 ${INK}` }}>
    <div style={{ position: "absolute", left: -B, top: -B, width: 920, height: 720 }}>{children}</div>
  </div>
);

export const Svg: React.FC<{ children: React.ReactNode; w?: number; h?: number }> = ({ children, w = 920, h = 720 }) => (
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

export const Pizza: React.FC<{ d: number; r?: number }> = ({ d, r = 0 }) => (
  <svg width={d} height={d} viewBox="0 0 200 200" style={{ transform: `rotate(${r}deg)`, display: "block" }}>
    <circle cx="100" cy="100" r="94" fill="#E79A3C" stroke={INK} strokeWidth="7" />
    <circle cx="100" cy="100" r="74" fill="#FFD968" />
    {[[70, 64], [128, 58], [146, 112], [100, 104], [58, 120], [104, 152]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="15" fill={RED} stroke={INK} strokeWidth="4" />)}
    {[[98, 72], [78, 94], [126, 138], [120, 86]].map(([x, y], i) => <rect key={i} x={x} y={y} width="13" height="7" rx="3" fill={GREEN} transform={`rotate(${i * 50} ${x} ${y})`} />)}
  </svg>
);

/** Жук-проблема. */
export const Bug: React.FC<{ x: number; y: number; d: number; at?: number; color?: string; f: number; seed?: number }> = ({ x, y, d, at = -99, color = RED, f, seed = 0 }) => {
  const p = at < 0 ? 1 : pop(f, at);
  if (p <= 0.001) return null;
  const k = wob(f, 60, 6, seed);
  return (
    <svg width={d} height={d} viewBox="0 0 120 120" style={{ position: "absolute", left: x - d / 2, top: y - d / 2, transform: `rotate(${k}deg) scale(${p})`, overflow: "visible" }} strokeLinecap="round">
      {[38, 62, 86].map((yy, i) => <path key={i} d={`M30 ${yy} L8 ${yy + (i - 1) * 12 + k * 0.5} M90 ${yy} L112 ${yy + (i - 1) * 12 - k * 0.5}`} stroke={INK} strokeWidth="7" />)}
      <path d="M46 24 L36 6 M74 24 L84 6" stroke={INK} strokeWidth="7" />
      <ellipse cx="60" cy="64" rx="36" ry="44" fill={color} stroke={INK} strokeWidth="7" />
      <path d="M60 50 V106" stroke={INK} strokeWidth="5" />
      <circle cx="47" cy="42" r="10" fill="#fff" stroke={INK} strokeWidth="4" /><circle cx="73" cy="42" r="10" fill="#fff" stroke={INK} strokeWidth="4" />
      <circle cx="49" cy="43" r="4" fill={INK} /><circle cx="71" cy="43" r="4" fill={INK} />
    </svg>
  );
};

export const Phone: React.FC<{ x: number; y: number; w: number; h: number; r?: number; bg?: string; children?: React.ReactNode }> = ({ x, y, w, h, r = 0, bg = "#fff", children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: INK, borderRadius: w * 0.14, transform: `rotate(${r}deg)`, boxShadow: `10px 10px 0 rgba(22,22,29,.28)`, padding: w * 0.045, boxSizing: "border-box" }}>
    <div style={{ width: "100%", height: "100%", borderRadius: w * 0.1, background: bg, overflow: "hidden", position: "relative" }}>{children}</div>
  </div>
);
