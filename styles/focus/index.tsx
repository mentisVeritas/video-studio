// Инструкция крупным планом: окно в 3D, прожектор на клик, «линза» на ключевых моментах. Правила: style.md
import React from "react";
import { AbsoluteFill, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps, StyleDefinition } from "../../src/engine/style";
import type { ShotScene } from "../../src/engine/types";
import { EASE } from "../../src/components/Motion";
import { FgBridge } from "../../src/components/FgBridge";

const C = { deep: "#08233A", mint: "#5CF2BE", ink: "#06281F", white: "#FFFFFF", soft: "#BFE3DA" };
const FONT = "Onest";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const seg = (t: number, a: number, d = 0.4, e: (x: number) => number = EASE.out) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: e });
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const WIN = { x: 306, y: 50, w: 1560, h: 900 };
const VH = 1472 / 2268;
const STEPS = ["Подключить", "Черновик", "Отправка", "Результат"];
type Cue = [number, number, string];
type Box = [number, number, number, number, number, number, number | null, number];
type Data = { cues: Cue[]; tags: Record<string, number>; step: number; title: string; src: string; open: number; cam: number[][]; boxes: Box[]; cuts: number[]; bridge?: boolean; prog: [number, number] };
const useT = () => useCurrentFrame() / useVideoConfig().fps;

const Background: React.FC = () => {
  const t = useT();
  const blob = (id: string, x: number, y: number, r: number, c: string) => <div style={{ position: "absolute", left: x + noise2D(id, t * 0.06, 0) * 160 - r, top: y + noise2D(id, 0, t * 0.06) * 120 - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, ${c}, transparent 68%)` }} />;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(125deg, #0A6B52 0%, #0B4A5E 48%, #1D2F7A 100%)", overflow: "hidden" }}>
      {blob("a", 200, 160, 620, "rgba(62,224,165,0.42)")}
      {blob("b", 1750, 900, 760, "rgba(84,92,255,0.45)")}
      {blob("c", 1200, 60, 480, "rgba(20,160,190,0.35)")}
    </AbsoluteFill>
  );
};

const Subs: React.FC<{ cues: Cue[]; t: number; left?: number; width?: number }> = ({ cues, t, left = 0, width = 1920 }) => {
  const c = cues.find((x) => t >= x[0] && t < x[1]);
  return c ? <div style={{ position: "absolute", left, width, top: 978, textAlign: "center", fontSize: 42, fontWeight: 700, lineHeight: 1.25, whiteSpace: "nowrap", color: "#fff", opacity: seg(t, c[0], 0.1), transform: `translateY(${(1 - seg(t, c[0], 0.18)) * 8}px)` }}>{c[2]}</div> : null;
};

const Ripple: React.FC<{ p: number; size?: number }> = ({ p, size = 170 }) => (p > 0 && p < 1 ? <div style={{ position: "absolute", left: "50%", top: "50%", width: 30 + size * p, height: 30 + size * p, transform: "translate(-50%,-50%)", borderRadius: "50%", border: `5px solid ${C.mint}`, opacity: 1 - p }} /> : null);

const Words: React.FC<{ text: string; t: number; at: number; size: number; width?: number }> = ({ text, t, at, size, width }) => (
  <div style={{ fontSize: size, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.06, color: "#fff", width }}>
    {text.split(" ").map((w, i) => {
      const p = seg(t, at + i * 0.09, 0.5, EASE.back);
      return <span key={i} style={{ display: "inline-block", marginRight: "0.24em", opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * 60}px) rotate(${(1 - p) * 4}deg)` }}>{w}</span>;
    })}
  </div>
);

const Chapter: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const D = durationInFrames / fps;
  const d = scene.data as unknown as Data;
  const from = Math.round(d.open * fps);
  const inn = spring({ frame: f - from + 4, fps, config: { damping: 17, stiffness: 95 } });
  const out = seg(t, D - 0.45, 0.45, EASE.in);
  const ts = d.cam.map((c) => c[0]);
  const cv = (i: number) => interpolate(t, ts, d.cam.map((c) => c[i]), { ...cl, easing: EASE.inOut });
  const ox = cv(1), oy = cv(2), k = WIN.w / cv(3);
  const cut = d.cuts.reduce((m, c) => Math.max(m, t >= c ? 1 - seg(t, c, 0.45) : 0), 0);
  const video = (scale: number, x: number, y: number) => (
    <Sequence from={from} layout="none">
      <OffthreadVideo muted src={staticFile(d.src)} style={{ position: "absolute", left: -x * scale, top: -y * scale, width: 1000 * scale, height: 1000 * scale * VH, maxWidth: "none" }} />
    </Sequence>
  );
  const act = d.boxes.find((b) => t >= b[0] && t < Math.min(b[1], D - 0.5));
  const end = act ? Math.min(act[1], D - 0.5) : 0;
  const p = act ? Math.min(seg(t, act[0], 0.4, EASE.inOut), 1 - seg(t, end - 0.25, 0.25)) : 0;
  const lens = act && act[7] ? p : 0;
  const R = act ? { x: (act[2] - ox) * k - 12, y: (act[3] - oy) * k - 10, w: act[4] * k + 24, h: act[5] * k + 20 } : null;
  const rip = act && act[6] !== null ? interpolate(t, [act[6], act[6] + 0.55], [0, 1], cl) : 0;
  const press = act && act[6] !== null ? Math.max(0, 1 - Math.abs(t - act[6]) / 0.14) : 0;
  const card = 1 - seg(t, d.open - 0.15, 0.3);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      {card > 0 ? (
        <AbsoluteFill style={{ opacity: card, transform: `scale(${1 + (1 - card) * 0.12})` }}>
          {d.bridge ? (
            <div style={{ position: "absolute", left: 180, top: 170 }}>
              <Words text={d.title} t={t} at={0.02} size={104} width={1600} />
              <div style={{ marginTop: 70, marginLeft: 240 }}><FgBridge t={t} line="rgba(255,255,255,0.4)" fill="rgba(4,24,40,0.45)" text="#fff" accent={C.mint} scale={1.35} /></div>
            </div>
          ) : (
            <>
              <div style={{ position: "absolute", left: 150, top: 60, fontSize: 880, lineHeight: 1, fontWeight: 700, color: C.mint, opacity: seg(t, 0, 0.3), transform: `translateX(${(1 - seg(t, 0, 0.6)) * -160}px)` }}>{d.step}</div>
              <div style={{ position: "absolute", left: 800, top: 370 }}><Words text={d.title} t={t} at={0.08} size={128} width={1060} /></div>
            </>
          )}
        </AbsoluteFill>
      ) : null}

      <div style={{ position: "absolute", left: 44, top: 60, opacity: seg(t, d.open, 0.4) * (1 - out) }}>
        <Img src={staticFile("brand/fundgate-logo.png")} style={{ height: 38 }} />
        <div style={{ marginTop: 130, position: "relative" }}>
          <div style={{ position: "absolute", left: 25, top: 26, width: 4, height: 480, background: "rgba(255,255,255,0.25)" }} />
          <div style={{ position: "absolute", left: 25, top: 26, width: 4, height: 160 * (d.step - 1) + (d.step < 4 ? 160 * interpolate(t, [d.open, D], d.prog, cl) : 0), background: C.mint }} />
          {STEPS.map((s, i) => {
            const n = i + 1, on = n === d.step, done = n < d.step;
            return (
              <div key={s} style={{ position: "absolute", top: i * 160, display: "flex", flexDirection: "column", gap: 10, width: 240 }}>
                <div style={{ width: 54, height: 54, borderRadius: 27, background: on || done ? C.mint : "#28567A", color: on || done ? C.ink : "#fff", display: "grid", placeItems: "center", fontSize: 27, fontWeight: 700, boxShadow: on ? "0 0 0 8px rgba(92,242,190,0.25)" : undefined }}>{done ? "✓" : n}</div>
                <div style={{ position: "absolute", left: 68, top: 10, fontSize: 25, fontWeight: on ? 700 : 600, color: on ? "#fff" : C.soft }}>{s}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, perspective: 2200 }}>
        <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, inn * 2) * (1 - out), transform: `translateY(${(1 - inn) * 760 - out * 120}px) rotateX(${(1 - inn) * 38 + out * 10}deg) scale(${(1 - 0.05 * lens) * (1 - 0.035 * cut)})`, transformOrigin: "50% 50%" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 26, overflow: "hidden", background: "#0B0B0B", boxShadow: "0 50px 110px rgba(3,14,32,0.55)" }}>
            <div style={{ position: "absolute", inset: 0, transform: `translateX(${cut * 70}px)`, opacity: 1 - 0.6 * cut }}>{video(k, ox, oy)}</div>
            {R && !act![7] ? (
              <>
                <div style={{ position: "absolute", left: R.x, top: R.y, width: R.w, height: R.h, borderRadius: 16, boxShadow: `0 0 0 4000px rgba(3,12,24,${0.42 * p})` }} />
                <div style={{ position: "absolute", left: R.x, top: R.y, width: R.w, height: R.h, borderRadius: 16, border: `4px solid ${C.mint}`, opacity: p, transform: `scale(${1.12 - 0.12 * p - 0.05 * press})` }}><Ripple p={rip} /></div>
              </>
            ) : null}
            <div style={{ position: "absolute", inset: 0, background: `rgba(3,12,24,${0.68 * lens})` }} />
          </div>
        </div>
        {R && act![7] && p > 0 ? (() => {
          const m = Math.min(1380 / R.w, 2.1, 640 / R.h);
          const w = mix(R.w, R.w * m, p), h = mix(R.h, R.h * m, p), s = k * (w / R.w);
          const x = mix(R.x, (WIN.w - R.w * m) / 2, p), y = mix(R.y, (WIN.h - R.h * m) / 2, p);
          return (
            <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `scale(${1 - 0.04 * press})`, opacity: Math.min(1, p * 5) }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: 24, overflow: "hidden", background: "#111", boxShadow: "0 40px 100px rgba(0,0,0,0.6)" }}>{video(s, act![2] - 12 / k, act![3] - 10 / k)}</div>
              <div style={{ position: "absolute", inset: -3, borderRadius: 27, border: `5px solid ${C.mint}` }} />
              <Ripple p={rip} size={340} />
            </div>
          );
        })() : null}
      </div>
      <Subs cues={d.cues} t={t} left={t > d.open ? WIN.x : 0} width={t > d.open ? WIN.w : 1920} />
    </AbsoluteFill>
  );
};

/** Заставка: строка чата, из которой вырастает отчёт. */
const Intro: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const { cues, tags: g } = scene.data as unknown as Data;
  const out = seg(t, durationInFrames / fps - 0.45, 0.45, EASE.in);
  const q = "Подготовь отчёт за ноябрь";
  const up = seg(t, g.ask - 0.35, 0.7, EASE.inOut);
  const typed = q.slice(0, Math.round(interpolate(t, [g.ask, g.ask + 1.3], [0, q.length], cl)));
  const click = g.send + 1.3;
  const sent = seg(t, click, 0.35, EASE.back);
  const chips: [string, string][] = [["Выручка", "$19 200"], ["Клиенты", "64"], ["Остаток", "$140 000"], ["Файлы", "3 из 3"]];
  return (
    <AbsoluteFill style={{ fontFamily: FONT, opacity: 1 - out, transform: `scale(${1 + out * 0.1})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: mix(300, 90, up), display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${mix(1, 0.62, up)})`, transformOrigin: "50% 0" }}>
        <Img src={staticFile("brand/fundgate-logo.png")} style={{ height: 78, opacity: seg(t, 0, 0.4) }} />
        <div style={{ marginTop: 50, textAlign: "center" }}><Words text="Отчёт фонду прямо из чата" t={t} at={0.15} size={132} width={1000} /></div>
      </div>
      <div style={{ position: "absolute", left: 360, top: 430, width: 1200, height: 110, borderRadius: 55, background: "#fff", boxShadow: "0 30px 80px rgba(3,14,32,0.4)", opacity: up, transform: `translateY(${(1 - up) * 260}px)`, display: "flex", alignItems: "center", padding: "0 24px 0 52px", boxSizing: "border-box", justifyContent: "space-between" }}>
        <div style={{ fontSize: 46, fontWeight: 600, color: C.deep }}>{typed}</div>
        <div style={{ width: 70, height: 70, borderRadius: 35, background: "#0FA47A", display: "grid", placeItems: "center", transform: `scale(${1 - 0.15 * Math.max(0, 1 - Math.abs(t - g.draft + 0.15) / 0.15)})` }}><svg width={34} height={34} viewBox="0 0 24 24"><path d="M12 20V5M5 11l7-7 7 7" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" /></svg></div>
      </div>
      <div style={{ position: "absolute", left: 360, top: 590, width: 1200, display: "flex", gap: 24 }}>
        {chips.map(([a, b], i) => {
          const p = seg(t, g.draft + 0.1 + i * 0.32, 0.5, EASE.back);
          return <div key={a} style={{ flex: 1, background: "rgba(4,24,40,0.55)", borderRadius: 26, padding: "24px 28px", opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * -70}px)` }}><div style={{ fontSize: 28, color: C.soft, fontWeight: 600 }}>{a}</div><div style={{ fontSize: 46, color: "#fff", fontWeight: 700, whiteSpace: "nowrap" }}>{b}</div></div>;
        })}
      </div>
      <div style={{ position: "absolute", left: 660, top: 782, width: 600, height: 108, borderRadius: 30, background: C.mint, color: C.ink, fontSize: 44, fontWeight: 700, display: "grid", placeItems: "center", opacity: seg(t, g.send - 0.2, 0.35), transform: `scale(${(0.8 + 0.2 * seg(t, g.send - 0.2, 0.5, EASE.back)) * (1 - 0.07 * Math.max(0, 1 - Math.abs(t - click) / 0.15))})` }}>{sent > 0 ? "✓ Отправлено" : "Отправить"}<Ripple p={interpolate(t, [click, click + 0.6], [0, 1], cl)} size={520} /></div>
      <Subs cues={cues} t={t} />
    </AbsoluteFill>
  );
};

const Outro: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const t = useT();
  const { cues, tags: g } = scene.data as unknown as Data;
  const mv = seg(t, g.o3 - 0.2, 0.7, EASE.inOut);
  const bub = (a: number, right: boolean, text: string, top: number) => { const p = seg(t, a, 0.5, EASE.back); return <div style={{ position: "absolute", [right ? "right" : "left"]: 300, top, background: right ? C.mint : "#fff", color: C.deep, fontSize: 48, fontWeight: 600, padding: "28px 44px", borderRadius: right ? "40px 40px 10px 40px" : "40px 40px 40px 10px", opacity: Math.min(1, p * 1.6) * (1 - mv), transform: `translateY(${(1 - p) * 60 - mv * 80}px)` }}>{text}</div>; };
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Img src={staticFile("brand/fundgate-logo.png")} style={{ position: "absolute", left: 960 - (mix(52, 110, mv) * 2640) / 502 / 2, top: mix(90, 270, mv), height: mix(52, 110, mv), opacity: seg(t, 0, 0.4) }} />
      {bub(1.0, false, "Не хватает расходов на маркетинг", 270)}
      {bub(g.o1, true, "Вот цифра: $5 200", 440)}
      {bub(g.o2, true, "Проверь ещё раз", 590)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, textAlign: "center", opacity: mv, transform: `translateY(${(1 - mv) * 70}px)` }}>
        <div style={{ fontSize: 48, fontWeight: 600, color: C.soft }}>Остались вопросы? Пишите</div>
        <div style={{ fontSize: 132, fontWeight: 700, letterSpacing: "-0.03em", color: "#fff", marginTop: 10 }}>info@fundgate.uz</div>
      </div>
      <Subs cues={mv > 0.5 ? cues.slice(0, -1) : cues} t={t} />
    </AbsoluteFill>
  );
};

const focus: StyleDefinition = {
  id: "focus",
  theme: { bg: "#0B4A5E", fg: "#fff", muted: C.soft, accent: C.mint, accent2: "#8C93FF", palette: [C.mint, "#8C93FF", "#fff"], surface: "rgba(4,24,40,0.55)", fontDisplay: FONT, fontBody: FONT, weightDisplay: 700, weightBody: 600, glow: 0, radius: 26, shadow: "0 40px 100px rgba(0,0,0,0.5)", person: C.soft, personHighlight: C.mint },
  transition: "none",
  enterFrames: 1,
  exitFrames: 1,
  camera: 0,
  Background,
  shots: { intro: Intro, outro: Outro, chapter: Chapter },
  scenes: {},
  fonts: [{ family: FONT, file: "onest", weights: [400, 500, 600, 700] }],
  music: "calm-pulse.mp3",
};
export default focus;
