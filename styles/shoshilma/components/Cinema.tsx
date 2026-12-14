// Кинематографичные слои: зерно, виньетка, боке (малая ГРИП), цветокоррекция, свет, субтитры реплик.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../src/engine/anim";
import type { DialogueLine } from "../../../src/engine/types";

/** Миры фильма. warm — мир Дилором (мягкий дневной свет), cold — мир мошенника (сине-зелёный), cafe — Азиз, white — инфографика. */
export const GRADE = {
  warm: { key: "#FFD9A8", fill: "#3A2614", shadow: "#140C06", bokeh: ["#FFCF8A", "#FFE2B8", "#F4A86A", "#FFF1D6"] },
  cold: { key: "#4FE0D0", fill: "#06161A", shadow: "#010607", bokeh: ["#2BC4B4", "#1E7FA8", "#5AF0E0", "#0E5A6E"] },
  cafe: { key: "#FFE6C2", fill: "#2A1E18", shadow: "#0E0A08", bokeh: ["#FFD6A0", "#FFB870", "#E9C9A0", "#FFF0DA"] },
} as const;
export type World = keyof typeof GRADE;

/** Плёночное зерно: меняется раз в 2 кадра (12 fps), прозрачность ~5% — без мерцания яркости. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 50;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity }}>
      <svg width="100%" height="100%">
        <filter id={`grain${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Виньетка. */
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)` }} />
);

/** Боке: размытые круги света на заднем плане (малая глубина резкости). Медленно плывут. */
export const Bokeh: React.FC<{ world: World; count?: number; seed?: number; blur?: number; opacity?: number; drift?: number }> = ({ world, count = 18, seed = 1, blur = 18, opacity = 0.55, drift = 30 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const cols = GRADE[world].bokeh;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const r = (40 + rand(seed * 13 + i) * 130) * (width / 1920);
        const x = rand(seed * 7 + i * 3) * width + noise2D(`bx${seed}`, i, (frame / fps) * 0.08) * drift;
        const y = rand(seed * 11 + i * 5) * height + noise2D(`by${seed}`, i, (frame / fps) * 0.08) * drift * 0.6;
        const c = cols[i % cols.length];
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - r,
              top: y - r,
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${c} 0%, ${c}cc 45%, ${c}00 72%)`,
              border: `${2 * (width / 1920)}px solid ${c}55`,
              filter: `blur(${blur * (0.6 + rand(i + seed) * 0.8)}px)`,
              opacity: opacity * (0.45 + rand(seed + i * 17) * 0.55),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Цветокоррекция мира: тонировка теней и света поверх кадра (тонкий слой, без смены яркости во времени). */
export const Grade: React.FC<{ world: World; strength?: number }> = ({ world, strength = 1 }) => {
  const g = GRADE[world];
  return (
    <>
      <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "soft-light", background: `linear-gradient(160deg, ${g.key} 0%, ${g.fill} 100%)`, opacity: 0.35 * strength }} />
      <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "multiply", background: `radial-gradient(ellipse 80% 80% at 60% 40%, rgba(255,255,255,1) 40%, ${g.shadow} 120%)`, opacity: 0.5 * strength }} />
    </>
  );
};

/** Мягкий световой блик/засветка из окна (тёплый мир) — статичный, медленно дышит (период ≥ 4 c, ±6%). */
export const LightLeak: React.FC<{ color?: string; x?: number; y?: number; size?: number; opacity?: number }> = ({ color = "#FFD9A8", x = 0.85, y = 0.15, size = 0.9, opacity = 0.45 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const b = 1 + 0.06 * Math.sin((frame / fps) * ((2 * Math.PI) / 5));
  const r = size * width;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      <div style={{ position: "absolute", left: x * width - r / 2, top: y * height - r / 2, width: r, height: r, borderRadius: "50%", background: `radial-gradient(circle, ${color} 0%, ${color}00 65%)`, opacity: opacity * b }} />
    </AbsoluteFill>
  );
};

/** Кино-субтитры реплики (если реплика звучит в этом кадре). lines — scene.lines, start — абсолютный кадр сцены. */
export const LineSubs: React.FC<{ lines?: DialogueLine[]; start: number; bottom?: number; maxWidth?: number }> = ({ lines, start, bottom = 70, maxWidth = 1400 }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = (start + frame) / fps;
  const ln = (lines ?? []).find((l) => l.start !== undefined && l.end !== undefined && t >= l.start - 0.05 && t <= l.end + 0.3);
  if (!ln || ln.start === undefined || ln.end === undefined) return null;
  // длинную реплику делим на предложения и показываем по очереди
  const parts = ln.text.match(/[^.!?]+[.!?]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [ln.text];
  const total = parts.reduce((a, p) => a + p.length, 0);
  let acc = 0;
  let cur = parts[0];
  const prog = (t - ln.start) / Math.max(0.1, ln.end - ln.start);
  for (const p of parts) {
    if (prog >= acc / total) cur = p;
    acc += p.length;
  }
  const k = width / 1920;
  const op = interpolate(t, [ln.start - 0.05, ln.start + 0.1, ln.end + 0.15, ln.end + 0.3], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom * k }}>
      <div style={{ maxWidth: maxWidth * k, textAlign: "center", fontFamily: "Onest", fontWeight: 500, fontSize: 46 * k, lineHeight: 1.25, color: "#fff", opacity: op, textShadow: `0 ${2 * k}px ${8 * k}px rgba(0,0,0,0.85), 0 0 ${2 * k}px rgba(0,0,0,0.9)` }}>
        {cur.replace(/"([^"]*)"/g, "«$1»")}
      </div>
    </AbsoluteFill>
  );
};

/** Экранный текст фильма (подпись/титр): белый, чёткий, с мягкой тенью. */
export const OnScreenText: React.FC<{ text: string; p: number; size?: number; style?: React.CSSProperties; dark?: boolean }> = ({ text, p, size = 54, style, dark = false }) => {
  const { width } = useVideoConfig();
  const k = width / 1920;
  return (
    <div
      style={{
        fontFamily: "Onest",
        fontWeight: 600,
        fontSize: size * k,
        lineHeight: 1.2,
        color: dark ? "#0F1B2D" : "#fff",
        opacity: Math.min(1, Math.max(0, p)),
        transform: `translateY(${(1 - Math.min(1, Math.max(0, p))) * 14 * k}px)`,
        textShadow: dark ? undefined : `0 ${2 * k}px ${14 * k}px rgba(0,0,0,0.7)`,
        ...style,
      }}
    >
      {text}
    </div>
  );
};
