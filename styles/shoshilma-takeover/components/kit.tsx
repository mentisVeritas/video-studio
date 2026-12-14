// Общее для кадров «захват аккаунта»: локальное время сцены, ключевые кадры, сцены «телефон в руке»
// (тёплая кухня Дилором / холодная комната мошенника), крупная подпись поверх кадра.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { EASE } from "../../../src/components/Motion";
import { Bokeh, Grade, LightLeak, Vignette } from "../../shoshilma/components/Cinema";
import { ForegroundBlur, Kitchen } from "../../shoshilma/components/phone-shots/common";
import { BODY_H, BODY_W, EDGE, HeldPhone, ThumbPose } from "../../shoshilma-pitch/components/phone/HeldPhone";

export const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Секунды от начала сцены. */
export const useLocalTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** Ключевые кадры с плавной кривой. */
export const kf = (t: number, ts: number[], vs: number[], ease: (x: number) => number = EASE.inOut) => interpolate(t, ts, vs, { ...cl, easing: ease });
/** 0→1 за [a, a+d]. */
export const seg = (t: number, a: number, d = 0.35, ease: (x: number) => number = EASE.out) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: ease });

/** Данные другого кадра сценария (по имени shot). */
export const useShotData = <T,>(shot: string): T => {
  const { props } = useVideoConfig();
  const sc = props as unknown as { scenes?: { shot?: string; data?: unknown }[] };
  return ((sc?.scenes ?? []).find((x) => x.shot === shot)?.data ?? {}) as T;
};

/** Данные сцены как словарь. */
export const dataOf = <T,>(scene: { data?: unknown }) => (scene.data ?? {}) as T;

/** Камера по телефону: точка экрана (fx, fy) в pt — в точку кадра (px, py), k — px на pt. */
export interface PCam {
  t: number;
  fx: number;
  fy: number;
  k: number;
  r?: number;
}
const camAt = (t: number, keys: PCam[]) => {
  const ts = keys.map((c) => c.t);
  const f = (sel: (c: PCam) => number) => interpolate(t, ts, keys.map(sel), { ...cl, easing: EASE.inOut });
  return { fx: f((c) => c.fx), fy: f((c) => c.fy), k: f((c) => c.k), r: f((c) => c.r ?? -2) };
};

const K = 2.5;
/** Телефон в руке; px, py — куда в кадре ставится точка фокуса. */
const PhoneInHand: React.FC<{ t: number; cam: PCam[]; thumb?: ThumbPose | null; px?: number; py?: number; seed: string; children: React.ReactNode }> = ({
  t,
  cam,
  thumb,
  px = 980,
  py = 540,
  seed,
  children,
}) => {
  const c = camAt(t, cam);
  const hx = noise2D(`${seed}x`, t * 0.25, 0) * 7;
  const hy = noise2D(`${seed}y`, 0, t * 0.22) * 6;
  const hr = noise2D(`${seed}r`, t * 0.2, 2) * 0.4;
  const s = c.k / K;
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${px + hx}px, ${py + hy}px) rotate(${c.r + hr}deg) scale(${s}) translate(${-(EDGE + c.fx) * K}px, ${-(EDGE + c.fy) * K}px)`,
        transformOrigin: "0 0",
      }}
    >
      <HeldPhone K={K} thumb={thumb} handBlur={2.2} glareShift={noise2D(`${seed}g`, t * 0.15, 0)}>
        {children}
      </HeldPhone>
    </AbsoluteFill>
  );
};

/** Телефон Дилором: тёплая кухня, дневной свет, малая ГРИП. */
export const WarmPhone: React.FC<{ t: number; cam: PCam[]; thumb?: ThumbPose | null; mood?: number; px?: number; children: React.ReactNode }> = ({ t, cam, thumb, mood = 0.7, px, children }) => {
  const c = camAt(t, cam);
  return (
    <AbsoluteFill style={{ background: "#2A1A0E", overflow: "hidden" }}>
      <Kitchen blur={20} dx={(198 - c.fx) * 0.18} dy={(430 - c.fy) * 0.12} scale={1.06 + (c.k - 2.4) * 0.05} mood={mood} bokeh={0.55} />
      <PhoneInHand t={t} cam={cam} thumb={thumb} px={px} seed="wp">
        {children}
      </PhoneInHand>
      <ForegroundBlur dx={-60 + (198 - c.fx) * 0.5} dy={120 + (430 - c.fy) * 0.35} opacity={0.7} />
      <LightLeak x={0.92} y={0.08} size={1.1} opacity={0.2 + 0.1 * mood} color="#FFE2B8" />
      <Grade world="warm" strength={0.32} />
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

/** Тёмная холодная комната мошенника (фон для телефона крупно). */
export const ColdRoom: React.FC<{ t: number; dx?: number }> = ({ t, dx = 0 }) => (
  <AbsoluteFill style={{ background: "#020607", overflow: "hidden" }}>
    <AbsoluteFill style={{ filter: "blur(22px)", transform: `translateX(${dx}px) scale(1.08)` }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 80% at 30% 35%, #0E272C 0%, #061215 50%, #020607 100%)" }} />
      {/* монитор позади, вне фокуса */}
      <div style={{ position: "absolute", left: 120, top: 180, width: 760, height: 470, borderRadius: 18, background: "linear-gradient(180deg, #13353A 0%, #0B1D21 100%)", boxShadow: "0 0 160px rgba(60,220,200,0.25)" }} />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ position: "absolute", left: 180, top: 250 + i * 70, width: 420 + (i % 2) * 140, height: 22, borderRadius: 8, background: "rgba(140,240,225,0.25)" }} />
      ))}
      {/* жалюзи справа */}
      <div style={{ position: "absolute", left: 1300, top: 40, width: 600, height: 560, background: "repeating-linear-gradient(180deg, rgba(70,140,170,0.18) 0 16px, rgba(0,0,0,0) 16px 44px)", transform: "skewY(-6deg)" }} />
    </AbsoluteFill>
    <Bokeh world="cold" count={12} seed={21} blur={26} opacity={0.22} drift={16} />
    <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 60% 70% at ${55 + noise2D("cr", t * 0.1, 0) * 2}% 50%, rgba(60,220,200,0.08), rgba(0,0,0,0) 70%)` }} />
  </AbsoluteFill>
);

/** Телефон мошенника (iPhone 14) в холодной тёмной комнате. */
export const ColdPhone: React.FC<{ t: number; cam: PCam[]; thumb?: ThumbPose | null; px?: number; py?: number; children: React.ReactNode; red?: number }> = ({ t, cam, thumb, px, py, children, red = 0 }) => (
  <AbsoluteFill style={{ background: "#020607", overflow: "hidden" }}>
    <ColdRoom t={t} />
    <PhoneInHand t={t} cam={cam} thumb={thumb} px={px} py={py} seed="cp">
      {children}
    </PhoneInHand>
    {/* холодный отсвет экрана на руке/кадре; красный — когда банк обрывает сессию */}
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 50% 60% at 50% 50%, rgba(229,72,77,0.18), rgba(0,0,0,0) 70%)", opacity: red, mixBlendMode: "screen" }} />
    <Grade world="cold" strength={0.55} />
    <Vignette strength={0.62} />
  </AbsoluteFill>
);

/** Крупная подпись (кадр 1): белый текст на мягкой тёмной подложке слева, появляется по словам. */
export const BigCaption: React.FC<{ text: string; t: number; t0: number; width?: number; left?: number; top?: number; size?: number }> = ({ text, t, t0, width = 900, left = 90, top = 300, size = 70 }) => {
  const words = text.split(/\s+/).filter(Boolean);
  const bg = seg(t, t0 - 0.1, 0.5);
  return (
    <div style={{ position: "absolute", left, top, width }}>
      <div style={{ position: "absolute", left: -60, top: -60, width: width + 160, height: "calc(100% + 120px)", background: "radial-gradient(ellipse 60% 60% at 40% 50%, rgba(0,0,0,0.62), rgba(0,0,0,0) 75%)", opacity: bg }} />
      <div style={{ position: "relative", fontFamily: "Onest", fontWeight: 700, fontSize: size, lineHeight: 1.12, letterSpacing: "-0.015em", color: "#fff", textShadow: "0 4px 30px rgba(0,0,0,0.5)" }}>
        {words.map((w, i) => {
          const p = seg(t, t0 + i * 0.07, 0.4);
          const accent = /^(—|и|va)$/i.test(w) ? false : i >= words.length - 3;
          return (
            <span key={i} style={{ display: "inline-block", marginRight: "0.26em", opacity: p, transform: `translateY(${(1 - p) * 24}px)`, color: accent ? "#FFB4A0" : "#fff" }}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export { BODY_H, BODY_W };
