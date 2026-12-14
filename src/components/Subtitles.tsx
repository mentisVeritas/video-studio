import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { CaptionWord } from "../engine/types";
import type { Layout } from "../engine/layout";
import type { Theme } from "../engine/style";
import { glowText, withAlpha } from "./glow";

export interface SubtitlesProps {
  words: CaptionWord[];
  theme: Theme;
  layout: Layout;
  position?: "bottom" | "center";
  /** Подложка под текстом. */
  box?: boolean;
  /** Цвет активного слова (по умолчанию theme.accent). */
  active?: string;
  maxWords?: number;
  maxChars?: number;
}

interface Chunk {
  words: CaptionWord[];
  start: number;
  end: number;
}

/** Делим слова на короткие фразы (≤ maxWords, ≤ maxChars), по паузам и пунктуации. */
export const chunkWords = (words: CaptionWord[], maxWords = 3, maxChars = 22): Chunk[] => {
  const chunks: Chunk[] = [];
  let cur: CaptionWord[] = [];
  const flush = () => {
    if (cur.length) chunks.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const chars = cur.reduce((a, x) => a + x.text.length + 1, 0) + w.text.length;
    if (cur.length && (cur.length >= maxWords || chars > maxChars || (prev && w.start - prev.end > 0.45))) flush();
    cur.push(w);
    if (/[.!?…:;]$/.test(w.text)) flush();
  });
  flush();
  // держим фразу на экране до начала следующей (если пауза < 0.8 c)
  for (let i = 0; i < chunks.length; i++) {
    const next = chunks[i + 1];
    chunks[i].end = next ? Math.min(next.start, chunks[i].end + 0.8) : chunks[i].end + 0.5;
  }
  return chunks;
};

/** Субтитры по словам: текущая фраза, активное слово подсвечено акцентом. */
export const Subtitles: React.FC<SubtitlesProps> = ({ words, theme, layout, position = "bottom", box = true, active, maxWords = 3, maxChars = 22 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const chunks = useMemo(() => chunkWords(words, maxWords, maxChars), [words, maxWords, maxChars]);
  const chunk = chunks.find((c) => t >= c.start - 0.05 && t < c.end);
  if (!chunk) return null;

  // широкие шрифты (Unbounded) не должны упираться в края: ужимаем строку по ширине
  const chars = chunk.words.reduce((n, w) => n + w.text.length + 1, 0);
  const avail = layout.width - layout.safe.left - layout.safe.right;
  const size = Math.min(layout.text.body * 1.05, avail / (chars * 0.7 + 0.8));
  const activeColor = active ?? theme.accent;
  const appear = interpolate(t, [chunk.start - 0.05, chunk.start + 0.12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const top =
    position === "center"
      ? layout.height / 2 - size
      : layout.height - layout.safe.bottom + (layout.vertical ? 70 : 20) * layout.u;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: layout.safe.left,
          right: layout.safe.right,
          top,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: theme.fontBody,
            fontWeight: 800,
            fontSize: size,
            lineHeight: 1.2,
            textAlign: "center",
            padding: box ? `${size * 0.18}px ${size * 0.4}px` : 0,
            borderRadius: size * 0.3,
            background: box ? withAlpha(theme.surface.startsWith("#") ? theme.surface : "#000000", 0.82) : "transparent",
            color: box ? "#ffffff" : theme.fg,
            opacity: appear,
            transform: `translateY(${(1 - appear) * 12}px)`,
            textShadow: box ? undefined : `0 ${4 * layout.u}px ${16 * layout.u}px rgba(0,0,0,0.6)`,
          }}
        >
          {chunk.words.map((w, i) => {
            const on = t >= w.start - 0.03 && t < (chunk.words[i + 1]?.start ?? chunk.end);
            return (
              <span
                key={i}
                style={{
                  color: on ? activeColor : box ? "#ffffff" : theme.fg,
                  textShadow: on && theme.glow ? glowText(activeColor, theme.glow * 0.6) : undefined,
                  marginRight: i < chunk.words.length - 1 ? size * 0.25 : 0,
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
