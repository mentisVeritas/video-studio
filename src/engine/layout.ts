import { useVideoConfig } from "remotion";
import type { Format } from "./types";

export const FORMATS: Record<Format, { width: number; height: number }> = {
  "9:16": { width: 1080, height: 1920 },
  "16:9": { width: 1920, height: 1080 },
  "1:1": { width: 1080, height: 1080 },
};

export interface Layout {
  width: number;
  height: number;
  format: Format;
  vertical: boolean;
  /** Масштаб: 1 = короткая сторона 1080px. Все размеры задаются в u. */
  u: number;
  /** Безопасные поля (интерфейс Reels/Shorts, субтитры). */
  safe: { top: number; bottom: number; left: number; right: number };
  /** Размеры шрифтов, гарантированно читаемые на телефоне. */
  text: { hero: number; title: number; body: number; small: number; number: number };
  /** Рабочая область внутри safe-полей. */
  content: { width: number; height: number };
}

export const formatOf = (width: number, height: number): Format =>
  width === height ? "1:1" : width > height ? "16:9" : "9:16";

export const makeLayout = (width: number, height: number): Layout => {
  const format = formatOf(width, height);
  const u = Math.min(width, height) / 1080;
  const safe =
    format === "9:16"
      ? { top: 220 * u, bottom: 420 * u, left: 80 * u, right: 80 * u }
      : format === "16:9"
        ? { top: 90 * u, bottom: 150 * u, left: 140 * u, right: 140 * u }
        : { top: 90 * u, bottom: 170 * u, left: 90 * u, right: 90 * u };
  // Минимум для телефона: small ≥ 44px при ширине 1080 (9:16).
  const k = format === "16:9" ? 0.9 : 1;
  const text = {
    hero: 128 * u * k,
    title: 92 * u * k,
    body: 60 * u * k,
    small: 44 * u * k,
    number: 220 * u * k,
  };
  return {
    width,
    height,
    format,
    vertical: format === "9:16",
    u,
    safe,
    text,
    content: { width: width - safe.left - safe.right, height: height - safe.top - safe.bottom },
  };
};

export const useLayout = (): Layout => {
  const { width, height } = useVideoConfig();
  return makeLayout(width, height);
};
