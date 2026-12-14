/** Мягкое свечение текста. glow — радиус в px (0 = нет). */
export const glowText = (color: string, glow: number) =>
  glow > 0 ? `0 0 ${glow * 0.5}px ${withAlpha(color, 0.45)}, 0 0 ${glow * 1.4}px ${withAlpha(color, 0.25)}` : undefined;

/** Свечение для SVG/блоков через filter: drop-shadow. */
export const glowFilter = (color: string, glow: number) =>
  glow > 0 ? `drop-shadow(0 0 ${glow * 0.3}px ${color}) drop-shadow(0 0 ${glow}px ${withAlpha(color, 0.7)})` : undefined;

/** #rrggbb + альфа → rgba(). Для прочих форматов возвращает цвет как есть. */
export const withAlpha = (color: string, a: number) => {
  const m = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};
