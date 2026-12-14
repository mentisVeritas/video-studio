// Инструкция по записи экрана: панель действий слева, окно справа. Правила: style.md
import React from "react";
import { AbsoluteFill, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps, StyleDefinition } from "../../src/engine/style";
import type { ShotScene } from "../../src/engine/types";
import { EASE } from "../../src/components/Motion";
import { FgBridge } from "../../src/components/FgBridge";

const C = { bg: "#EEF2EC", panel: "#0A3A2C", ink: "#10231C", mint: "#2BD9A0", soft: "#A9C9BC", line: "#CFD9D1", card: "#FFFFFF" };
const FONT = "Manrope";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const seg = (t: number, a: number, d = 0.4, e: (x: number) => number = EASE.out) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: e });
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const PANEL = 500;
const WIN = { x: 540, y: 96, w: 1340, h: 870 };
const STEPS = ["Подключить", "Черновик", "Отправка", "Результат"];
const EXPAND = 0.5;

type Cue = [number, number, string];
type Box = [number, number, number, number, number, number, number | null];
type Data = { cues: Cue[]; tags: Record<string, number>; step: number; title: string; items: [number, string][]; src: string; open: number; cam: number[][]; boxes: Box[]; /** доля шага на полосе: от и до */ prog?: [number, number]; kicker?: string; bridge?: boolean; rows?: [string, string][]; ask?: string };

const useT = () => useCurrentFrame() / useVideoConfig().fps;
const Logo: React.FC<{ h: number }> = ({ h }) => <Img src={staticFile("brand/fundgate-logo.png")} style={{ height: h, display: "block" }} />;
const Tick: React.FC<{ p: number; size?: number; color?: string }> = ({ p, size = 20, color = C.panel }) => (
  <svg width={size} height={size} viewBox="0 0 20 20"><path d="M4 10.5 L8.3 14.8 L16 6" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={20} strokeDashoffset={20 * (1 - p)} /></svg>
);

const Subs: React.FC<{ cues: Cue[]; t: number; left: number; width: number; color?: string }> = ({ cues, t, left, width, color = C.ink }) => {
  const c = cues.find((x) => t >= x[0] && t < x[1]);
  return c ? <div style={{ position: "absolute", left, width, top: 988, textAlign: "center", fontSize: 38, fontWeight: 700, lineHeight: 1.25, whiteSpace: "nowrap", color, opacity: seg(t, c[0], 0.1) }}>{c[2]}</div> : null;
};

const Frame: React.FC<{ b: Box; t: number; k: number; ox: number; oy: number }> = ({ b, t, k, ox, oy }) => {
  const [a, z, x, y, w, h, click] = b;
  const p = Math.min(seg(t, a, 0.3), 1 - seg(t, z - 0.15, 0.15));
  if (p <= 0) return null;
  const pad = 6 + 16 * (1 - seg(t, a, 0.35));
  const r = click === null ? 0 : interpolate(t, [click, click + 0.55], [0, 1], cl);
  const press = click === null ? 0 : Math.max(0, 1 - Math.abs(t - click) / 0.14);
  return (
    <div style={{ position: "absolute", left: (x - ox) * k - pad, top: (y - oy) * k - pad, width: w * k + pad * 2, height: h * k + pad * 2, opacity: p, transform: `scale(${1 - 0.05 * press})` }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 12, border: `4px solid ${C.mint}`, boxShadow: `0 0 0 5px ${C.mint}33` }} />
      {r > 0 && r < 1 ? <div style={{ position: "absolute", left: "50%", top: "50%", width: 30 + 130 * r, height: 30 + 130 * r, transform: "translate(-50%,-50%)", borderRadius: "50%", border: `4px solid ${C.mint}`, opacity: 1 - r }} /> : null}
    </div>
  );
};

const Chapter: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const d = scene.data as unknown as Data;
  const D = durationInFrames / fps;
  const dock = seg(t, d.open - 0.1, 0.65, EASE.inOut);
  const out = seg(t, D - EXPAND, EXPAND, EASE.inOut);
  const pw = mix(mix(1920, PANEL, dock), 1920, out);
  const ts = d.cam.map((c) => c[0]);
  const cv = (i: number) => interpolate(t, ts, d.cam.map((c) => c[i]), { ...cl, easing: EASE.inOut });
  const ox = cv(1), oy = cv(2), k = WIN.w / cv(3);
  const inn = seg(t, 0, 0.5);
  const s = mix(2.3, 1, dock);
  const cur = d.items.filter((i) => t >= i[0]).length - 1;
  const from = Math.round(d.open * fps);
  const winIn = seg(t, d.open, 0.7);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: WIN.x, width: WIN.w, top: 30, display: "flex", gap: 14 }}>
        {STEPS.map((x, i) => {
          const n = i + 1;
          const fill = n < d.step ? 1 : n > d.step ? 0 : interpolate(t, [d.open, D - 0.6], d.prog ?? [0.04, 1], cl);
          return (
            <div key={x} style={{ flex: 1 }}>
              <div style={{ fontSize: 24, fontWeight: n === d.step ? 800 : 600, color: n === d.step ? C.ink : "#5E7268", marginBottom: 6, lineHeight: 1.1 }}>{n}. {x}</div>
              <div style={{ height: 7, borderRadius: 4, background: C.line, overflow: "hidden" }}><div style={{ height: 7, width: `${fill * 100}%`, background: "#12A676", borderRadius: 4 }} /></div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 20, overflow: "hidden", background: "#0B0B0B", boxShadow: "0 18px 44px rgba(16,35,28,0.26)", transform: `translateX(${(1 - winIn) * 160}px)` }}>
        <Sequence from={from} layout="none">
          <OffthreadVideo muted src={staticFile(d.src)} style={{ position: "absolute", left: -ox * k, top: -oy * k, width: 1000 * k, height: (1000 * k * 1472) / 2268, maxWidth: "none" }} />
        </Sequence>
        {d.boxes.map((b, i) => <Frame key={i} b={b} t={t} k={k} ox={ox} oy={oy} />)}
      </div>
      {dock > 0.95 && out === 0 ? <Subs cues={d.cues} t={t} left={WIN.x} width={WIN.w} /> : null}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: pw, background: C.panel, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 44, top: 44 }}><Logo h={44} /></div>
        <div style={{ position: "absolute", left: mix(200, 44, dock), top: mix(300, 150, dock), width: 420, transformOrigin: "0 0", transform: `scale(${s}) translateY(${(1 - inn) * 26}px)`, opacity: inn * (1 - seg(t, D - EXPAND, 0.25)) }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: C.mint }}>{d.kicker ?? `Шаг ${d.step} из 4`}</div>
          <div style={{ fontSize: 46, fontWeight: 800, color: "#fff", lineHeight: 1.12, letterSpacing: "-0.02em", marginTop: 8 }}>{d.title}</div>
        </div>
        {d.bridge && dock < 1 ? <div style={{ position: "absolute", left: 1010, top: 330, opacity: 1 - seg(t, d.open - 0.15, 0.2) }}><FgBridge t={t} line="#2F6652" fill="#0F4A39" text="#fff" accent={C.mint} /></div> : null}
        <div style={{ position: "absolute", left: 28, top: 342, width: 444, opacity: dock * (1 - seg(t, D - EXPAND, 0.2)) }}>
          {d.items.map(([a, x], i) => {
            const on = seg(t, a, 0.3);
            const done = i < cur ? seg(t, d.items[i + 1][0], 0.3) : i === d.items.length - 1 ? seg(t, D - 1.5, 0.3) : 0;
            const act = i === cur ? on : i === cur - 1 ? 1 - seg(t, d.items[cur][0], 0.3) : 0;
            return (
              <div key={x} style={{ display: "flex", gap: 16, padding: "14px 16px", borderRadius: 16, marginBottom: 6, background: `rgba(255,255,255,${0.13 * act})`, opacity: seg(t, d.open + 0.25 + i * 0.07, 0.35) }}>
                <div style={{ width: 32, height: 32, borderRadius: 16, flex: "none", marginTop: 2, display: "grid", placeItems: "center", background: done ? C.mint : "transparent", border: `3px solid ${on ? C.mint : "#4C7566"}` }}>{done ? <Tick p={done} /> : null}</div>
                <div style={{ fontSize: 29, lineHeight: 1.24, fontWeight: i === cur ? 700 : 600, color: i === cur ? "#fff" : C.soft }}>{x}</div>
              </div>
            );
          })}
        </div>
        {dock < 0.05 ? <Subs cues={d.cues} t={t} left={0} width={1920} color="#fff" /> : null}
      </div>
    </AbsoluteFill>
  );
};

const Row: React.FC<{ a: string; b: string; p: number }> = ({ a, b, p }) => (
  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 600, padding: "15px 0", borderBottom: `2px solid ${C.bg}` }}>
    <span>{a}</span><span style={{ fontWeight: 800, opacity: p, transform: `translateX(${(1 - p) * 24}px)` }}>{b}</span>
  </div>
);

/** Заставка: фраза → черновик заполняется → человек нажимает кнопку. */
const Intro: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const D = durationInFrames / fps;
  const { cues, tags: g, rows, ask } = scene.data as unknown as Data;
  const R = rows ?? [["Выручка", "2 600"], ["Платящих клиентов", "26"], ["Остаток денег", "85 000"], ["Файлы", "3 из 3"]];
  const out = seg(t, D - EXPAND, EXPAND, EASE.inOut);
  const q = ask ?? "Проверь отчёт за ноябрь";
  const click = g.send + 1.7;
  const cp = seg(t, g.send, 1.4, EASE.inOut);
  const sent = seg(t, click, 0.3);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 1040, top: 150, width: 760 }}>
        <div style={{ marginLeft: "auto", width: 520, background: C.panel, color: "#fff", fontSize: 34, fontWeight: 700, padding: "22px 30px", borderRadius: "26px 26px 6px 26px", minHeight: 46, opacity: seg(t, g.ask - 0.3, 0.35), transform: `translateY(${(1 - seg(t, g.ask - 0.3, 0.4)) * 30}px)` }}>{q.slice(0, Math.round(interpolate(t, [g.ask, g.ask + 1], [0, q.length], cl)))}</div>
        <div style={{ marginTop: 34, background: C.card, borderRadius: 28, padding: "34px 40px 38px", boxShadow: "0 18px 44px rgba(16,35,28,0.14)", opacity: seg(t, 0.5, 0.5), transform: `translateY(${(1 - seg(t, 0.5, 0.7)) * 70}px)` }}>
          <div style={{ fontSize: 40, fontWeight: 800, marginBottom: 12 }}>Отчёт за ноябрь</div>
          {R.map(([a, b], i) => <Row key={a} a={a} b={b} p={seg(t, g.draft + 0.4 + i * 0.4)} />)}
          <div style={{ marginTop: 30, height: 84, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, fontSize: 34, fontWeight: 800, background: "#12A676", color: "#fff", opacity: 0.35 + 0.65 * seg(t, g.send, 0.4), transform: `scale(${1 - 0.05 * Math.max(0, 1 - Math.abs(t - click) / 0.15)})` }}>{sent > 0 ? <><Tick p={sent} size={36} color="#fff" />Отправлено</> : "Отправить"}</div>
        </div>
      </div>
      <svg width={64} height={64} viewBox="0 0 24 24" style={{ position: "absolute", left: mix(1800, 1520, cp), top: mix(1060, 788, cp), opacity: seg(t, g.send, 0.2) }}><path d="M5 2 L5 19 L9.5 15 L12.5 21.5 L15.5 20 L12.6 13.8 L18.5 13.4 Z" fill={C.ink} stroke="#fff" strokeWidth={1.6} /></svg>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: mix(930, 1920, out), background: C.panel }}>
        <div style={{ position: "absolute", left: 110, top: 200, width: 780, opacity: 1 - seg(t, D - EXPAND, 0.25) }}>
          <div style={{ opacity: seg(t, 0, 0.4) }}><Logo h={76} /></div>
          <div style={{ marginTop: 90, fontSize: 104, lineHeight: 1.06, fontWeight: 800, letterSpacing: "-0.03em", color: "#fff" }}>
            {["Как сдать", "отчёт фонду", "через AI"].map((x, i) => <div key={x} style={{ overflow: "hidden", paddingBottom: 10 }}><div style={{ transform: `translateY(${(1 - seg(t, 0.15 + i * 0.12, 0.6)) * 110}%)`, color: i === 2 ? C.mint : "#fff" }}>{x}</div></div>)}
          </div>
        </div>
      </div>
      {out === 0 ? <><Subs cues={cues} t={t} left={0} width={930} color="#fff" /></> : null}
    </AbsoluteFill>
  );
};

const Outro: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const t = useT();
  const { cues, tags: g } = scene.data as unknown as Data;
  const p = seg(t, 0.1, 0.7, EASE.inOut);
  const rows: [number, string, string][] = [[g.o1, "Дополните данные", "в чате или в кабинете"], [g.o2, "Попросите ещё раз", "«Подготовь отправку»"]];
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 1030, top: 210, width: 800 }}>
        {rows.map(([a, x, y], i) => (
          <div key={x} style={{ background: C.card, borderRadius: 28, padding: "34px 40px", marginBottom: 28, boxShadow: "0 14px 36px rgba(16,35,28,0.12)", opacity: 0.4 * seg(t, 0.6 + i * 0.15, 0.4) + 0.6 * seg(t, a, 0.35), transform: `translateX(${(1 - seg(t, 0.6 + i * 0.15, 0.6)) * 120}px) scale(${0.96 + 0.04 * seg(t, a, 0.4)})`, display: "flex", gap: 30, alignItems: "center" }}>
            <div style={{ fontSize: 76, fontWeight: 800, color: "#12A676", lineHeight: 1 }}>{i + 1}</div>
            <div><div style={{ fontSize: 42, fontWeight: 800 }}>{x}</div><div style={{ fontSize: 34, fontWeight: 600, color: "#4D6359" }}>{y}</div></div>
          </div>
        ))}
        <div style={{ marginTop: 60, opacity: seg(t, g.o3, 0.4), transform: `translateY(${(1 - seg(t, g.o3, 0.5)) * 40}px)` }}>
          <div style={{ fontSize: 36, fontWeight: 600, color: "#4D6359" }}>Вопросы</div>
          <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: "-0.02em" }}>info@fundgate.uz</div>
          <div style={{ height: 8, borderRadius: 4, background: "#12A676", width: 610 * seg(t, g.o3 + 1.4, 0.8, EASE.inOut), marginTop: 6 }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: mix(1920, 930, p), background: C.panel }}>
        <div style={{ position: "absolute", left: 110, top: 200, width: 780 }}>
          <Logo h={76} />
          <div style={{ marginTop: 90, fontSize: 92, lineHeight: 1.08, fontWeight: 800, letterSpacing: "-0.03em", color: "#fff", opacity: seg(t, 0.2, 0.5), transform: `translateY(${(1 - seg(t, 0.2, 0.6)) * 40}px)` }}>Если чего-то <span style={{ color: C.mint }}>не хватает</span></div>
        </div>
      </div>
      <Subs cues={cues} t={t} left={0} width={930} color="#fff" />
    </AbsoluteFill>
  );
};

const guide: StyleDefinition = {
  id: "guide",
  theme: { bg: C.bg, fg: C.ink, muted: "#4D6359", accent: "#12A676", accent2: C.mint, palette: ["#12A676", C.panel, C.mint], surface: C.card, fontDisplay: FONT, fontBody: FONT, weightDisplay: 800, weightBody: 600, glow: 0, radius: 20, shadow: "0 18px 44px rgba(16,35,28,0.2)", person: C.soft, personHighlight: "#12A676" },
  transition: "none",
  enterFrames: 1,
  exitFrames: 1,
  camera: 0,
  shots: { intro: Intro, outro: Outro, chapter: Chapter },
  scenes: {},
  fonts: [{ family: FONT, file: "manrope", weights: [400, 600, 700, 800] }],
  music: "bright-pluck.mp3",
};
export default guide;
