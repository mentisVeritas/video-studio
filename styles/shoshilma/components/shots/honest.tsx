// Кадр 9 «honest» (48–54 c): Азиз в кафе честно переводит брату 2 000 000 сум.
// Монтаж: A) через плечо — крупно телефон в руке (48.0–52.9), B) Азиз улыбается (52.9–54.0).
// Слева поверх обоих планов — секундомер «0:00 → 0:05» и титр «Честный перевод — 5 секунд.».
// События (абсолютные секунды): сумма 48.6 · «Перевести» 49.15 · чат Shoshilma 49.35 · вопрос 49.8 ·
// клавиатура 50.25 · печать 50.6–51.55 · отправка 51.66 · «Готово» 52.2 · титр 52.4 · склейка 52.9.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { Icon } from "../../../../src/components";
import { EASE, Float, drift, tween } from "../../../../src/components/Motion";
import { Bokeh, Grade, Vignette } from "../Cinema";
import { CheckCircle, Phone, SCREEN_H, SCREEN_W, ShoshilmaMark, StatusBar, Typing, UI } from "../Phone";
import { Aziz } from "../Aziz";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

interface HonestData {
  amount: string;
  recipient: string;
  question: string;
  answer: string;
  done: string;
  caption: string;
}

// ─────────────────────────── кафе (размытый задний план) ───────────────────────────

const Cafe: React.FC<{ variant: "ots" | "face"; blur: number; shift: number }> = ({ variant, blur, shift }) => {
  const ots = variant === "ots";
  const lamps = ots
    ? [
        { x: 430, y: 110, s: 1 },
        { x: 860, y: 70, s: 0.8 },
        { x: 1560, y: 150, s: 1.1 },
      ]
    : [
        { x: 300, y: 130, s: 1.1 },
        { x: 760, y: 80, s: 0.8 },
        { x: 1840, y: 120, s: 0.9 },
      ];
  const win = ots ? { x: 1240, y: -40, w: 760, h: 760 } : { x: 960, y: 40, w: 900, h: 760 };
  return (
    <AbsoluteFill style={{ transform: `translateX(${shift}px) scale(1.06)`, filter: `blur(${blur}px)` }}>
      {/* стена */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #7A5640 0%, #5A3E2D 45%, #3A281D 100%)" }} />
      {/* большое окно: дневной свет */}
      <div style={{ position: "absolute", left: win.x, top: win.y, width: win.w, height: win.h, background: "linear-gradient(160deg, #FFF8EA 0%, #FFE9C8 55%, #F5CFA0 100%)", borderRadius: 8, opacity: 0.92 }} />
      {[0.33, 0.66].map((k) => (
        <div key={k} style={{ position: "absolute", left: win.x + win.w * k - 9, top: win.y, width: 18, height: win.h, background: "#6E4E38", opacity: 0.8 }} />
      ))}
      <div style={{ position: "absolute", left: win.x, top: win.y + win.h * 0.55, width: win.w, height: 16, background: "#6E4E38", opacity: 0.7 }} />
      {/* деревья за окном — мягкие зелёные пятна */}
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: "absolute", left: win.x + 80 + i * 240, top: win.y + win.h * 0.6, width: 260, height: 200, borderRadius: "50%", background: "#9DB47A", opacity: 0.45 }} />
      ))}
      {/* подвесные лампы */}
      {lamps.map((l, i) => (
        <React.Fragment key={i}>
          <div style={{ position: "absolute", left: l.x - 3, top: -20, width: 6, height: l.y + 20 - 40 * l.s, background: "#2A1C14", opacity: 0.7 }} />
          <div style={{ position: "absolute", left: l.x - 60 * l.s, top: l.y - 40 * l.s, width: 120 * l.s, height: 60 * l.s, borderRadius: `${60 * l.s}px ${60 * l.s}px 8px 8px`, background: "#2E2018" }} />
          <div style={{ position: "absolute", left: l.x - 160 * l.s, top: l.y - 110 * l.s, width: 320 * l.s, height: 320 * l.s, borderRadius: "50%", background: "radial-gradient(circle, #FFE2B0 0%, #FFC27Acc 22%, #FFB87000 65%)" }} />
        </React.Fragment>
      ))}
      {/* растения */}
      {(ots
        ? [
            { x: 40, y: 520, w: 300, h: 380 },
            { x: 210, y: 600, w: 220, h: 280 },
          ]
        : [
            { x: -40, y: 420, w: 360, h: 520 },
            { x: 200, y: 560, w: 240, h: 320 },
          ]
      ).map((p, i) => (
        <div key={i} style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, borderRadius: "48% 52% 40% 60%", background: i ? "#56703F" : "#3F5A2F", opacity: 0.9 }} />
      ))}
      {/* стол/стойка внизу */}
      <div style={{ position: "absolute", left: -100, right: -100, top: ots ? 830 : 900, bottom: -100, background: "linear-gradient(180deg, #8A5E3E 0%, #5A3B26 40%, #2E1E14 100%)" }} />
      <Bokeh world="cafe" seed={ots ? 9 : 4} count={16} blur={14} opacity={0.5} drift={24} />
    </AbsoluteFill>
  );
};

// ─────────────────────────── экран телефона ───────────────────────────

const KB_ROWS = ["йцукенгшщзх", "фывапролджэ", "ячсмитьбю"];
const KB_TOP = SCREEN_H - 290;
const KB_ROW_Y = [KB_TOP + 37, KB_TOP + 99, KB_TOP + 161, KB_TOP + 223];
const keyPos = (ch: string): { x: number; y: number } => {
  const c = ch.toLowerCase().replace("ё", "е");
  if (c === " ") return { x: 167, y: KB_ROW_Y[3] };
  for (let r = 0; r < KB_ROWS.length; r++) {
    const i = KB_ROWS[r].indexOf(c);
    if (i >= 0) {
      if (r < 2) return { x: 4 + i * 35 + 15.5, y: KB_ROW_Y[r] };
      return { x: 48.5 + i * 33 + 14.5, y: KB_ROW_Y[2] };
    }
  }
  return { x: 195, y: KB_ROW_Y[1] };
};

const Keyboard: React.FC<{ y: number; pressed: string | null }> = ({ y, pressed }) => {
  const key = (label: string, x: number, w: number, ry: number, on: boolean, dark = false) => (
    <div
      key={`${label}${x}`}
      style={{
        position: "absolute",
        left: x,
        top: ry - 25,
        width: w,
        height: 50,
        borderRadius: 8,
        background: on ? "#AEB4BD" : dark ? "#B3B9C2" : "#FFFFFF",
        boxShadow: "0 1.5px 0 rgba(0,0,0,0.28)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: label.length > 1 ? 17 : 23,
        color: UI.ink,
        transform: on ? "scale(0.94)" : undefined,
      }}
    >
      {label}
    </div>
  );
  const p = pressed ? pressed.toLowerCase().replace("ё", "е") : null;
  return (
    <div style={{ position: "absolute", left: 0, top: KB_TOP + y, width: SCREEN_W, height: 290, background: "#D3D6DB", zIndex: 20 }}>
      <div style={{ position: "absolute", left: 0, top: -KB_TOP, width: SCREEN_W, height: SCREEN_H }}>
        {KB_ROWS[0].split("").map((c, i) => key(c, 4 + i * 35, 31, KB_ROW_Y[0], p === c))}
        {KB_ROWS[1].split("").map((c, i) => key(c, 4 + i * 35, 31, KB_ROW_Y[1], p === c))}
        {key("⇧", 4, 40, KB_ROW_Y[2], false, true)}
        {KB_ROWS[2].split("").map((c, i) => key(c, 48.5 + i * 33, 29, KB_ROW_Y[2], p === c))}
        {key("⌫", 346, 40, KB_ROW_Y[2], false, true)}
        {key("123", 4, 50, KB_ROW_Y[3], false, true)}
        {key("пробел", 58, 220, KB_ROW_Y[3], p === " ")}
        {key("ввод", 284, 102, KB_ROW_Y[3], false, true)}
      </div>
    </div>
  );
};

/** Пузырь чата крупным шрифтом (как Bubble из набора, но под крупный план). */
const BigBubble: React.FC<{ from: "ai" | "user"; p: number; children: React.ReactNode; top: number }> = ({ from, p, children, top }) => {
  const ai = from === "ai";
  const s = EASE.back(Math.min(1, Math.max(0, p)));
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 16,
        right: 16,
        display: "flex",
        justifyContent: ai ? "flex-start" : "flex-end",
        gap: 10,
        alignItems: "flex-end",
        opacity: Math.min(1, p * 2),
        transform: `translateY(${(1 - s) * 18}px) scale(${0.9 + 0.1 * s})`,
        transformOrigin: ai ? "left bottom" : "right bottom",
      }}
    >
      {ai ? <ShoshilmaMark size={40} /> : null}
      <div
        style={{
          maxWidth: 318,
          background: ai ? UI.bg2 : UI.teal,
          color: ai ? UI.ink : "#fff",
          borderRadius: 24,
          borderBottomLeftRadius: ai ? 7 : 24,
          borderBottomRightRadius: ai ? 24 : 7,
          padding: "14px 18px",
          fontSize: 28,
          fontWeight: 500,
          lineHeight: 1.22,
        }}
      >
        {children}
      </div>
    </div>
  );
};

const Ripple: React.FC<{ x: number; y: number; frame: number; at: number }> = ({ x, y, frame, at }) => {
  const p = (frame - at) / 9;
  if (p < 0 || p > 1) return null;
  const r = 12 + 26 * EASE.out(p);
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: UI.teal, opacity: 0.3 * (1 - p), zIndex: 70 }} />;
};

interface Times {
  AMOUNT: number;
  PRESS: number;
  SHEET: number;
  DOTS: number;
  Q: number;
  KB: number;
  TYPE_A: number;
  TYPE_B: number;
  SEND: number;
  KB_DOWN: number;
  DONE: number;
}

const CHIPS = ["500 000", "1 000 000", "2 000 000"];
const CHIP_POS = [
  { x: 72, y: 458 },
  { x: 190, y: 458 },
  { x: 318, y: 458 },
];
const BTN = { x: 195, y: 752 };
const SEND_POS = { x: 350, y: KB_TOP - 40 };

const Screen: React.FC<{ d: HonestData; frame: number; T: Times }> = ({ d, frame, T }) => {
  const amountP = tween(frame, T.AMOUNT, 8, EASE.back);
  const hasAmount = frame >= T.AMOUNT;
  const press = interpolate(frame, [T.PRESS - 1, T.PRESS + 1, T.PRESS + 4], [0, 1, 0], clamp);
  const sheet = tween(frame, T.SHEET, 8, EASE.out);
  const kbUp = tween(frame, T.KB, 7, EASE.out) * (1 - tween(frame, T.KB_DOWN, 7, EASE.in));
  const typed = Math.floor(interpolate(frame, [T.TYPE_A, T.TYPE_B], [0, d.answer.length], clamp) + 1e-6);
  const sent = frame >= T.SEND;
  const step = (T.TYPE_B - T.TYPE_A) / d.answer.length;
  let pressedKey: string | null = null;
  for (let i = 0; i < d.answer.length; i++) {
    const pf = T.TYPE_A + (i + 1) * step;
    if (frame >= pf - 1.2 && frame < pf + 0.8) pressedKey = d.answer[i];
  }
  const doneP = tween(frame, T.DONE, 14, EASE.out);
  const caretOn = Math.floor(frame / 12) % 2 === 0;

  return (
    <>
      <StatusBar time="13:05" />
      {/* ── экран перевода ── */}
      <div style={{ position: "absolute", inset: 0, background: UI.bg }}>
        <div style={{ position: "absolute", top: 62, left: 22, right: 22, display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="chevron-left" size={32} color={UI.ink} strokeWidth={2.4} />
          <div style={{ fontSize: 30, fontWeight: 700 }}>Перевод</div>
        </div>
        {/* получатель */}
        <div style={{ position: "absolute", top: 136, left: 18, right: 18, background: UI.bg2, borderRadius: 24, padding: "18px 18px", display: "flex", gap: 16, alignItems: "center" }}>
          <div style={{ width: 66, height: 66, borderRadius: 33, background: UI.tealSoft, color: UI.tealDark, fontSize: 32, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {d.recipient.slice(0, 1)}
          </div>
          <div>
            <div style={{ fontSize: 30, fontWeight: 700 }}>{d.recipient}</div>
            <div style={{ fontSize: 20, color: UI.muted, marginTop: 2 }}>Карта •••• 4417</div>
          </div>
        </div>
        {/* сумма */}
        <div style={{ position: "absolute", top: 268, left: 22, right: 22 }}>
          <div style={{ fontSize: 22, color: UI.muted }}>Сумма</div>
          <div style={{ height: 70, display: "flex", alignItems: "center", fontVariantNumeric: "tabular-nums" }}>
            {hasAmount ? (
              <span style={{ fontSize: 46, fontWeight: 700, display: "inline-block", transform: `scale(${0.85 + 0.15 * amountP})`, transformOrigin: "left center", opacity: Math.min(1, amountP * 2) }}>{d.amount}</span>
            ) : (
              <span style={{ fontSize: 46, fontWeight: 700, color: "#C3CAD2" }}>0 сум</span>
            )}
          </div>
          <div style={{ height: 3, borderRadius: 2, background: hasAmount ? UI.teal : UI.line }} />
        </div>
        {/* быстрые суммы */}
        {CHIPS.map((c, i) => {
          const on = i === 2 && hasAmount;
          const w = c.length * 11 + 26;
          return (
            <div
              key={c}
              style={{
                position: "absolute",
                left: CHIP_POS[i].x - w / 2,
                top: CHIP_POS[i].y - 22,
                width: w,
                height: 44,
                borderRadius: 22,
                background: on ? UI.teal : UI.bg2,
                color: on ? "#fff" : UI.ink,
                fontSize: 19,
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {c}
            </div>
          );
        })}
        {/* кнопка */}
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 18,
            top: BTN.y - 38,
            height: 76,
            borderRadius: 22,
            background: hasAmount ? UI.teal : "#A9D9D1",
            color: "#fff",
            fontSize: 27,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${1 - 0.04 * press})`,
          }}
        >
          Перевести
        </div>
        <Ripple x={CHIP_POS[2].x} y={CHIP_POS[2].y} frame={frame} at={T.AMOUNT} />
        <Ripple x={BTN.x} y={BTN.y} frame={frame} at={T.PRESS} />
      </div>

      {/* ── чат Shoshilma (выезжает снизу) ── */}
      {sheet > 0 ? (
        <div style={{ position: "absolute", inset: 0, background: UI.bg, transform: `translateY(${(1 - sheet) * SCREEN_H}px)`, borderRadius: sheet < 1 ? 28 : 0, boxShadow: "0 -10px 40px rgba(0,0,0,0.15)", zIndex: 10 }}>
          <div style={{ position: "absolute", top: 54, left: 0, width: SCREEN_W, height: 92, display: "flex", alignItems: "center", gap: 14, padding: "0 20px", boxSizing: "border-box", borderBottom: `1px solid ${UI.line}` }}>
            <ShoshilmaMark size={56} />
            <div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>Shoshilma</div>
              <div style={{ fontSize: 18, color: UI.tealDark, display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, background: UI.teal }} />
                AI-проверка перевода
              </div>
            </div>
          </div>
          <div style={{ position: "absolute", top: 160, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
            <div style={{ background: UI.bg2, borderRadius: 14, padding: "6px 14px", fontSize: 19, color: UI.muted }}>
              {d.amount} → {d.recipient}
            </div>
          </div>
          {frame >= T.DOTS && frame < T.Q ? (
            <div style={{ position: "absolute", top: 214, left: 16, transform: "scale(1.35)", transformOrigin: "left top" }}>
              <Typing />
            </div>
          ) : null}
          <BigBubble from="ai" p={tween(frame, T.Q, 10, EASE.out)} top={212}>
            {d.question}
          </BigBubble>
          <BigBubble from="user" p={tween(frame, T.SEND, 10, EASE.out)} top={312}>
            {d.answer}
          </BigBubble>
          {/* успех */}
          {frame >= T.DONE ? (
            <div style={{ position: "absolute", top: 440, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <CheckCircle size={124} p={doneP} />
              <div style={{ fontSize: 44, fontWeight: 700, color: UI.ink, opacity: tween(frame, T.DONE + 3, 8), transform: `translateY(${(1 - tween(frame, T.DONE + 3, 10)) * 14}px)` }}>{d.done}</div>
              <div style={{ fontSize: 22, color: UI.muted, opacity: tween(frame, T.DONE + 6, 8) }}>
                {d.amount} · {d.recipient}
              </div>
            </div>
          ) : null}
          {/* поле ввода над клавиатурой */}
          {kbUp > 0 ? (
            <div style={{ position: "absolute", left: 0, top: (1 - kbUp) * 360, width: SCREEN_W, height: SCREEN_H, zIndex: 20 }}>
              <div style={{ position: "absolute", left: 12, right: 72, top: KB_TOP - 66, height: 54, borderRadius: 27, background: UI.bg2, border: `1.5px solid ${UI.teal}`, display: "flex", alignItems: "center", padding: "0 18px", fontSize: 26 }}>
                {sent ? null : d.answer.slice(0, typed)}
                <span style={{ width: 2.5, height: 30, background: UI.teal, marginLeft: 2, opacity: caretOn ? 1 : 0 }} />
              </div>
              <div style={{ position: "absolute", left: SEND_POS.x - 27, top: SEND_POS.y - 27, width: 54, height: 54, borderRadius: 27, background: typed > 0 ? UI.teal : "#A9D9D1", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name="arrow-up" size={30} color="#fff" strokeWidth={2.6} />
              </div>
              <Keyboard y={0} pressed={pressedKey} />
            </div>
          ) : null}
          <Ripple x={SEND_POS.x} y={SEND_POS.y} frame={frame} at={T.SEND} />
        </div>
      ) : null}
    </>
  );
};

// ─────────────────────────── рука ───────────────────────────

const SK = { light: "#E2AE88", base: "#C08663", mid: "#9C6447", dark: "#6A3F2B" };

/** Положение кончика большого пальца (в точках экрана) и сила нажатия. */
const thumbPath = (frame: number, d: HonestData, T: Times) => {
  const rest = { x: 378, y: 660 };
  const hover = { x: 300, y: 650 };
  const step = (T.TYPE_B - T.TYPE_A) / d.answer.length;
  const keys = d.answer.split("").map((c, i) => ({ f: T.TYPE_A + (i + 1) * step, ...keyPos(c) }));
  // сглаживаем «танец» пальца по клавишам (скользящее среднее по 3 клавишам)
  const smooth = keys.map((k, i) => {
    const a = keys[Math.max(0, i - 1)];
    const b = keys[Math.min(keys.length - 1, i + 1)];
    return { f: k.f, x: (a.x + k.x * 2 + b.x) / 4, y: (a.y + k.y * 2 + b.y) / 4 };
  });
  const pts: { f: number; x: number; y: number }[] = [
    { f: 0, ...rest },
    { f: 4, ...rest },
    { f: T.AMOUNT - 1.5, ...CHIP_POS[2] },
    { f: T.AMOUNT + 1, ...CHIP_POS[2] },
    { f: T.PRESS - 1.5, ...BTN },
    { f: T.PRESS + 1, ...BTN },
    { f: T.PRESS + 9, ...hover },
    { f: T.TYPE_A - 4, ...hover },
    { f: T.TYPE_A + step * 0.2, x: smooth[0].x, y: smooth[0].y },
    ...smooth.slice(1),
    { f: T.SEND - 0.5, ...SEND_POS },
    { f: T.SEND + 1.5, ...SEND_POS },
    { f: T.KB_DOWN + 8, ...rest },
  ];
  const fs = pts.map((p) => p.f);
  const ease = { ...clamp, easing: EASE.inOut };
  const x = interpolate(frame, fs, pts.map((p) => p.x), ease);
  const y = interpolate(frame, fs, pts.map((p) => p.y), ease);
  const presses = [T.AMOUNT, T.PRESS, ...keys.map((k) => k.f), T.SEND];
  let pr = 0;
  for (const pf of presses) pr = Math.max(pr, 1 - Math.min(1, Math.abs(frame - pf) / 2));
  return { x, y, pr };
};

const HandBack: React.FC<{ W: number; H: number }> = ({ W, H }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <defs>
      <linearGradient id="hb-palm" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={SK.mid} />
        <stop offset="0.5" stopColor={SK.base} />
        <stop offset="1" stopColor={SK.dark} />
      </linearGradient>
    </defs>
    <ellipse cx={W * 0.52} cy={H * 1.05} rx={W * 0.52} ry={H * 0.11} fill="url(#hb-palm)" />
    {/* пальцы за телефоном (видны у левого края) */}
    {[0.5, 0.6, 0.7, 0.79].map((k, i) => (
      <rect key={i} x={-W * 0.075} y={H * k} width={W * 0.2} height={H * (0.068 - i * 0.004)} rx={H * 0.032} fill={SK.mid} />
    ))}
  </svg>
);

const capsule = (L: number, r1: number, r2: number) => `M0 ${-r1} L${L} ${-r2} A${r2} ${r2} 0 0 1 ${L} ${r2} L0 ${r1} A${r1} ${r1} 0 0 1 0 ${-r1} Z`;

const HandFront: React.FC<{ W: number; H: number; tip: { x: number; y: number }; pr: number }> = ({ W, H, tip, pr }) => {
  // основание большого пальца — справа снизу за краем телефона; палец из двух фаланг со сгибом
  const B = { x: W * 1.12, y: H * 0.95 };
  const rb = W * 0.125;
  const rj = W * 0.092;
  const rt = W * 0.074;
  const dx = tip.x - B.x;
  const dy = tip.y - B.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / dist;
  const uy = dy / dist;
  const E = { x: tip.x + ux * rt * 0.55, y: tip.y + uy * rt * 0.55 };
  // перпендикуляр в сторону «наружу» (вправо-вниз): сгиб сустава
  let nx = -uy;
  let ny = ux;
  if (nx + ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bend = 0.09 * dist;
  const J = { x: B.x + (E.x - B.x) * 0.5 + nx * bend, y: B.y + (E.y - B.y) * 0.5 + ny * bend };
  const seg = (P: { x: number; y: number }, Q: { x: number; y: number }, endR: number) => {
    const L = Math.hypot(Q.x - P.x, Q.y - P.y);
    return { L: Math.max(0, L - endR), a: (Math.atan2(Q.y - P.y, Q.x - P.x) * 180) / Math.PI };
  };
  const s1 = seg(B, J, 0);
  const s2 = seg(J, E, rt);
  const lift = 1 - pr; // палец над экраном: тень дальше
  const sc = 1 - pr * 0.025;
  const thumb = (fill1: string, fill2: string) => (
    <>
      <g transform={`translate(${B.x} ${B.y}) rotate(${s1.a})`}>
        <path d={capsule(s1.L, rb, rj)} fill={fill1} />
      </g>
      <g transform={`translate(${J.x} ${J.y}) rotate(${s2.a})`}>
        <path d={capsule(s2.L, rj, rt)} fill={fill2} />
      </g>
    </>
  );
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id="hf-s1" gradientUnits="userSpaceOnUse" x1="0" y1={-rb} x2="0" y2={rb}>
          <stop offset="0" stopColor={SK.dark} />
          <stop offset="0.32" stopColor={SK.light} />
          <stop offset="0.7" stopColor={SK.base} />
          <stop offset="1" stopColor={SK.dark} />
        </linearGradient>
        <linearGradient id="hf-s2" gradientUnits="userSpaceOnUse" x1="0" y1={-rj} x2="0" y2={rj}>
          <stop offset="0" stopColor={SK.mid} />
          <stop offset="0.32" stopColor={SK.light} />
          <stop offset="0.7" stopColor={SK.base} />
          <stop offset="1" stopColor={SK.dark} />
        </linearGradient>
        <linearGradient id="hf-nail" gradientUnits="userSpaceOnUse" x1="0" y1={-rt * 0.6} x2="0" y2={rt * 0.6}>
          <stop offset="0" stopColor="#F6D9C6" />
          <stop offset="1" stopColor="#D6A487" />
        </linearGradient>
        <radialGradient id="hf-thenar" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor={SK.light} />
          <stop offset="0.6" stopColor={SK.base} />
          <stop offset="1" stopColor={SK.dark} />
        </radialGradient>
        <linearGradient id="hf-finger" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SK.base} />
          <stop offset="0.55" stopColor={SK.light} />
          <stop offset="1" stopColor={SK.mid} />
        </linearGradient>
        <linearGradient id="hf-sleeve" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8E9299" />
          <stop offset="1" stopColor="#3A3D43" />
        </linearGradient>
        <filter id="hf-blur6" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="hf-blur2" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>
      {/* кончики пальцев, обхватывающие левый край */}
      {[0.5, 0.585, 0.67].map((k, i) => (
        <g key={i}>
          <ellipse cx={W * 0.035} cy={H * (k + 0.036)} rx={W * 0.03} ry={H * 0.03} fill="#000" opacity={0.16} filter="url(#hf-blur2)" />
          <rect x={-W * 0.1} y={H * k} width={W * 0.125} height={H * (0.072 - i * 0.003)} rx={H * 0.03} fill="url(#hf-finger)" />
          <path d={`M${-W * 0.07} ${H * (k + 0.012)} C${-W * 0.03} ${H * (k + 0.004)} ${0} ${H * (k + 0.006)} ${W * 0.015} ${H * (k + 0.014)}`} stroke="#FFE3C8" strokeWidth={3} fill="none" opacity={0.35} filter="url(#hf-blur2)" />
        </g>
      ))}
      {/* рукав худи и запястье */}
      <path d={`M${W * 0.8} ${H * 1.25} C${W * 1.0} ${H * 1.06} ${W * 1.3} ${H * 1.0} ${W * 1.7} ${H * 1.04} L${W * 1.8} ${H * 1.4} L${W * 0.85} ${H * 1.4} Z`} fill="url(#hf-sleeve)" />
      {/* тень пальца на экране */}
      <g transform={`translate(${12 + lift * 18} ${16 + lift * 24})`} opacity={0.24} filter="url(#hf-blur6)">
        {thumb("#000", "#000")}
      </g>
      {/* возвышение большого пальца */}
      <ellipse cx={W * 1.17} cy={H * 1.03} rx={W * 0.26} ry={H * 0.12} fill="url(#hf-thenar)" />
      {/* большой палец */}
      <g transform={`translate(${E.x} ${E.y}) scale(${sc}) translate(${-E.x} ${-E.y})`}>
        {thumb("url(#hf-s1)", "url(#hf-s2)")}
        {/* сустав */}
        <ellipse cx={J.x} cy={J.y} rx={rj * 0.9} ry={rj * 0.35} transform={`rotate(${s2.a + 90} ${J.x} ${J.y})`} fill={SK.dark} opacity={0.25} filter="url(#hf-blur2)" />
        <g transform={`translate(${J.x} ${J.y}) rotate(${s2.a})`}>
          <rect x={s2.L - rt * 0.95} y={-rt * 0.58} width={rt * 1.65} height={rt * 1.16} rx={rt * 0.56} fill="url(#hf-nail)" />
          <path d={`M${s2.L - rt * 0.7} ${-rt * 0.32} L${s2.L + rt * 0.35} ${-rt * 0.32}`} stroke="#FFF3EA" strokeWidth={3} strokeLinecap="round" opacity={0.55} filter="url(#hf-blur2)" />
        </g>
      </g>
    </svg>
  );
};

// ─────────────────────────── планы ───────────────────────────

const PhoneShot: React.FC<{ d: HonestData; frame: number; T: Times; cut: number }> = ({ d, frame, T, cut }) => {
  const { fps } = useVideoConfig();
  const cam = EASE.inOut(Math.min(1, frame / cut));
  const focus = tween(frame, 0, 10, EASE.out); // перевод фокуса на телефон
  const PH = 900;
  const PW = (PH * (SCREEN_W + 24)) / (SCREEN_H + 24);
  const bezel = PH * (12 / (SCREEN_H + 24));
  const k = (PW - bezel * 2) / SCREEN_W;
  const tp = thumbPath(frame, d, T);
  const tip = { x: bezel + tp.x * k, y: bezel + tp.y * k };
  const dd = drift("honest-phone", frame, fps, 0.2);
  return (
    <AbsoluteFill>
      <Cafe variant="ots" blur={4 + 8 * focus} shift={-18 * cam} />
      <Grade world="cafe" strength={0.7} />
      {/* затемнение слева под титры */}
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(22,14,9,0.72) 0%, rgba(22,14,9,0.5) 35%, rgba(22,14,9,0) 55%)" }} />
      {/* телефон в руке */}
      <AbsoluteFill style={{ transform: `scale(${1 + 0.03 * cam}) translateX(${-30 * cam}px)`, transformOrigin: "62% 50%" }}>
        <div
          style={{
            position: "absolute",
            left: 1215 - PW / 2 + dd.x * 6,
            top: 108 + dd.y * 5,
            width: PW,
            height: PH,
            transform: `rotate(${-3 + dd.x * 0.4}deg)`,
            transformOrigin: "50% 80%",
            filter: focus < 1 ? `blur(${(1 - focus) * 6}px)` : undefined,
          }}
        >
          <HandBack W={PW} H={PH} />
          <Phone height={PH} glare={0.08}>
            <Screen d={d} frame={frame} T={T} />
          </Phone>
          <HandFront W={PW} H={PH} tip={tip} pr={tp.pr} />
          {/* тёплый свет кафе на руке и корпусе */}
          <div style={{ position: "absolute", left: PW * 0.6, top: PH * 0.7, width: PW * 0.9, height: PH * 0.6, background: "radial-gradient(circle, rgba(255,190,120,0.18) 0%, rgba(255,190,120,0) 70%)", pointerEvents: "none" }} />
        </div>
      </AbsoluteFill>
      {/* передний план: размытая чашка кофе */}
      <div style={{ position: "absolute", left: -60 - 30 * cam, top: 860, width: 380, height: 300, filter: "blur(16px)" }}>
        <div style={{ position: "absolute", left: 20, top: 60, width: 300, height: 240, borderRadius: "0 0 120px 120px", background: "linear-gradient(90deg, #F3E9DE 0%, #CDBBA8 70%, #8C7A69 100%)" }} />
        <div style={{ position: "absolute", left: 20, top: 30, width: 300, height: 70, borderRadius: "50%", background: "#5B3A26" }} />
      </div>
      <Vignette strength={0.4} />
    </AbsoluteFill>
  );
};

const FaceShot: React.FC<{ frame: number }> = ({ frame }) => {
  const cam = tween(frame, 0, 40, EASE.inOut);
  const look = interpolate(frame, [5, 20], [1, 0.3], { ...clamp, easing: EASE.inOut });
  const smile = interpolate(frame, [3, 18], [0.15, 1], { ...clamp, easing: EASE.out });
  return (
    <AbsoluteFill>
      <Cafe variant="face" blur={12} shift={-10 * cam} />
      <Grade world="cafe" strength={0.8} />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(22,14,9,0.7) 0%, rgba(22,14,9,0.45) 35%, rgba(22,14,9,0) 52%)" }} />
      <AbsoluteFill style={{ transform: `scale(${1.0 + 0.025 * cam})`, transformOrigin: "70% 40%" }}>
        <Float seed="aziz-face" amp={4} speed={0.15} style={{ position: "absolute", left: 1010, top: 70 }}>
          <Aziz height={1060} look={look} smile={smile} phone rim="#FFC27A" />
        </Float>
      </AbsoluteFill>
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

// ─────────────────────────── секундомер и титр ───────────────────────────

const Stopwatch: React.FC<{ frame: number; T: Times; show: number }> = ({ frame, T, show }) => {
  const p = interpolate(frame, [T.AMOUNT, T.DONE], [0, 1], clamp);
  const sec = Math.min(5, Math.floor(p * 5 + 1e-6));
  const done = tween(frame, T.DONE, 6);
  const pop = frame >= T.DONE ? 1 + 0.06 * Math.sin(Math.PI * Math.min(1, (frame - T.DONE) / 8)) : 1;
  const R = 74;
  const C = 2 * Math.PI * R;
  const col = done > 0.5 ? "#4CD98A" : "#2BD4BD";
  return (
    <div style={{ position: "absolute", left: 150, top: 250, opacity: show, transform: `translateY(${(1 - show) * 16}px) scale(${pop})`, transformOrigin: "85px 85px", display: "flex", alignItems: "center", gap: 26 }}>
      <svg width={170} height={170} viewBox="0 0 170 170">
        <circle cx={85} cy={85} r={R} fill="rgba(10,6,4,0.45)" stroke="rgba(255,255,255,0.18)" strokeWidth={8} />
        <circle cx={85} cy={85} r={R} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${C * p} ${C}`} transform="rotate(-90 85 85)" />
        <text x={85} y={101} textAnchor="middle" fontFamily="Onest" fontWeight={700} fontSize={46} fill="#fff" style={{ fontVariantNumeric: "tabular-nums" }}>
          0:0{sec}
        </text>
      </svg>
      {done > 0 ? (
        <div style={{ opacity: done, transform: `scale(${0.6 + 0.4 * EASE.back(done)})` }}>
          <Icon name="check" size={64} color="#4CD98A" strokeWidth={3} />
        </div>
      ) : null}
    </div>
  );
};

const Caption: React.FC<{ text: string; p: number }> = ({ text, p }) => {
  const i = text.indexOf("—");
  const a = i >= 0 ? text.slice(0, i + 1) : text;
  const b = i >= 0 ? text.slice(i + 1) : "";
  const q = Math.min(1, Math.max(0, p));
  return (
    <div
      style={{
        position: "absolute",
        left: 150,
        top: 470,
        width: 800,
        fontFamily: "Onest",
        fontWeight: 700,
        fontSize: 78,
        lineHeight: 1.12,
        letterSpacing: "-0.01em",
        color: "#fff",
        opacity: q,
        transform: `translateY(${(1 - EASE.out(q)) * 24}px)`,
        textShadow: "0 3px 18px rgba(0,0,0,0.6)",
      }}
    >
      <span>{a}</span>
      {b ? <span style={{ display: "block", color: "#5FE6D2" }}>{b}</span> : null}
    </div>
  );
};

// ─────────────────────────── кадр ───────────────────────────

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = scene.data as unknown as HonestData;
  const t0 = start / fps;
  const F = (sec: number) => (sec - t0) * fps;
  const T: Times = {
    AMOUNT: F(48.6),
    PRESS: F(49.15),
    SHEET: F(49.35),
    DOTS: F(49.5),
    Q: F(49.8),
    KB: F(50.25),
    TYPE_A: F(50.6),
    TYPE_B: F(51.55),
    SEND: F(51.66),
    KB_DOWN: F(51.8),
    DONE: F(52.2),
  };
  const CUT = Math.round(F(52.9));
  const show = tween(frame, F(48.4), 10);
  return (
    <AbsoluteFill style={{ background: "#24170F", overflow: "hidden" }}>
      {frame < CUT ? <PhoneShot d={d} frame={frame} T={T} cut={CUT} /> : <FaceShot frame={frame - CUT} />}
      <Stopwatch frame={frame} T={T} show={show} />
      <Caption text={d.caption} p={tween(frame, F(52.4), 10)} />
    </AbsoluteFill>
  );
};
export default Shot;
