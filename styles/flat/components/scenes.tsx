import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Burst,
  Caption,
  Chart,
  Counter,
  EASE,
  Float,
  Icon,
  Person,
  Pulse,
  SPRINGS,
  Spectrum,
  drift,
  tween,
  type SceneMusic,
} from "../../../src/components";
import { joinDashes } from "../../../src/components/Caption";
import { breathe, rand } from "../../../src/engine/anim";
import { Stage, fitNumber } from "../../../src/engine/generic-scenes";
import type { Layout } from "../../../src/engine/layout";
import type { SceneProps, Theme } from "../../../src/engine/style";
import type { ChartScene, CounterScene, ListScene, PeopleScene, TitleScene } from "../../../src/engine/types";

// Моушн-правила стиля: styles/flat/style.md → «Движение».

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SHADOW = "rgba(31,42,85,0.14)";

/** Смешение двух hex-цветов (плоский «оттенок» без прозрачности и градиентов). */
const parseHex = (c: string): number[] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (x) => x + x) : m[1];
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};
const mixHex = (a: string, b: string, t: number) => {
  const A = parseHex(a);
  const B = parseHex(b);
  if (!A || !B) return b;
  return `#${A.map((v, k) => Math.round(v + (B[k] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};

/** Пружина от кадра delay (config из SPRINGS или свой). */
const useSpringAt = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (delay: number, config: { damping: number; stiffness: number; mass: number } = SPRINGS.pop) => spring({ frame: frame - delay, fps, config });
};

/** Фон: кремовый, крупные мягкие круги палитры медленно плавают + мелкие фигуры (лёгкий параллакс). */
export const FlatBackground: React.FC<{ theme: Theme; layout: Layout }> = ({ theme, layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const blobs = [
    { x: 0.05, y: 0.12, r: 0.32, c: theme.palette[2] },
    { x: 0.95, y: 0.3, r: 0.26, c: theme.palette[1] },
    { x: 0.1, y: 0.86, r: 0.3, c: theme.palette[0] },
    { x: 0.92, y: 0.92, r: 0.22, c: theme.palette[4] },
  ];
  const shapes = Array.from({ length: 10 });
  const W = Math.min(layout.width, layout.height);
  return (
    <AbsoluteFill style={{ background: theme.bg, overflow: "hidden" }}>
      {blobs.map((b, i) => {
        // форма чуть «дышит» (период 8–11 с) — без изменения яркости
        const d = drift(`fb${i}`, frame, fps, 0.08);
        const br = `${50 + d.x * 6}% ${50 - d.y * 6}% ${50 + d.y * 6}% ${50 - d.x * 6}% / ${50 - d.x * 5}% ${50 + d.y * 5}% ${50 - d.y * 5}% ${50 + d.x * 5}%`;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: b.x * layout.width - b.r * W + breathe(frame, fps, 7 + i, 18 * layout.u),
              top: b.y * layout.height - b.r * W + breathe(frame, fps, 9 + i, 22 * layout.u, i),
              width: b.r * W * 2,
              height: b.r * W * 2,
              borderRadius: br,
              background: b.c,
              opacity: 0.16,
            }}
          />
        );
      })}
      {shapes.map((_, i) => {
        // мелкие фигуры — «ближний план»: плывут по шуму сильнее больших кругов
        const d = drift(`fs${i}`, frame, fps, 0.12);
        const x = rand(i + 3) * layout.width + d.x * 26 * layout.u;
        const y = rand(i + 30) * layout.height + d.y * 34 * layout.u;
        const s = (18 + rand(i + 7) * 22) * layout.u;
        const c = theme.palette[i % theme.palette.length];
        const rot = frame * (rand(i) > 0.5 ? 0.4 : -0.4) + i * 30;
        const kind = i % 3;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg)`, opacity: 0.35 }}>
            <FlatShape kind={kind === 0 ? "ring" : kind === 1 ? "triangle" : "plus"} size={s} color={c} u={layout.u} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

type ShapeKind = "circle" | "ring" | "triangle" | "plus" | "square" | "pill";

/** Плоская фигура-конфетти. */
const FlatShape: React.FC<{ kind: ShapeKind; size: number; color: string; u: number }> = ({ kind, size: s, color: c, u }) => {
  switch (kind) {
    case "circle":
      return <div style={{ width: s, height: s, borderRadius: "50%", background: c }} />;
    case "ring":
      return <div style={{ width: s, height: s, borderRadius: "50%", border: `${Math.max(4 * u, s * 0.2)}px solid ${c}`, boxSizing: "border-box" }} />;
    case "triangle":
      return <div style={{ width: 0, height: 0, borderLeft: `${s / 2}px solid transparent`, borderRight: `${s / 2}px solid transparent`, borderBottom: `${s}px solid ${c}` }} />;
    case "square":
      return <div style={{ width: s * 0.85, height: s * 0.85, borderRadius: s * 0.18, background: c }} />;
    case "pill":
      return <div style={{ width: s * 1.3, height: s * 0.42, borderRadius: s, background: c }} />;
    default:
      return (
        <div style={{ position: "relative", width: s, height: s }}>
          <div style={{ position: "absolute", left: s * 0.38, top: 0, width: s * 0.24, height: s, background: c, borderRadius: s }} />
          <div style={{ position: "absolute", top: s * 0.38, left: 0, height: s * 0.24, width: s, background: c, borderRadius: s }} />
        </div>
      );
  }
};

/** Карточка: белая, большие скругления, плоская сдвинутая тень без размытия. */
export const FlatPanel: React.FC<{ theme: Theme; layout: Layout; children: React.ReactNode; style?: React.CSSProperties }> = ({ theme, layout, children, style }) => (
  <div
    style={{
      background: "#ffffff",
      borderRadius: theme.radius * layout.u,
      padding: `${36 * layout.u}px ${44 * layout.u}px`,
      boxShadow: `0 ${12 * layout.u}px 0 rgba(31,42,85,0.12)`,
      border: `${3 * layout.u}px solid ${theme.fg}`,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      boxSizing: "border-box",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Слова выезжают из-под маски с лёгким перелётом (EASE.back). «слово —» не разрываем. */
const PopWords: React.FC<{
  text: string;
  size: number;
  color: string;
  font: string;
  weight?: number;
  delay?: number;
  stagger?: number;
  dur?: number;
  maxWidth?: number;
  lineHeight?: number;
  wordColor?: (i: number, n: number) => string | undefined;
}> = ({ text, size, color, font, weight = 800, delay = 0, stagger = 3, dur = 16, maxWidth, lineHeight = 1.05, wordColor }) => {
  const frame = useCurrentFrame();
  const words = joinDashes(text.split(/\s+/).filter(Boolean));
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: size * 0.26,
        maxWidth,
        fontFamily: font,
        fontWeight: weight,
        fontSize: size,
        lineHeight,
        color,
        textAlign: "center",
      }}
    >
      {words.map((w, i) => {
        const p = tween(frame, delay + i * stagger, dur, EASE.back);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: `${size * 0.16}px ${size * 0.05}px ${size * 0.1}px`, margin: `${-size * 0.16}px ${-size * 0.05}px ${-size * 0.1}px` }}>
            <span
              style={{
                display: "inline-block",
                whiteSpace: "nowrap",
                transform: `translateY(${(1 - p) * 115}%) rotate(${(1 - Math.min(1, p)) * 7}deg)`,
                transformOrigin: "left bottom",
                color: wordColor?.(i, words.length) ?? color,
              }}
            >
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Заголовок сцены с «маркерной» линией: слова из-под маски, затем толстая линия акцента прорисовывается слева направо. */
const MarkedHeading: React.FC<{ text: string; theme: Theme; layout: Layout; color: string; delay?: number; size?: number }> = ({ text, theme, layout, color, delay = 0, size }) => {
  const frame = useCurrentFrame();
  const fs = size ?? layout.text.title * 0.8;
  const nWords = text.split(/\s+/).filter(Boolean).length;
  const lineAt = delay + nWords * 3 + 8;
  const p = tween(frame, lineAt, 12, EASE.inOut);
  return (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", maxWidth: layout.content.width }}>
      <PopWords text={text} size={fs} color={theme.fg} font={theme.fontDisplay} delay={delay} stagger={3} maxWidth={layout.content.width} />
      <div style={{ position: "relative", width: "84%", height: fs * 0.16, marginTop: fs * 0.08, transform: "rotate(-1.5deg)" }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: "100%", width: `${p * 100}%`, background: color, borderRadius: fs }} />
      </div>
    </div>
  );
};

/** Значок: залитый круг цвета акцента, белое кольцо, тёмно-синяя обводка и плоская тень. */
const Badge: React.FC<{ icon: string; color: string; iconSize: number; theme: Theme; layout: Layout; draw?: number }> = ({ icon, color, iconSize, theme, layout, draw }) => {
  const D = iconSize * 2.1;
  return (
    <div
      style={{
        width: D,
        height: D,
        borderRadius: "50%",
        background: color,
        border: `${Math.max(4, iconSize * 0.06)}px solid #fff`,
        boxShadow: `0 0 0 ${3 * layout.u}px ${theme.fg}, 0 ${12 * layout.u}px 0 ${3 * layout.u}px ${SHADOW}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
      }}
    >
      <Icon name={icon} size={iconSize} color="#fff" strokeWidth={2.2} draw={draw} />
    </div>
  );
};

/** Верхние полосы в музыке тише басов: поднимаем их, чтобы двигались все столбики. */
const boost = (lv: number[]) => lv.map((v, b) => Math.min(1, Math.pow(Math.max(0, v), 0.75) * (1 + (1.4 * b) / Math.max(1, lv.length - 1))));

/** Ряд столбиков под музыку (обычный — от низа, mirror — от центра). */
const BarRow: React.FC<{ music?: SceneMusic; start: number; width: number; height: number; bands: number; colors: string[]; delay: number; mirror?: boolean; symmetric?: boolean }> = ({
  music,
  start,
  width,
  height,
  bands,
  colors,
  delay,
  mirror,
  symmetric,
}) => {
  const frame = useCurrentFrame();
  const half = Math.ceil(bands / 2);
  const bw = (width / bands) * 0.6;
  return (
    <Spectrum music={music} sceneStart={start} bands={symmetric ? half : bands}>
      {(raw) => {
        const lv = boost(raw);
        return (
          <div style={{ width, height, display: "flex", alignItems: mirror ? "center" : "flex-end", justifyContent: "space-between" }}>
            {Array.from({ length: bands }).map((_, i) => {
              // symmetric: басы в центре, верхние полосы к краям
              const b = symmetric ? Math.abs(i - (bands - 1) / 2) * (half / (bands / 2)) : i;
              const v = lv[Math.min(lv.length - 1, Math.floor(b))] ?? 0;
              const appear = tween(frame, delay + (symmetric ? b : i) * 1.1, 14, EASE.back);
              const h = Math.max(bw, height * (0.12 + 0.88 * v) * appear);
              return <div key={i} style={{ width: bw, height: h, borderRadius: bw / 2, background: colors[i % colors.length] }} />;
            })}
          </div>
        );
      }}
    </Spectrum>
  );
};

type TitleLayout = "below" | "radial" | "sides" | "wave" | "dots";
const TITLE_LAYOUTS: TitleLayout[] = ["below", "radial", "sides", "wave", "dots"];

/** Столбики по кругу вокруг значка (симметрично: басы сверху). */
const RadialBars: React.FC<{ music?: SceneMusic; start: number; radius: number; len: number; count: number; colors: string[]; thickness: number; delay: number }> = ({
  music,
  start,
  radius,
  len,
  count,
  colors,
  thickness,
  delay,
}) => {
  const frame = useCurrentFrame();
  const half = Math.ceil(count / 2);
  return (
    <Spectrum music={music} sceneStart={start} bands={half}>
      {(raw) => (
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, transform: `rotate(${frame * 0.15}deg)` }}>
          {Array.from({ length: count }).map((_, i) => {
            const b = i < half ? i : count - 1 - i;
            const appear = tween(frame, delay + Math.min(i, count - i) * 0.8, 12);
            const h = thickness + len * (0.12 + 0.88 * (boost(raw)[b] ?? 0)) * appear;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: -thickness / 2,
                  top: -radius - h,
                  width: thickness,
                  height: h,
                  borderRadius: thickness,
                  background: colors[i % colors.length],
                  opacity: Math.min(1, appear * 2),
                  transform: `rotate(${(i / count) * 360}deg)`,
                  transformOrigin: `${thickness / 2}px ${radius + h}px`,
                }}
              />
            );
          })}
        </div>
      )}
    </Spectrum>
  );
};

/** Кольцо точек, которые растут под музыку (мягко для R&B). */
const DotRing: React.FC<{ music?: SceneMusic; start: number; radius: number; dot: number; count: number; colors: string[]; delay: number }> = ({ music, start, radius, dot, count, colors, delay }) => {
  const frame = useCurrentFrame();
  const half = Math.ceil(count / 2);
  return (
    <Spectrum music={music} sceneStart={start} bands={half}>
      {(raw) => (
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, transform: `rotate(${-frame * 0.2}deg)` }}>
          {Array.from({ length: count }).map((_, i) => {
            const b = i < half ? i : count - 1 - i;
            const appear = tween(frame, delay + i * 0.7, 14, EASE.back);
            const s = dot * (0.45 + 0.9 * (boost(raw)[b] ?? 0)) * appear;
            const a = (i / count) * Math.PI * 2 - Math.PI / 2;
            const r = radius * (0.85 + 0.15 * Math.min(1, appear));
            return (
              <div
                key={i}
                style={{ position: "absolute", left: Math.cos(a) * r - s / 2, top: Math.sin(a) * r - s / 2, width: s, height: s, borderRadius: "50%", background: colors[i % colors.length] }}
              />
            );
          })}
        </div>
      )}
    </Spectrum>
  );
};

/** «Комбо-усилители» по бокам: сегментные столбики, басы ближе к значку. */
const SideStacks: React.FC<{ music?: SceneMusic; start: number; gapX: number; barW: number; maxH: number; seg: number; colors: string[]; delay: number; dim: string }> = ({
  music,
  start,
  gapX,
  barW,
  maxH,
  seg,
  colors,
  delay,
  dim,
}) => {
  const frame = useCurrentFrame();
  const bars = 5;
  const segH = maxH / seg;
  const col = (v: number, k: number, side: number) => {
    const appear = tween(frame, delay + k * 1.5, 12);
    const lit = v * seg * appear;
    return (
      <div key={`${side}${k}`} style={{ display: "flex", flexDirection: "column-reverse", gap: segH * 0.22, width: barW }}>
        {Array.from({ length: seg }).map((_, q) => {
          const on = Math.min(1, Math.max(0, lit - q));
          return <div key={q} style={{ height: segH * 0.78, borderRadius: segH * 0.25, background: on > 0 ? colors[k % colors.length] : dim, opacity: on > 0 ? 0.35 + 0.65 * on : appear }} />;
        })}
      </div>
    );
  };
  return (
    <Spectrum music={music} sceneStart={start} bands={bars + 1}>
      {(lv) => {
        const bl = boost(lv);
        const vals = Array.from({ length: bars }, (_, k) => Math.min(0.95, 0.08 + (bl[k] ?? 0) * 0.85));
        return (
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>
            <div style={{ position: "absolute", right: gapX, top: -maxH / 2, height: maxH, display: "flex", flexDirection: "row-reverse", alignItems: "flex-end", gap: barW * 0.45 }}>
              {vals.map((v, k) => col(v, k, 0))}
            </div>
            <div style={{ position: "absolute", left: gapX, top: -maxH / 2, height: maxH, display: "flex", alignItems: "flex-end", gap: barW * 0.45 }}>
              {vals.map((v, k) => col(v, k, 1))}
            </div>
          </div>
        );
      }}
    </Spectrum>
  );
};

/** Фигуры-конфетти: один раз разлетаются из-за значка и дальше плавают. */
const Confetti: React.FC<{ count: number; rx: number; ry: number; r0: number; colors: string[]; delay: number; seed: number; u: number; size: number }> = ({
  count,
  rx,
  ry,
  r0,
  colors,
  delay,
  seed,
  u,
  size,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kinds: ShapeKind[] = ["circle", "triangle", "plus", "ring", "square", "pill"];
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>
      {Array.from({ length: count }).map((_, i) => {
        const d = delay + i * 0.8;
        const p = tween(frame, d, 26, EASE.out);
        if (p <= 0) return null;
        const pop = spring({ frame: frame - d, fps, config: SPRINGS.pop });
        const a = (i / count) * Math.PI * 2 + (rand(seed + i * 13) - 0.5) * 0.6 - Math.PI / 2;
        const k = 0.78 + rand(seed + i * 5) * 0.22;
        const dr = drift(`cf${seed}-${i}`, frame, fps, 0.22);
        const settle = tween(frame, d + 14, 20, EASE.inOut);
        const x = Math.cos(a) * (r0 + (rx * k - r0) * p) + dr.x * 12 * u * settle;
        const y = Math.sin(a) * (r0 + (ry * k - r0) * p) + dr.y * 12 * u * settle;
        const s = size * (0.7 + rand(seed + i * 3) * 0.6);
        const dir = i % 2 ? 1 : -1;
        const rot = (1 - p) * 220 * dir + frame * 0.6 * dir + i * 40;
        return (
          <div key={i} style={{ position: "absolute", left: x - s / 2, top: y - s / 2, transform: `rotate(${rot}deg) scale(${pop})` }}>
            <FlatShape kind={kinds[(i + seed) % kinds.length]} size={s} color={colors[i % colors.length]} u={u} />
          </div>
        );
      })}
    </div>
  );
};

const genreNo = (s: TitleScene) => {
  const m = /жанр\s*(\d+)/i.exec(s.kicker ?? "");
  return m ? Number(m[1]) : null;
};

/** Титул-«сцена»: пятно акцента растёт, значок выпрыгивает и прорисовывается, эквалайзер под музыку,
 *  значок пульсирует в такт (≤ 4%), конфетти разлетаются один раз и плавают; заголовок из-под маски. */
export const FlatTitle: React.FC<SceneProps<TitleScene>> = ({ scene, theme, layout, index, start, music }) => {
  const frame = useCurrentFrame();
  const at = useSpringAt();
  const u = layout.u;
  const icon = scene.icon ?? "sparkles";
  const accent = theme.accent;
  const g = genreNo(scene);
  const hook = g === null && index === 0;
  const variant: TitleLayout = g !== null ? TITLE_LAYOUTS[(g - 1) % TITLE_LAYOUTS.length] : hook ? "radial" : TITLE_LAYOUTS[index % TITLE_LAYOUTS.length];
  const others = theme.palette.filter((c) => c.toLowerCase() !== accent.toLowerCase());
  const barColors = [accent, ...others.filter((c) => c !== theme.fg)];

  const iconSize = 140 * u;
  const D = iconSize * 2.1;
  const Z = 560 * u; // высота «сцены» значка
  const W = layout.content.width;

  // пятно: растёт с перелётом, форма медленно «плывёт»
  const blobS = at(0, { damping: 12, stiffness: 110, mass: 0.8 });
  const blob2 = at(5, { damping: 12, stiffness: 120, mass: 0.7 });
  const { fps } = useVideoConfig();
  const bd = drift(`tb${index}`, frame, fps, 0.12);
  const blobR = `${50 + bd.x * 8}% ${50 - bd.y * 8}% ${50 + bd.y * 7}% ${50 - bd.x * 7}% / ${50 - bd.x * 7}% ${50 + bd.y * 6}% ${50 - bd.y * 8}% ${50 + bd.x * 6}%`;
  const B = Z * 0.9;
  // тёмный акцент (рок) — пятно жёлтое, иначе серое и тусклое
  const dark = (() => {
    const c = parseHex(accent);
    return c ? (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 < 0.3 : false;
  })();
  const blobColor = dark ? mixHex(theme.bg, theme.palette[2], 0.5) : mixHex(theme.bg, accent, 0.26);

  // значок: выпрыгивает с перелётом и поворотом, контур иконки прорисовывается, потом пульс в такт
  const badge = at(4, SPRINGS.pop);
  const draw = tween(frame, 9, 16, EASE.inOut);
  const settled = tween(frame, 20, 12);

  const kick = at(12, SPRINGS.snappy);
  const titleDelay = 14;
  const nWords = joinDashes(scene.title.split(/\s+/).filter(Boolean)).length;
  const lineAt = titleDelay + nWords * 3 + 10;
  const line = tween(frame, lineAt, 12, EASE.inOut);
  const titleSize = layout.text.hero * 0.95;

  const reactive = (() => {
    switch (variant) {
      case "below":
        return (
          <div style={{ position: "absolute", left: (W - 560 * u) / 2, bottom: 0 }}>
            <BarRow music={music} start={start} width={560 * u} height={130 * u} bands={14} colors={barColors} delay={10} symmetric />
          </div>
        );
      case "radial":
        return <RadialBars music={music} start={start} radius={D / 2 + 22 * u} len={(hook ? 100 : 90) * u} count={28} colors={barColors} thickness={16 * u} delay={8} />;
      case "sides":
        return <SideStacks music={music} start={start} gapX={D / 2 + 36 * u} barW={34 * u} maxH={300 * u} seg={8} colors={barColors} delay={10} dim={mixHex(theme.bg, theme.fg, 0.12)} />;
      case "wave":
        return (
          <div style={{ position: "absolute", left: 0, top: Z / 2 - 130 * u }}>
            <BarRow music={music} start={start} width={W} height={260 * u} bands={30} colors={barColors} delay={8} mirror symmetric />
          </div>
        );
      case "dots":
      default:
        return <DotRing music={music} start={start} radius={D / 2 + 70 * u} dot={34 * u} count={18} colors={barColors} delay={8} />;
    }
  })();

  // где стоит значок внутри «сцены»
  const badgeY = variant === "below" ? Z * 0.42 : Z / 2;

  return (
    <Stage layout={layout} gap={0}>
      <div style={{ position: "relative", width: W, height: Z, flexShrink: 0 }}>
        {/* пятна (фигуры, не вспышка) */}
        <div style={{ position: "absolute", left: W / 2 - B / 2, top: badgeY - B / 2, width: B, height: B, borderRadius: blobR, background: blobColor, transform: `scale(${blobS})` }} />
        <div
          style={{
            position: "absolute",
            left: W / 2 + B * 0.18,
            top: badgeY - B * 0.52,
            width: B * 0.34,
            height: B * 0.34,
            borderRadius: "50%",
            background: mixHex(theme.bg, others[(g ?? index) % others.length] ?? theme.palette[2], 0.45),
            transform: `scale(${blob2}) translate(${bd.y * 10 * u}px, ${bd.x * 10 * u}px)`,
          }}
        />
        {/* эквалайзер */}
        <div style={{ position: "absolute", left: 0, top: badgeY - Z / 2, width: W, height: Z }}>{reactive}</div>
        {/* конфетти */}
        <div style={{ position: "absolute", left: 0, top: badgeY - Z / 2, width: W, height: Z }}>
          <Confetti count={hook ? 12 : 9} rx={W * 0.48} ry={Z * 0.48} r0={D * 0.4} colors={others} delay={8} seed={(g ?? index) * 7 + 3} u={u} size={30 * u} />
        </div>
        {/* значок */}
        <div style={{ position: "absolute", left: W / 2, top: badgeY, width: 0, height: 0 }}>
          <Burst size={D * (hook ? 2.3 : 1.9)} colors={others} delay={10} count={hook ? 14 : 10} seed={(g ?? index) + 1} thickness={9 * u} dur={24} />
          <Pulse music={music} sceneStart={start}>
            {(e) => (
              <div
                style={{
                  position: "absolute",
                  left: -D / 2,
                  top: -D / 2,
                  transform: `scale(${badge * (1 + 0.04 * e * settled)}) rotate(${(1 - badge) * -28}deg)`,
                }}
              >
                <Badge icon={icon} color={accent} iconSize={iconSize} theme={theme} layout={layout} draw={draw} />
              </div>
            )}
          </Pulse>
        </div>
      </div>

      {scene.kicker ? (
        <div
          style={{
            marginTop: 24 * u,
            display: "flex",
            alignItems: "center",
            gap: 14 * u,
            background: theme.fg,
            color: "#fff",
            fontFamily: theme.fontBody,
            fontWeight: 700,
            fontSize: layout.text.small,
            lineHeight: 1.1,
            padding: `${10 * u}px ${30 * u}px ${10 * u}px ${22 * u}px`,
            borderRadius: 999,
            opacity: Math.min(1, kick * 2),
            transform: `translateY(${(1 - kick) * 30 * u}px) scale(${0.7 + 0.3 * kick})`,
          }}
        >
          <div style={{ width: 18 * u, height: 18 * u, borderRadius: "50%", background: accent === theme.fg ? theme.palette[2] : accent, transform: `scale(${at(18, SPRINGS.pop)})` }} />
          {scene.kicker}
        </div>
      ) : null}

      <div style={{ marginTop: 26 * u, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <PopWords
          text={scene.title}
          size={titleSize}
          color={theme.fg}
          font={theme.fontDisplay}
          delay={titleDelay}
          stagger={3}
          maxWidth={W}
          wordColor={hook ? (i, n) => (i === n - 1 ? accent : undefined) : undefined}
        />
        <div style={{ width: Math.min(W * 0.6, 380 * u), height: 14 * u, marginTop: 10 * u, transform: "rotate(-1.5deg)", display: "flex" }}>
          <div style={{ width: `${line * 100}%`, height: "100%", background: accent === theme.fg ? theme.palette[2] : accent, borderRadius: 14 * u }} />
        </div>
      </div>
      {scene.subtitle ? (
        <div style={{ marginTop: 22 * u }}>
          <Caption text={scene.subtitle} size={layout.text.body} color={theme.muted} font={theme.fontBody} weight={500} animation="blur" stagger={3} delay={lineAt - 2} maxWidth={W} />
        </div>
      ) : null}
    </Stage>
  );
};

/** Счётчик: жёлтый круг вырастает с перелётом, вокруг прорисовывается дуга, иконка едет по её концу,
 *  число считает и в конце «щёлкает» 1.06→1 с искрами. */
export const FlatCounter: React.FC<SceneProps<CounterScene>> = ({ scene, theme, layout, durationInFrames, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = useSpringAt();
  const u = layout.u;
  const ring = Math.min(layout.content.width * 0.8, layout.content.height * 0.42);
  const circle = at(2, { damping: 11, stiffness: 120, mass: 0.7 });
  const panel = at(7, SPRINGS.pop);
  const cDelay = 10;
  const cDur = Math.round(Math.min(45, durationInFrames * 0.55));
  const end = cDelay + cDur;
  const arc = tween(frame, cDelay, cDur, EASE.out);
  const after = Math.max(0, frame - end);
  const R = ring / 2 + 46 * u;
  const box = R * 2 + 120 * u;
  const C = 2 * Math.PI * R;
  const sw = 14 * u;
  const angle = -90 + arc * 330 + after * 0.5; // иконка едет по концу дуги, потом медленно по орбите
  const rotAll = after * 0.5;
  const popNum = frame < end ? interpolate(frame, [end - 6, end], [1, 1.06], { ...clamp, easing: EASE.out }) : 1 + 0.06 * (1 - spring({ frame: frame - end, fps, config: SPRINGS.snappy }));
  const icx = Math.cos((angle * Math.PI) / 180) * R;
  const icy = Math.sin((angle * Math.PI) / 180) * R;
  const iconPop = at(cDelay, SPRINGS.pop);
  const orb = [0, 1, 2].map((k) => {
    const a = ((k * 120 + 60 + frame * 0.35) * Math.PI) / 180;
    const rr = R + 40 * u + drift(`co${k}`, frame, fps, 0.2).x * 10 * u;
    return { x: Math.cos(a) * rr, y: Math.sin(a) * rr, s: at(14 + k * 4, SPRINGS.pop), c: theme.palette[(k + 1) % theme.palette.length] };
  });
  return (
    <Stage layout={layout} gap={30 * u}>
      {scene.label ? <MarkedHeading text={scene.label} theme={theme} layout={layout} color={theme.accent} delay={2} /> : null}
      <div style={{ position: "relative", width: layout.content.width, height: box, display: "flex", justifyContent: "center", alignItems: "center", flexShrink: 0 }}>
        <div style={{ position: "absolute", width: ring, height: ring, borderRadius: "50%", background: theme.palette[2], transform: `scale(${circle})`, boxShadow: `0 ${14 * u}px 0 rgba(31,42,85,0.12)` }} />
        <svg width={box} height={box} style={{ position: "absolute", overflow: "visible", transform: `rotate(${-90 + rotAll}deg)` }}>
          <circle cx={box / 2} cy={box / 2} r={R} fill="none" stroke={theme.fg} strokeOpacity={0.18 * tween(frame, 4, 12)} strokeWidth={4 * u} strokeDasharray={`${4 * u} ${14 * u}`} strokeLinecap="round" />
          <circle cx={box / 2} cy={box / 2} r={R} fill="none" stroke={theme.accent} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${arc * C * (330 / 360)} ${C}`} opacity={arc > 0.001 ? 1 : 0} />
        </svg>
        {orb.map((o, k) => (
          <div key={k} style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>
            <div style={{ position: "absolute", left: o.x - 11 * u, top: o.y - 11 * u, width: 22 * u, height: 22 * u, borderRadius: "50%", background: o.c, transform: `scale(${o.s})` }} />
          </div>
        ))}
        <div style={{ position: "relative", transform: `scale(${(0.6 + 0.4 * panel) * popNum}) rotate(${(1 - panel) * -8}deg)`, opacity: Math.min(1, panel * 2) }}>
          <FlatPanel theme={theme} layout={layout} style={{ padding: `${28 * u}px ${40 * u}px` }}>
            <Counter
              from={scene.from}
              to={scene.to}
              prefix={scene.prefix}
              suffix={scene.suffix}
              decimals={scene.decimals}
              delay={cDelay}
              duration={cDur}
              size={fitNumber(scene, layout) * 0.62}
              color={theme.fg}
              unitColor={theme.accent}
              font={theme.fontDisplay}
              weight={800}
            />
          </FlatPanel>
          <Burst size={ring * 1.05} colors={theme.palette} delay={end - 2} count={12} seed={index + 5} thickness={8 * u} dur={22} />
        </div>
        {scene.icon ? (
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>
            <div style={{ position: "absolute", left: icx, top: icy, transform: `translate(-50%, -50%) scale(${iconPop}) rotate(${(1 - iconPop) * -30}deg)` }}>
              <Icon name={scene.icon} size={52 * u} color={theme.accent} variant="filled" style={{ border: `${5 * u}px solid #fff`, boxShadow: `0 0 0 ${3 * u}px ${theme.fg}` }} />
            </div>
          </div>
        ) : null}
      </div>
      {scene.sub ? <Caption text={scene.sub} size={layout.text.body} color={theme.muted} font={theme.fontBody} weight={500} animation="blur" delay={22} maxWidth={layout.content.width} /> : null}
    </Stage>
  );
};

/** График: карточка въезжает пружиной снизу (с наклоном), столбики растут по очереди, потом карточка плавает. */
export const FlatChart: React.FC<SceneProps<ChartScene>> = ({ scene, theme, layout, durationInFrames, index }) => {
  const at = useSpringAt();
  const u = layout.u;
  const w = layout.content.width * (layout.vertical ? 1 : 0.75);
  const inner = w - 88 * u;
  const h = Math.min(layout.content.height * 0.5, inner * (scene.chart === "donut" ? 1 : 0.8));
  const card = at(6, { damping: 13, stiffness: 120, mass: 0.8 });
  const dur = Math.min(45, durationInFrames * 0.55);
  return (
    <Stage layout={layout}>
      {scene.title ? <MarkedHeading text={scene.title} theme={theme} layout={layout} color={theme.accent} delay={2} /> : null}
      <Float seed={`ch${index}`} amp={6 * u} rotate={0.5} speed={0.2}>
        <div style={{ transform: `translateY(${(1 - card) * 160 * u}px) rotate(${(1 - card) * 5}deg) scale(${0.9 + 0.1 * card})`, opacity: Math.min(1, card * 2) }}>
          <FlatPanel theme={theme} layout={layout} style={{ width: w }}>
            <Chart
              kind={scene.chart}
              data={scene.data}
              width={inner}
              height={h}
              color={theme.palette[1]}
              accent={theme.accent}
              palette={theme.palette}
              colorful={scene.chart === "bar" && scene.highlightIndex === undefined}
              labelColor={theme.fg}
              font={theme.fontBody}
              labelSize={layout.text.small * 0.85}
              unit={scene.unit}
              highlightIndex={scene.highlightIndex}
              delay={14}
              duration={dur}
              grid="rgba(31,42,85,0.12)"
              radius={14 * u}
            />
          </FlatPanel>
        </div>
      </Float>
    </Stage>
  );
};

type ListMode = "flip" | "drop" | "pop" | "left" | "alternate";
// по номеру сцены: соседние списки никогда не входят одинаково (в music-genres: flip, drop, pop, left, alternate)
const LIST_MODES: ListMode[] = ["left", "alternate", "flip", "drop", "pop"];

/** Список: хореография входа карточек зависит от номера сцены; иконка выпрыгивает после «посадки» карточки с искрами;
 *  текст догоняет карточку (follow-through); дальше карточки мягко плавают в разных фазах. */
export const FlatList: React.FC<SceneProps<ListScene>> = ({ scene, theme, layout, index }) => {
  const frame = useCurrentFrame();
  const at = useSpringAt();
  const u = layout.u;
  const mode = LIST_MODES[Math.floor(index / 2) % LIST_MODES.length];
  const size = layout.text.body;
  const step = 8;
  const first = 12;
  const accent = theme.accent;
  const colors = [accent, ...theme.palette.filter((c) => c.toLowerCase() !== accent.toLowerCase())];
  const iconSize = size * 0.8;
  const iconD = iconSize * 2.1;
  return (
    <Stage layout={layout} gap={30 * u}>
      {scene.title ? <MarkedHeading text={scene.title} theme={theme} layout={layout} color={accent === theme.fg ? theme.palette[2] : accent} delay={0} /> : null}
      <div style={{ height: 6 * u }} />
      {scene.items.map((item, i) => {
        const d = first + i * step;
        const dir = mode === "alternate" ? (i % 2 ? 1 : -1) : -1;
        let tf = "";
        let op = 1;
        let origin = "50% 50%";
        if (mode === "left" || mode === "alternate") {
          const s = at(d, { damping: 14, stiffness: 140, mass: 0.7 });
          tf = `translateX(${(1 - s) * dir * layout.width * 0.85}px) rotate(${(1 - s) * dir * -5}deg)`;
          op = Math.min(1, s * 3);
        } else if (mode === "flip") {
          const s = at(d, { damping: 12, stiffness: 110, mass: 0.7 });
          tf = `perspective(${1400 * u}px) rotateX(${(1 - s) * -100}deg)`;
          origin = "50% 0%";
          op = Math.min(1, s * 2.5);
        } else if (mode === "drop") {
          const s = at(d, { damping: 9, stiffness: 150, mass: 0.7 });
          tf = `translateY(${(1 - s) * -380 * u}px) rotate(${(1 - s) * (i % 2 ? 9 : -9)}deg)`;
          op = tween(frame, d, 6);
        } else {
          const s = at(d, SPRINGS.pop);
          tf = `scale(${s}) rotate(${(1 - s) * (i % 2 ? 12 : -12)}deg)`;
          op = Math.min(1, s * 3);
        }
        const land = d + 10;
        const ip = at(land, SPRINGS.pop);
        const textP = tween(frame, d + 3, 14);
        const textDir = mode === "alternate" ? dir : mode === "left" ? -1 : 0;
        const c = colors[i % colors.length];
        return (
          <Float key={i} seed={`fl${index}-${i}`} amp={6 * u} rotate={0.7} speed={0.2}>
            <div style={{ transform: tf, transformOrigin: origin, opacity: op }}>
              <FlatPanel theme={theme} layout={layout} style={{ width: layout.content.width, flexDirection: "row", gap: 26 * u, padding: `${22 * u}px ${30 * u}px` }}>
                <div style={{ position: "relative", width: iconD, height: iconD, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Burst size={iconD * 2.1} colors={theme.palette} delay={land + 2} count={8} seed={index * 5 + i} thickness={6 * u} dur={20} />
                  <div style={{ transform: `scale(${ip}) rotate(${(1 - ip) * -45}deg)` }}>
                    {scene.icons?.[i] ? (
                      <Icon name={scene.icons[i]} size={iconSize} color={c} variant="filled" />
                    ) : (
                      <div style={{ width: iconD, height: iconD, borderRadius: "50%", background: c, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: theme.fontDisplay, fontWeight: 800, fontSize: size * 0.85 }}>
                        {i + 1}
                      </div>
                    )}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: theme.fontBody,
                    fontWeight: 700,
                    fontSize: size,
                    color: theme.fg,
                    lineHeight: 1.15,
                    flex: 1,
                    opacity: textP,
                    transform: `translate(${(1 - textP) * textDir * 40 * u}px, ${textDir === 0 ? (1 - textP) * 24 * u : 0}px)`,
                  }}
                >
                  {item}
                </div>
              </FlatPanel>
            </div>
          </Float>
        );
      })}
    </Stage>
  );
};

/** Люди: человечки «выпрыгивают» волной от центра; выделенные окрашиваются, подпрыгивают один раз с искрами. */
export const FlatPeople: React.FC<SceneProps<PeopleScene>> = ({ scene, theme, layout, index }) => {
  const at = useSpringAt();
  const frame = useCurrentFrame();
  const u = layout.u;
  const n = Math.max(1, Math.min(scene.count, 30));
  const hl = scene.highlight ?? 0;
  const cols = layout.vertical ? Math.min(n, 5) : Math.min(n, 10);
  const rows = Math.ceil(n / cols);
  const cell = Math.min(layout.content.width / cols, (layout.content.height * 0.45) / rows / 2);
  const colorAt = 26;
  return (
    <Stage layout={layout}>
      {scene.label ? <MarkedHeading text={scene.label} theme={theme} layout={layout} color={theme.accent} delay={0} /> : null}
      <div style={{ display: "flex", flexWrap: "wrap", width: cell * cols, justifyContent: "center" }}>
        {Array.from({ length: n }).map((_, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const order = Math.abs(col - (cols - 1) / 2) + row * 0.8;
          const s = at(6 + order * 3, SPRINGS.pop);
          const isHl = i < hl;
          const hd = colorAt + i * 3;
          const on = isHl && frame > hd;
          const hop = isHl ? Math.sin(Math.PI * tween(frame, hd, 14, EASE.inOut)) : 0;
          return (
            <div key={i} style={{ position: "relative", width: cell, height: cell * 2, display: "flex", justifyContent: "center", alignItems: "center" }}>
              {isHl && hl <= 8 ? <Burst size={cell * 1.6} colors={theme.palette} delay={hd + 4} count={8} seed={index * 3 + i} thickness={5 * u} dur={18} /> : null}
              <div style={{ transform: `translateY(${(1 - s) * -70 * u - hop * 26 * u}px) scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 3) }}>
                <Person size={cell * 1.8} color={on ? theme.palette[i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 4] : "#C9CCD8"} delay={0} seed={i} pose={on ? "celebrate" : "stand"} />
              </div>
            </div>
          );
        })}
      </div>
      {scene.sub ? <Caption text={scene.sub} size={layout.text.body} color={theme.muted} font={theme.fontBody} weight={500} animation="blur" delay={30} maxWidth={layout.content.width} /> : null}
    </Stage>
  );
};
