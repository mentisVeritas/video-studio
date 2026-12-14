// Кадр 10 «outro» (54–60 c): чистая белая инфографика → логотип Shoshilma.
// События (абсолютные секунды): блоки 54.3 / 54.9 / 55.5 (стрелки прорисовываются перед 2-м и 3-м),
// строка про жалобы 56.2, блоки уходят 57.4 + логотип (знак прорисовывается, слово выезжает), слоган 58.0.
// Вход — наплыв из кафе (transition "fade" в сценарии); фон полностью непрозрачный белый.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { Icon } from "../../../../src/components";
import { EASE, Float, MaskWords, tween } from "../../../../src/components/Motion";
import { ShoshilmaMark, UI, Wordmark } from "../Phone";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

interface OutroData {
  blocks: string[];
  note: string;
  brand?: string;
  tagline: string;
}

const BW = 440;
const BH = 330;
const GAP = 150;
const ROW_X = (1920 - (BW * 3 + GAP * 2)) / 2;
const ROW_Y = 270;

const Block: React.FC<{ text: string; p: number; draw: number; i: number }> = ({ text, p, draw, i }) => {
  const hero = i === 1;
  const s = EASE.back(Math.min(1, Math.max(0, p)));
  return (
    <div
      style={{
        position: "absolute",
        left: ROW_X + i * (BW + GAP),
        top: ROW_Y,
        width: BW,
        height: BH,
        borderRadius: 36,
        background: hero ? "#F1FAF8" : "#FFFFFF",
        border: `${hero ? 3 : 2}px solid ${hero ? UI.teal : UI.line}`,
        boxShadow: "0 24px 60px rgba(15,27,45,0.08), 0 4px 14px rgba(15,27,45,0.05)",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 26,
        padding: "0 30px",
        opacity: Math.min(1, p * 2.5),
        transform: `translateY(${(1 - s) * 40}px) scale(${0.9 + 0.1 * s})`,
      }}
    >
      <div style={{ width: 120, height: 120, borderRadius: 60, background: i === 1 ? "transparent" : UI.tealSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {i === 0 ? <Icon name="radar" size={64} color={UI.tealDark} strokeWidth={2.2} draw={draw} /> : null}
        {i === 1 ? <ShoshilmaMark size={120} draw={draw} /> : null}
        {i === 2 ? <Icon name="check" size={66} color={UI.tealDark} strokeWidth={2.8} draw={draw} /> : null}
      </div>
      <div style={{ fontFamily: UI.font, fontWeight: 600, fontSize: 46, lineHeight: 1.15, color: UI.ink, textAlign: "center", letterSpacing: "-0.01em" }}>{/* перенос только по пробелам (не по дефису в «AI-разговор») */}
        {text.split(" ").map((w, k, a) => (
          <React.Fragment key={k}>
            <span style={{ whiteSpace: "nowrap" }}>{w}</span>
            {k < a.length - 1 ? " " : null}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

const Arrow: React.FC<{ i: number; p: number }> = ({ i, p }) => {
  const x0 = ROW_X + BW + i * (BW + GAP) + 26;
  const len = GAP - 52;
  const y = ROW_Y + BH / 2;
  const d = EASE.out(Math.min(1, Math.max(0, p)));
  const head = Math.min(1, Math.max(0, (p - 0.55) / 0.45));
  return (
    <svg width={GAP} height={60} viewBox={`0 0 ${GAP} 60`} style={{ position: "absolute", left: x0 - 26, top: y - 30, overflow: "visible" }}>
      {d > 0.02 ? <line x1={26} y1={30} x2={26 + len * d} y2={30} stroke={UI.teal} strokeWidth={6} strokeLinecap="round" /> : null}
      {head > 0.02 ? <path d={`M${26 + len - 18} 14 L${26 + len} 30 L${26 + len - 18} 46`} fill="none" stroke={UI.teal} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${head} 1`} /> : null}
    </svg>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = scene.data as unknown as OutroData;
  const t0 = start / fps;
  const F = (sec: number) => (sec - t0) * fps;

  const B = [F(54.3), F(54.9), F(55.5)];
  const NOTE = F(56.2);
  const OUT = F(57.4);
  const TAG = F(58.0);

  const cam = EASE.inOut(Math.min(1, frame / durationInFrames));
  const away = tween(frame, OUT, 9, EASE.out);
  const logoIn = tween(frame, OUT + 4, 16, EASE.back);
  const markDraw = tween(frame, OUT + 6, 14, EASE.out);
  const wordIn = tween(frame, OUT + 9, 14, EASE.out);
  // бегущая точка по стрелкам после появления всех блоков (вторичное движение)
  const flow = interpolate(frame, [B[2] + 12, OUT - 4], [0, 1], clamp);
  const flowX = ROW_X + BW / 2 + flow * 2 * (BW + GAP);
  const flowOp = Math.sin(Math.PI * flow) * (1 - away);

  return (
    <AbsoluteFill style={{ background: "#FFFFFF", overflow: "hidden" }}>
      {/* фон: едва заметная сетка точек и мягкое бирюзовое свечение под логотипом */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(15,27,45,0.07) 2px, transparent 2.5px)", backgroundSize: "44px 44px", opacity: 0.7 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 50% 45% at 50% 46%, rgba(18,165,148,0.10) 0%, rgba(18,165,148,0) 70%)", opacity: logoIn > 0 ? Math.min(1, logoIn) : 0 }} />

      <AbsoluteFill style={{ transform: `scale(${1 + 0.025 * cam})` }}>
        {/* ── схема ── */}
        <AbsoluteFill style={{ opacity: 1 - away, transform: `translateY(${-70 * away}px) scale(${1 - 0.08 * away})` }}>
          {d.blocks.slice(0, 3).map((b, i) => (
            <Block key={i} text={b} i={i} p={tween(frame, B[i], 14, EASE.out)} draw={tween(frame, B[i] + 4, 14, EASE.out)} />
          ))}
          <Arrow i={0} p={tween(frame, B[1] - 8, 10, EASE.out)} />
          <Arrow i={1} p={tween(frame, B[2] - 8, 10, EASE.out)} />
          {flowOp > 0.01 ? <div style={{ position: "absolute", left: flowX - 11, top: ROW_Y + BH + 34, width: 22, height: 22, borderRadius: 11, background: UI.teal, opacity: flowOp * 0.9 }} /> : null}
          <div style={{ position: "absolute", left: ROW_X, top: ROW_Y + BH + 34, width: BW * 3 + GAP * 2, height: 22, display: "flex", alignItems: "center" }}>
            <div style={{ width: "100%", height: 3, borderRadius: 2, background: UI.line, transform: `scaleX(${tween(frame, B[0], 40, EASE.out)})`, transformOrigin: "left center", opacity: 0.9 }} />
          </div>
          {/* строка о сценариях */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: ROW_Y + BH + 110,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 20,
              opacity: tween(frame, NOTE, 10),
              transform: `translateY(${(1 - tween(frame, NOTE, 14)) * 20}px)`,
            }}
          >
            <Icon name="refresh-cw" size={44} color={UI.teal} strokeWidth={2.4} draw={tween(frame, NOTE, 14)} />
            <div style={{ fontFamily: UI.font, fontWeight: 500, fontSize: 44, color: "#3C4856" }}>{d.note}</div>
          </div>
        </AbsoluteFill>

        {/* ── логотип ── */}
        {frame >= OUT ? (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 54, paddingBottom: 40 }}>
            <Float seed="outro-logo" amp={5} speed={0.12}>
              <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
                <div style={{ transform: `scale(${Math.max(0, logoIn)})`, opacity: Math.min(1, logoIn * 2) }}>
                  <ShoshilmaMark size={210} draw={markDraw} />
                </div>
                <div style={{ overflow: "hidden", paddingBottom: 12, marginBottom: -12 }}>
                  <div style={{ transform: `translateX(${(1 - wordIn) * -60}px)`, opacity: wordIn, clipPath: `inset(0 ${(1 - wordIn) * 100}% 0 0)` }}>
                    <Wordmark size={156} />
                  </div>
                </div>
              </div>
            </Float>
            <MaskWords
                text={d.tagline}
                delay={TAG}
                stagger={3}
                dur={14}
                style={{ fontFamily: UI.font, fontWeight: 600, fontSize: 72, color: UI.ink, letterSpacing: "-0.01em" }}
                wordStyle={(i) => (i >= 2 ? { color: UI.tealDark } : undefined)}
              />
          </AbsoluteFill>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
export default Shot;
