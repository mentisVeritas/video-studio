// Телефон и интерфейс банковского приложения (без брендов) + чат Shoshilma.
// Экран рисуется в «точках» iPhone: 390×844, затем масштабируется под размер телефона.
// Всё детерминировано: анимации только от useCurrentFrame.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Icon } from "../../../src/components";
import { EASE, tween } from "../../../src/components/Motion";

export const UI = {
  bg: "#FFFFFF",
  bg2: "#F4F6F8",
  ink: "#0F1B2D",
  muted: "#6B7785",
  line: "#E6EAEE",
  teal: "#12A594",
  tealDark: "#0B7F72",
  tealSoft: "#E3F5F2",
  red: "#E5484D",
  redSoft: "#FDECEC",
  green: "#2F9E5B",
  greenSoft: "#E7F6EC",
  font: "Onest",
};

export const SCREEN_W = 390;
export const SCREEN_H = 844;

/** Корпус телефона. height — высота корпуса в px кадра; children рисуются в координатах 390×844. */
export const Phone: React.FC<{
  height: number;
  children: React.ReactNode;
  /** Яркость экрана в тёмной сцене: свет экрана на лице/руках делают сами кадры. */
  glare?: number;
  style?: React.CSSProperties;
  /** Цвет корпуса. */
  body?: string;
}> = ({ height, children, glare = 0.12, style, body = "#1B1D21" }) => {
  const width = height * (SCREEN_W + 24) / (SCREEN_H + 24);
  const bezel = height * (12 / (SCREEN_H + 24));
  const screenW = width - bezel * 2;
  const k = screenW / SCREEN_W;
  const r = height * 0.075;
  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: r,
        background: `linear-gradient(135deg, #3A3D44 0%, ${body} 18%, #0D0E10 55%, #2B2E34 100%)`,
        boxShadow: `0 ${height * 0.04}px ${height * 0.09}px rgba(0,0,0,0.45), inset 0 0 0 ${Math.max(1, height * 0.002)}px rgba(255,255,255,0.18)`,
        padding: bezel,
        boxSizing: "border-box",
        ...style,
      }}
    >
      {/* боковые кнопки */}
      <div style={{ position: "absolute", left: -height * 0.004, top: height * 0.2, width: height * 0.005, height: height * 0.06, background: "#2B2E34", borderRadius: 2 }} />
      <div style={{ position: "absolute", right: -height * 0.004, top: height * 0.25, width: height * 0.005, height: height * 0.1, background: "#2B2E34", borderRadius: 2 }} />
      <div style={{ position: "relative", width: screenW, height: height - bezel * 2, borderRadius: r - bezel, overflow: "hidden", background: UI.bg }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: SCREEN_H, transform: `scale(${k})`, transformOrigin: "0 0", fontFamily: UI.font, color: UI.ink }}>
          {children}
          {/* «остров» камеры */}
          <div style={{ position: "absolute", left: SCREEN_W / 2 - 62, top: 11, width: 124, height: 36, borderRadius: 20, background: "#000", zIndex: 50 }} />
        </div>
        {/* блик стекла */}
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(115deg, rgba(255,255,255,${glare}) 0%, rgba(255,255,255,0) 32%, rgba(255,255,255,0) 70%, rgba(255,255,255,${glare * 0.5}) 100%)`, pointerEvents: "none" }} />
      </div>
    </div>
  );
};

/** Строка статуса: время, связь, батарея. */
export const StatusBar: React.FC<{ dark?: boolean; time?: string }> = ({ dark = false, time = "14:32" }) => {
  const c = dark ? "#fff" : UI.ink;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: 54, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 30px 0 34px", boxSizing: "border-box", color: c, fontWeight: 600, fontSize: 16, zIndex: 40 }}>
      <span>{time}</span>
      <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {[5, 8, 11, 14].map((h, i) => (
          <span key={i} style={{ width: 3.5, height: h, background: c, borderRadius: 1, alignSelf: "flex-end" }} />
        ))}
        <span style={{ width: 25, height: 12, border: `1.5px solid ${c}`, borderRadius: 4, marginLeft: 6, padding: 1.5, boxSizing: "border-box" }}>
          <span style={{ display: "block", width: "72%", height: "100%", background: c, borderRadius: 1.5 }} />
        </span>
      </span>
    </div>
  );
};

/** Логотип Shoshilma: круглая бирюзовая иконка — песочные часы-«пауза», знак «не спеши». */
export const ShoshilmaMark: React.FC<{ size: number; color?: string; fg?: string; draw?: number }> = ({ size, color = UI.teal, fg = "#fff", draw = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" style={{ display: "block", flexShrink: 0 }}>
    <defs>
      <linearGradient id="shm-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#1FBFAA" />
        <stop offset="1" stopColor={color} />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="32" fill={color === UI.teal ? "url(#shm-g)" : color} />
    {/* песочные часы: две крышки, стеклянные колбы и «песок» внизу */}
    <path
      d="M22 17 H42 M22 47 H42 M25 17 C25 26 31 28 31 32 C31 36 25 38 25 47 M39 17 C39 26 33 28 33 32 C33 36 39 38 39 47"
      fill="none"
      stroke={fg}
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray={`${draw} 1`}
    />
    <path d="M27.6 44.6 Q32 38.5 36.4 44.6 Z" fill={fg} opacity={draw >= 1 ? 1 : 0} />
  </svg>
);

/** Слово «Shoshilma». */
export const Wordmark: React.FC<{ size: number; color?: string }> = ({ size, color = UI.ink }) => (
  <span style={{ fontFamily: UI.font, fontWeight: 700, fontSize: size, letterSpacing: "-0.02em", color }}>Shoshilma</span>
);

/** Шапка экрана приложения. */
export const AppHeader: React.FC<{ title: string; back?: boolean; right?: React.ReactNode }> = ({ title, back = true, right }) => (
  <div style={{ position: "absolute", top: 54, left: 0, width: SCREEN_W, height: 56, display: "flex", alignItems: "center", padding: "0 20px", boxSizing: "border-box", gap: 10 }}>
    {back ? <Icon name="chevron-left" size={26} color={UI.ink} strokeWidth={2.2} /> : null}
    <div style={{ fontSize: 19, fontWeight: 600, flex: 1 }}>{title}</div>
    {right}
  </div>
);

/** Поле ввода с меткой. value печатается посимвольно: typed — сколько символов видно; caret — мигание курсора (шаг ≥ 0.5 c). */
export const Field: React.FC<{ label: string; value: string; typed?: number; active?: boolean; big?: boolean; mono?: boolean; style?: React.CSSProperties }> = ({
  label,
  value,
  typed,
  active = false,
  big = false,
  mono = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shown = typed === undefined ? value : value.slice(0, Math.max(0, Math.floor(typed)));
  const caretOn = active && Math.floor(frame / (fps * 0.5)) % 2 === 0;
  return (
    <div style={{ background: UI.bg2, borderRadius: 16, padding: "12px 16px", border: `1.5px solid ${active ? UI.teal : "transparent"}`, ...style }}>
      <div style={{ fontSize: 13, color: UI.muted, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: big ? 30 : 20, fontWeight: big ? 700 : 600, letterSpacing: mono ? "0.04em" : undefined, fontVariantNumeric: "tabular-nums", minHeight: big ? 38 : 26, display: "flex", alignItems: "center" }}>
        {shown}
        {active ? <span style={{ width: 2, height: big ? 30 : 22, background: UI.teal, marginLeft: 2, opacity: caretOn ? 1 : 0 }} /> : null}
      </div>
    </div>
  );
};

/** Кнопка приложения. press 0..1 — нажатие (лёгкое сжатие). */
export const Button: React.FC<{ label: string; press?: number; color?: string; textColor?: string; style?: React.CSSProperties }> = ({ label, press = 0, color = UI.teal, textColor = "#fff", style }) => (
  <div
    style={{
      height: 56,
      borderRadius: 16,
      background: color,
      color: textColor,
      fontSize: 18,
      fontWeight: 600,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transform: `scale(${1 - 0.04 * Math.sin(Math.PI * Math.min(1, Math.max(0, press)))})`,
      ...style,
    }}
  >
    {label}
  </div>
);

/** Баннер уведомления сверху экрана (SMS). p 0..1 — выезд. */
export const Notification: React.FC<{ title: string; text: string; p: number; icon?: string }> = ({ title, text, p, icon = "message-square" }) => (
  <div
    style={{
      position: "absolute",
      left: 10,
      right: 10,
      top: 54,
      zIndex: 60,
      transform: `translateY(${(1 - p) * -130}px)`,
      background: "rgba(245,246,248,0.97)",
      borderRadius: 22,
      padding: "12px 14px",
      display: "flex",
      gap: 12,
      alignItems: "center",
      boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
    }}
  >
    <div style={{ width: 38, height: 38, borderRadius: 10, background: UI.green, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <Icon name={icon} size={22} color="#fff" strokeWidth={2.2} />
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 14, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
        <span>{title}</span>
        <span style={{ color: UI.muted, fontWeight: 400, fontSize: 13 }}>сейчас</span>
      </div>
      <div style={{ fontSize: 14, color: UI.ink, lineHeight: 1.25 }}>{text}</div>
    </div>
  </div>
);

/** Пузырь чата. from: ai | user. p 0..1 — появление (пружинистое). */
export const Bubble: React.FC<{ from: "ai" | "user"; p: number; children: React.ReactNode; style?: React.CSSProperties; maxWidth?: number }> = ({ from, p, children, style, maxWidth = 270 }) => {
  const ai = from === "ai";
  const s = EASE.back(Math.min(1, Math.max(0, p)));
  return (
    <div style={{ display: "flex", justifyContent: ai ? "flex-start" : "flex-end", gap: 8, alignItems: "flex-end", opacity: Math.min(1, p * 2), transform: `translateY(${(1 - s) * 18}px) scale(${0.9 + 0.1 * s})`, transformOrigin: ai ? "left bottom" : "right bottom", ...style }}>
      {ai ? <ShoshilmaMark size={30} /> : null}
      <div
        style={{
          maxWidth,
          background: ai ? UI.bg2 : UI.teal,
          color: ai ? UI.ink : "#fff",
          borderRadius: 20,
          borderBottomLeftRadius: ai ? 6 : 20,
          borderBottomRightRadius: ai ? 20 : 6,
          padding: "11px 15px",
          fontSize: 17,
          lineHeight: 1.3,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** «…» печатает — три точки, мягко (период 1 c). */
export const Typing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
      <ShoshilmaMark size={30} />
      <div style={{ background: UI.bg2, borderRadius: 20, borderBottomLeftRadius: 6, padding: "14px 16px", display: "flex", gap: 5 }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 8, height: 8, borderRadius: 4, background: UI.muted, opacity: 0.35 + 0.65 * Math.max(0, Math.sin(((frame / fps) * 2 * Math.PI) - i * 0.9)) }} />
        ))}
      </div>
    </div>
  );
};

/** Шапка чата Shoshilma. */
export const ChatHeader: React.FC<{ subtitle?: string }> = ({ subtitle = "AI-проверка перевода" }) => (
  <div style={{ position: "absolute", top: 54, left: 0, width: SCREEN_W, height: 70, display: "flex", alignItems: "center", gap: 12, padding: "0 20px", boxSizing: "border-box", borderBottom: `1px solid ${UI.line}`, background: UI.bg, zIndex: 30 }}>
    <ShoshilmaMark size={42} />
    <div>
      <div style={{ fontSize: 18, fontWeight: 700 }}>Shoshilma</div>
      <div style={{ fontSize: 13, color: UI.tealDark, display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 7, height: 7, borderRadius: 4, background: UI.teal }} />
        {subtitle}
      </div>
    </div>
  </div>
);

/** Голосовое сообщение / запись речи: столбики волны. level 0..1 — громкость (по кадрам). */
export const VoiceWave: React.FC<{ active: boolean; bars?: number; color?: string; seed?: number }> = ({ active, bars = 28, color = "#fff", seed = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center", height: 28 }}>
      {Array.from({ length: bars }).map((_, i) => {
        const v = active ? 0.25 + 0.75 * Math.abs(Math.sin(frame * 0.35 + i * 1.7 + seed) * Math.sin(frame * 0.13 + i * 0.6)) : 0.2;
        return <span key={i} style={{ width: 3, height: 4 + 22 * v, background: color, borderRadius: 2, opacity: 0.9 }} />;
      })}
    </div>
  );
};

/** Плашка-тег (например, «Распознана схема»). */
export const Tag: React.FC<{ text: string; color?: string; bg?: string; icon?: string; p?: number }> = ({ text, color = UI.red, bg = UI.redSoft, icon = "shield-exclamation-point", p = 1 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: bg, color, borderRadius: 12, padding: "8px 12px", fontSize: 15, fontWeight: 600, opacity: Math.min(1, p * 2), transform: `scale(${0.85 + 0.15 * EASE.back(Math.min(1, p))})`, transformOrigin: "left center" }}>
    <Icon name={icon} size={18} color={color} strokeWidth={2.4} />
    {text}
  </div>
);

/** Круг с галочкой (успех) — галочка прорисовывается. */
export const CheckCircle: React.FC<{ size: number; p: number; color?: string }> = ({ size, p, color = UI.green }) => {
  const s = EASE.back(Math.min(1, Math.max(0, p * 1.4)));
  const d = tween(p, 0.35, 0.5, EASE.out);
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{ transform: `scale(${s})` }}>
      <circle cx="32" cy="32" r="30" fill={color} />
      <path d="M19 33 L28 42 L46 23" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${d} 1`} />
    </svg>
  );
};

/** Круг с крестом/стопом (перевод остановлен). */
export const StopCircle: React.FC<{ size: number; p: number; color?: string }> = ({ size, p, color = UI.red }) => {
  const s = EASE.back(Math.min(1, Math.max(0, p * 1.4)));
  return (
    <div style={{ width: size, height: size, borderRadius: size, background: color, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${s})` }}>
      <Icon name="hand" size={size * 0.52} color="#fff" strokeWidth={2.2} />
    </div>
  );
};
