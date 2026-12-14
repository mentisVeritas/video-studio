import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { breathe, rand } from "../../../src/engine/anim";
import type { Layout } from "../../../src/engine/layout";
import type { Theme } from "../../../src/engine/style";
import { EASE, tween } from "../../../src/components";
import { joinDashes } from "../../../src/components/Caption";
import { glowText } from "../../../src/components/glow";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Высота линии «земли» (доля высоты кадра). */
export const groundY = (layout: Layout) => layout.height * (layout.vertical ? 0.66 : layout.format === "1:1" ? 0.7 : 0.74);

/** Мягкое «дыхание» 0..1 с периодом ≥ 2 с (для силы свечения небольших элементов). */
export const breath = (frame: number, fps: number, period = 3, phase = 0) => 0.5 + 0.5 * breathe(frame, fps, Math.max(2, period), 1, phase);

/** Сквозной фон: почти чёрный, мягкая центральная полоса, виньетка, медленная пыль. */
export const GlowBackground: React.FC<{ theme: Theme; layout: Layout }> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dust = Array.from({ length: 26 });
  return (
    <AbsoluteFill style={{ background: "#0b0b0b" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 70% 42% at 50% 48%, #121212 0%, #070707 60%, #050505 100%)`,
        }}
      />
      {dust.map((_, i) => {
        const speed = 6 + rand(i + 40) * 10; // px/с
        const y = (rand(i + 80) * layout.height - (frame / fps) * speed * layout.u + layout.height * 2) % layout.height;
        const x = rand(i + 1) * layout.width + noise2D("bgdust", i, frame / fps / 6) * 30 * layout.u;
        const s = (2 + rand(i + 9) * 3) * layout.u;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: s,
              height: s,
              borderRadius: "50%",
              background: "#fff",
              opacity: 0.08 + rand(i + 5) * 0.12,
              boxShadow: `0 0 ${s * 3}px #fff`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Виньетка поверх всего. */
export const GlowOverlay: React.FC<{ theme: Theme; layout: Layout }> = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.65) 100%)", pointerEvents: "none" }} />
);

/** Белая «пилюля» с подписью сцены: раскрывается из центра, буквы сходятся из разрядки. */
export const Pill: React.FC<{ text: string; layout: Layout; delay?: number; theme: Theme }> = ({ text, layout, delay = 2, theme }) => {
  const frame = useCurrentFrame();
  const open = tween(frame, delay, 14, EASE.out);
  const letters = tween(frame, delay + 4, 18, EASE.out);
  const size = layout.text.small;
  const inset = (1 - open) * 50;
  return (
    <div
      style={{
        clipPath: `inset(-40% ${inset}% -40% ${inset}% round 999px)`,
        transform: `translateY(${(1 - open) * -10 * layout.u}px)`,
        background: "#fff",
        color: "#050505",
        fontFamily: theme.fontBody,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: `${0.08 + (1 - letters) * 0.3}em`,
        textTransform: "uppercase",
        padding: `${size * 0.32}px ${size * 0.8}px`,
        borderRadius: 999,
        boxShadow: `0 0 ${18 * layout.u}px rgba(255,255,255,0.55), 0 0 ${50 * layout.u}px rgba(255,255,255,0.25)`,
        whiteSpace: "nowrap",
        maxWidth: layout.content.width,
        textAlign: "center",
      }}
    >
      <span style={{ opacity: letters }}>{text}</span>
    </div>
  );
};

/** Мелкая разрядка над числом: «ЕГО ДЕНЬГИ». Буквы сходятся из широкой разрядки. */
export const Label: React.FC<{ text: string; layout: Layout; theme: Theme; delay?: number }> = ({ text, layout, theme, delay = 4 }) => {
  const frame = useCurrentFrame();
  const p = tween(frame, delay, 20, EASE.out);
  return (
    <div
      style={{
        opacity: p * 0.85,
        fontFamily: theme.fontBody,
        fontWeight: 700,
        fontSize: layout.text.small,
        letterSpacing: `${0.22 + (1 - p) * 0.35}em`,
        textTransform: "uppercase",
        color: theme.muted,
        textAlign: "center",
        whiteSpace: "nowrap",
        filter: p < 1 ? `blur(${(1 - p) * 6 * layout.u}px)` : undefined,
      }}
    >
      {text}
    </div>
  );
};

/** Пунктирная линия земли: прорисовывается из центра в стороны. */
export const Ground: React.FC<{ layout: Layout; label?: string; theme: Theme; delay?: number; opacity?: number }> = ({ layout, label, theme, delay = 0, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const p = tween(frame, delay, 24, EASE.inOut);
  const y = groundY(layout);
  const w = layout.width - layout.safe.left;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, opacity }}>
      <div
        style={{
          marginLeft: layout.width / 2 - (w * p) / 2,
          width: w * p,
          borderTop: `${3 * layout.u}px dashed rgba(255,255,255,0.35)`,
        }}
      />
      {label ? (
        <div
          style={{
            position: "absolute",
            right: layout.safe.right,
            top: 14 * layout.u,
            fontFamily: theme.fontBody,
            fontSize: layout.text.small * 0.8,
            fontWeight: 600,
            color: "rgba(255,255,255,0.55)",
            letterSpacing: "0.1em",
            opacity: p,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};

/** Мягкий прожектор сверху на героя. sweep — амплитуда медленного качания в градусах (период 5 с). */
export const Spotlight: React.FC<{ x: number; y: number; w: number; h: number; delay?: number; sweep?: number }> = ({ x, y, w, h, delay = 0, sweep = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = tween(frame, delay, 24, EASE.out);
  const angle = sweep ? breathe(frame, fps, 5, sweep) + (1 - p) * sweep * 2.5 : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: x - w / 2,
        top: y - h,
        width: w,
        height: h,
        opacity: p * 0.9,
        transform: `rotate(${angle}deg)`,
        transformOrigin: "50% 0%",
        background: "radial-gradient(ellipse 50% 100% at 50% 100%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 45%, transparent 75%)",
        clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)",
      }}
    />
  );
};

/** Светящиеся пылинки, поднимающиеся вокруг точки (cx, cy): шумовое покачивание, плавное рождение и угасание. */
export const Motes: React.FC<{ cx: number; cy: number; w: number; h: number; count?: number; seed?: number; layout: Layout; delay?: number; opacity?: number }> = ({
  cx,
  cy,
  w,
  h,
  count = 18,
  seed = 1,
  layout,
  delay = 0,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fadeIn = tween(frame, delay, 30, EASE.out);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const life = (2.4 + rand(seed * 17 + i) * 2.4) * fps; // 2.4–4.8 с жизни
        const t = (((frame + rand(seed * 5 + i) * life) % life) + life) % life / life; // 0..1
        const x0 = cx + (rand(seed * 11 + i) - 0.5) * w;
        const x = x0 + noise2D(`mote${seed}`, i, frame / fps / 3) * 26 * layout.u;
        const y = cy + h * 0.5 - t * h;
        const s = (3 + rand(seed * 3 + i) * 5) * layout.u;
        const a = Math.sin(Math.PI * t) * (0.35 + rand(seed + i * 13) * 0.45) * fadeIn * opacity;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - s / 2,
              top: y - s / 2,
              width: s,
              height: s,
              borderRadius: "50%",
              background: "#fff",
              opacity: a,
              boxShadow: `0 0 ${s * 2.5}px rgba(255,255,255,0.8)`,
            }}
          />
        );
      })}
    </div>
  );
};

/** Искорки-звёздочки (4 луча), каждая медленно разгорается и гаснет (цикл 2.4–3.6 с). */
export const Sparkles: React.FC<{ cx: number; cy: number; rx: number; ry: number; count?: number; size: number; seed?: number; delay?: number }> = ({
  cx,
  cy,
  rx,
  ry,
  count = 8,
  size,
  seed = 3,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2 + rand(seed + i) * 0.6;
        const rr = 0.75 + rand(seed * 7 + i) * 0.35;
        const x = cx + Math.cos(a) * rx * rr;
        const y = cy + Math.sin(a) * ry * rr;
        const period = (2.4 + rand(seed * 9 + i) * 1.2) * fps;
        const local = frame - delay - i * 4;
        if (local < 0) return null;
        const t = (local % period) / period;
        const k = Math.sin(Math.PI * Math.min(1, t * 1.6)); // разгорается и гаснет, потом пауза
        const s = size * (0.55 + rand(seed + i * 3) * 0.6) * k;
        if (s <= 0.5) return null;
        return (
          <svg key={i} width={s} height={s} viewBox="-10 -10 20 20" style={{ position: "absolute", left: x - s / 2, top: y - s / 2, overflow: "visible", opacity: 0.85 * k, transform: `rotate(${t * 40}deg)`, filter: `drop-shadow(0 0 ${s * 0.25}px #fff)` }}>
            <path d="M0 -10 C1 -2 2 -1 10 0 C2 1 1 2 0 10 C-1 2 -2 1 -10 0 C-2 -1 -1 -2 0 -10Z" fill="#fff" />
          </svg>
        );
      })}
    </div>
  );
};

/** Заголовок glow: проявление из размытия с подъёмом и «расцветом» свечения.
 *  Короткие (≤ 12 букв) — по буквам, длинные — по словам. Подсвеченные слова — белые с подчёркиванием, которое прорисовывается. */
export const GlowText: React.FC<{
  text: string;
  size: number;
  theme: Theme;
  layout: Layout;
  delay?: number;
  color?: string;
  accent?: string;
  highlight?: string[];
  glow?: number;
  maxWidth?: number;
  lineHeight?: number;
  /** Кадр, когда слово «приземлилось» — для реакции героя. */
  stagger?: number;
}> = ({ text, size, theme, layout, delay = 0, color = "#fff", accent = "#fff", highlight = [], glow = 0, maxWidth, lineHeight = 1.08, stagger }) => {
  const frame = useCurrentFrame();
  const words = joinDashes(text.split(/\s+/).filter(Boolean));
  const norm = (w: string) => w.toLowerCase().replace(/[.,!?:;«»"'()—–\- ]/g, "");
  const hl = new Set(highlight.flatMap((h) => h.split(/\s+/)).map(norm));
  const letters = text.replace(/\s/g, "").length;
  const perLetter = letters <= 12;
  const st = stagger ?? (perLetter ? 2 : 4);
  let unit = 0;
  return (
    <div
      style={{
        fontFamily: theme.fontDisplay,
        fontWeight: 800,
        fontSize: size,
        lineHeight,
        color,
        maxWidth,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: size * 0.26,
        rowGap: size * 0.06,
        textAlign: "center",
      }}
    >
      {words.map((w, wi) => {
        const isHl = hl.has(norm(w));
        const c = isHl ? accent : color;
        const wordStart = delay + unit * st;
        const glyphs = perLetter ? Array.from(w) : [w];
        const nodes = glyphs.map((g, gi) => {
          const d = delay + unit * st;
          unit += 1;
          const p = tween(frame, d, 16, EASE.out);
          const bloom = interpolate(frame, [d + 6, d + 16, d + 34], [0, 1.6, 1], clamp);
          const gl = glow * (isHl ? 1.4 : 1) * bloom;
          return (
            <span
              key={gi}
              style={{
                display: "inline-block",
                opacity: p,
                transform: `translateY(${(1 - p) * size * 0.28}px) scale(${1.12 - 0.12 * p})`,
                filter: p < 1 ? `blur(${(1 - p) * size * 0.14}px)` : undefined,
                textShadow: glowText(c, gl),
                whiteSpace: "pre",
              }}
            >
              {g}
            </span>
          );
        });
        const lineP = tween(frame, wordStart + 12, 14, EASE.inOut);
        const th = Math.max(4 * layout.u, size * 0.07);
        return (
          <span key={wi} style={{ position: "relative", display: "inline-flex", whiteSpace: "nowrap", color: c }}>
            {nodes}
            {isHl ? (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: -size * 0.06,
                  width: `${lineP * 100}%`,
                  height: th,
                  borderRadius: th,
                  background: "#fff",
                  boxShadow: `0 0 ${th * 2}px #fff, 0 0 ${th * 5}px rgba(255,255,255,0.6)`,
                }}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
};

/** Когда последнее слово текста приземлилось (кадр) — для GlowText с тем же delay/stagger. */
export const glowTextEnd = (text: string, delay: number, stagger?: number) => {
  const letters = text.replace(/\s/g, "").length;
  const perLetter = letters <= 12;
  const units = perLetter ? letters : joinDashes(text.split(/\s+/).filter(Boolean)).length;
  return delay + (units - 1) * (stagger ?? (perLetter ? 2 : 4)) + 16;
};

/** Кадр, когда приземлилось слово `word` (или null). */
export const glowWordAt = (text: string, word: string, delay: number, stagger?: number) => {
  const words = joinDashes(text.split(/\s+/).filter(Boolean));
  const norm = (w: string) => w.toLowerCase().replace(/[.,!?:;«»"'()—–\- ]/g, "");
  const letters = text.replace(/\s/g, "").length;
  const perLetter = letters <= 12;
  const st = stagger ?? (perLetter ? 2 : 4);
  let unit = 0;
  for (const w of words) {
    if (norm(w) === norm(word)) return delay + unit * st + 16;
    unit += perLetter ? Array.from(w).length : 1;
  }
  return null;
};
