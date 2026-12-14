// Кадр «stat» (0–4 c, кадры 0–95): чёрный экран, статистика. Абсолютные секунды:
// 0.3 — глухое красное свечение за числом (под низкий удар), «278 млрд сумов» проявляется 0.3–1.1;
// остаток data.line1 по словам 0.75–1.3; линия-разделитель 0.9–1.5; data.line2 в 2.0 (до 2.5),
// подчёркивание «SMS-код» прорисовывается 2.45–2.9. Медленный наезд весь кадр, пылинки в слабом луче.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { rand } from "../../../../src/engine/anim";
import { Vignette } from "../../../shoshilma/components/Cinema";
import { cl } from "../cine/common";

/** Делим line1: «<число> млрд сумов» + остаток. Если шаблон не найден — всё одной строкой. */
const splitHero = (s: string): [string, string] => {
  const m = s.match(/^(\S+\s+(?:млрд|млн|трлн)\s+\S+)\s+(.*)$/);
  return m ? [m[1], m[2]] : ["", s];
};

/** Пылинки в слабом луче (медленный дрейф). */
const Dust: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {Array.from({ length: 46 }).map((_, i) => {
      const x = rand(i * 3 + 1) * 1920 + noise2D("dx", i, t * 0.06) * 60 + t * (6 + rand(i) * 8);
      const y = rand(i * 7 + 2) * 1080 + noise2D("dy", i, t * 0.05) * 40 - t * (3 + rand(i + 9) * 5);
      const r = 1 + rand(i * 11) * 2.4;
      const inBeam = Math.max(0, 1 - Math.abs((x - 1100) * 0.6 + (y - 400) * 0.8) / 700);
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: "50%", background: "#EDE6DA", opacity: (0.08 + 0.32 * inBeam) * (0.5 + rand(i * 5) * 0.5), filter: r > 2.6 ? "blur(1.5px)" : undefined }} />;
    })}
  </AbsoluteFill>
);

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const s = (x: number) => x * fps; // сцена начинается в 0 c — абсолютные секунды = секунды сцены
  const line1 = String(scene.data?.line1 ?? "");
  const line2 = String(scene.data?.line2 ?? "");
  const [hero, rest] = splitHero(line1);
  const words = rest.split(/\s+/).filter(Boolean);
  // line2: выделяем «SMS-код» (если есть) подчёркиванием
  const smsIdx = line2.search(/SMS-код/);
  const l2a = smsIdx >= 0 ? line2.slice(0, smsIdx) : line2;
  const l2b = smsIdx >= 0 ? line2.slice(smsIdx) : "";

  const heroP = interpolate(frame, [s(0.3), s(1.1)], [0, 1], { ...cl, easing: EASE.out });
  const glow = interpolate(frame, [s(0.3), s(1.3)], [0, 1], { ...cl, easing: EASE.out });
  const lineP = interpolate(frame, [s(0.9), s(1.5)], [0, 1], { ...cl, easing: EASE.out });
  const l2 = interpolate(frame, [s(2.0), s(2.5)], [0, 1], { ...cl, easing: EASE.out });
  const und = interpolate(frame, [s(2.45), s(2.9)], [0, 1], { ...cl, easing: EASE.out });
  const push = interpolate(frame, [0, durationInFrames], [1, 1.06], cl);
  const w0 = s(0.75);
  const step = words.length > 1 ? (s(1.3) - w0 - 6) / (words.length - 1) : 0;

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {/* слабый луч и пылинки (медленнее текста — параллакс) */}
      <AbsoluteFill style={{ transform: `scale(${1 + (push - 1) * 0.5})` }}>
        <div style={{ position: "absolute", left: 500, top: -300, width: 1000, height: 1700, transform: "rotate(-34deg)", background: "linear-gradient(90deg, rgba(255,240,220,0) 0%, rgba(255,240,220,0.035) 50%, rgba(255,240,220,0) 100%)", filter: "blur(30px)" }} />
        <Dust t={t} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${push})`, alignItems: "center", justifyContent: "center", fontFamily: "Onest", color: "#fff" }}>
        {/* глухое свечение за числом (удар в 0.3 c) — медленно, без вспышки */}
        <div style={{ position: "absolute", left: 960 - 650, top: 330 - 260, width: 1300, height: 520, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(150,30,30,0.32) 0%, rgba(150,30,30,0) 70%)", opacity: glow * 0.8 }} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginTop: -30 }}>
          {hero ? (
            <div
              style={{
                fontSize: 156,
                fontWeight: 700,
                lineHeight: 1,
                letterSpacing: `${interpolate(heroP, [0, 1], [0.08, -0.02])}em`,
                opacity: heroP,
                filter: `blur(${(1 - heroP) * 14}px)`,
                transform: `translateY(${(1 - heroP) * 24}px)`,
                textShadow: "0 0 40px rgba(255,255,255,0.12)",
                whiteSpace: "nowrap",
              }}
            >
              {hero}
            </div>
          ) : null}
          <div style={{ width: 520 * lineP, height: 2, background: "rgba(255,255,255,0.35)", margin: "34px 0 30px" }} />
          <div style={{ maxWidth: 1240, fontSize: 56, fontWeight: 500, lineHeight: 1.25, color: "rgba(255,255,255,0.94)" }}>
            {words.map((w, i) => {
              const p = interpolate(frame, [w0 + i * step, w0 + i * step + 8], [0, 1], { ...cl, easing: EASE.out });
              return (
                <span key={i} style={{ display: "inline-block", opacity: p, filter: `blur(${(1 - p) * 6}px)`, transform: `translateY(${(1 - p) * 10}px)`, marginRight: "0.26em" }}>
                  {w}
                </span>
              );
            })}
          </div>
          <div style={{ marginTop: 70, fontSize: 54, fontWeight: 600, color: "#E9ECEF", opacity: l2, transform: `translateY(${(1 - l2) * 14}px)`, filter: `blur(${(1 - l2) * 5}px)`, whiteSpace: "nowrap" }}>
            {l2a}
            {l2b ? (
              <span style={{ position: "relative", display: "inline-block" }}>
                {l2b}
                <span style={{ position: "absolute", left: 0, right: 0, bottom: -10, height: 5, borderRadius: 3, background: "#E5484D", transform: `scaleX(${und})`, transformOrigin: "left center", opacity: 0.9 }} />
              </span>
            ) : null}
          </div>
        </div>
      </AbsoluteFill>
      <Vignette strength={0.6} />
    </AbsoluteFill>
  );
};
export default Shot;
