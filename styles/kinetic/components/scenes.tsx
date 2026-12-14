import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Burst, DrawLine, EASE, Float, Icon, MaskWords, Pulse, Spectrum, tween } from "../../../src/components";
import type { SceneMusic } from "../../../src/components";
import { joinDashes } from "../../../src/components/Caption";
import { formatNumber } from "../../../src/engine/anim";
import { fitNumber } from "../../../src/engine/generic-scenes";
import type { SceneProps, Theme } from "../../../src/engine/style";
import type { Layout } from "../../../src/engine/layout";
import type { CounterScene, CtaScene, ListScene, StatementScene, TitleScene } from "../../../src/engine/types";

// Правила стиля и движения: styles/kinetic/style.md

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Цветовые схемы сцен: чередуются по индексу сцены (тёмная ↔ яркая).
 *  Смена фона только на стыке сцен (≥ 1.5 c), поэтому без мигания. */
export const SCHEMES = [
  { bg: "#101014", fg: "#ffffff", accent: "#FFE600", markerText: "#101014" },
  { bg: "#FFE600", fg: "#101014", accent: "#FF2E6E", markerText: "#ffffff" },
  { bg: "#101014", fg: "#ffffff", accent: "#2EE6D6", markerText: "#101014" },
  { bg: "#FF2E6E", fg: "#ffffff", accent: "#101014", markerText: "#FFE600" },
];
export const schemeOf = (i: number) => SCHEMES[i % SCHEMES.length];
type Scheme = (typeof SCHEMES)[number];

/** Оборачивает любую сцену: свой фон (внутри сцены — уезжает вместе с переходом) + тема в цветах схемы. */
export const withScheme = (Cmp: React.FC<SceneProps<any>>): React.FC<SceneProps<any>> => {
  const Wrapped: React.FC<SceneProps<any>> = (props) => {
    const s = schemeOf(props.index);
    const theme: Theme = {
      ...props.theme,
      fg: s.fg,
      accent: props.scene.accent ?? s.accent,
      muted: s.fg,
      person: s.fg,
      personHighlight: s.accent,
      surface: s.bg,
      palette: [s.accent, s.fg, ...props.theme.palette.filter((c) => c !== s.bg && c !== s.accent)],
    };
    return (
      <AbsoluteFill style={{ background: s.bg }}>
        <Stripes color={s.fg} layout={props.layout} index={props.index} />
        <Cmp {...props} theme={theme} />
      </AbsoluteFill>
    );
  };
  return Wrapped;
};

/** Медленно ползущие диагональные полосы (едва заметные). Направление чередуется по сцене. */
const Stripes: React.FC<{ color: string; layout: Layout; index: number }> = ({ color, layout, index }) => {
  const frame = useCurrentFrame();
  const step = 90 * layout.u;
  const dir = index % 2 ? -1 : 1;
  return (
    <AbsoluteFill
      style={{
        opacity: 0.05,
        backgroundImage: `repeating-linear-gradient(-45deg, ${color} 0 ${step * 0.18}px, transparent ${step * 0.18}px ${step}px)`,
        backgroundPosition: `${(((frame * 1.2 * layout.u * dir) % step) + step) % step}px 0`,
      }}
    />
  );
};

/** Размер шрифта, при котором самое длинное слово влезает в ширину. */
export const fitWords = (words: string[], width: number, max: number, k = 0.88) => {
  const longest = Math.max(...words.map((w) => w.length), 1);
  return Math.min(max, width / (longest * k));
};

const norm = (w: string) => w.toLowerCase().replace(/[.,!?:;«»"'()—–-]/g, "");

/** Тряска камеры при ударе ключевого слова: 2–4 px, 8 кадров, затухает. Не мигание: двигается, яркость та же. */
const shake = (frame: number, at: number, u: number, amp = 4) => {
  const t = frame - at;
  if (t < 0 || t >= 8) return "translate(0px, 0px)";
  const k = (1 - t / 8) ** 2;
  return `translate(${Math.sin(t * 2.4) * amp * u * k}px, ${Math.cos(t * 3.1) * amp * 0.6 * u * k}px)`;
};

/** «Удар» слова: появляется крупно (1.6), чуть подаётся назад (антиципация, 4 кадра), бьёт в 1 с перелётом. */
const useSlam = (delay: number, from = 1.6) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const anticip = interpolate(frame, [delay, delay + 4], [from, from + 0.08], clamp);
  const s = spring({ frame: frame - delay - 4, fps, config: { damping: 12, stiffness: 260, mass: 0.6 } });
  const scale = frame < delay + 4 ? anticip : interpolate(s, [0, 1], [from + 0.08, 1]);
  const opacity = interpolate(frame, [delay, delay + 3], [0, 1], clamp);
  return { scale, opacity, impact: delay + 8, s };
};

/** Плашка-маркер, которая прорисовывается за текстом: текст под плашкой меняет цвет вместе с ней (два слоя). */
const MarkerBox: React.FC<{
  children: React.ReactNode;
  fg: string;
  accent: string;
  markerText: string;
  m: number; // заезд плашки 0..1 (слева направо)
  out?: number; // уход плашки 0..1 (дальше вправо)
  pad: string;
  style?: React.CSSProperties;
}> = ({ children, fg, accent, markerText, m, out = 0, pad, style }) => (
  <div style={{ position: "relative", padding: pad, color: fg, ...style }}>
    {children}
    {m > 0 && out < 1 ? (
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: pad,
          background: accent,
          color: markerText,
          clipPath: `inset(-2px ${(1 - m) * 100}% -2px ${out * 100}%)`,
        }}
      >
        {children}
      </div>
    ) : null}
  </div>
);

/** Разбивка текста на строки: по слову; предлоги и короткие слова (≤ 2 букв) — к следующему. */
export const slamLines = (text: string) => {
  const words = joinDashes(text.toUpperCase().split(/\s+/).filter(Boolean));
  const lines: string[] = [];
  let carry = "";
  words.forEach((w, i) => {
    const cur = carry ? `${carry} ${w}` : w;
    if (w.replace(/[.,!?:;«»"'()—–-]/g, "").length <= 2 && i < words.length - 1) carry = cur;
    else {
      lines.push(cur);
      carry = "";
    }
  });
  if (carry) lines.push(carry);
  return lines;
};

const hlIndexes = (lines: string[], highlight: string[]) => {
  const hl = new Set(highlight.flatMap((h) => h.split(/\s+/)).map(norm));
  return lines.map((l, i) => (l.split(/[\s ]/).some((w) => hl.has(norm(w))) ? i : -1)).filter((i) => i >= 0);
};

/** Слова в столбик: каждая строка выезжает из-под маски (снизу / сверху / сбоку), ключевая — «бьёт» масштабом.
 *  Выделенные строки получают плашку, которая прорисовывается через ~4 кадра после приземления. */
const SlamWords: React.FC<{
  lines: string[];
  hl: number[];
  keyIdx: number;
  theme: Theme;
  layout: Layout;
  markerText: string;
  delay?: number;
  stagger?: number;
  maxSize?: number;
  align?: "left" | "center";
  /** Хореография: rise — все снизу, alt — снизу/сбоку по очереди, drop — сверху. */
  mode?: "rise" | "alt" | "drop";
  burstColors?: string[];
}> = ({ lines, hl, keyIdx, theme, layout, markerText, delay = 0, stagger = 6, maxSize, align = "left", mode = "rise", burstColors }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const maxS = maxSize ?? layout.text.hero * (layout.vertical ? 1.6 : 1.2);
  // каждая строка подгоняется под ширину (фирменный «блок» кинетической типографики)
  const raw = lines.map((l) => fitWords([l], layout.content.width * 0.9, maxS));
  // столбик не выше ~80% рабочей области (16:9, длинные фразы)
  const total = raw.reduce((a, b) => a + b * 1.12, 0) + 14 * layout.u * lines.length;
  const k = Math.min(1, (layout.content.height * 0.8) / total);
  const sizes = raw.map((x) => Math.max(layout.text.body, x * k));
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : "center", gap: 14 * layout.u, width: layout.content.width }}>
      {lines.map((line, i) => {
        const size = sizes[i];
        const d = delay + i * stagger;
        const isHl = hl.includes(i);
        const isKey = i === keyIdx;
        const pad = isHl ? `${size * 0.06}px ${size * 0.14}px ${size * 0.1}px` : "0px";
        const base: React.CSSProperties = {
          fontFamily: theme.fontDisplay,
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1,
          letterSpacing: "-0.02em",
          whiteSpace: "nowrap",
          marginLeft: isHl && align === "left" ? -size * 0.14 : 0,
        };
        const landed = isKey ? d + 8 : d + 6;
        const m = isHl ? tween(frame, landed + 2, 10, EASE.inOut) : 0;
        const body = (
          <MarkerBox fg={theme.fg} accent={theme.accent} markerText={markerText} m={m} pad={pad}>
            {line}
          </MarkerBox>
        );
        if (isKey) {
          // ключевая строка: удар масштабом без маски + искры
          const sl = slamAt(frame, fps, d);
          return (
            <div key={i} style={{ ...base, position: "relative", opacity: sl.opacity, transform: `scale(${sl.scale}) rotate(${(1 - Math.min(1, sl.s)) * -5}deg)`, transformOrigin: align === "left" ? "left center" : "center" }}>
              {burstColors ? <Burst size={size * 4} colors={burstColors} delay={d + 6} count={12} seed={i + 3} thickness={10 * layout.u} /> : null}
              {body}
            </div>
          );
        }
        // остальные: из-под маски
        const p = spring({ frame: frame - d, fps, config: { damping: 14, stiffness: 220, mass: 0.6 } });
        const side = mode === "alt" && i % 2 === 1;
        const dirY = mode === "drop" ? -1 : 1;
        const tr = side ? `translateX(${(1 - p) * (align === "left" ? -105 : 105)}%)` : `translateY(${(1 - p) * 110 * dirY}%) rotate(${(1 - p) * 5 * dirY}deg)`;
        return (
          <div key={i} style={{ ...base, overflow: "hidden", padding: `${size * 0.08}px ${size * 0.04}px`, margin: `${-size * 0.08}px ${-size * 0.04}px` }}>
            <div style={{ transform: tr, transformOrigin: "left bottom", opacity: frame >= d ? 1 : 0 }}>{body}</div>
          </div>
        );
      })}
    </div>
  );
};

/** Вариант useSlam без хука (для вызова внутри map). */
const slamAt = (frame: number, fps: number, delay: number, from = 1.5) => {
  const anticip = interpolate(frame, [delay, delay + 4], [from, from + 0.08], clamp);
  const s = spring({ frame: frame - delay - 4, fps, config: { damping: 12, stiffness: 260, mass: 0.6 } });
  const scale = frame < delay + 4 ? anticip : interpolate(s, [0, 1], [from + 0.08, 1]);
  const opacity = interpolate(frame, [delay, delay + 3], [0, 1], clamp);
  return { scale, opacity, s };
};

const Frame: React.FC<{ layout: Layout; children: React.ReactNode; justify?: string; align?: string; transform?: string }> = ({
  layout,
  children,
  justify = "center",
  align = "flex-start",
  transform,
}) => (
  <AbsoluteFill
    style={{
      padding: `${layout.safe.top}px ${layout.safe.right}px ${layout.safe.bottom}px ${layout.safe.left}px`,
      display: "flex",
      flexDirection: "column",
      justifyContent: justify,
      alignItems: align,
      gap: 40 * layout.u,
      transform,
    }}
  >
    {children}
  </AbsoluteFill>
);

/** Тег-стикер: падает сверху и с поворотом встаёт под −3°, потом слегка парит. */
const Tag: React.FC<{ text: string; theme: Theme; layout: Layout; markerText: string; delay?: number; seed?: number }> = ({ text, theme, layout, markerText, delay = 0, seed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 10, stiffness: 170, mass: 0.6 } });
  const tilt = seed % 2 ? 3 : -3;
  return (
    <Float seed={`tag${seed}`} amp={5 * layout.u} rotate={1} speed={0.3}>
      <div
        style={{
          opacity: frame >= delay ? Math.min(1, p * 3) : 0,
          transform: `translateY(${(1 - p) * -160 * layout.u}px) rotate(${tilt + (1 - p) * tilt * -6}deg)`,
          transformOrigin: "left center",
          background: theme.accent,
          color: markerText,
          fontFamily: theme.fontBody,
          fontWeight: 800,
          fontSize: layout.text.small,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          padding: `${10 * layout.u}px ${22 * layout.u}px`,
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </Float>
  );
};

/** Огромное контурное слово-призрак, медленно едет фоном (бегущая строка). Низкий контраст, без мигания. */
const Ghost: React.FC<{ text: string; layout: Layout; color: string; top: number; size?: number; dir?: 1 | -1; seed?: number }> = ({ text, layout, color, top, size, dir = 1, seed = 0 }) => {
  const frame = useCurrentFrame();
  const fs = size ?? 420 * layout.u;
  const o = tween(frame, 2, 16);
  const x = -fs * (1.2 + (seed % 3) * 0.4) + frame * 2.2 * layout.u * dir;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top,
        whiteSpace: "nowrap",
        fontFamily: "Unbounded",
        fontWeight: 900,
        fontSize: fs,
        lineHeight: 1,
        letterSpacing: "-0.02em",
        color: "transparent",
        WebkitTextStroke: `${3 * layout.u}px ${color}`,
        opacity: 0.16 * o,
        transform: `translateX(${x}px)`,
        pointerEvents: "none",
      }}
    >
      {`${text} ${text} ${text} ${text}`}
    </div>
  );
};

/** Прямоугольные столбики эквалайзера под музыку сцены. dir — куда растут от основания. */
const Bars: React.FC<{
  music?: SceneMusic;
  start: number;
  n: number;
  length: number;
  span: number;
  color: string;
  dir: "up" | "down" | "left" | "right";
  delay?: number;
  reverse?: boolean;
}> = ({ music, start, n, length, span, color, dir, delay = 0, reverse = false }) => {
  const frame = useCurrentFrame();
  const horizontal = dir === "left" || dir === "right";
  const thick = (span / n) * 0.64;
  return (
    <Spectrum music={music} sceneStart={start} bands={n}>
      {(lv) => {
        const levels = reverse ? [...lv].reverse() : lv;
        return (
          <div
            style={{
              width: horizontal ? length : span,
              height: horizontal ? span : length,
              display: "flex",
              flexDirection: horizontal ? "column" : "row",
              justifyContent: "space-between",
              alignItems: dir === "up" ? "flex-end" : dir === "down" ? "flex-start" : dir === "right" ? "flex-start" : "flex-end",
            }}
          >
            {levels.map((v, i) => {
              const appear = tween(frame, delay + i * 1.2, 12);
              const l = Math.max(thick * 0.5, length * (0.12 + 0.88 * v) * appear);
              return <div key={i} style={{ width: horizontal ? l : thick, height: horizontal ? thick : l, background: color, opacity: appear > 0 ? 1 : 0 }} />;
            })}
          </div>
        );
      }}
    </Spectrum>
  );
};

/** Иконка: контур прорисовывается, затем в такт музыке «дышит» ≤ 4% и парит. */
const BeatIcon: React.FC<{ name: string; size: number; color: string; delay: number; music?: SceneMusic; start: number; seed?: number; recoil?: number }> = ({
  name,
  size,
  color,
  delay,
  music,
  start,
  seed = 0,
  recoil,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = tween(frame, delay, 16, EASE.inOut);
  const pop = spring({ frame: frame - delay - 10, fps, config: { damping: 11, stiffness: 160, mass: 0.6 } });
  // отдача: иконку «толкает» удар слова
  const kick = recoil === undefined ? 0 : interpolate(frame, [recoil, recoil + 3, recoil + 12], [0, 1, 0], clamp);
  return (
    <Float seed={`ic${seed}`} amp={8 * size * 0.004} rotate={2} speed={0.28}>
      <Pulse music={music} sceneStart={start}>
        {(e) => (
          <div style={{ transform: `scale(${(0.9 + 0.1 * pop) * (1 + 0.04 * e * pop) * (1 - 0.05 * kick)}) rotate(${kick * -4}deg)`, opacity: frame >= delay ? 1 : 0 }}>
            <Icon name={name} size={size} color={color} strokeWidth={2.6} draw={draw} />
          </div>
        )}
      </Pulse>
    </Float>
  );
};

/** Подзаголовок/подпись: слова из-под маски. */
const Plain: React.FC<{ text: string; theme: Theme; layout: Layout; delay: number; align?: "left" | "center" }> = ({ text, theme, layout, delay, align = "left" }) => (
  <MaskWords
    text={text}
    delay={delay}
    stagger={3}
    align={align}
    style={{ fontFamily: theme.fontBody, fontWeight: 700, fontSize: layout.text.body, color: theme.fg, lineHeight: 1.2, maxWidth: layout.content.width }}
  />
);

/* ───────────────────────────── TITLE ───────────────────────────── */

export const KineticTitle: React.FC<SceneProps<TitleScene>> = (props) => {
  const { scene, index } = props;
  const nWords = scene.title.split(/\s+/).length;
  // жанровые/короткие заголовки (≤ 3 слов, не первая сцена) — «большое слово» с эквалайзером
  if (index > 0 && nWords <= 3) return <BigTitle {...props} />;
  return <HookTitle {...props} />;
};

/** Крючок и длинные заголовки: строки из-под маски, последняя — удар с плашкой и тряской. */
const HookTitle: React.FC<SceneProps<TitleScene>> = ({ scene, theme, layout, index, music, start }) => {
  const frame = useCurrentFrame();
  const s = schemeOf(index);
  const lines = slamLines(scene.title);
  const keyIdx = lines.length - 1;
  const t0 = scene.kicker ? 8 : 3;
  const stagger = 6;
  const impact = t0 + keyIdx * stagger + 8;
  const longest = [...lines].sort((a, b) => b.length - a.length)[0].replace(/[^\p{L}\d ]/gu, "");
  return (
    <AbsoluteFill style={{ transform: shake(frame, impact, layout.u, 4) }}>
      <Ghost text={longest} layout={layout} color={s.fg} top={layout.height * 0.36} seed={index} />
      {scene.icon ? (
        <div style={{ position: "absolute", top: layout.safe.top + 10 * layout.u, right: layout.safe.right }}>
          <BeatIcon name={scene.icon} size={170 * layout.u} color={s.accent === s.bg ? s.fg : s.accent} delay={4} music={music} start={start} seed={index} recoil={impact} />
        </div>
      ) : null}
      <Frame layout={layout}>
        {scene.kicker ? <Tag text={scene.kicker} theme={theme} layout={layout} markerText={s.markerText} seed={index} /> : null}
        <SlamWords
          lines={lines}
          hl={[keyIdx]}
          keyIdx={keyIdx}
          theme={theme}
          layout={layout}
          markerText={s.markerText}
          delay={t0}
          stagger={stagger}
          mode="alt"
          burstColors={[theme.accent, theme.fg]}
        />
        <Bars music={music} start={start} n={14} length={90 * layout.u} span={layout.content.width * 0.5} color={theme.accent} dir="up" delay={impact} />
        {scene.subtitle ? <Plain text={scene.subtitle} theme={theme} layout={layout} delay={impact + 4} /> : null}
      </Frame>
    </AbsoluteFill>
  );
};

type Variant = "under" | "speaker" | "vertical" | "hang";

/** Жанровый заголовок: слово бьёт масштабом, фоном едет контур слова, эквалайзер под музыку жанра.
 *  Раскладка меняется от жанра к жанру (under / speaker / hang / vertical). */
const BigTitle: React.FC<SceneProps<TitleScene>> = ({ scene, theme, layout, index, music, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = schemeOf(index);
  const u = layout.u;
  const lines = slamLines(scene.title);
  const longestLen = Math.max(...lines.map((l) => l.length));
  const n = Number(scene.kicker?.match(/\d+/)?.[0] ?? index);
  const cycle: Variant[] = ["under", "speaker", "hang", "vertical"];
  let variant: Variant = cycle[(Math.max(1, n) - 1) % cycle.length];
  if (longestLen > 7 && lines.length === 1 && layout.vertical) variant = "vertical"; // длинное слово — вертикально, так крупнее
  else if (variant === "vertical") variant = "under";
  const iconColor = s.accent;
  const barColor = s.accent;

  const tTag = 2;
  const tWord = 7;
  const multi = lines.length > 1;
  const sl = useSlam(tWord, 1.6);
  const impact = multi ? tWord + (lines.length - 1) * 5 + 6 : sl.impact;
  const settle = tween(frame, impact, 10);

  // размеры слова
  const maxS = 300 * u;
  const wordW = variant === "vertical" ? layout.content.height * 0.92 : layout.content.width * 0.92;
  const sizes = lines.map((l) => fitWords([l], wordW, maxS));
  const align: "left" | "center" = variant === "speaker" ? "center" : "left";

  const word = (
    <Pulse music={music} sceneStart={start}>
      {(e) => {
        const beat = 1 + 0.035 * e * settle;
        if (multi) {
          // несколько слов: каждое из-под маски, последнее — удар
          return (
            <div style={{ display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : "center", gap: 8 * u, transform: `scale(${beat})`, transformOrigin: align === "left" ? "left center" : "center" }}>
              {lines.map((l, i) => {
                const d = tWord + i * 5;
                const last = i === lines.length - 1;
                const p = spring({ frame: frame - d, fps, config: { damping: 13, stiffness: 230, mass: 0.6 } });
                const st = slamAt(frame, fps, d - 2, 1.5);
                const style: React.CSSProperties = { fontFamily: theme.fontDisplay, fontWeight: 900, fontSize: sizes[i], lineHeight: 1, letterSpacing: "-0.02em", whiteSpace: "nowrap", color: theme.fg };
                return last ? (
                  <div key={i} style={{ ...style, opacity: st.opacity, transform: `scale(${st.scale}) rotate(${(1 - Math.min(1, st.s)) * -6}deg)`, transformOrigin: align === "left" ? "left center" : "center" }}>
                    {l}
                  </div>
                ) : (
                  <div key={i} style={{ ...style, overflow: "hidden", padding: `${sizes[i] * 0.06}px 0`, margin: `${-sizes[i] * 0.06}px 0` }}>
                    <div style={{ transform: `translateY(${(1 - p) * 110}%) rotate(${(1 - p) * 6}deg)`, transformOrigin: "left bottom", opacity: frame >= d ? 1 : 0 }}>{l}</div>
                  </div>
                );
              })}
            </div>
          );
        }
        return (
          <div
            style={{
              fontFamily: theme.fontDisplay,
              fontWeight: 900,
              fontSize: sizes[0],
              lineHeight: 1,
              letterSpacing: "-0.03em",
              whiteSpace: "nowrap",
              color: theme.fg,
              opacity: sl.opacity,
              transform: `scale(${sl.scale * beat}) rotate(${(1 - Math.min(1, sl.s)) * (index % 2 ? 7 : -7)}deg)`,
              transformOrigin: align === "left" ? "left center" : "center",
              position: "relative",
            }}
          >
            <Burst size={sizes[0] * 3.2} colors={[s.accent, s.fg]} delay={impact - 2} count={10} seed={index} thickness={10 * u} />
            {lines[0]}
          </div>
        );
      }}
    </Pulse>
  );

  const tag = scene.kicker ? <Tag text={scene.kicker} theme={theme} layout={layout} markerText={s.markerText} delay={tTag} seed={index} /> : null;
  const sub = scene.subtitle ? <Plain text={scene.subtitle} theme={theme} layout={layout} delay={impact + 6} align={align} /> : null;
  const icon = (size: number) => (scene.icon ? <BeatIcon name={scene.icon} size={size} color={iconColor} delay={3} music={music} start={start} seed={index} recoil={impact} /> : null);
  const ghostText = lines.join(" ").replace(/[^\p{L}\d& ]/gu, "");

  let content: React.ReactNode;
  if (variant === "under") {
    // слово слева, столбики прямо под словом, иконка справа сверху
    content = (
      <>
        <Ghost text={ghostText} layout={layout} color={s.fg} top={layout.height * 0.3} seed={index} />
        <div style={{ position: "absolute", top: layout.safe.top + 20 * u, right: layout.safe.right }}>{icon(200 * u)}</div>
        <Frame layout={layout}>
          {tag}
          {word}
          <Bars music={music} start={start} n={16} length={170 * u} span={layout.content.width} color={barColor} dir="up" delay={impact - 2} />
          {sub}
        </Frame>
      </>
    );
  } else if (variant === "speaker") {
    // по центру: иконка-«динамик», столбики расходятся от неё влево и вправо
    const span = 230 * u;
    const len = (layout.content.width - 240 * u) / 2 - 20 * u;
    content = (
      <>
        <Ghost text={ghostText} layout={layout} color={s.fg} top={layout.height * 0.52} seed={index} dir={-1} />
        <Frame layout={layout} align="center">
          {tag}
          <div style={{ display: "flex", alignItems: "center", gap: 20 * u }}>
            <Bars music={music} start={start} n={7} length={len} span={span} color={barColor} dir="left" delay={impact - 4} />
            <div style={{ width: 200 * u, display: "flex", justifyContent: "center" }}>{icon(200 * u)}</div>
            <Bars music={music} start={start} n={7} length={len} span={span} color={barColor} dir="right" delay={impact - 4} reverse />
          </div>
          {word}
          {sub}
        </Frame>
      </>
    );
  } else if (variant === "hang") {
    // столбики свисают сверху, иконка в центре, огромное слово внизу
    content = (
      <>
        <Ghost text={ghostText} layout={layout} color={s.fg} top={layout.height * 0.42} seed={index} />
        <Frame layout={layout} justify="flex-start">
          <Bars music={music} start={start} n={12} length={200 * u} span={layout.content.width} color={barColor} dir="down" delay={impact - 4} />
          {tag}
          <div style={{ alignSelf: "center" }}>{icon(260 * u)}</div>
          {word}
          {sub}
        </Frame>
      </>
    );
  } else {
    // вертикальное слово по левому краю, справа колонка: тег, иконка, столбики, подпись
    const col = sizes[0] * 1.05;
    const restW = layout.content.width - col - 50 * u;
    content = (
      <>
        <Ghost text={ghostText} layout={layout} color={s.fg} top={layout.height * 0.62} seed={index} size={300 * u} dir={-1} />
        <div style={{ position: "absolute", left: layout.safe.left, top: layout.safe.top, width: col, height: layout.content.height }}>
          <div
            style={{
              position: "absolute",
              width: layout.content.height,
              height: col,
              left: (col - layout.content.height) / 2,
              top: (layout.content.height - col) / 2,
              transform: "rotate(-90deg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
            }}
          >
            {word}
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: layout.safe.left + col + 50 * u,
            top: layout.safe.top,
            width: restW,
            height: layout.content.height,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
            gap: 44 * u,
          }}
        >
          {tag}
          {icon(240 * u)}
          <Bars music={music} start={start} n={10} length={220 * u} span={restW} color={barColor} dir="up" delay={impact - 2} />
          {scene.subtitle ? <MaskWords text={scene.subtitle} delay={impact + 6} stagger={3} align="left" style={{ fontFamily: theme.fontBody, fontWeight: 700, fontSize: layout.text.body, color: theme.fg, lineHeight: 1.2, maxWidth: restW }} /> : null}
        </div>
      </>
    );
  }
  return <AbsoluteFill style={{ transform: shake(frame, impact, u, 4) }}>{content}</AbsoluteFill>;
};

/* ───────────────────────────── STATEMENT ───────────────────────────── */

export const KineticStatement: React.FC<SceneProps<StatementScene>> = ({ scene, theme, layout, index }) => {
  const frame = useCurrentFrame();
  const s = schemeOf(index);
  const lines = slamLines(scene.text);
  const hl = hlIndexes(lines, scene.highlight ?? []);
  const keyIdx = hl.length ? hl[0] : lines.length - 1;
  const stagger = lines.length > 4 ? 5 : 6;
  const t0 = 3;
  const impact = t0 + keyIdx * stagger + 8;
  const n = lines.length;
  return (
    <AbsoluteFill style={{ transform: shake(frame, impact, layout.u, 4) }}>
      {scene.icon ? (
        <div style={{ position: "absolute", top: layout.safe.top, right: layout.safe.right }}>
          <BeatIcon name={scene.icon} size={130 * layout.u} color={s.accent} delay={impact} start={0} seed={index} recoil={impact} />
        </div>
      ) : null}
      <Frame layout={layout}>
        <SlamWords
          lines={lines}
          hl={hl}
          keyIdx={keyIdx}
          theme={theme}
          layout={layout}
          markerText={s.markerText}
          delay={t0}
          stagger={stagger}
          mode={index % 2 ? "drop" : "rise"}
          burstColors={[theme.accent, theme.fg]}
        />
        {scene.sub ? <Plain text={scene.sub} theme={theme} layout={layout} delay={8 + n * stagger} /> : null}
      </Frame>
    </AbsoluteFill>
  );
};

/* ───────────────────────────── COUNTER ───────────────────────────── */

/** Колонка-барабан: цифры прокручиваются вертикально; на скорости — вертикальный смаз (SVG blur по Y). */
const RollDigit: React.FC<{ digit: number; steps: number; delay: number; dur: number; size: number; color: string; id: string; width: number }> = ({
  digit,
  steps,
  delay,
  dur,
  size,
  color,
  id,
  width,
}) => {
  const frame = useCurrentFrame();
  const total = steps + digit;
  const posAt = (f: number) => tween(f, delay, dur, EASE.out) * total;
  const pos = posAt(frame);
  const v = Math.abs(pos - posAt(frame - 1)); // цифр за кадр
  const blur = Math.min(size * 0.09, v * size * 0.05);
  const h = size * 1.0;
  const k0 = Math.floor(pos);
  const fid = `kroll-${id}`;
  return (
    <span style={{ position: "relative", display: "inline-block", width, height: h, overflow: "hidden", verticalAlign: "bottom" }}>
      {blur > 0.4 ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <defs>
            <filter id={fid} x="-10%" y="-60%" width="120%" height="220%">
              <feGaussianBlur stdDeviation={`0 ${blur.toFixed(2)}`} />
            </filter>
          </defs>
        </svg>
      ) : null}
      <span style={{ position: "absolute", inset: 0, filter: blur > 0.4 ? `url(#${fid})` : undefined }}>
        {[k0 - 1, k0, k0 + 1, k0 + 2].map((k) => (
          <span key={k} style={{ position: "absolute", left: 0, width, textAlign: "center", top: (k - pos) * h, lineHeight: `${h}px`, color }}>
            {(((k % 10) + 10) % 10).toString()}
          </span>
        ))}
      </span>
    </span>
  );
};

export const KineticCounter: React.FC<SceneProps<CounterScene>> = ({ scene, theme, layout, index, durationInFrames }) => {
  const s = schemeOf(index);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const t0 = 8;
  const dur = Math.min(42, durationInFrames * 0.45);
  const str = formatNumber(scene.to, scene.decimals ?? 0);
  const chars = [...str];
  const digitIdx = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0);
  const nd = digitIdx.length;
  const size = fitNumber(scene, layout) * 0.86;
  const dw = size * 0.84;
  // колонки останавливаются слева направо; правые крутятся больше (как одометр)
  const endOf = (j: number) => t0 + dur * 0.62 + j * 3;
  const settled = t0 + dur * 0.62 + (nd - 1) * 3 + 2;
  const pop = spring({ frame: frame - settled, fps, config: { damping: 10, stiffness: 200, mass: 0.6 } });
  const punch = frame < settled ? 1 : interpolate(pop, [0, 0.5, 1], [1, 1.07, 1], clamp);
  const enter = tween(frame, t0 - 4, 10);
  const unitP = spring({ frame: frame - settled + 2, fps, config: { damping: 10, stiffness: 180, mass: 0.6 } });
  const unit: React.CSSProperties = { fontSize: size * 0.5, color: theme.accent, fontWeight: 900, display: "inline-block" };
  return (
    <AbsoluteFill style={{ transform: shake(frame, settled + 1, u, 3) }}>
      {scene.icon ? (
        <div style={{ position: "absolute", top: layout.safe.top + 10 * u, right: layout.safe.right }}>
          <BeatIcon name={scene.icon} size={150 * u} color={s.accent} delay={4} start={0} seed={index} recoil={settled} />
        </div>
      ) : null}
      <Frame layout={layout}>
        {scene.label ? <Tag text={scene.label} theme={theme} layout={layout} markerText={s.markerText} seed={index} /> : null}
        <div style={{ position: "relative", transform: `scale(${punch})`, transformOrigin: "left center" }}>
          <Burst size={size * 3.4} colors={[s.accent, s.fg]} delay={settled} count={12} seed={index + 5} thickness={10 * u} style={{ left: "45%" }} />
          <div
            style={{
              fontFamily: theme.fontDisplay,
              fontWeight: 900,
              fontSize: size,
              color: theme.fg,
              lineHeight: 1,
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "flex-end",
              letterSpacing: "-0.03em",
              opacity: enter,
              transform: `translateY(${(1 - enter) * 40 * u}px)`,
            }}
          >
            {scene.prefix ? <span style={{ ...unit, marginRight: size * 0.08 }}>{scene.prefix}</span> : null}
            {chars.map((c, i) => {
              const j = digitIdx.indexOf(i);
              if (j < 0) return <span key={i} style={{ display: "inline-block", width: size * 0.28 }} />;
              const spins = 1 + (nd - 1 - j); // правее — больше оборотов
              return <RollDigit key={i} id={`${index}-${j}`} digit={Number(c)} steps={spins * 10} delay={t0 + j * 1.5} dur={endOf(j) - t0 - j * 1.5} size={size} color={theme.fg} width={dw} />;
            })}
            {scene.suffix ? (
              <span style={{ ...unit, marginLeft: size * 0.06, marginBottom: size * 0.04, opacity: frame >= settled - 2 ? 1 : 0, transform: `scale(${unitP}) rotate(${(1 - unitP) * 30}deg)` }}>{scene.suffix}</span>
            ) : null}
          </div>
        </div>
        <DrawLine width={layout.content.width * 0.6} thickness={18 * u} color={theme.accent} delay={settled - 4} dur={12} align="left" style={{ marginTop: -10 * u }} />
        {scene.sub ? <Plain text={scene.sub} theme={theme} layout={layout} delay={settled + 2} /> : null}
      </Frame>
    </AbsoluteFill>
  );
};

/* ───────────────────────────── LIST ───────────────────────────── */

type ListMove = "sides" | "drop" | "scale" | "rise";
const LIST_MOVES: ListMove[] = ["sides", "drop", "scale", "rise"];

export const KineticList: React.FC<SceneProps<ListScene>> = ({ scene, theme, layout, index, durationInFrames }) => {
  const s = schemeOf(index);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const move = LIST_MOVES[index % LIST_MOVES.length];
  const n = scene.items.length;
  const t0 = scene.title ? 9 : 4;
  // строки распределены по ~50% сцены — в темп речи
  const step = Math.max(8, Math.min(24, (durationInFrames * 0.5) / Math.max(1, n)));
  const gap = 30 * u;
  const longest = Math.max(...scene.items.flatMap((it) => it.split(/\s+/)).map((w) => w.length), 1);
  // размер: номер + самое длинное слово влезают в ширину (Unbounded 800 ≈ 0.97 em на букву с Ш/Щ/Ы/М)
  const size = Math.min(layout.text.title * 1.15, (layout.content.width - gap - 20 * u) / (longest * 0.97 + 1.35));
  const numSize = size * 0.75;
  const numW = numSize * 1.8;
  const textW = layout.content.width - numW - gap;
  return (
    <Frame layout={layout} justify="center">
      {scene.title ? <Tag text={scene.title} theme={theme} layout={layout} markerText={s.markerText} seed={index} /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 34 * u, width: layout.content.width }}>
        {scene.items.map((item, i) => {
          const d = t0 + i * step;
          const sp = spring({ frame: frame - d, fps, config: { damping: 13, stiffness: 200, mass: 0.6 } });
          const tb = tween(frame, d, 12, EASE.back);
          const dir = i % 2 ? 1 : -1;
          let tr = "";
          let mask = false;
          let op = frame >= d ? 1 : 0;
          if (move === "sides") tr = `translateX(${(1 - tb) * dir * layout.width}px) skewX(${(1 - tween(frame, d, 14)) * dir * 14}deg)`;
          else if (move === "drop") {
            mask = true;
            tr = `translateY(${(1 - sp) * -120}%) rotate(${(1 - sp) * dir * 4}deg)`;
          } else if (move === "scale") {
            tr = `scale(${1 + (1 - sp) * 0.6}) rotate(${(1 - sp) * dir * 4}deg)`;
            op = interpolate(frame, [d, d + 4], [0, 1], clamp);
          } else {
            mask = true;
            tr = `translateY(${(1 - sp) * 120}%) skewY(${(1 - sp) * 6}deg)`;
          }
          // маркер едет за активной строкой: заезжает после приземления, уходит, когда влетает следующая
          const m = tween(frame, d + 5, 10, EASE.inOut);
          const out = i < n - 1 ? tween(frame, t0 + (i + 1) * step + 2, 10, EASE.inOut) : 0;
          const num = String(i + 1).padStart(2, "0");
          return (
            <div key={i} style={{ overflow: mask ? "hidden" : "visible", padding: mask ? `${12 * u}px 0` : 0, margin: mask ? `${-12 * u}px 0` : 0 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap, opacity: op, transform: tr, transformOrigin: "left center" }}>
                <div style={{ width: numW, display: "flex", fontFamily: theme.fontDisplay, fontWeight: 900, fontSize: numSize, color: theme.accent, letterSpacing: "-0.03em", paddingTop: size * 0.2 }}>
                  {[...num].map((c, j) => (
                    <RollDigit key={j} id={`l${index}-${i}-${j}`} digit={Number(c)} steps={j === 1 ? 10 : 0} delay={d + 1} dur={16} size={numSize} color={theme.accent} width={numSize * 0.86} />
                  ))}
                </div>
                <MarkerBox
                  fg={theme.fg}
                  accent={theme.accent}
                  markerText={s.markerText}
                  m={m}
                  out={out}
                  pad={`${size * 0.08}px ${size * 0.14}px ${size * 0.1}px`}
                  style={{
                    marginLeft: -size * 0.14,
                    maxWidth: textW + size * 0.28,
                    fontFamily: theme.fontDisplay,
                    fontWeight: 800,
                    fontSize: size,
                    lineHeight: 1.05,
                    letterSpacing: "-0.02em",
                    textTransform: "uppercase",
                  }}
                >
                  {item}
                </MarkerBox>
              </div>
            </div>
          );
        })}
      </div>
    </Frame>
  );
};

/* ───────────────────────────── CTA ───────────────────────────── */

export const KineticCta: React.FC<SceneProps<CtaScene>> = ({ scene, theme, layout, index, durationInFrames }) => {
  const s = schemeOf(index);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const lines = slamLines(scene.text);
  const keyIdx = lines.length - 1;
  const stagger = 6;
  const t0 = 3;
  const impact = t0 + keyIdx * stagger + 8;
  const tSub = impact + 6;
  const subP = tween(frame, tSub, 12);
  // стрелка: влетает с отскоком, потом «подпрыгивает» вправо раз в 2 с
  const arrowIn = spring({ frame: frame - tSub - 6, fps, config: { damping: 8, stiffness: 180, mass: 0.6 } });
  const cyc = (frame - tSub - 30) % 60;
  const hop = frame > tSub + 30 && cyc < 16 ? Math.sin((cyc / 16) * Math.PI) * (1 - cyc / 32) * 22 * u : 0;
  void durationInFrames;
  return (
    <AbsoluteFill style={{ transform: shake(frame, impact, u, 4) }}>
      <Ghost text={lines.join(" ").replace(/[^\p{L}\d ]/gu, "")} layout={layout} color={s.fg} top={layout.height * 0.5} seed={index} dir={-1} />
      {scene.icon ? (
        <div style={{ position: "absolute", top: layout.safe.top, right: layout.safe.right }}>
          <BeatIcon name={scene.icon} size={150 * u} color={s.fg} delay={impact - 2} start={0} seed={index} recoil={impact} />
        </div>
      ) : null}
      <Frame layout={layout}>
        <SlamWords
          lines={lines}
          hl={[keyIdx]}
          keyIdx={keyIdx}
          theme={theme}
          layout={layout}
          markerText={s.markerText}
          delay={t0}
          stagger={stagger}
          mode="alt"
          burstColors={[s.markerText, s.fg, theme.accent]}
        />
        {scene.sub ? (
          <div style={{ display: "flex", alignItems: "center", gap: 36 * u, maxWidth: layout.content.width }}>
            <div style={{ position: "relative", flexShrink: 0, opacity: frame >= tSub + 6 ? 1 : 0, transform: `translateX(${(1 - arrowIn) * -120 * u + hop}px)` }}>
              <Burst size={300 * u} colors={[s.markerText, s.fg]} delay={tSub + 10} count={10} seed={index + 9} thickness={8 * u} />
              <div style={{ background: theme.accent, padding: 14 * u, display: "flex" }}>
                <Icon name="arrow-right" size={layout.text.body * 1.2} color={s.markerText} strokeWidth={3} />
              </div>
            </div>
            <div style={{ opacity: subP, transform: `translateY(${(1 - subP) * 30 * u}px)`, fontFamily: theme.fontBody, fontWeight: 800, fontSize: layout.text.body * 0.9, color: theme.fg, textTransform: "uppercase", lineHeight: 1.15 }}>
              {scene.sub}
            </div>
          </div>
        ) : null}
      </Frame>
    </AbsoluteFill>
  );
};
