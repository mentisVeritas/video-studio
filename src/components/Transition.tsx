import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { TransitionType } from "../engine/types";
import { EASE, drift, tween } from "./Motion";

/** Конкретный переход (после разворачивания "mix"). */
export type ResolvedTransition = Exclude<TransitionType, "mix">;

export interface SceneTransitionProps {
  /** Как сцена входит. */
  type: ResolvedTransition;
  /** Как сцена уходит: парный переход следующей сцены (push ↔ push). Для последней — null (затухание в конце). */
  exit: ResolvedTransition | null;
  /** Длина сцены в кадрах (без нахлёста). */
  durationInFrames: number;
  /** Длина входа в кадрах. */
  enterFrames?: number;
  /** Нахлёст: сколько кадров сцена ещё видна, пока входит следующая. */
  overlap?: number;
  /** Камера: медленный наезд и дрейф (0 = выкл, 1 = обычный). */
  camera?: number;
  /** Номер сцены — направление дрейфа и наезда меняется от сцены к сцене. */
  index?: number;
  children: React.ReactNode;
}

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Набор переходов для "mix": соседние сцены не повторяют переход. Сильные (zoom) — реже. */
const MIX: ResolvedTransition[] = ["push", "slide", "zoom", "push", "wipe", "slide", "push", "zoom", "slide", "wipe"];
export const resolveTransition = (t: TransitionType, index: number): ResolvedTransition => (t === "mix" ? (index === 0 ? "zoom" : MIX[index % MIX.length]) : t);

const enterStyle = (type: ResolvedTransition, p: number, u: number): React.CSSProperties => {
  switch (type) {
    case "push": // кадр «въезжает» справа, синхронно со старым (whip)
      return { transform: `translateX(${(1 - p) * 100}%)`, filter: p < 1 ? `blur(${Math.sin(Math.PI * p) * 10 * u}px)` : undefined };
    case "slide": // свайп снизу вверх, как лента
      return { transform: `translateY(${(1 - p) * 100}%)`, filter: p < 1 ? `blur(${Math.sin(Math.PI * p) * 10 * u}px)` : undefined };
    case "zoom": // проход сквозь зум: новая сцена вырастает из глубины
      return { transform: `scale(${0.7 + 0.3 * p})`, opacity: Math.min(1, p * 1.6) };
    case "wipe": // шторка слева направо
      return { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
    case "fade":
      return { opacity: p };
    default:
      return {};
  }
};

const exitStyle = (type: ResolvedTransition, p: number, u: number): React.CSSProperties => {
  switch (type) {
    case "push":
      return { transform: `translateX(${-p * 100}%)`, filter: p > 0 ? `blur(${Math.sin(Math.PI * p) * 10 * u}px)` : undefined };
    case "slide":
      return { transform: `translateY(${-p * 100}%)`, filter: p > 0 ? `blur(${Math.sin(Math.PI * p) * 10 * u}px)` : undefined };
    case "zoom": // старая сцена улетает на камеру
      return { transform: `scale(${1 + p * 0.9})`, opacity: 1 - Math.min(1, p * 1.4) };
    case "wipe":
      return { clipPath: `inset(0 0 0 ${p * 100}%)` };
    case "fade":
    case "none":
    default:
      return { opacity: 1 - p };
  }
};

/** Вход и выход сцены с нахлёстом (обе сцены видны во время перехода) + камера внутри сцены.
 *  Переходы двигают содержимое, а не меняют яркость: без вспышек. */
export const SceneTransition: React.FC<SceneTransitionProps> = ({ type, exit, durationInFrames, enterFrames = 14, overlap = 14, camera = 1, index = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const u = width / 1080;
  const sync = type === "push" || type === "slide" || type === "wipe";
  const inP = type === "none" ? 1 : tween(frame, 0, enterFrames, sync ? EASE.whip : EASE.out);
  const enter = inP < 1 ? enterStyle(type, inP, u) : {};

  let leave: React.CSSProperties = {};
  if (exit) {
    const ex = exit === "push" || exit === "slide" || exit === "wipe";
    const outP = frame < durationInFrames ? 0 : tween(frame, durationInFrames, overlap, ex ? EASE.whip : EASE.in);
    if (outP > 0) leave = exitStyle(exit, outP, u);
  } else {
    // последняя сцена: мягкое затухание в конце
    const fadeLen = Math.min(20, durationInFrames / 3);
    leave = { opacity: interpolate(frame, [durationInFrames - fadeLen, durationInFrames], [1, 0], { ...clamp, easing: EASE.in }) };
  }

  // камера: медленный наезд +4% за сцену (каждая третья — отъезд) и дрейф по шуму (±8 px, ±0.3°)
  const t = Math.min(1, frame / Math.max(1, durationInFrames));
  const d = drift(`cam${index}`, frame, fps, 0.18);
  const zoomDir = index % 3 === 2 ? -1 : 1; // каждая третья сцена — лёгкий отъезд
  // базовый запас 2.5%, чтобы дрейф не открывал края полноэкранных подложек
  const camScale = 1 + camera * (0.025 + 0.04 * (zoomDir > 0 ? EASE.inOut(t) : 1 - EASE.inOut(t)));
  const camT = `translate(${d.x * 8 * u * camera}px, ${d.y * 8 * u * camera}px) rotate(${d.x * 0.3 * camera}deg) scale(${camScale})`;

  const wrap = (st: React.CSSProperties, child: React.ReactNode) => <AbsoluteFill style={st}>{child}</AbsoluteFill>;
  return wrap(leave, wrap(enter, <AbsoluteFill style={{ transform: camera ? camT : undefined }}>{children}</AbsoluteFill>));
};

/** Хук: прогресс появления элемента внутри сцены (0→1). */
export const useEnter = (delay = 0, dur = 14) => {
  const frame = useCurrentFrame();
  return tween(frame, delay, dur, EASE.out);
};
