// Крупный план: телефон в руке на фоне тёплой кухни Дилором (малая ГРИП, дневной свет из окна).
// Камера — по ключам {t, fx, fy, k, r}: точка экрана (fx, fy) в pt ставится в центр кадра, k — px кадра на 1 pt.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { noise2D } from "@remotion/noise";
import { EASE } from "../../../../src/components/Motion";
import { Grade, LightLeak, Vignette } from "../../../shoshilma/components/Cinema";
import { ForegroundBlur, Kitchen } from "../../../shoshilma/components/phone-shots/common";
import { EDGE, HeldPhone, ThumbPose } from "./HeldPhone";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Базовый масштаб отрисовки телефона (px на pt); камера добавляет k / K. */
const K = 2.5;

export interface CamKey {
  t: number;
  fx: number;
  fy: number;
  k: number;
  r?: number;
}
export const camAt = (t: number, keys: CamKey[]) => {
  const ts = keys.map((c) => c.t);
  const f = (sel: (c: CamKey) => number) => interpolate(t, ts, keys.map(sel), { ...cl, easing: EASE.inOut });
  return { fx: f((c) => c.fx), fy: f((c) => c.fy), k: f((c) => c.k), r: f((c) => c.r ?? -2.5) };
};

/** Медленное «дыхание» руки: шум, без рывков. */
const hand = (t: number, amp = 1) => ({
  x: noise2D("phx", t * 0.25, 0) * 7 * amp,
  y: noise2D("phy", 0, t * 0.22) * 6 * amp,
  r: noise2D("phr", t * 0.2, 2) * 0.4 * amp,
});

export const PhoneStage: React.FC<{
  t: number;
  cam: CamKey[];
  thumb?: ThumbPose | null;
  /** Настроение света кухни 0 — приглушённо, 1 — тепло. */
  mood?: number;
  children: React.ReactNode;
}> = ({ t, cam, thumb, mood = 0.6, children }) => {
  const c = camAt(t, cam);
  const h = hand(t);
  const s = c.k / K;
  const wx = (EDGE + c.fx) * K;
  const wy = (EDGE + c.fy) * K;
  // кадр: точку экрана — в центр (чуть правее: слева видны пальцы и кухня)
  const px = 980 + h.x;
  const py = 540 + h.y;
  return (
    <AbsoluteFill style={{ background: "#2A1A0E", overflow: "hidden" }}>
      <Kitchen blur={20} dx={(198 - c.fx) * 0.18 + h.x * 0.3} dy={(430 - c.fy) * 0.12} scale={1.06 + (c.k - 2.4) * 0.05} mood={mood} bokeh={0.55} />
      <AbsoluteFill style={{ transform: `translate(${px}px, ${py}px) rotate(${c.r + h.r}deg) scale(${s}) translate(${-wx}px, ${-wy}px)`, transformOrigin: "0 0" }}>
        <HeldPhone K={K} thumb={thumb} handBlur={2.2} glareShift={noise2D("gl", t * 0.15, 0)}>
          {children}
        </HeldPhone>
      </AbsoluteFill>
      <ForegroundBlur dx={-60 + (198 - c.fx) * 0.5} dy={120 + (430 - c.fy) * 0.35} opacity={0.75} />
      {/* дневной свет из окна справа сверху */}
      <LightLeak x={0.92} y={0.08} size={1.1} opacity={0.2 + 0.1 * mood} color="#FFE2B8" />
      <Grade world="warm" strength={0.32} />
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};
