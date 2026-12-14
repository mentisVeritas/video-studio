// Кадр «rewind» (21–25 c): VHS-перемотка экрана перевода назад (успех → код → SMS → сумма),
// затем чисто: вместо SMS-кода открывается чат Shoshilma. Помехи тонкие, без вспышек.
import React from "react";
import { AbsoluteFill, interpolate, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { OnScreenText, Vignette } from "../Cinema";
import { ChatScreen } from "../phone-shots/chatUI";
import { clamp, kf, otherShotData, seg, thumbAt, useTime } from "../phone-shots/common";
import { TransferData, TransferScreen, transferCam, transferThumb } from "../phone-shots/transferUI";
import { CaptionShade, TransferStage } from "./transfer";

const REW_A = 21.0;
const REW_B = 23.5;
const TV_FROM = 20.25;
const TV_TO = 17.52; // сумма введена, клавиатура убрана, кнопка ещё не нажата
const CHAT_T = 23.6;

/** Экранные надписи видеомагнитофона: ◀◀ REW / ▶ PLAY и счётчик. */
const Osd: React.FC<{ mode: "rew" | "play"; tv: number; opacity: number }> = ({ mode, tv, opacity }) => {
  const ss = Math.floor(tv);
  const ff = Math.floor((tv - ss) * 24);
  const pad = (n: number) => String(n).padStart(2, "0");
  const txt: React.CSSProperties = { fontFamily: "Onest", fontWeight: 600, fontSize: 50, color: "#F4F6F0", letterSpacing: "0.06em", textShadow: "3px 0 0 rgba(255,40,80,0.45), -3px 0 0 rgba(40,220,255,0.45), 0 2px 10px rgba(0,0,0,0.6)", fontVariantNumeric: "tabular-nums" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity }}>
      <div style={{ position: "absolute", left: 100, top: 70, display: "flex", alignItems: "center", gap: 18 }}>
        <svg width={mode === "rew" ? 74 : 40} height={44} viewBox={mode === "rew" ? "0 0 74 44" : "0 0 40 44"} style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }}>
          {mode === "rew" ? (
            <>
              <path d="M36 2 L36 42 L2 22 Z" fill="#F4F6F0" />
              <path d="M72 2 L72 42 L38 22 Z" fill="#F4F6F0" />
            </>
          ) : (
            <path d="M4 2 L4 42 L38 22 Z" fill="#F4F6F0" />
          )}
        </svg>
        <span style={txt}>{mode === "rew" ? "REW" : "PLAY"}</span>
      </div>
      <div style={{ position: "absolute", right: 100, top: 70, ...txt }}>{`00:00:${pad(ss)}:${pad(ff)}`}</div>
    </AbsoluteFill>
  );
};

/** VHS-слой: строки развёртки, плавно бегущая полоса трекинга, шум внизу кадра. Всё полупрозрачное. */
const VhsLayer: React.FC<{ t: number; amount: number }> = ({ t, amount }) => {
  const { fps } = useVideoConfig();
  if (amount <= 0) return null;
  const seed = Math.floor(t * fps / 2) % 40;
  const bandY = 1180 - ((t - REW_A) * 520) % 1400;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: amount }}>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 4px)" }} />
      {/* полоса трекинга */}
      <div style={{ position: "absolute", left: 0, right: 0, top: bandY, height: 96, mixBlendMode: "screen", opacity: 0.32 }}>
        <svg width="100%" height="100%" preserveAspectRatio="none">
          <filter id={`vhs-band${seed}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.003 0.42" numOctaves={2} seed={seed} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#vhs-band${seed})`} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: bandY + 40, height: 6, background: "rgba(255,255,255,0.22)", filter: "blur(2px)" }} />
      {/* шум переключения головок внизу */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 26, opacity: 0.4, mixBlendMode: "screen" }}>
        <svg width="100%" height="100%" preserveAspectRatio="none">
          <filter id={`vhs-head${seed}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.002 0.6" numOctaves={1} seed={seed + 7} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#vhs-head${seed})`} />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const { fps } = useVideoConfig();
  const t = useTime(start);
  const sc = (scene.data ?? {}) as Record<string, string>;
  // данные экрана перевода берём из соседнего кадра transfer (тот же сценарий)
  const td = otherShotData("transfer", { card: "9860 3412 7781 0456", amount: "15 000 000 сум", code: "4821", done: "Перевод выполнен" });
  const data: TransferData = { card: td.card, amount: td.amount, code: td.code, done: td.done };

  const rew = t < REW_B;
  // виртуальное время экрана: назад с ускорением и торможением, затем — снова вперёд до нажатия «Перевести»
  const tv = rew
    ? interpolate(t, [REW_A, REW_B], [TV_FROM, TV_TO], { ...clamp, easing: EASE.inOut })
    : Math.min(TV_TO + (t - REW_B), 17.66);
  const vhs = 1 - seg(t, REW_B - 0.06, REW_B + 0.2, EASE.inOut);
  const split = 3 * (1 - seg(t, REW_B - 0.15, REW_B + 0.05, EASE.inOut));
  const jitter = rew ? Math.round(noise2D("vj", Math.floor((t * fps) / 2) * 0.7, 0) * 2) : 0;
  const mood = kf(t, [REW_B, 24.3], [0.2, 1]);

  // камера: при перемотке — как в transfer (назад), после — тёплый наезд
  const c0 = transferCam(Math.max(tv, TV_TO));
  const cEnd = transferCam(TV_TO);
  const after = seg(t, REW_B, 25.0, EASE.inOut);
  const cam = rew
    ? c0
    : { qx: cEnd.qx + (1185 - cEnd.qx) * after, qy: cEnd.qy + (548 - cEnd.qy) * after, s: cEnd.s + (1.1 - cEnd.s) * after, r: cEnd.r + (-2.2 - cEnd.r) * after };

  // большой палец: при перемотке — по траектории перевода; затем нажатие и уход к краю
  const thumbT = transferThumb(Math.min(tv, 17.62), data);
  const thumb = rew || t < 23.64 ? thumbT : thumbAt(t, [
    { t: 23.64, x: thumbT.x, y: thumbT.y },
    { t: 24.05, x: 404, y: 660 },
  ]);

  const sheet = seg(t, CHAT_T, CHAT_T + 0.3, EASE.out);
  const screen = (
    <>
      <TransferScreen tv={tv} data={data} />
      {sheet > 0 ? (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - sheet) * 844}px)`, zIndex: 80, boxShadow: "0 -20px 40px rgba(0,0,0,0.2)" }}>
          <ChatScreen t={t} data={{ greeting: sc.greeting }} />
        </div>
      ) : null}
    </>
  );

  return (
    <AbsoluteFill style={{ background: "#1A1009" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="vhs-rgb" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={split} dy={0} result="ro" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feOffset in="b" dx={-split} dy={0} result="bo" />
          <feBlend in="ro" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="bo" mode="screen" />
        </filter>
      </svg>
      <AbsoluteFill
        style={{
          transform: `translateX(${jitter}px)`,
          filter: split > 0.05 ? `url(#vhs-rgb) saturate(${0.75 + 0.25 * (1 - vhs)}) contrast(1.05)` : undefined,
        }}
      >
        <TransferStage t={t} tv={tv} data={data} mood={mood} screen={screen} thumb={thumb} cam={cam} bgBlur={kf(t, [21, 25], [16, 15])} />
        <Vignette strength={0.6 - 0.1 * mood} />
      </AbsoluteFill>
      <VhsLayer t={t} amount={vhs} />
      <Osd mode={rew ? "rew" : "play"} tv={rew ? tv : 17.52 + (t - REW_B)} opacity={rew ? 1 : 1 - seg(t, 24.2, 24.5, EASE.inOut)} />
      <CaptionShade p={seg(t, 22.8, 23.4)} />
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <OnScreenText text={sc.caption} p={seg(t, 23.0, 23.4)} size={64} style={{ position: "absolute", left: 110, bottom: 160, maxWidth: 900 }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
export default Shot;
