import React from "react";
import { icons, type LucideIcon } from "lucide-react";

/** Иконки lucide (ISC). Имя в kebab-case: "piggy-bank", "plane", "trending-up".
 *  Полный список: https://lucide.dev/icons */
const toPascal = (name: string) =>
  name
    .trim()
    .split(/[-_\s]+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");

const ALIASES: Record<string, string> = {
  money: "banknote",
  savings: "piggy-bank",
  home: "house",
  dream: "sparkles",
  goal: "target",
  growth: "trending-up",
  time: "clock",
  card: "credit-card",
  bank: "landmark",
  idea: "lightbulb",
  check: "circle-check",
  travel: "plane",
};

export const resolveIcon = (name?: string): LucideIcon => {
  if (!name) return icons.Circle;
  const key = toPascal(ALIASES[name] ?? name);
  return (icons as Record<string, LucideIcon>)[key] ?? icons.Sparkles;
};

export interface IconProps {
  name?: string;
  size: number;
  color: string;
  strokeWidth?: number;
  /** line — контур; badge — в круглой подложке; filled — залитая подложка с белой иконкой. */
  variant?: "line" | "badge" | "filled";
  bg?: string;
  /** Свечение в px (glow-стиль). */
  glow?: number;
  /** Прорисовка контура 0..1 (draw-on). Без значения — иконка целиком. */
  draw?: number;
  style?: React.CSSProperties;
}

export const Icon: React.FC<IconProps> = ({ name, size, color, strokeWidth = 2, variant = "line", bg, glow = 0, draw, style }) => {
  const Cmp = resolveIcon(name);
  // контуры lucide короче 100 единиц: штрих «длина×draw, пробел 100» рисует их от начала
  const dash: React.CSSProperties | undefined = draw === undefined || draw >= 1 ? undefined : { strokeDasharray: `${Math.max(0, draw) * 100} 100` };
  const filter = glow > 0 ? `drop-shadow(0 0 ${glow * 0.4}px ${color}) drop-shadow(0 0 ${glow}px ${color})` : undefined;
  if (variant === "line") {
    return <Cmp size={size} color={color} strokeWidth={strokeWidth} style={{ filter, ...dash, ...style }} />;
  }
  const pad = size * 0.55;
  return (
    <div
      style={{
        width: size + pad * 2,
        height: size + pad * 2,
        borderRadius: "50%",
        background: variant === "filled" ? (bg ?? color) : (bg ?? "transparent"),
        border: variant === "badge" && !bg ? `${Math.max(2, size * 0.06)}px solid ${color}` : undefined,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        filter,
        flexShrink: 0,
        ...style,
      }}
    >
      <Cmp size={size} color={variant === "filled" ? "#fff" : color} strokeWidth={strokeWidth} style={dash} />
    </div>
  );
};
