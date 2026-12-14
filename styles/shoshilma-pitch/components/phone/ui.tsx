// Копия интерфейса MyBank + Shoshilma из реального демо (https://shoshilma-demo-0512.web.app, index.html):
// те же CSS-значения, вёрстка, шрифт Inter, SVG-иконки и тексты. Экран 396×856 (внутренняя область .phone).
// Анимации — только функции времени (секунды), без CSS-анимаций: всё резко при любом наезде.
import React from "react";
import { Easing, interpolate } from "remotion";

export const SW = 396;
export const SH = 856;

/** :root реального приложения. */
export const C = {
  bg: "#f4f6fa",
  card: "#ffffff",
  ink: "#0d1526",
  muted: "#7a8499",
  line: "#e8ecf3",
  soft: "#eef1f7",
  bank: "#2f5bea",
  bank2: "#5b7cff",
  bankSoft: "#eaf0ff",
  sh: "#0fa47a",
  sh2: "#0b7d5d",
  shSoft: "#e7f7f1",
  ok: "#12a46b",
  warn: "#f2a20c",
  bad: "#e5484d",
  shadow: "0 1px 2px rgba(13,21,38,.04), 0 6px 20px rgba(13,21,38,.06)",
  r: 18,
};
export const FONT = 'Inter, -apple-system, "SF Pro Text", "Segoe UI", Roboto, sans-serif';

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RISE = Easing.bezier(0.2, 0.8, 0.2, 1);
const POP = Easing.bezier(0.2, 1.4, 0.4, 1);

/** @keyframes rise (opacity 0→1, translateY 10→0), cubic-bezier(.2,.8,.2,1). t0 — момент появления. */
export const rise = (t: number, t0: number, dur = 0.35, dy = 10): React.CSSProperties => {
  if (t < t0) return { opacity: 0, transform: `translateY(${dy}px)` };
  const p = interpolate(t, [t0, t0 + dur], [0, 1], { ...cl, easing: RISE });
  return { opacity: p, transform: `translateY(${(1 - p) * dy}px)` };
};
/** @keyframes pop (.5s cubic-bezier(.2,1.4,.4,1)): scale .4→1, opacity 0→1. */
export const pop = (t: number, t0: number, dur = 0.5) => {
  const p = interpolate(t, [t0, t0 + dur], [0, 1], { ...cl, easing: POP });
  const o = interpolate(t, [t0, t0 + dur * 0.6], [0, 1], cl);
  return { scale: 0.4 + 0.6 * p, opacity: o };
};
/** Нажатие кнопки (:active scale .98) вокруг момента at. */
export const pressScale = (t: number, at: number, depth = 0.02) => 1 - depth * Math.max(0, 1 - Math.abs(t - at) / 0.09);

/** Пробелы как у toLocaleString("ru-RU"): неразрывные. */
export const fmt = (s: string) => s.replace(/ /g, " ");

/* ------------------------------------------------------------------ */
/* Иконки (SVG из исходника) */

type SvgP = { size?: number; color?: string; sw?: number };
const S: React.FC<SvgP & { children: React.ReactNode; fill?: string }> = ({ size = 18, color = C.ink, sw = 2.2, children, fill = "none" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", flex: "none" }}>
    {children}
  </svg>
);
export const IcBank: React.FC<SvgP> = (p) => (
  <S size={15} color="#fff" sw={2.4} {...p}>
    <path d="M3 10l9-6 9 6" />
    <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
    <path d="M3 20h18" />
  </S>
);
export const IcShield: React.FC<SvgP> = (p) => (
  <S size={15} color="#fff" sw={2.4} {...p}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </S>
);
export const IcShieldSm: React.FC<SvgP> = (p) => (
  <S size={13} color="#fff" sw={2.6} {...p}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
  </S>
);
export const IcBack: React.FC = () => (
  <S size={18} sw={2.4}>
    <path d="M15 5l-7 7 7 7" />
  </S>
);
export const IcChevR: React.FC = () => (
  <S size={18} color="#a3abbd" sw={2.4}>
    <path d="M9 5l7 7-7 7" />
  </S>
);
export const IcCard: React.FC = () => (
  <S size={18} color={C.bank}>
    <rect x="3" y="6" width="18" height="13" rx="3" />
    <path d="M3 10h18M7 15h3" />
  </S>
);
export const IcScan: React.FC = () => (
  <S size={20} color="#a3abbd" sw={2}>
    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M4 12h16" />
  </S>
);
export const IcOk: React.FC = () => (
  <S size={20} color="#12a46b" sw={2.6}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </S>
);
export const IcLock: React.FC = () => (
  <S size={13} color="#7a8499" sw={2.4}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </S>
);
export const IcMic: React.FC<{ color?: string }> = ({ color = C.bank }) => (
  <S size={20} color={color}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </S>
);
export const IcArrow: React.FC = () => (
  <S size={20} color="#fff" sw={2.4}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </S>
);
/** CHECK_SVG / STOP_SVG итогового экрана. */
export const IcCheckBig: React.FC<{ draw?: number }> = ({ draw = 1 }) => (
  <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={`${draw} 1`} />
  </svg>
);
export const IcStopBig: React.FC = () => (
  <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M6 6l12 12" />
  </svg>
);

const TAB_ICONS: Record<string, React.ReactNode> = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  transfer: <path d="M7 7h13l-4-4M17 17H4l4 4" />,
  pay: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 10h18" />
    </>
  ),
  history: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="19" cy="12" r="1.6" fill="currentColor" />
    </>
  ),
};

/* ------------------------------------------------------------------ */
/* Шапка: statusbar, nav (назад · бренд · аватар), подзаголовок и заголовок */

export type HeaderMode = "transfer" | "verify" | "otp" | "ok" | "stop";
export const Header: React.FC<{ mode: HeaderMode; sub?: string; title?: string }> = ({ mode, sub, title }) => {
  const sh = mode !== "transfer";
  const logoBg = mode === "stop" ? C.bad : mode === "ok" ? C.ok : sh ? C.sh : C.bank;
  const titleColor = mode === "stop" ? C.bad : mode === "ok" ? C.ok : C.ink;
  const T = { transfer: "Перевод на карту", verify: "Проверка перевода", stop: "Перевод остановлен", ok: "Перевод выполнен", otp: "Подтверждение" }[mode];
  return (
    <div style={{ position: "relative", background: C.bg, padding: "0 18px 10px", zIndex: 5, flex: "none" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 46, padding: "6px 12px 0", fontSize: 15, fontWeight: 600, letterSpacing: -0.2 }}>
        <span>9:41</span>
        <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <svg width="18" height="12" viewBox="0 0 18 12" fill={C.ink}>
            <rect x="0" y="8" width="3" height="4" rx="1" />
            <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
            <rect x="10" y="3" width="3" height="9" rx="1" />
            <rect x="15" y="0" width="3" height="12" rx="1" />
          </svg>
          <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke={C.ink} strokeWidth="1.8" strokeLinecap="round">
            <path d="M1.5 4.2a9.5 9.5 0 0 1 13 0" />
            <path d="M4 6.9a6 6 0 0 1 8 0" />
            <circle cx="8" cy="9.8" r="1.2" fill={C.ink} stroke="none" />
          </svg>
          <svg width="26" height="13" viewBox="0 0 26 13" fill="none">
            <rect x=".5" y=".5" width="22" height="12" rx="3.5" stroke={C.ink} opacity=".4" />
            <rect x="2.5" y="2.5" width="16" height="8" rx="2" fill={C.ink} />
            <rect x="23.5" y="4.5" width="2" height="4" rx="1" fill={C.ink} opacity=".4" />
          </svg>
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 44 }}>
        <div style={{ width: 38, height: 38, borderRadius: "50%", background: C.card, boxShadow: C.shadow, display: "grid", placeItems: "center" }}>
          <IcBack />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 15 }}>
          <div style={{ width: 26, height: 26, borderRadius: 8, background: logoBg, display: "grid", placeItems: "center" }}>{sh ? <IcShield /> : <IcBank />}</div>
          <span>{sh ? "Shoshilma" : "MyBank"}</span>
        </div>
        <div style={{ width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 700, color: "#fff", background: "linear-gradient(135deg, #f4b267, #e27a4f)" }}>Д</div>
      </div>
      <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 13, color: C.muted, fontWeight: 500, fontVariantNumeric: sh ? "tabular-nums" : undefined }}>{sub ?? "Платежи и переводы"}</div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.6, lineHeight: 1.15, color: titleColor }}>{title ?? T}</div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Экран «Перевод на карту» */

export interface Recipient {
  name: string;
  bank: string;
  last4: string;
  number: string;
  color: string;
}
/** Получатели из PRESETS/KNOWN исходника. */
export const recipientOf = (name: string, card: string): Recipient => {
  const last4 = (card.match(/(\d{4})\s*$/) ?? [, "0000"])[1] as string;
  const bank = card.split(/\s/)[0] || "Uzcard";
  const known: Record<string, { number: string; color: string }> = {
    "4417": { number: "8600 1234 5678 4417", color: "linear-gradient(135deg,#f08a5d,#d9534f)" },
    "0912": { number: "9860 9876 5432 0912", color: "linear-gradient(135deg,#5b8def,#3a5fc8)" },
  };
  const k = known[last4] ?? { number: `•••• •••• •••• ${last4}`, color: "linear-gradient(135deg,#9aa6bd,#66728b)" };
  return { name, bank, last4, number: k.number, color: k.color };
};
const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

const GroupLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ fontSize: 13, fontWeight: 600, color: C.muted, margin: "16px 4px 8px" }}>{children}</div>;
const card: React.CSSProperties = { background: C.card, borderRadius: C.r, boxShadow: C.shadow };

export const TransferForm: React.FC<{
  rc: Recipient;
  amount: string;
  balance: string;
  /** Панель «Shoshilma наблюдает» (null — нет). */
  watch?: React.ReactNode;
}> = ({ rc, amount, balance, watch }) => (
  <div>
    <GroupLabel>Откуда</GroupLabel>
    <div style={{ ...card, display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }}>
      <div style={{ width: 52, height: 34, borderRadius: 7, position: "relative", flex: "none", overflow: "hidden", background: "linear-gradient(125deg, #5b7cff 0%, #2f5bea 50%, #1a2f8f 100%)" }}>
        <div style={{ position: "absolute", width: 40, height: 40, borderRadius: "50%", right: -14, top: -16, background: "rgba(255,255,255,.18)" }} />
        <span style={{ position: "absolute", left: 6, bottom: 4, fontSize: 9, color: "#fff", fontWeight: 700, letterSpacing: 0.5, lineHeight: 1.45 }}>2048</span>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, color: C.muted }}>Uzcard •• 2048</div>
        <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: -0.3, fontVariantNumeric: "tabular-nums" }}>
          {fmt(balance)} <small style={{ fontSize: 14, color: C.muted, fontWeight: 600 }}>сум</small>
        </div>
      </div>
      <IcChevR />
    </div>

    <GroupLabel>Кому</GroupLabel>
    <div style={{ ...card, padding: "12px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 11, background: C.bankSoft, display: "grid", placeItems: "center", flex: "none" }}>
          <IcCard />
        </div>
        <div style={{ flex: 1, fontSize: 18, fontWeight: 600, padding: "4px 0", fontVariantNumeric: "tabular-nums", letterSpacing: 0.3, lineHeight: "normal" }}>{rc.number}</div>
        <IcScan />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.line}` }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", display: "grid", placeItems: "center", color: "#fff", fontWeight: 700, fontSize: 13, background: rc.color, flex: "none" }}>{initials(rc.name)}</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{rc.name}</div>
          <div style={{ fontSize: 12, color: C.muted }}>
            {rc.bank} •• {rc.last4}
          </div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <IcOk />
        </div>
      </div>
    </div>

    <GroupLabel>Сумма</GroupLabel>
    <div style={{ ...card, padding: "12px 14px" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <div style={{ flex: 1, fontSize: 32, fontWeight: 800, letterSpacing: -0.8, padding: "4px 0", fontVariantNumeric: "tabular-nums", lineHeight: "normal" }}>{fmt(amount)}</div>
        <span style={{ fontSize: 18, color: C.muted, fontWeight: 700 }}>сум</span>
      </div>
      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>
        Комиссия <b style={{ color: C.ok, fontWeight: 600 }}>0 сум</b> · между картами Узбекистана
      </div>
      <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
        {["100 000", "500 000", "1 млн"].map((x) => (
          <div key={x} style={{ flex: 1, background: C.soft, borderRadius: 10, padding: "8px 0", fontSize: 13, fontWeight: 600, textAlign: "center", lineHeight: "normal" }}>
            {fmt(x)}
          </div>
        ))}
      </div>
    </div>
    {watch}
  </div>
);

/** Панель «Shoshilma наблюдает в фоне» (компактная: верхняя строка + строка о получателе). */
export const Watch: React.FC<{ pill?: { text: string; kind: "go" | "ask" }; rtype?: React.ReactNode; rkind?: "relative" | "watch"; style?: React.CSSProperties }> = ({ pill, rtype, rkind = "relative", style }) => (
  <div style={{ ...card, marginTop: 10, padding: "12px 14px", ...style }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 24, height: 24, borderRadius: 7, background: C.sh, display: "grid", placeItems: "center", flex: "none" }}>
        <IcShieldSm />
      </div>
      <b style={{ fontSize: 13.5, flex: 1 }}>Shoshilma наблюдает в фоне</b>
      {pill ? (
        <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 9px", borderRadius: 20, background: pill.kind === "go" ? C.shSoft : "#fff4e0", color: pill.kind === "go" ? C.sh2 : "#9a6300", whiteSpace: "nowrap" }}>{pill.text}</span>
      ) : null}
    </div>
    {rtype ? (
      <div style={{ marginTop: 10, fontSize: 12.5, padding: "8px 10px", borderRadius: 12, background: rkind === "relative" ? C.shSoft : "#fdecec", color: rkind === "relative" ? C.ink : "#8f1d22" }}>{rtype}</div>
    ) : null}
  </div>
);

/** Липкий блок с кнопкой «Перевести» и подсказкой. */
export const SendBar: React.FC<{ press?: number; sending?: boolean }> = ({ press = 1, sending = false }) => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "14px 16px 16px", background: `linear-gradient(180deg, rgba(244,246,250,0) 0%, ${C.bg} 28%)`, zIndex: 3 }}>
    <Btn press={press} disabled={sending}>
      {sending ? "Отправляем…" : "Перевести"}
    </Btn>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 12, color: C.muted, marginTop: 10 }}>
      <IcLock />
      Сначала проверка Shoshilma, затем SMS-код
    </div>
  </div>
);

export const Btn: React.FC<{ children: React.ReactNode; press?: number; disabled?: number | boolean; style?: React.CSSProperties }> = ({ children, press = 1, disabled = 0, style }) => {
  const dis = typeof disabled === "boolean" ? (disabled ? 1 : 0) : disabled;
  return (
    <div
      style={{
        width: "100%",
        padding: 16,
        borderRadius: 16,
        fontSize: 17,
        fontWeight: 700,
        color: "#fff",
        textAlign: "center",
        background: C.bank,
        boxShadow: "0 10px 24px rgba(47,91,234,.32)",
        transform: `scale(${press})`,
        opacity: 1 - 0.4 * dis,
        lineHeight: "normal",
        boxSizing: "border-box",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Таб-бар и композер чата */

export const TabBar: React.FC = () => (
  <div style={{ display: "flex", justifyContent: "space-around", padding: "8px 6px 10px", background: "rgba(255,255,255,.94)", borderTop: `1px solid ${C.line}`, flex: "none" }}>
    {[
      ["home", "Главная"],
      ["transfer", "Переводы"],
      ["pay", "Платежи"],
      ["history", "История"],
      ["more", "Ещё"],
    ].map(([k, l]) => (
      <div key={k} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, fontSize: 10.5, fontWeight: 600, color: k === "transfer" ? C.bank : "#a3abbd", minWidth: 60 }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {TAB_ICONS[k]}
        </svg>
        {l}
      </div>
    ))}
  </div>
);

/** Волна записи (.wave i: 3px, высота 5↔20 px, период .9 c, задержка i·0.07 c). */
const RecWave: React.FC<{ t: number; n?: number }> = ({ t, n = 22 }) => (
  <div style={{ display: "flex", gap: 3, alignItems: "center", height: 22, flex: 1 }}>
    {Array.from({ length: n }).map((_, i) => {
      const ph = (((t - i * 0.07) / 0.9) % 1 + 1) % 1;
      const h = 5 + 15 * (0.5 - 0.5 * Math.cos(ph * 2 * Math.PI));
      return <i key={i} style={{ width: 3, height: h, borderRadius: 3, background: C.bad, display: "block" }} />;
    })}
  </div>
);

export const Composer: React.FC<{ t: number; rec?: { t0: number; state: string } | null; micPress?: number }> = ({ t, rec, micPress = 1 }) => {
  const recSec = rec ? Math.max(0, Math.min(9, Math.floor(t - rec.t0))) : 0;
  // .mic.rec — pulse 1s: мягкое кольцо 0..8px
  const pulse = rec ? Math.sin((((t - rec.t0) % 1) / 1) * Math.PI) : 0;
  return (
    <div style={{ display: "flex", gap: 8, padding: "10px 12px 12px", background: "rgba(255,255,255,.94)", borderTop: `1px solid ${C.line}`, flex: "none" }}>
      {rec ? (
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, padding: "0 14px", borderRadius: 24, background: "#fff0f0", color: C.bad, fontWeight: 700, fontSize: 14 }}>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>0:0{recSec}</span>
          <RecWave t={t} />
          <span>{rec.state}</span>
        </div>
      ) : (
        <div style={{ flex: 1, fontSize: 16, padding: "12px 16px", borderRadius: 24, border: `1px solid ${C.line}`, background: C.bg, color: "#757575", whiteSpace: "nowrap", overflow: "hidden", lineHeight: "normal" }}>Напишите или скажите голосом…</div>
      )}
      <div style={{ width: 46, height: 46, borderRadius: "50%", background: rec ? C.bad : C.soft, display: "grid", placeItems: "center", flex: "none", transform: `scale(${micPress})`, boxShadow: rec ? `0 0 0 ${8 * pulse}px rgba(229,72,77,${0.45 * (1 - pulse)})` : undefined }}>
        <IcMic />
      </div>
      <div style={{ width: 46, height: 46, borderRadius: "50%", background: C.bank, display: "grid", placeItems: "center", flex: "none" }}>
        <IcArrow />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Экран проверки: карточка риска, разделитель, чат */

export const Risk: React.FC<{ t: number; t0: number; signals: string[]; score?: number }> = ({ t, t0, signals, score = 100 }) => {
  const ARC = 2 * Math.PI * 26;
  const p = interpolate(t, [t0 + 0.06, t0 + 1.06], [0, 1], { ...cl, easing: RISE });
  return (
    <div style={{ ...card, padding: 16, margin: "6px 0 14px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: C.bad }} />
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 64, height: 64, flex: "none", position: "relative" }}>
          <svg width="64" height="64" style={{ transform: "rotate(-90deg)", display: "block" }}>
            <circle cx="32" cy="32" r="26" stroke="#eef1f7" strokeWidth="7" fill="none" />
            <circle cx="32" cy="32" r="26" stroke={C.bad} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={ARC} strokeDashoffset={ARC * (1 - (p * score) / 100)} />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 19, color: C.bad }}>{score}</div>
        </div>
        <div>
          <div style={{ fontSize: 15.5, fontWeight: 700 }}>Почему перевод на паузе</div>
          <div style={{ margin: "2px 0 0", fontSize: 13, color: C.muted }}>Риск {score} из 100 — сработали условия ниже</div>
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
        {signals.map((s) => (
          <span key={s} style={{ fontSize: 12, padding: "5px 10px", borderRadius: 20, background: "#fdecec", color: "#b42328", fontWeight: 600 }}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
};

export const Divider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.muted, fontSize: 12, fontWeight: 600, margin: "6px 4px 12px" }}>
    <div style={{ flex: 1, height: 1, background: C.line }} />
    {children}
    <div style={{ flex: 1, height: 1, background: C.line }} />
  </div>
);

/** Аватар агента (.bot): круг-градиент со щитом. */
export const Bot: React.FC = () => (
  <div style={{ width: 30, height: 30, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: `linear-gradient(135deg, ${C.sh}, ${C.sh2})`, boxShadow: "0 4px 10px rgba(15,164,122,.3)" }}>
    <IcShield />
  </div>
);

/** Сообщение агента. who — подпись (в UI «SHOSHILMA»). */
export const AgentMsg: React.FC<{ who?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ who = "SHOSHILMA", children, style }) => (
  <div style={{ display: "flex", gap: 8, alignItems: "flex-end", ...style }}>
    <Bot />
    <div style={{ maxWidth: "82%", padding: "11px 14px", borderRadius: 18, borderBottomLeftRadius: 6, whiteSpace: "pre-wrap", fontSize: 15, background: C.card, boxShadow: C.shadow }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: C.sh, marginBottom: 3, letterSpacing: 0.5 }}>{who}</div>
      {children}
    </div>
  </div>
);

/** Три точки «печатает» (blink 1.2s, задержки .2s). */
export const Dots: React.FC<{ t: number }> = ({ t }) => (
  <span style={{ display: "inline-flex", gap: 4, padding: "4px 2px" }}>
    {[0, 1, 2].map((i) => {
      const ph = ((((t - i * 0.2) / 1.2) % 1) + 1) % 1;
      const k = ph < 0.4 ? ph / 0.4 : ph < 0.8 ? 1 - (ph - 0.4) / 0.4 : 0;
      return <i key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#aab3c5", opacity: 0.3 + 0.7 * k, transform: `translateY(${-3 * k}px)`, display: "block" }} />;
    })}
  </span>
);

/** Голосовое сообщение пользователя: строка 🎤 + мини-волна + «расшифровка», затем текст. */
export const UserVoiceMsg: React.FC<{ t: number; sec: number; live?: boolean; children: React.ReactNode }> = ({ t, sec, live = false, children }) => (
  <div style={{ alignSelf: "flex-end", maxWidth: "82%", padding: "11px 14px", borderRadius: 18, borderBottomRightRadius: 6, whiteSpace: "pre-wrap", fontSize: 15, color: "#fff", background: C.bank }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, opacity: 0.85, marginBottom: 4, fontWeight: 600 }}>
      <span>🎤 0:0{sec}</span>
      <span style={{ display: "flex", gap: 2, alignItems: "center" }}>
        {Array.from({ length: 14 }).map((_, i) => {
          const base = 4 + ((i * 7) % 11);
          const h = live ? 4 + (base - 4) * (0.45 + 0.55 * Math.abs(Math.sin(t * 5.1 + i * 1.3))) : base;
          return <i key={i} style={{ width: 2, height: h, background: "#fff", borderRadius: 2, display: "block" }} />;
        })}
      </span>
      <span>расшифровка</span>
    </div>
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/* SMS-код и итог */

export const OtpCard: React.FC<{ t: number; passed: string; code: string; codeT0: number; smsT0: number; amount: string; last4: string; step?: number }> = ({ t, passed, code, codeT0, smsT0, amount, last4, step = 0.17 }) => (
  <div style={{ ...card, borderRadius: 24, padding: "22px 18px", textAlign: "center", margin: "6px 0 12px" }}>
    <div style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 13, color: C.sh2, background: C.shSoft, padding: "6px 12px", borderRadius: 20, fontWeight: 700 }}>{passed}</div>
    <div style={{ margin: "16px 0 4px", fontSize: 20, fontWeight: 700 }}>Введите код из SMS</div>
    <div style={{ color: C.muted, fontSize: 14 }}>Отправлен на +998 90 *** ** 67</div>
    <div style={{ display: "flex", justifyContent: "center", gap: 8, margin: "18px 0 6px" }}>
      {code.split("").map((ch, i) => {
        const at = codeT0 + i * step;
        const f = t >= at;
        const p = interpolate(t, [at, at + 0.2], [0, 1], cl);
        return (
          <span key={i} style={{ width: 42, height: 52, borderRadius: 12, background: f ? C.bankSoft : C.soft, border: `1.5px solid ${f ? C.bank : C.line}`, display: "grid", placeItems: "center", fontSize: 24, fontWeight: 800, boxSizing: "border-box" }}>
            <span style={{ opacity: p, transform: `scale(${0.7 + 0.3 * p})` }}>{f ? ch : ""}</span>
          </span>
        );
      })}
    </div>
    {t >= smsT0 ? (
      <div style={{ margin: "10px auto 0", maxWidth: 300, textAlign: "left", background: "#f0f2f6", borderRadius: 14, padding: "10px 12px", fontSize: 13, ...rise(t, smsT0, 0.3) }}>
        <b style={{ display: "block", fontSize: 11, color: C.muted, marginBottom: 2 }}>SMS · MyBank</b>
        Код {code} для перевода {fmt(amount)} сум на карту •• {last4}. Никому не сообщайте.
      </div>
    ) : null}
  </div>
);

/** Круг итога (.big) с кольцом (ring 1.6s). */
export const BigCircle: React.FC<{ t: number; t0: number; color: string; children: React.ReactNode }> = ({ t, t0, color, children }) => {
  const pp = pop(t, t0);
  const rp = t >= t0 ? (((t - t0) / 1.6) % 1) : 0;
  return (
    <div style={{ width: 80, height: 80, borderRadius: "50%", margin: "0 auto 14px", display: "grid", placeItems: "center", position: "relative", background: color, transform: `scale(${pp.scale})`, opacity: pp.opacity }}>
      <div style={{ position: "absolute", inset: -10, borderRadius: "50%", border: `3px solid ${color}`, opacity: 0.35 * (1 - rp) * (t >= t0 ? 1 : 0), transform: `scale(${0.9 + 0.35 * rp})` }} />
      {children}
    </div>
  );
};

export const Receipt: React.FC<{ rows: [string, string][] }> = ({ rows }) => (
  <div style={{ marginTop: 18, borderTop: `1.5px dashed ${C.line}`, paddingTop: 6, textAlign: "left" }}>
    {rows.map(([k, v], i) => (
      <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 2px", fontSize: 14, borderBottom: i < rows.length - 1 ? `1px solid ${C.soft}` : undefined }}>
        <span style={{ color: C.muted }}>{k}</span>
        <b style={{ fontWeight: 600, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{v}</b>
      </div>
    ))}
  </div>
);

export const ResultCard: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ ...card, borderRadius: 24, padding: "26px 18px 18px", textAlign: "center", margin: "6px 0 12px", ...style }}>{children}</div>
);

export const SchemeChip: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 14, padding: "7px 14px", borderRadius: 20, background: "#fdecec", color: "#b42328", fontWeight: 700, fontSize: 14, ...style }}>{children}</div>
);

export const FactRow: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ display: "flex", gap: 10, alignItems: "center", padding: "10px 12px", borderRadius: 14, background: "#fff5f5", fontSize: 14, fontWeight: 500, textAlign: "left", ...style }}>
    <span style={{ flex: "none", width: 20, height: 20, borderRadius: "50%", background: C.bad, color: "#fff", fontSize: 12, fontWeight: 800, display: "grid", placeItems: "center", lineHeight: 1 }}>!</span>
    <span>{children}</span>
  </div>
);

/* ------------------------------------------------------------------ */
/** Экран телефона: колонка шапка / main / низ (таб-бар или композер). main прокручивается: scroll — px вверх,
 *  bottom — прижать содержимое к низу (лента чата: при переполнении верх уходит под шапку). */
export const Screen: React.FC<{
  header: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  overlay?: React.ReactNode;
  scroll?: number;
  bottom?: boolean;
}> = ({ header, children, footer, overlay, scroll = 0, bottom = false }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, background: C.bg, color: C.ink, fontFamily: FONT, fontSize: 16, lineHeight: 1.45, display: "flex", flexDirection: "column", overflow: "hidden", WebkitFontSmoothing: "antialiased" }}>
    {header}
    <div style={{ flex: 1, position: "relative", overflow: "hidden", minHeight: 0, display: "flex", flexDirection: "column", justifyContent: bottom ? "flex-end" : "flex-start" }}>
      <div style={{ padding: "6px 16px 16px", transform: scroll ? `translateY(${-scroll}px)` : undefined, minHeight: bottom ? "100%" : undefined, flex: "none", boxSizing: "border-box" }}>{children}</div>
      {overlay}
    </div>
    {footer}
  </div>
);
