import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { progress, rand } from "../engine/anim";
import { glowFilter } from "./glow";

export type Pose = "stand" | "wave" | "celebrate" | "walk" | "think";

export interface PersonProps {
  /** Высота фигуры в px. */
  size: number;
  color: string;
  pose?: Pose;
  /** Свечение (glow-стиль). */
  glow?: number;
  /** solid — заливка; outline — контур. */
  variant?: "solid" | "outline";
  /** Кадр появления (относительно сцены). */
  delay?: number;
  /** Фаза покачивания, чтобы толпа не двигалась синхронно. */
  seed?: number;
  /** Предмет в руке: монета/иконка рядом. */
  style?: React.CSSProperties;
}

/** Безликий человечек-пиктограмма. Движение плавное, без резких вспышек. */
export const Person: React.FC<PersonProps> = ({ size, color, pose = "stand", glow = 0, variant = "solid", delay = 0, seed = 0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const appear = progress(frame, delay, 14);
  const t = (frame - delay) / fps + rand(seed) * 6;
  const bob = Math.sin(t * Math.PI * 0.9) * 1.6;

  // углы рук (градусы, 0 = вниз), ног
  let lArm = 8,
    rArm = -8,
    lLeg = 0,
    rLeg = 0;
  if (pose === "wave") {
    lArm = 8;
    rArm = -150 + Math.sin(t * Math.PI * 1.6) * 18;
  } else if (pose === "celebrate") {
    lArm = 150 + Math.sin(t * Math.PI * 1.2) * 8;
    rArm = -150 - Math.sin(t * Math.PI * 1.2) * 8;
  } else if (pose === "walk") {
    const s = Math.sin(t * Math.PI * 2.2);
    lArm = s * 22;
    rArm = -s * 22;
    lLeg = -s * 20;
    rLeg = s * 20;
  } else if (pose === "think") {
    lArm = 8;
    rArm = -125;
  }

  const sw = 22; // толщина конечностей в единицах viewBox
  const stroke = variant === "outline" ? color : "none";
  const fill = variant === "outline" ? "none" : color;
  const limb = (x: number, y: number, len: number, angle: number, key: string) => (
    <g key={key} transform={`rotate(${angle} ${x} ${y})`}>
      <line x1={x} y1={y} x2={x} y2={y + len} stroke={color} strokeWidth={variant === "outline" ? 6 : sw} strokeLinecap="round" />
    </g>
  );

  return (
    <svg
      width={size * 0.5}
      height={size}
      viewBox="0 0 100 200"
      style={{
        overflow: "visible",
        opacity: appear,
        transform: `translateY(${(1 - appear) * size * 0.15}px)`,
        filter: glowFilter(color, glow),
        ...style,
      }}
    >
      <g transform={`translate(0 ${bob})`}>
        {/* ноги */}
        {limb(40, 128, 58, lLeg, "ll")}
        {limb(60, 128, 58, rLeg, "rl")}
        {/* руки */}
        {limb(26, 66, 50, lArm, "la")}
        {limb(74, 66, 50, rArm, "ra")}
        {/* туловище */}
        <rect x={24} y={54} width={52} height={84} rx={24} fill={fill} stroke={stroke} strokeWidth={6} />
        {/* голова */}
        <circle cx={50} cy={28} r={21} fill={fill} stroke={stroke} strokeWidth={6} />
      </g>
    </svg>
  );
};

export interface CrowdProps {
  count: number;
  highlight?: number;
  color: string;
  highlightColor: string;
  /** Доступная область. */
  width: number;
  height: number;
  glow?: number;
  variant?: "solid" | "outline";
  delay?: number;
  /** Кадров между появлением человечков. */
  stagger?: number;
  /** Кадр, когда выделенные загораются. */
  highlightAt?: number;
  pose?: Pose;
}

/** Сетка человечков; первые highlight штук окрашиваются в акцент. */
export const Crowd: React.FC<CrowdProps> = ({
  count,
  highlight = 0,
  color,
  highlightColor,
  width,
  height,
  glow = 0,
  variant,
  delay = 0,
  stagger = 2,
  highlightAt = 24,
  pose = "stand",
}) => {
  const frame = useCurrentFrame();
  const n = Math.max(1, Math.min(count, 100));
  // подбираем число колонок под соотношение сторон (фигура 1:2)
  let cols = 1;
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c);
    const s = Math.min(width / c, (height / rows) * 0.5);
    const best = Math.min(width / cols, (height / Math.ceil(n / cols)) * 0.5);
    if (s > best) cols = c;
  }
  const rows = Math.ceil(n / cols);
  const cell = Math.min(width / cols, (height / rows) * 0.5);
  const personH = cell * 2 * 0.86;
  const hlP = progress(frame, delay + highlightAt, 12);

  return (
    <div style={{ width, height, display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center" }}>
      {Array.from({ length: n }).map((_, i) => {
        const isHl = i < highlight;
        const c = isHl && hlP > 0.5 ? highlightColor : color;
        return (
          <div key={i} style={{ width: cell, height: cell * 2, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <Person
              size={personH}
              color={c}
              glow={isHl ? glow * (1 + hlP * 0.6) : glow * 0.6}
              variant={variant}
              delay={delay + i * stagger}
              seed={i + 1}
              pose={isHl && hlP > 0.5 && pose === "stand" ? "celebrate" : pose}
            />
          </div>
        );
      })}
    </div>
  );
};
