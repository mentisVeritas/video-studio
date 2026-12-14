// Кадр «scammer» (10–15 c): холодная тёмная комната, мошенник в гарнитуре читает скрипт с монитора.
// Строка скрипта подсвечивается синхронно с фразой (та же логика деления на предложения, что в LineSubs).
// Экспорт: ScammerRoom (используется в relief), ScammerSmile (вставка в transfer), useAllLines.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps } from "../../../../src/engine/style";
import type { DialogueLine, Scenario, ShotScene } from "../../../../src/engine/types";
import { Icon } from "../../../../src/components";
import { EASE } from "../../../../src/components/Motion";
import { Bokeh, Grade, LineSubs, Vignette } from "../Cinema";
import { ScammerFigure, type ScammerPose } from "../Characters";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const TEAL = "#5FF0E0";

/** Все реплики сценария (реплика мошенника записана в сцене call, но звучит и в этом кадре). */
export const useAllLines = (): DialogueLine[] => {
  const { props } = useVideoConfig();
  const sc = props as unknown as Scenario;
  return (sc?.scenes ?? []).flatMap((s) => s.lines ?? []);
};

/** Номер текущего предложения реплики (как в LineSubs), −1 до начала. */
const sentenceAt = (ln: DialogueLine | undefined, t: number) => {
  if (!ln || ln.start === undefined || ln.end === undefined || t < ln.start) return -1;
  const parts = ln.text.match(/[^.!?]+[.!?]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [ln.text];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const prog = (t - ln.start) / Math.max(0.1, ln.end - ln.start);
  let acc = 0;
  let idx = 0;
  parts.forEach((p, i) => {
    if (prog >= acc / total) idx = i;
    acc += p.length;
  });
  return idx;
};

/** Монитор со скриптом звонка. active — текущая строка; declined — красная плашка (0..1). */
export const Monitor: React.FC<{ script: string[]; active: number; t: number; declined?: { text: string; p: number }; width?: number }> = ({ script, active, t, declined, width = 860 }) => {
  const h = width * 0.62;
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60);
  const dp = declined?.p ?? 0;
  return (
    <div style={{ position: "relative", width, height: h, borderRadius: 14, background: "#0A0D0F", padding: 16, boxSizing: "border-box", boxShadow: `0 0 120px rgba(60,220,200,0.18)` }}>
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 6, overflow: "hidden", background: "linear-gradient(180deg, #0E2228 0%, #0A171B 100%)", fontFamily: "Onest" }}>
        {/* шапка окна: точки, волна разговора, таймер */}
        <div style={{ height: 58, display: "flex", alignItems: "center", gap: 10, padding: "0 22px", background: "rgba(95,240,224,0.06)", borderBottom: "1px solid rgba(95,240,224,0.15)" }}>
          {["#3A4A50", "#3A4A50", "#3A4A50"].map((c, i) => (
            <div key={i} style={{ width: 13, height: 13, borderRadius: "50%", background: c }} />
          ))}
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 4, marginLeft: 26 }}>
            <Icon name="phone" size={22} color={TEAL} strokeWidth={2.2} />
            <div style={{ display: "flex", gap: 3, alignItems: "center", marginLeft: 10 }}>
              {Array.from({ length: 22 }).map((_, i) => (
                <div key={i} style={{ width: 4, height: 6 + Math.abs(noise2D("mw", i * 0.4, t * 2.2)) * 22 * (dp > 0 ? 1 - dp : 1), borderRadius: 2, background: TEAL, opacity: 0.7 }} />
              ))}
            </div>
          </div>
          <div style={{ color: "#8FB8B2", fontSize: 24, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{`${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`}</div>
        </div>
        {/* строки скрипта */}
        <div style={{ padding: "18px 22px", display: "flex", flexDirection: "column", gap: 8 }}>
          {script.map((line, i) => {
            const done = i < active;
            const cur = i === active;
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "9px 14px",
                  borderRadius: 8,
                  background: cur ? "rgba(95,240,224,0.18)" : "transparent",
                  borderLeft: `5px solid ${cur ? TEAL : "transparent"}`,
                  color: cur ? "#FFFFFF" : done ? "#5E807B" : "#A9C7C2",
                  fontSize: 34,
                  fontWeight: cur ? 600 : 500,
                  lineHeight: 1.15,
                  whiteSpace: "nowrap",
                }}
              >
                <div style={{ width: 28, display: "flex", justifyContent: "center" }}>{done ? <Icon name="check" size={26} color="#3F9C8F" strokeWidth={2.6} /> : null}</div>
                {line}
              </div>
            );
          })}
        </div>
        {/* перевод отклонён */}
        {declined && dp > 0 ? (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: `rgba(20,4,6,${0.72 * dp})` }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "30px 46px",
                borderRadius: 18,
                background: "#C7363B",
                boxShadow: "0 0 80px rgba(229,72,77,0.45)",
                opacity: dp,
                transform: `scale(${0.92 + 0.08 * dp})`,
              }}
            >
              <Icon name="circle-x" size={64} color="#fff" strokeWidth={2.4} />
              <div style={{ color: "#fff", fontSize: declined.text.length > 18 ? 48 : 64, fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: declined.text.length > 18 ? "normal" : "nowrap", maxWidth: width - 260, lineHeight: 1.1 }}>{declined.text}</div>
            </div>
          </AbsoluteFill>
        ) : null}
        {/* блик стекла */}
        <AbsoluteFill style={{ background: "linear-gradient(120deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 35%)" }} />
      </div>
    </div>
  );
};

/** Телефоны на столе (вид сверху-сбоку, часть экранов светится). */
const DeskPhones: React.FC<{ t: number; blur?: number }> = ({ t, blur = 3 }) => (
  <>
    {[
      { x: 120, y: 930, r: -14, lit: true },
      { x: 430, y: 965, r: 8, lit: false },
      { x: 1500, y: 950, r: 18, lit: true },
      { x: 1760, y: 915, r: -6, lit: false },
    ].map((p, i) => (
      <div key={i} style={{ position: "absolute", left: p.x, top: p.y, width: 120, height: 230, transform: `rotate(${p.r}deg) scaleY(0.55)`, transformOrigin: "50% 0", filter: `blur(${blur}px)` }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: "#0B0E10", boxShadow: "0 10px 30px rgba(0,0,0,0.8)" }} />
        <div style={{ position: "absolute", inset: 6, borderRadius: 13, background: p.lit ? "linear-gradient(180deg, #2A7C86, #12434B)" : "#050708", boxShadow: p.lit ? "0 0 40px rgba(95,240,224,0.35)" : undefined }}>
          {p.lit
            ? [0, 1, 2].map((k) => <div key={k} style={{ margin: "18px 14px 0", height: 10, borderRadius: 5, background: "rgba(150,240,230,0.35)", width: `${70 - k * 15}%`, opacity: 0.6 + 0.2 * Math.sin(t * 0.8 + k + i) }} />)
            : null}
        </div>
      </div>
    ))}
  </>
);

/** Тёмная комната мошенника: фон, монитор слева, фигура справа, стол с телефонами. */
export const ScammerRoom: React.FC<{
  script: string[];
  active: number;
  t: number;
  pose: Omit<ScammerPose, "height">;
  declined?: { text: string; p: number };
  push?: number;
}> = ({ script, active, t, pose, declined, push = 1 }) => {
  const par = (k: number) => `scale(${1 + (push - 1) * k})`;
  return (
    <AbsoluteFill style={{ background: "#020607", overflow: "hidden" }}>
      {/* дальний план: стена, жалюзи с холодными полосами света */}
      <AbsoluteFill style={{ transform: par(0.4), filter: "blur(14px)" }}>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 80% at 35% 40%, #0C2228 0%, #061215 45%, #020607 100%)" }} />
        <div style={{ position: "absolute", left: 1180, top: 60, width: 560, height: 520, background: "repeating-linear-gradient(180deg, rgba(70,140,170,0.16) 0 14px, rgba(0,0,0,0) 14px 40px)", transform: "skewY(-6deg)" }} />
        <div style={{ position: "absolute", left: 980, top: 620, width: 900, height: 30, background: "#0A1518" }} />
      </AbsoluteFill>
      <Bokeh world="cold" count={10} seed={9} blur={26} opacity={0.18} drift={18} />
      {/* монитор */}
      <AbsoluteFill style={{ transform: par(0.8), perspective: 1800 }}>
        <div style={{ position: "absolute", left: 70, top: 150, transform: "rotateY(11deg)", transformOrigin: "0% 50%" }}>
          <Monitor script={script} active={active} t={t} declined={declined} width={880} />
        </div>
        {/* свет монитора в комнате */}
        <div style={{ position: "absolute", left: 300, top: 0, width: 1300, height: 1100, borderRadius: "50%", background: "radial-gradient(circle, rgba(60,220,200,0.12) 0%, rgba(60,220,200,0) 60%)", mixBlendMode: "screen" }} />
        {declined && declined.p > 0 ? (
          <div style={{ position: "absolute", left: 300, top: 0, width: 1300, height: 1100, borderRadius: "50%", background: "radial-gradient(circle, rgba(229,72,77,0.16) 0%, rgba(229,72,77,0) 60%)", opacity: declined.p, mixBlendMode: "screen" }} />
        ) : null}
      </AbsoluteFill>
      {/* мошенник */}
      <AbsoluteFill style={{ transform: par(1), transformOrigin: "65% 40%" }}>
        <div style={{ position: "absolute", left: 950, top: 0 }}>
          <ScammerFigure height={1300} facing="left" {...pose} />
        </div>
      </AbsoluteFill>
      {/* стол и телефоны (передний план) */}
      <AbsoluteFill style={{ transform: par(1.3) }}>
        <div style={{ position: "absolute", left: -40, top: 880, width: 2000, height: 260, background: "linear-gradient(180deg, #0B1417 0%, #040809 100%)", boxShadow: "0 -2px 0 rgba(95,240,224,0.12)" }} />
        <DeskPhones t={t} blur={2} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = useAllLines();
  const tAbs = (start + frame) / fps;
  const script = (scene.data?.script as string[] | undefined) ?? [];
  const ln = lines.find((l) => l.speaker === "scammer");
  const sent = sentenceAt(ln, tAbs);
  const active = Math.min(script.length - 1, Math.max(1, sent + 1));
  const talking = ln?.end !== undefined && tAbs < ln.end ? 1 : 0;
  // уверенность → самодовольная полуулыбка на «И никому не говорите»
  const smile = sent >= 3 ? interpolate(tAbs, [13.6, 14.2], [0.15, 0.45], cl) : 0.15;
  const push = interpolate(frame, [0, 130], [1, 1.045], cl);
  const lookDown = 0.15 + 0.15 * Math.sin(tAbs * 0.9);
  return (
    <AbsoluteFill style={{ background: "#020607" }}>
      <ScammerRoom script={script} active={active} t={tAbs - 7} push={push} pose={{ talk: talking, smile, lookDown, seed: 5 }} />
      <Grade world="cold" strength={0.7} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 75%, rgba(0,0,0,0.5) 100%)" }} />
      <Vignette strength={0.65} />
      <LineSubs lines={lines} start={start} />
    </AbsoluteFill>
  );
};
export default Shot;

/** Короткая вставка: мошенник довольно улыбается (крупный план, холодный свет). Кадр 0 = начало вставки. */
export const ScammerSmile: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const smile = interpolate(frame, [0, Math.min(10, durationInFrames * 0.5)], [0.15, 1], { ...cl, easing: EASE.out });
  const push = interpolate(frame, [0, Math.max(1, durationInFrames)], [1, 1.03], cl);
  return (
    <AbsoluteFill style={{ background: "#020607", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 70% at 25% 45%, #0E2C33 0%, #051013 55%, #010405 100%)" }} />
      <Bokeh world="cold" count={8} seed={12} blur={30} opacity={0.22} drift={10} />
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "55% 45%" }}>
        <div style={{ position: "absolute", left: 430, top: -330 }}>
          <ScammerFigure height={2050} facing="left" smile={smile} lookDown={0.1} seed={5} />
        </div>
      </AbsoluteFill>
      {/* холодный свет монитора слева */}
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(60,220,200,0.14) 0%, rgba(60,220,200,0) 45%)", mixBlendMode: "screen" }} />
      <Grade world="cold" strength={0.7} />
      <Vignette strength={0.7} />
    </AbsoluteFill>
  );
};
