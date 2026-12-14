import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { formatNumber } from "../engine/anim";
import { glowText } from "./glow";

export interface CounterProps {
  from?: number;
  to: number;
  /** Кадр начала счёта (относительно сцены). */
  delay?: number;
  /** Длительность счёта в кадрах. */
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  size: number;
  color: string;
  font: string;
  weight?: number;
  glow?: number;
  /** Цвет префикса/суффикса. */
  unitColor?: string;
  style?: React.CSSProperties;
}

/** Анимированный счётчик с форматированием ru-RU (300 000) и моноширинными цифрами. */
export const Counter: React.FC<CounterProps> = ({
  from = 0,
  to,
  delay = 0,
  duration = 40,
  prefix = "",
  suffix = "",
  decimals = 0,
  size,
  color,
  font,
  weight = 800,
  glow = 0,
  unitColor,
  style,
}) => {
  const frame = useCurrentFrame();
  const value = interpolate(frame, [delay, delay + duration], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const unitStyle: React.CSSProperties = { fontSize: size * 0.5, color: unitColor ?? color, fontWeight: weight };
  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        fontWeight: weight,
        color,
        fontVariantNumeric: "tabular-nums",
        lineHeight: 1,
        whiteSpace: "nowrap",
        display: "flex",
        alignItems: "baseline",
        justifyContent: "center",
        gap: size * 0.08,
        textShadow: glowText(color, glow),
        ...style,
      }}
    >
      {prefix ? <span style={unitStyle}>{prefix}</span> : null}
      <span>{formatNumber(value, decimals)}</span>
      {suffix ? <span style={unitStyle}>{suffix}</span> : null}
    </div>
  );
};
