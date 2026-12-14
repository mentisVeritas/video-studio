import React from "react";
import { useCurrentFrame } from "remotion";
import { progress } from "../engine/anim";
import { EASE } from "./Motion";
import { interpolate } from "remotion";
import { glowText } from "./glow";

export interface CaptionProps {
  text: string;
  size: number;
  color: string;
  font: string;
  weight?: number;
  /** Слова, выделяемые акцентом (сравнение без регистра и пунктуации). */
  highlight?: string[];
  accent?: string;
  /** Подсветка акцентных слов: цвет текста или плашка. */
  highlightMode?: "color" | "marker" | "underline";
  /** fade — весь текст; up — снизу вверх; words — по словам; pop — по словам с перелётом;
   *  mask — слова выезжают из-под маски; blur — проявление из размытия. */
  animation?: "fade" | "up" | "words" | "pop" | "mask" | "blur" | "none";
  delay?: number;
  /** Кадров между словами (для words/pop). */
  stagger?: number;
  align?: "left" | "center" | "right";
  maxWidth?: number;
  lineHeight?: number;
  uppercase?: boolean;
  letterSpacing?: string;
  glow?: number;
  /** Цвет текста на маркере. */
  markerText?: string;
  style?: React.CSSProperties;
}

/** «слово —» не разрываем: тире и короткие знаки приклеиваем к предыдущему слову. */
export const joinDashes = (words: string[]) =>
  words.reduce<string[]>((acc, w) => {
    if (acc.length && /^[—–-]$/.test(w)) acc[acc.length - 1] += "\u00A0" + w;
    else acc.push(w);
    return acc;
  }, []);

const norm = (w: string) => w.toLowerCase().replace(/[.,!?:;«»"'()—–-]/g, "");

/** Анимированная подпись. Текст переносится по словам; ключевые слова выделяются. */
export const Caption: React.FC<CaptionProps> = ({
  text,
  size,
  color,
  font,
  weight = 700,
  highlight = [],
  accent,
  highlightMode = "color",
  animation = "up",
  delay = 0,
  stagger = 3,
  align = "center",
  maxWidth,
  lineHeight = 1.15,
  uppercase,
  letterSpacing,
  glow = 0,
  markerText,
  style,
}) => {
  const frame = useCurrentFrame();
  const hl = new Set(highlight.flatMap((h) => h.split(/\s+/)).map(norm));
  const words = joinDashes(text.split(/\s+/).filter(Boolean));
  const whole = progress(frame, delay, 14);

  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        fontWeight: weight,
        color,
        lineHeight,
        textAlign: align,
        maxWidth,
        textTransform: uppercase ? "uppercase" : undefined,
        letterSpacing,
        textShadow: glowText(color, glow),
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
        columnGap: size * 0.28,
        rowGap: size * (lineHeight - 1) + (highlightMode === "marker" ? size * 0.12 : 0),
        opacity: animation === "fade" || animation === "up" ? whole : 1,
        transform: animation === "up" ? `translateY(${(1 - whole) * size * 0.6}px)` : undefined,
        ...style,
      }}
    >
      {words.map((w, i) => {
        const isHl = hl.has(norm(w));
        const perWord = animation === "words" || animation === "pop" || animation === "mask" || animation === "blur";
        const wd = delay + i * stagger;
        const p = perWord ? progress(frame, wd, animation === "pop" ? 16 : 12, animation === "pop" ? EASE.back : EASE.out) : 1;
        const scale = animation === "pop" ? 0.55 + 0.45 * p : animation === "blur" ? 1.15 - 0.15 * p : 1;
        const ty = animation === "words" ? (1 - p) * size * 0.45 : animation === "mask" ? (1 - p) * size * 1.25 : 0;
        const hlColor = accent ?? color;
        const base: React.CSSProperties = {
          display: "inline-block",
          opacity: animation === "mask" ? 1 : Math.min(1, Math.max(0, p)),
          transform: `translateY(${ty}px) scale(${scale})${animation === "mask" ? ` rotate(${(1 - p) * 5}deg)` : ""}`,
          transformOrigin: "left bottom",
          filter: animation === "blur" && p < 1 ? `blur(${(1 - p) * size * 0.15}px)` : undefined,
          whiteSpace: "nowrap",
        };
        // маска: обёртка с overflow hidden, слово выезжает снизу
        const wrap = (el: React.ReactElement) =>
          animation === "mask" ? (
            <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: `${size * 0.06}px ${size * 0.04}px ${size * 0.1}px`, margin: `${-size * 0.06}px ${-size * 0.04}px ${-size * 0.1}px` }}>
              {el}
            </span>
          ) : (
            el
          );
        // маркер/подчёркивание прорисовываются слева направо после появления слова
        const sweep = interpolate(frame, [wd + 6, wd + 18], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut });
        if (!isHl) return wrap(<span key={i} style={base}>{w}</span>);
        if (highlightMode === "marker") {
          return wrap(
            <span
              key={i}
              style={{
                ...base,
                backgroundImage: `linear-gradient(${hlColor}, ${hlColor})`,
                backgroundRepeat: "no-repeat",
                backgroundSize: `${sweep}% 100%`,
                color: sweep > 45 ? (markerText ?? "#000") : base.color,
                padding: `0 ${size * 0.16}px`,
                borderRadius: size * 0.08,
                textShadow: sweep > 45 ? "none" : undefined,
              }}
            >
              {w}
            </span>,
          );
        }
        if (highlightMode === "underline") {
          return wrap(
            <span
              key={i}
              style={{
                ...base,
                color: hlColor,
                backgroundImage: `linear-gradient(${hlColor}66, ${hlColor}66)`,
                backgroundRepeat: "no-repeat",
                backgroundSize: `${sweep}% ${size * 0.16}px`,
                backgroundPosition: "left 88%",
              }}
            >
              {w}
            </span>,
          );
        }
        return wrap(
          <span key={i} style={{ ...base, color: hlColor, textShadow: glowText(hlColor, glow) }}>
            {w}
          </span>,
        );
      })}
    </div>
  );
};
