// Кадр 5 «cb» (31–39 c, локально 0–8): 0–1.5 офис ЦБ — аналитик у большого монитора; 1.5–8 экран крупно:
// узел «iPhone 14» (1.7) → пунктир к 7 аккаунтам в 4 банках (2.05…) → красные линии к 2 дропам (4.25) →
// баннер (4.9) → «сигнал всем банкам» (5.9). Медленный наезд камеры в граф.
import React from "react";
import { AbsoluteFill } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { rand } from "../../../../src/engine/anim";
import { Grade, Vignette } from "../../../shoshilma/components/Cinema";
import { AnalystFigure } from "../../../shoshilma-pitch/components/cb/Analyst";
import { dataOf, kf, useLocalTime } from "../kit";
import { Dashboard, NetText, VH, VW } from "../network";

const CUT = 1.5;

const OfficeBokeh: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {Array.from({ length: 20 }).map((_, i) => {
      const r = 18 + rand(52 + i) * 70;
      const x = rand(28 + i * 3) * 1920 + noise2D("tob", i, t * 0.08) * 16;
      const y = 80 + rand(44 + i * 5) * 620;
      const c = ["#3F7BFF", "#5FB8FF", "#2C4FA8", "#88C8FF"][i % 4];
      return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, ${c} 0%, ${c}aa 45%, ${c}00 72%)`, filter: "blur(16px)", opacity: 0.25 }} />;
    })}
  </AbsoluteFill>
);

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const t = useLocalTime();
  const text = dataOf<NetText>(scene);
  if (t < CUT) {
    const p = t / CUT;
    const push = 1 + 0.045 * p;
    const par = (k: number) => `scale(${1 + (push - 1) * k})`;
    const MW = 1060;
    const k = MW / VW;
    return (
      <AbsoluteFill style={{ background: "#03060d", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: par(0.35) }}>
          <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 40% 35%, #0D1A36 0%, #070D1E 50%, #03060D 100%)" }} />
          <OfficeBokeh t={t} />
          <div style={{ position: "absolute", left: 0, top: 760, width: 1920, height: 320, background: "linear-gradient(180deg, #060A16 0%, #020409 100%)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ transform: par(0.75), perspective: 2000 }}>
          <div style={{ position: "absolute", left: 70, top: 150, transform: "rotateY(16deg)", transformOrigin: "0% 50%" }}>
            <div style={{ width: MW + 28, height: VH * k + 28, borderRadius: 16, background: "#0A0D14", padding: 14, boxSizing: "border-box", boxShadow: "0 0 140px rgba(70,140,255,0.28), 0 30px 60px rgba(0,0,0,0.6)" }}>
              <div style={{ width: MW, height: VH * k, overflow: "hidden", borderRadius: 4, position: "relative" }}>
                <div style={{ transform: `scale(${k})`, transformOrigin: "0 0" }}>
                  <Dashboard t={t} text={text} />
                </div>
                <AbsoluteFill style={{ background: "linear-gradient(120deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 38%)" }} />
              </div>
            </div>
            <div style={{ width: 120, height: 150, margin: "0 auto", background: "linear-gradient(180deg, #0B0F18, #05070C)" }} />
          </div>
          <div style={{ position: "absolute", left: 200, top: -100, width: 1500, height: 1200, borderRadius: "50%", background: "radial-gradient(circle, rgba(70,150,255,0.14) 0%, rgba(70,150,255,0) 60%)", mixBlendMode: "screen" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ transform: par(1), transformOrigin: "70% 40%" }}>
          <div style={{ position: "absolute", left: 1080, top: 40 }}>
            <AnalystFigure height={1180} facing="left" t={t} lookDown={0.12} seed={3} />
          </div>
          <div style={{ position: "absolute", left: 1000, top: 120, width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(120,190,255,0.16) 0%, rgba(120,190,255,0) 65%)", mixBlendMode: "screen" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ transform: par(1.25) }}>
          <div style={{ position: "absolute", left: -60, top: 930, width: 2040, height: 200, background: "linear-gradient(180deg, #0C1324 0%, #03050A 100%)", boxShadow: "0 -2px 0 rgba(110,170,255,0.18)" }} />
        </AbsoluteFill>
        <Grade world="cold" strength={0.35} />
        <Vignette strength={0.7} />
      </AbsoluteFill>
    );
  }
  // экран крупно: от всего дашборда — к графу
  const S0 = 1920 / VW;
  const z = kf(t, [CUT, 8], [S0, S0 * 1.02], (x) => x);
  const cx = kf(t, [CUT, 8], [VW / 2, 724], (x) => x);
  const cy = kf(t, [CUT, 8], [VH / 2, 405], (x) => x);
  return (
    <AbsoluteFill style={{ background: "#03060d", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${960 - cx * z}px, ${540 - cy * z}px) scale(${z})` }}>
        <Dashboard t={t} text={text} />
      </div>
      <AbsoluteFill style={{ background: "linear-gradient(120deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0) 40%)" }} />
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};
export default Shot;
