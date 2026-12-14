import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 за dur кадров после delay, плавно (ease-out). */
export const progress = (frame: number, delay: number, dur: number, easing = Easing.out(Easing.cubic)) =>
  interpolate(frame, [delay, delay + Math.max(1, dur)], [0, 1], { ...clamp, easing });

/** Пружина 0→1 без перелёта (без «мигания» масштаба). */
export const useSpring = (delay = 0, damping = 18, durationInFrames?: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.7 }, durationInFrames });
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const mix = (frame: number, input: number[], output: number[]) => interpolate(frame, input, output, clamp);

/** Медленное «дыхание» для фоновых элементов. Период ≥ 2 c, чтобы не мигало. */
export const breathe = (frame: number, fps: number, periodSec = 3, amp = 1, phase = 0) =>
  Math.sin(((frame / fps) * 2 * Math.PI) / Math.max(2, periodSec) + phase) * amp;

/** Детерминированный псевдослучайный генератор (кадры рендерятся параллельно). */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const formatNumber = (n: number, decimals = 0) =>
  n.toLocaleString("ru-RU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
