import React from "react";
import { useCurrentFrame } from "remotion";
import { progress } from "../engine/anim";
import type { ChartDatum } from "../engine/types";
import { glowFilter } from "./glow";

export interface ChartProps {
  kind: "bar" | "line" | "donut";
  data: ChartDatum[];
  width: number;
  height: number;
  color: string;
  /** Цвета по категориям (donut, bar с palette). */
  palette?: string[];
  accent?: string;
  labelColor: string;
  font: string;
  labelSize: number;
  unit?: string;
  highlightIndex?: number;
  delay?: number;
  /** Длительность построения в кадрах. */
  duration?: number;
  glow?: number;
  /** Цвет сетки/осей (null — без сетки). */
  grid?: string | null;
  showValues?: boolean;
  /** bar: раскрашивать столбики палитрой. */
  colorful?: boolean;
  radius?: number;
}

const fmt = (v: number) => (Math.abs(v) >= 1000 ? v.toLocaleString("ru-RU") : String(Math.round(v * 10) / 10));

/** Анимированный график: столбики растут, линия рисуется, кольцо заполняется. */
export const Chart: React.FC<ChartProps> = (p) => {
  const frame = useCurrentFrame();
  const { kind, data, width, height, delay = 0, duration = 36 } = p;
  if (kind === "donut") return <Donut {...p} />;

  const max = Math.max(...data.map((d) => d.value), 1);
  const labelH = p.labelSize * 1.6;
  const valueH = p.showValues === false ? 0 : p.labelSize * 1.5;
  const plotH = height - labelH - valueH;
  const n = data.length;
  const slot = width / n;
  const showEvery = n > 8 ? Math.ceil(n / 6) : 1;

  if (kind === "bar") {
    const barW = slot * (n > 8 ? 0.62 : 0.56);
    return (
      <svg width={width} height={height} style={{ overflow: "visible" }}>
        {p.grid ? <line x1={0} x2={width} y1={valueH + plotH} y2={valueH + plotH} stroke={p.grid} strokeWidth={2} /> : null}
        {data.map((d, i) => {
          const t = progress(frame, delay + (i * duration) / (n * 1.6), duration * 0.6);
          const h = (d.value / max) * plotH * t;
          const x = i * slot + (slot - barW) / 2;
          const isHl = p.highlightIndex === i;
          const fill = isHl
            ? (p.accent ?? p.color)
            : p.colorful && p.palette
              ? p.palette[i % p.palette.length]
              : p.color;
          const r = Math.min(p.radius ?? barW * 0.18, barW / 2, h / 2);
          return (
            <g key={i} style={{ filter: glowFilter(fill, isHl ? (p.glow ?? 0) * 1.4 : (p.glow ?? 0)) }}>
              <path d={roundedTop(x, valueH + plotH - h, barW, h, r)} fill={fill} opacity={isHl || p.highlightIndex === undefined ? 1 : 0.55} />
              {p.showValues !== false && (isHl || n <= 6) ? (
                <text
                  x={x + barW / 2}
                  y={valueH + plotH - h - p.labelSize * 0.45}
                  textAnchor="middle"
                  fontFamily={p.font}
                  fontWeight={700}
                  fontSize={p.labelSize}
                  fill={isHl ? (p.accent ?? p.labelColor) : p.labelColor}
                  opacity={t}
                >
                  {fmt(d.value)}
                  {p.unit ?? ""}
                </text>
              ) : null}
              {i % showEvery === 0 || isHl ? (
                <text
                  x={x + barW / 2}
                  y={height - p.labelSize * 0.25}
                  textAnchor="middle"
                  fontFamily={p.font}
                  fontSize={p.labelSize * 0.9}
                  fill={p.labelColor}
                  opacity={0.85}
                >
                  {d.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    );
  }

  // line
  const t = progress(frame, delay, duration);
  const pts = data.map((d, i) => [i * slot + slot / 2, valueH + plotH - (d.value / max) * plotH] as const);
  const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const len = pts.reduce((acc, pt, i) => (i ? acc + Math.hypot(pt[0] - pts[i - 1][0], pt[1] - pts[i - 1][1]) : 0), 0);
  const visibleIdx = Math.floor(t * (n - 1) + 0.001);
  const area = `${path} L${pts[n - 1][0]},${valueH + plotH} L${pts[0][0]},${valueH + plotH} Z`;
  const sw = Math.max(4, p.labelSize * 0.16);
  const last = pts[Math.min(n - 1, visibleIdx)];
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.color} stopOpacity={0.35} />
          <stop offset="100%" stopColor={p.color} stopOpacity={0} />
        </linearGradient>
        <clipPath id="chart-reveal">
          <rect x={0} y={0} width={width * t + 1} height={height} />
        </clipPath>
      </defs>
      {p.grid
        ? [0.25, 0.5, 0.75, 1].map((g) => (
            <line key={g} x1={0} x2={width} y1={valueH + plotH * (1 - g)} y2={valueH + plotH * (1 - g)} stroke={p.grid!} strokeWidth={1.5} />
          ))
        : null}
      <path d={area} fill="url(#chart-area)" clipPath="url(#chart-reveal)" />
      <path
        d={path}
        fill="none"
        stroke={p.color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - t)}
        style={{ filter: glowFilter(p.color, p.glow ?? 0) }}
      />
      {t > 0.02 ? (
        <circle cx={last[0]} cy={last[1]} r={sw * 1.8} fill={p.accent ?? p.color} style={{ filter: glowFilter(p.accent ?? p.color, (p.glow ?? 0) * 1.5) }} />
      ) : null}
      {t > 0.02 && p.showValues !== false ? (
        <text
          x={last[0]}
          y={last[1] - p.labelSize * 0.9}
          textAnchor={visibleIdx >= n - 1 ? "end" : "middle"}
          fontFamily={p.font}
          fontWeight={800}
          fontSize={p.labelSize * 1.15}
          fill={p.accent ?? p.labelColor}
        >
          {fmt(data[Math.min(n - 1, visibleIdx)].value)}
          {p.unit ?? ""}
        </text>
      ) : null}
      {data.map((d, i) =>
        i % showEvery === 0 || i === n - 1 ? (
          <text key={i} x={pts[i][0]} y={height - p.labelSize * 0.25} textAnchor="middle" fontFamily={p.font} fontSize={p.labelSize * 0.9} fill={p.labelColor} opacity={0.85}>
            {d.label}
          </text>
        ) : null,
      )}
    </svg>
  );
};

const roundedTop = (x: number, y: number, w: number, h: number, r: number) => {
  if (h <= 0) return "";
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
};

const Donut: React.FC<ChartProps> = (p) => {
  const frame = useCurrentFrame();
  const { data, width, height, delay = 0, duration = 40 } = p;
  const size = Math.min(width, height);
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const sw = size * 0.16;
  const r = size / 2 - sw / 2 - (p.glow ?? 0);
  const c = 2 * Math.PI * r;
  const t = progress(frame, delay, duration);
  let acc = 0;
  const palette = p.palette ?? [p.color];
  const hl = p.highlightIndex ?? 0;
  const pct = Math.round((data[hl]?.value / total) * 100 * t);
  return (
    <svg width={size} height={size} style={{ overflow: "visible" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.grid ?? "rgba(127,127,127,0.15)"} strokeWidth={sw} />
      {data.map((d, i) => {
        const frac = (d.value / total) * t;
        const start = acc;
        acc += d.value / total;
        const color = i === hl ? (p.accent ?? palette[0]) : palette[(i + 1) % palette.length];
        return (
          <circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={sw}
            strokeDasharray={`${Math.max(0, frac * c - 3)} ${c}`}
            strokeDashoffset={-start * c * t}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ filter: glowFilter(color, p.glow ?? 0) }}
          />
        );
      })}
      <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central" fontFamily={p.font} fontWeight={800} fontSize={size * 0.22} fill={p.labelColor}>
        {pct}%
      </text>
    </svg>
  );
};
