// Кадр «call» (5–10 c): кухня Дилором, тёплый свет из окна.
// 5.0–6.6 — стол сверху: телефон звонит («Служба безопасности банка»), экран просыпается в 5.3;
// 6.6 — склейка на Дилором: подносит телефон к уху (у уха в 6.8), тревога растёт; голос мошенника с 7.0 (LineSubs).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { Icon } from "../../../../src/components";
import { EASE } from "../../../../src/components/Motion";
import { Bokeh, Grade, LightLeak, LineSubs, Vignette } from "../Cinema";
import { Phone, StatusBar } from "../Phone";
import { DiloromFigure } from "../Characters";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sec = (s: number, fps: number) => Math.round(s * fps);

/** Узбекская пиала/чайник: кобальтовый узор «пахта» намёком. */
const PAXTA = "#1F4FA8";

/** Кухня в Ташкенте: окно с тюлем слева, полки справа, всё в мягком фокусе. blur — размытие заднего плана. */
export const Kitchen: React.FC<{ blur?: number; warmth?: number; camX?: number; camY?: number }> = ({ blur = 12, warmth = 1, camX = 0, camY = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sway = noise2D("tulle", t * 0.15, 0) * 6;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#2A1A0F" }}>
      <AbsoluteFill style={{ transform: `translate(${camX}px, ${camY}px) scale(1.08)`, filter: `blur(${blur}px)` }}>
        {/* стена */}
        <AbsoluteFill style={{ background: "linear-gradient(90deg, #8A6440 0%, #6A4A2E 38%, #4A3220 70%, #2E1E12 100%)" }} />
        {/* окно: свет, двор с деревьями */}
        <div style={{ position: "absolute", left: 60, top: 40, width: 700, height: 760, background: "linear-gradient(180deg, #FFF6E6 0%, #FFE7C2 55%, #F6CF9A 100%)", borderRadius: 6 }}>
          {[
            [120, 300, 260, "#7FA060"],
            [420, 220, 300, "#8DB06A"],
            [600, 420, 220, "#6E9152"],
            [260, 560, 280, "#9DBB78"],
          ].map(([x, y, r, c], i) => (
            <div key={i} style={{ position: "absolute", left: (x as number) - (r as number) / 2, top: (y as number) - (r as number) / 2, width: r, height: r, borderRadius: "50%", background: c as string, opacity: 0.45, filter: "blur(30px)" }} />
          ))}
          {/* рама */}
          <div style={{ position: "absolute", left: 340, top: 0, width: 26, height: 760, background: "#F4E6D0", opacity: 0.85 }} />
          <div style={{ position: "absolute", left: 0, top: 250, width: 700, height: 22, background: "#F4E6D0", opacity: 0.85 }} />
          <div style={{ position: "absolute", inset: 0, border: "26px solid #EAD9BE", borderRadius: 6 }} />
        </div>
        {/* тюль */}
        <div
          style={{
            position: "absolute",
            left: 30 + sway,
            top: 0,
            width: 770,
            height: 900,
            background: "repeating-linear-gradient(90deg, rgba(255,250,240,0.42) 0px, rgba(255,250,240,0.12) 22px, rgba(255,250,240,0.38) 46px)",
          }}
        />
        {/* шторы */}
        <div style={{ position: "absolute", left: -40, top: 0, width: 160, height: 1080, background: "repeating-linear-gradient(90deg, #7A3A22 0px, #A8582E 30px, #6A2E1A 64px)" }} />
        <div style={{ position: "absolute", left: 730, top: 0, width: 190, height: 1080, background: "repeating-linear-gradient(90deg, #6A2E1A 0px, #A8582E 34px, #5A2616 70px)" }} />
        {/* полки справа: банки, тарелка с узором */}
        <div style={{ position: "absolute", left: 1180, top: 300, width: 760, height: 20, background: "#3A2414" }} />
        <div style={{ position: "absolute", left: 1180, top: 560, width: 760, height: 20, background: "#3A2414" }} />
        {[1240, 1340, 1460, 1700, 1800].map((x, i) => (
          <div key={i} style={{ position: "absolute", left: x, top: 180 + (i % 2) * 20, width: 70 + (i % 3) * 14, height: 120 - (i % 2) * 20, borderRadius: 14, background: `linear-gradient(90deg, #5A3A20, ${["#C48A4A", "#D9A860", "#B07038"][i % 3]} 60%, #6A4424)`, opacity: 0.9 }} />
        ))}
        {[1260, 1380].map((x, i) => (
          <div key={i} style={{ position: "absolute", left: x, top: 440, width: 110, height: 120, borderRadius: "50% 50% 20px 20px", background: "linear-gradient(90deg, #3A2A1E, #A88A6A 60%, #4A3628)", opacity: 0.8 }} />
        ))}
        {/* тёплый свет из окна на стене */}
        <div style={{ position: "absolute", left: 600, top: 100, width: 900, height: 900, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,160,0.35) 0%, rgba(255,214,160,0) 65%)" }} />
      </AbsoluteFill>
      <Bokeh world="warm" count={14} seed={4} blur={22} opacity={0.4 * warmth} drift={24} />
      <LightLeak x={0.18} y={0.32} size={0.9} opacity={0.4 * warmth} />
    </AbsoluteFill>
  );
};

/** Входящий вызов (экран 390×844, тёмная тема — пробуждение экрана без вспышки). */
export const IncomingCall: React.FC<{ caller: string; wake: number; t: number }> = ({ caller, wake, t }) => {
  const ring = (t % 2) / 2;
  return (
    <div style={{ position: "absolute", inset: 0, background: "#000" }}>
      <div style={{ position: "absolute", inset: 0, opacity: wake, background: "linear-gradient(180deg, #33465A 0%, #1C2534 48%, #15111A 100%)" }}>
        <div style={{ position: "absolute", left: -60, top: 420, width: 360, height: 360, borderRadius: "50%", background: "#6B4A3A", opacity: 0.45, filter: "blur(60px)" }} />
        <StatusBar dark time="14:32" />
        <div style={{ position: "absolute", top: 150, left: 0, width: 390, display: "flex", justifyContent: "center" }}>
          <div style={{ width: 104, height: 104, borderRadius: "50%", background: "linear-gradient(160deg, #5A6E84, #34445A)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="shield" size={50} color="#fff" strokeWidth={2} />
          </div>
        </div>
        <div style={{ position: "absolute", top: 286, left: 24, width: 342, textAlign: "center", color: "#fff", fontSize: 42, fontWeight: 600, lineHeight: 1.14, letterSpacing: "-0.01em" }}>{caller}</div>
        {/* кнопки */}
        <div style={{ position: "absolute", top: 650, left: 58, width: 84, height: 84, borderRadius: "50%", background: "#E5484D", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name="phone-off" size={38} color="#fff" strokeWidth={2.2} />
        </div>
        <div style={{ position: "absolute", top: 650, left: 248, width: 84, height: 84 }}>
          {[0, 0.5].map((o, i) => {
            const p = (ring + o) % 1;
            return <div key={i} style={{ position: "absolute", inset: -p * 36, borderRadius: "50%", border: "3px solid #4CD07A", opacity: (1 - p) * 0.6 }} />;
          })}
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#2F9E5B", display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${Math.sin(t * Math.PI) * 8}deg)` }}>
            <Icon name="phone" size={38} color="#fff" strokeWidth={2.2} />
          </div>
        </div>
      </div>
    </div>
  );
};

/** Стол сверху: скатерть, пиала с чаем, чайник, свет окна. */
const TableTop: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#6E4A30", overflow: "hidden" }}>
    {/* клеёнка с мягким узором */}
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 50%, rgba(255,236,200,0.07) 0 14px, rgba(0,0,0,0) 15px), radial-gradient(circle at 50% 50%, rgba(150,40,30,0.12) 0 30px, rgba(0,0,0,0) 31px)",
        backgroundSize: "120px 120px, 240px 240px",
        transform: "rotate(-8deg) scale(1.3)",
      }}
    />
    {/* полоса света из окна */}
    <div style={{ position: "absolute", left: -300, top: -200, width: 1500, height: 900, background: "linear-gradient(115deg, rgba(255,226,180,0) 20%, rgba(255,226,180,0.38) 45%, rgba(255,226,180,0) 75%)", filter: "blur(30px)" }} />
    {/* пиала с чаем (в фокусе чуть мягче) */}
    <div style={{ position: "absolute", left: 1290, top: 140, width: 300, height: 300, borderRadius: "50%", background: "rgba(0,0,0,0.35)", filter: "blur(24px)", transform: "translate(30px, 30px)" }} />
    <div style={{ position: "absolute", left: 1290, top: 140, width: 300, height: 300, borderRadius: "50%", background: `radial-gradient(circle, #8A4A1C 0 46%, #F4EFE6 47% 58%, ${PAXTA} 59% 64%, #F4EFE6 65% 80%, ${PAXTA} 81% 84%, #EDE6DA 85%)`, filter: "blur(2px)" }}>
      <div style={{ position: "absolute", left: 92, top: 92, width: 60, height: 30, borderRadius: "50%", background: "rgba(255,240,210,0.6)", filter: "blur(6px)", transform: `translateX(${Math.sin(t * 1.3) * 4}px)` }} />
    </div>
    {/* чайник (край кадра, не в фокусе) */}
    <div style={{ position: "absolute", left: 1460, top: 560, width: 520, height: 520, borderRadius: "50%", background: `radial-gradient(circle at 40% 40%, #FFFFFF 0 10%, #EDE6DA 11% 40%, ${PAXTA} 41% 44%, #E8E0D2 45% 70%, #B8AC9A 100%)`, filter: "blur(10px)" }} />
    {/* очки-футляр / ложечка — тёплые блики */}
    <div style={{ position: "absolute", left: 180, top: 760, width: 260, height: 40, borderRadius: 20, background: "linear-gradient(90deg, #C8B8A0, #F4E8D4, #A89880)", transform: "rotate(-24deg)", filter: "blur(5px)", opacity: 0.8 }} />
  </AbsoluteFill>
);

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const caller = String(scene.data?.callerId ?? "");
  const CUT = sec(1.6, fps); // 6.6 c
  const WAKE = sec(0.3, fps); // 5.3 c
  const EAR = sec(1.8, fps); // 6.8 c

  if (frame < CUT) {
    // ── вставка: телефон на столе ──
    const wake = interpolate(frame, [WAKE, WAKE + 5], [0, 1], { ...cl, easing: EASE.out });
    // вибрация пачками: 0.7 c звонит, 0.5 c пауза (смещение ≤ 3 px, без смены яркости)
    const buzzOn = frame >= WAKE && ((t - 0.3) % 1.2) < 0.7;
    const jx = buzzOn ? Math.sin(frame * 2.7) * 3 : 0;
    const jr = buzzOn ? Math.sin(frame * 3.3) * 0.5 : 0;
    const push = interpolate(frame, [0, CUT], [1.0, 1.05], cl);
    return (
      <AbsoluteFill style={{ background: "#1A0F08", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${push}) rotate(${interpolate(frame, [0, CUT], [-1, 0.5])}deg)` }}>
          <TableTop t={t} />
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <div style={{ transform: `translate(${-180 + jx}px, 10px) rotate(${-7 + jr}deg)` }}>
              <Phone height={960} glare={0.14}>
                <IncomingCall caller={caller} wake={wake} t={Math.max(0, t - 0.3)} />
              </Phone>
            </div>
          </AbsoluteFill>
          {/* свет экрана на скатерти */}
          <div style={{ position: "absolute", left: 360, top: 120, width: 760, height: 900, borderRadius: "50%", background: "radial-gradient(circle, rgba(120,160,220,0.16), rgba(120,160,220,0) 65%)", opacity: wake, mixBlendMode: "screen" }} />
        </AbsoluteFill>
        <Grade world="warm" strength={0.8} />
        <Vignette strength={0.5} />
      </AbsoluteFill>
    );
  }

  // ── Дилором у окна ──
  const f = frame - CUT;
  const raise = interpolate(frame, [CUT, EAR], [0.35, 1], { ...cl, easing: EASE.out });
  const worry = interpolate(frame, [CUT, sec(2.4, fps), sec(4.6, fps)], [0.45, 0.7, 1], cl);
  const lookDown = interpolate(frame, [CUT, EAR + 4], [0.5, 0], { ...cl, easing: EASE.out });
  const push = interpolate(f, [0, 90], [1.0, 1.04], cl);
  const camX = interpolate(f, [0, 90], [0, -14], cl);
  return (
    <AbsoluteFill style={{ background: "#2A1A0F", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + (push - 1) * 0.5})` }}>
        <Kitchen blur={11} camX={camX * 0.5} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${push}) translateX(${camX}px)`, transformOrigin: "40% 40%" }}>
        <div style={{ position: "absolute", left: 300, top: 70 }}>
          <DiloromFigure height={1130} worry={worry} phone raise={raise} lookDown={lookDown} breath={worry > 0.8 ? 3.2 : 3.8} seed={3} />
        </div>
      </AbsoluteFill>
      {/* передний план: край пиалы и чайника вне фокуса */}
      <div style={{ position: "absolute", left: 1380 - camX * 2, top: 820, width: 420, height: 320, borderRadius: "50% 50% 40% 40%", background: `radial-gradient(circle at 40% 30%, #FFFFFF 0 8%, #EDE6DA 9% 45%, ${PAXTA} 46% 50%, #D8CFC0 51% 80%, #8A7E6E 100%)`, filter: "blur(16px)", opacity: 0.9 }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(20,10,4,0.55) 100%)" }} />
      <Grade world="warm" />
      <Vignette strength={0.55} />
      <LineSubs lines={scene.lines} start={start} />
    </AbsoluteFill>
  );
};
export default Shot;
