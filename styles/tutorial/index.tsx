// Видео-инструкция по записи экрана. Правила: styles/tutorial/style.md
// Сцена: запись экрана — в «окне» по центру (1600×900), сверху полоса с прогрессом шагов, снизу полоса субтитров:
// ничто не ложится поверх интерфейса. Перед каждым шагом — анимированная карточка «Шаг N».
import React from "react";
import { AbsoluteFill, Img, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { SceneProps, StyleDefinition } from "../../src/engine/style";
import type { ShotScene } from "../../src/engine/types";
import { EASE } from "../../src/components/Motion";

const G = { bg: "#07090D", green: "#1FC796", green2: "#0FA47A", ink: "#F2F5F8", muted: "#9AA3B2", card: "#12161D", line: "rgba(255,255,255,0.09)" };
const FONT = "Onest";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const seg = (t: number, a: number, d = 0.4, e: (x: number) => number = EASE.out) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: e });
const SHORT_RU = ["Подключить", "Черновик", "Отправка", "Результат"];
/** Надписи дизайна из сценария (поле strings), по умолчанию русские. */
type Str = { steps?: string[]; stepOf?: string; header?: string; accent?: string; chat?: { q: string; a: string; files: string; after: string; btn: string } };
const useStr = () => ((useVideoConfig().props as { strings?: Str }).strings ?? {}) as Str;

/** Окно записи. */
export const VIEW = { x: 160, y: 108, w: 1600, h: 900 };
const SRC_W = 1920;

type Cam = [number, number, number, number];
type Box = [number, number, number, number, number, number, string | null, number | null];

const camAt = (t: number, keys: Cam[]) => {
  if (keys.length === 1) return { cx: keys[0][1], cy: keys[0][2], z: keys[0][3] };
  const ts = keys.map((k) => k[0]);
  const f = (i: number) => interpolate(t, ts, keys.map((k) => k[i]), { ...cl, easing: EASE.inOut });
  return { cx: f(1), cy: f(2), z: f(3) };
};

/** Фон: тёмный, мягкое зелёное свечение, медленная сетка точек. */
const Backdrop: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: G.bg, overflow: "hidden" }}>
    <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1.4px, transparent 1.4px)", backgroundSize: "44px 44px", transform: `translateY(${(t * 6) % 44}px)` }} />
    <div style={{ position: "absolute", left: -200 + noise2D("bk", t * 0.05, 0) * 60, top: -380, width: 1300, height: 900, borderRadius: "50%", background: `radial-gradient(circle, ${G.green}24, transparent 65%)` }} />
    <div style={{ position: "absolute", right: -300, bottom: -460, width: 1300, height: 900, borderRadius: "50%", background: "radial-gradient(circle, rgba(63,123,255,0.14), transparent 65%)" }} />
  </AbsoluteFill>
);

/** Рамка «нажмите сюда» + волна клика. */
const HighlightBox: React.FC<{ b: Box; t: number; k: number }> = ({ b, t, k }) => {
  const [t0, t1, x, y, w, h, label, click] = b;
  const p = Math.min(seg(t, t0, 0.35, EASE.back), 1 - seg(t, t1 - 0.25, 0.25));
  if (p <= 0) return null;
  const pad = 7 / k;
  const breathe = 1 + 0.025 * Math.sin((t - t0) * Math.PI * 0.8);
  const rp = click !== null && t >= click ? Math.min(1, (t - click) / 0.6) : -1;
  return (
    <div style={{ position: "absolute", left: x - pad, top: y - pad, width: w + pad * 2, height: h + pad * 2 }}>
      <div style={{ position: "absolute", inset: 0, opacity: p, transform: `scale(${(0.9 + 0.1 * p) * breathe})`, borderRadius: 12 / k, border: `${3.5 / k}px solid ${G.green}`, boxShadow: `0 0 ${22 / k}px ${G.green}99` }} />
      {rp >= 0 && rp < 1 ? (
        <div style={{ position: "absolute", left: "50%", top: "50%", width: (40 + 140 * rp) / k, height: (40 + 140 * rp) / k, marginLeft: -(40 + 140 * rp) / k / 2, marginTop: -(40 + 140 * rp) / k / 2, borderRadius: "50%", border: `${3 / k}px solid ${G.green}`, background: `${G.green}22`, opacity: 1 - rp }} />
      ) : null}
      {label ? (
        <div style={{ position: "absolute", left: "50%", bottom: "100%", marginBottom: 10 / k, transform: `translateX(-50%) scale(${1 / k})`, transformOrigin: "50% 100%", opacity: p }}>
          <div style={{ whiteSpace: "nowrap", background: G.green, color: "#04140D", fontFamily: FONT, fontWeight: 700, fontSize: 24, padding: "5px 14px", borderRadius: 10, boxShadow: "0 8px 20px rgba(0,0,0,0.35)" }}>{label}</div>
        </div>
      ) : null}
    </div>
  );
};

/** Запись экрана в окне: камера по ключам, рамки, лёгкое «дыхание» камеры. */
const ScreenShot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const d = (scene.data ?? {}) as { src: string; cam?: Cam[]; boxes?: Box[] };
  const still = /\.(png|jpe?g)$/i.test(d.src);
  const srcH = still ? 1200 : 1246;
  const c = camAt(t, d.cam ?? [[0, SRC_W / 2, srcH / 2, 1]]);
  const k = (VIEW.w / SRC_W) * c.z;
  const dx = noise2D("cx", t * 0.12, 0) * 6;
  const dy = noise2D("cy", 0, t * 0.12) * 5;
  const X = Math.min(0, Math.max(VIEW.w - SRC_W * k, VIEW.w / 2 - c.cx * k + dx));
  const Y = Math.min(0, Math.max(VIEW.h - srcH * k, VIEW.h / 2 - c.cy * k + dy));
  const enter = seg(t, 0, 0.5);
  return (
    <AbsoluteFill>
      <Backdrop t={t} />
      <div
        style={{
          position: "absolute",
          left: VIEW.x,
          top: VIEW.y,
          width: VIEW.w,
          height: VIEW.h,
          borderRadius: 22,
          overflow: "hidden",
          background: "#000",
          border: `1.5px solid ${G.line}`,
          boxShadow: `0 40px 90px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03), 0 0 120px ${G.green}14`,
          transform: `scale(${0.985 + 0.015 * enter})`,
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, width: SRC_W, height: srcH, transformOrigin: "0 0", transform: `translate(${X}px, ${Y}px) scale(${k})` }}>
          {still ? <Img src={staticFile(d.src)} style={{ width: SRC_W, height: srcH, display: "block" }} /> : <OffthreadVideo src={staticFile(d.src)} muted style={{ width: SRC_W, height: srcH, display: "block" }} />}
          {(d.boxes ?? []).map((b, i) => (
            <HighlightBox key={i} b={b} t={t} k={k} />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Shield: React.FC<{ size: number; draw?: number }> = ({ size, draw = 1 }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.28, background: `linear-gradient(135deg, ${G.green}, ${G.green2})`, display: "grid", placeItems: "center", boxShadow: `0 ${size * 0.12}px ${size * 0.4}px ${G.green}55`, flex: "none" }}>
    <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke="#04140D" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" pathLength={1} strokeDasharray={`${draw} 1`} />
      <path d="M9 12l2 2 4-4" pathLength={1} strokeDasharray={`${Math.max(0, draw * 2 - 1)} 1`} />
    </svg>
  </div>
);

/** Логотип FundGate (белый, с сайта платформы): знак и полная надпись. */
const Mark: React.FC<{ size: number; p?: number }> = ({ size, p = 1 }) => (
  <Img src={staticFile("brand/fundgate-mark.png")} style={{ height: size, width: "auto", display: "block", opacity: p, transform: `scale(${0.85 + 0.15 * p})`, flex: "none" }} />
);
const Wordmark: React.FC<{ height: number; p?: number }> = ({ height, p = 1 }) => (
  <Img src={staticFile("brand/fundgate-logo.png")} style={{ height, width: "auto", display: "block", opacity: p, transform: `translateY(${(1 - p) * 12}px)` }} />
);

/** Прогресс из 4 шагов (пилюли). */
const Progress: React.FC<{ cur: number; p?: number; size?: number }> = ({ cur, p = 1, size = 1 }) => {
  const steps = useStr().steps;
  return (
  <div style={{ display: "flex", gap: 12 * size, alignItems: "center" }}>
    {(steps ?? SHORT_RU).map((s, i) => {
      const n = i + 1;
      const done = n < cur;
      const on = n === cur;
      const q = Math.min(1, Math.max(0, p * 4 - i * 0.6));
      return (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 * size, padding: `${8 * size}px ${16 * size}px ${8 * size}px ${8 * size}px`, borderRadius: 999, background: on ? `${G.green}22` : "rgba(255,255,255,0.04)", border: `1.5px solid ${on ? G.green : G.line}`, opacity: 0.4 + 0.6 * q, transform: `translateY(${(1 - q) * 8}px)` }}>
          <div style={{ width: 30 * size, height: 30 * size, borderRadius: 999, background: on || done ? G.green : "rgba(255,255,255,0.1)", color: "#04140D", fontWeight: 800, fontSize: 16 * size, display: "grid", placeItems: "center" }}>{done ? "✓" : n}</div>
          <div style={{ fontSize: 22 * size, fontWeight: 700, color: on ? G.ink : G.muted }}>{s}</div>
        </div>
      );
    })}
  </div>
  );
};

/** Карточка «Шаг N» между шагами. */
const StepCard: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const str = useStr();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const d = (scene.data ?? {}) as { step: number; title: string };
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 140 } });
  const tp = seg(t, 0.18, 0.45);
  const out = seg(frame, durationInFrames - 8, 8, EASE.in);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: G.ink }}>
      <Backdrop t={t} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", opacity: 1 - out, transform: `scale(${1 + 0.04 * out})` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div style={{ width: 200, height: 200, borderRadius: 54, background: `linear-gradient(135deg, ${G.green}, ${G.green2})`, display: "grid", placeItems: "center", transform: `scale(${pop}) rotate(${(1 - pop) * -12}deg)`, boxShadow: `0 30px 80px ${G.green}55` }}>
            <div style={{ fontSize: 130, fontWeight: 800, color: "#04140D", lineHeight: 1 }}>{d.step}</div>
          </div>
          <div style={{ overflow: "hidden", padding: "10px 0" }}>
            <div style={{ fontSize: 40, fontWeight: 700, color: G.green, letterSpacing: 4, textTransform: "uppercase", opacity: tp, transform: `translateX(${(1 - tp) * -40}px)` }}>{(str.stepOf ?? "Шаг {n} из 4").replace("{n}", String(d.step))}</div>
            <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.05, maxWidth: 1100, opacity: seg(t, 0.28, 0.45), transform: `translateX(${(1 - seg(t, 0.28, 0.45)) * -60}px)` }}>{d.title}</div>
          </div>
        </div>
        <div style={{ marginTop: 80 }}>
          <Progress cur={d.step} p={seg(t, 0.35, 0.8)} size={1.1} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Мини-чат для заставки: запрос → ответ ассистента. */
const MiniChat: React.FC<{ t: number }> = ({ t }) => {
  const ch = useStr().chat;
  const q = ch?.q ?? "Подготовь отчёт за ноябрь для фонда";
  const typed = q.slice(0, Math.round(interpolate(t, [1.2, 3.0], [0, q.length], cl)));
  const a = seg(t, 3.9, 0.5);
  const dots = t > 3.2 && t < 3.9;
  return (
    <div style={{ width: 640, borderRadius: 28, background: G.card, border: `1.5px solid ${G.line}`, padding: 30, boxShadow: "0 40px 90px rgba(0,0,0,0.55)", fontFamily: FONT, transform: `translateY(${(1 - seg(t, 0.4, 0.7)) * 40}px)`, opacity: seg(t, 0.4, 0.6) }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <div style={{ maxWidth: 480, background: "#232A35", color: G.ink, fontSize: 28, padding: "16px 22px", borderRadius: 20, minHeight: 34 }}>
          {typed}
          {typed.length < q.length ? <span style={{ opacity: Math.floor(t * 3) % 2 ? 1 : 0.2 }}>|</span> : null}
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 24, alignItems: "flex-start" }}>
        <div style={{ width: 52, height: 52, borderRadius: 16, background: "#1B212B", border: `1.5px solid ${G.line}`, display: "grid", placeItems: "center", flex: "none" }}>
          <Mark size={30} />
        </div>
        {dots ? (
          <div style={{ display: "flex", gap: 8, padding: "18px 4px" }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 12, height: 12, borderRadius: 6, background: G.green, opacity: 0.35 + 0.65 * Math.abs(Math.sin(t * 4 + i)) }} />
            ))}
          </div>
        ) : (
          <div style={{ opacity: a, transform: `translateY(${(1 - a) * 10}px)`, color: G.ink, fontSize: 26, lineHeight: 1.4 }}>
            <div>
              {ch?.a ?? "Черновик за ноябрь готов:"} <b style={{ color: G.green }}>{ch?.files ?? "3 из 3"}</b> {ch?.after ?? "файлов"}
            </div>
            <div style={{ marginTop: 12, display: "inline-flex", alignItems: "center", gap: 10, background: G.green, color: "#04140D", fontWeight: 700, padding: "10px 18px", borderRadius: 12, transform: `scale(${0.9 + 0.1 * seg(t, 4.4, 0.4, EASE.back)})` }}>{ch?.btn ?? "✓ Отправить фондам"}</div>
          </div>
        )}
      </div>
    </div>
  );
};

/** Заставка и финал. */
const Card: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const d = (scene.data ?? {}) as { title: string; sub?: string; points?: string[]; contact?: string };
  const intro = !d.contact;
  const words = d.title.split(" ");
  const acc = useStr().accent ?? "AI|данных";
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: G.ink }}>
      <Backdrop t={t} />
      <AbsoluteFill style={{ padding: "0 140px", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <Wordmark height={64} p={seg(t, 0.05, 0.6)} />
          {d.sub ? <div style={{ fontSize: 32, fontWeight: 600, color: G.muted, opacity: seg(t, 0.4, 0.5), paddingTop: 8 }}>{d.sub}</div> : null}
        </div>
        <div style={{ fontSize: intro ? 92 : 84, fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.02em", marginTop: 36, maxWidth: intro ? 1000 : 1500 }}>
          {words.map((w, i) => {
            const q = seg(t, 0.3 + i * 0.07, 0.45, EASE.back);
            return (
              <span key={i} style={{ display: "inline-block", marginRight: "0.25em", opacity: Math.min(1, q * 1.5), transform: `translateY(${(1 - q) * 40}px)`, color: new RegExp(acc).test(w) ? G.green : G.ink }}>
                {w}
              </span>
            );
          })}
        </div>
        <div style={{ marginTop: 48, display: "grid", gap: 20, maxWidth: intro ? 980 : 1500 }}>
          {(d.points ?? []).map((p, i) => {
            const q = seg(t, (intro ? 4.6 : 1.0) + i * 0.45, 0.45);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 38, fontWeight: 600, opacity: q, transform: `translateX(${(1 - q) * -30}px)` }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: `${G.green}22`, border: `2px solid ${G.green}`, color: G.green, display: "grid", placeItems: "center", fontSize: 20, fontWeight: 800, flex: "none" }}>✓</div>
                {p}
              </div>
            );
          })}
        </div>
        {d.contact ? <div style={{ marginTop: 56, fontSize: 52, fontWeight: 800, color: G.green, opacity: seg(t, 2.6, 0.5), transform: `scale(${0.9 + 0.1 * seg(t, 2.6, 0.5, EASE.back)})`, transformOrigin: "0 50%" }}>{d.contact}</div> : null}
      </AbsoluteFill>
      {intro ? (
        <div style={{ position: "absolute", right: 140, top: 250 }}>
          <MiniChat t={t} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Полоса сверху (логотип + прогресс шагов) на кадрах записи; субтитры снизу — всегда, вне окна записи. */
const Overlay: React.FC = () => {
  const str = useStr();
  const frame = useCurrentFrame();
  const { fps, props } = useVideoConfig();
  const t = frame / fps;
  const sc = props as unknown as { scenes: { duration: number; shot?: string; data?: { step?: number } }[]; subs?: { start: number; end: number; text: string }[] };
  let acc = 0;
  let cur: { step: number; shot: string; start: number } | null = null;
  for (const s of sc.scenes) {
    if (t >= acc && t < acc + s.duration) {
      cur = { step: s.data?.step ?? 0, shot: s.shot ?? "", start: acc };
      break;
    }
    acc += s.duration;
  }
  const showBar = !!cur && (cur.shot === "clip" || cur.shot === "still") && cur.step > 0;
  const sub = (sc.subs ?? []).find((x) => t >= x.start && t < x.end);
  const sp = sub ? Math.min(seg(t, sub.start, 0.12), 1 - seg(t, sub.end - 0.1, 0.1)) : 0;
  const onCard = cur && !(cur.shot === "clip" || cur.shot === "still");
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: FONT }}>
      {showBar && cur ? (
        <div style={{ position: "absolute", left: VIEW.x, right: 1920 - VIEW.x - VIEW.w, top: 26, height: 60, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Wordmark height={34} />
            <div style={{ fontSize: 26, fontWeight: 500, color: G.muted, paddingTop: 4 }}>{str.header ?? "· отчёт через AI"}</div>
          </div>
          <Progress cur={cur.step} size={0.82} />
        </div>
      ) : null}
      {sub ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: onCard ? undefined : VIEW.y + VIEW.h + 14, bottom: onCard ? 54 : undefined, display: "flex", justifyContent: "center", opacity: sp, transform: `translateY(${(1 - sp) * 8}px)` }}>
          <div style={{ maxWidth: 1600, textAlign: "center", fontSize: 38, lineHeight: 1.2, fontWeight: 600, color: "#fff", whiteSpace: "nowrap" }}>{sub.text}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const tutorial: StyleDefinition = {
  id: "tutorial",
  theme: {
    bg: G.bg,
    fg: G.ink,
    muted: G.muted,
    accent: G.green,
    accent2: "#F2C14E",
    palette: [G.green, "#3F7BFF", "#F2C14E", "#A78BFA", "#FF6B8B"],
    surface: G.card,
    fontDisplay: FONT,
    fontBody: FONT,
    weightDisplay: 700,
    weightBody: 600,
    glow: 0,
    radius: 20,
    shadow: "0 20px 50px rgba(0,0,0,0.4)",
    person: G.muted,
    personHighlight: G.green,
  },
  transition: "push",
  enterFrames: 12,
  exitFrames: 8,
  camera: 0,
  Background: () => <AbsoluteFill style={{ background: G.bg }} />,
  Overlay,
  shots: { clip: ScreenShot, still: ScreenShot, intro: Card, outro: Card, step: StepCard },
  scenes: {},
  fonts: [{ family: "Onest", file: "onest", weights: [400, 500, 600, 700] }],
  music: "bright-pluck.mp3",
  subtitles: { position: "bottom", box: false },
};

export default tutorial;
