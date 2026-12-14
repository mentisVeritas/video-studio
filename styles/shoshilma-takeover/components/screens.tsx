// Экраны телефонов для ролика «захват аккаунта» (координаты экрана 396×856 pt, как в HeldPhone).
// Белый банковский UI вымышленного MyBank (акцент #2F5BEA), бирюзовый щит Shoshilma, SMS в стиле iOS.
// Все тексты приходят из сценария (RU/UZ). Анимации — функции времени t (секунды сцены).
import React from "react";
import { interpolate } from "remotion";
import { Icon } from "../../../src/components";
import { C, FONT, SH as SCREEN_H, SW } from "../../shoshilma-pitch/components/phone/ui";
import { cl, seg } from "./kit";

const nb = (s: string) => s.replace(/ /g, " ");
const card: React.CSSProperties = { background: C.card, borderRadius: C.r, boxShadow: C.shadow };

export const Screen: React.FC<{ bg?: string; dark?: boolean; children: React.ReactNode }> = ({ bg = C.bg, dark = false, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SCREEN_H, background: bg, color: dark ? "#fff" : C.ink, fontFamily: FONT, fontSize: 16, lineHeight: 1.4, overflow: "hidden", WebkitFontSmoothing: "antialiased" }}>
    <StatusBar dark={dark} />
    {children}
  </div>
);

export const StatusBar: React.FC<{ dark?: boolean; time?: string }> = ({ dark = false, time = "14:32" }) => {
  const c = dark ? "#fff" : C.ink;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: 50, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 30px 0", boxSizing: "border-box", fontSize: 15, fontWeight: 600, color: c, zIndex: 50 }}>
      <span>{time}</span>
      <div style={{ position: "absolute", left: SW / 2 - 55, top: 11, width: 110, height: 30, borderRadius: 16, background: "#000" }} />
      <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <svg width="18" height="12" viewBox="0 0 18 12" fill={c}>
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="26" height="13" viewBox="0 0 26 13" fill="none">
          <rect x=".5" y=".5" width="22" height="12" rx="3.5" stroke={c} opacity=".4" />
          <rect x="2.5" y="2.5" width="15" height="8" rx="2" fill={c} />
        </svg>
      </span>
    </div>
  );
};

/** Логотип MyBank: синий квадрат с банком. */
export const BankLogo: React.FC<{ size?: number }> = ({ size = 30 }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.3, background: `linear-gradient(135deg, ${C.bank2}, ${C.bank})`, display: "grid", placeItems: "center", flex: "none" }}>
    <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
    </svg>
  </div>
);

/** Маленький бирюзовый щит Shoshilma. */
export const ShieldBadge: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <div style={{ width: size, height: size, borderRadius: "50%", background: `linear-gradient(135deg, ${C.sh}, ${C.sh2})`, display: "grid", placeItems: "center", flex: "none" }}>
    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  </div>
);

/** Шапка приложения MyBank. */
export const AppBar: React.FC<{ title: string; sub?: string }> = ({ title, sub }) => (
  <div style={{ position: "absolute", left: 0, top: 54, width: SW, padding: "0 22px", boxSizing: "border-box" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, height: 44 }}>
      <BankLogo />
      <b style={{ fontSize: 17 }}>MyBank</b>
      <div style={{ marginLeft: "auto" }}>
        <ShieldBadge size={26} />
      </div>
    </div>
    <div style={{ marginTop: 14, fontSize: 30, fontWeight: 800, letterSpacing: -0.7, lineHeight: 1.12 }}>{title}</div>
    {sub ? <div style={{ fontSize: 15, color: C.muted, fontWeight: 500, marginTop: 4 }}>{sub}</div> : null}
  </div>
);

/** Синяя кнопка во всю ширину. */
export const Btn: React.FC<{ label: string; y: number; press?: number; color?: string; dim?: number }> = ({ label, y, press = 0, color = C.bank, dim = 0 }) => (
  <div
    style={{
      position: "absolute",
      left: 20,
      top: y,
      width: SW - 40,
      height: 58,
      borderRadius: 17,
      background: color,
      color: "#fff",
      fontSize: 18,
      fontWeight: 700,
      display: "grid",
      placeItems: "center",
      boxShadow: `0 10px 24px ${color === C.bank ? "rgba(47,91,234,.32)" : "rgba(229,72,77,.3)"}`,
      transform: `scale(${1 - 0.03 * press})`,
      opacity: 1 - 0.45 * dim,
    }}
  >
    {label}
  </div>
);

/** iOS-уведомление сверху. p — выезд 0..1. */
export const NotifBanner: React.FC<{ app: string; title: string; body: string; now: string; p: number; icon?: React.ReactNode; top?: number }> = ({ app, title, body, now, p, icon, top = 54 }) => (
  <div
    style={{
      position: "absolute",
      left: 10,
      right: 10,
      top,
      minHeight: 100,
      boxSizing: "border-box",
      zIndex: 60,
      transform: `translateY(${(1 - p) * -150}px)`,
      opacity: interpolate(p, [0, 0.3], [0, 1], cl),
      background: "rgba(246,247,250,0.97)",
      borderRadius: 24,
      padding: "13px 15px",
      display: "flex",
      gap: 12,
      alignItems: "flex-start",
      boxShadow: "0 14px 36px rgba(0,0,0,0.22)",
      color: C.ink,
    }}
  >
    {icon ?? <BankLogo size={40} />}
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.muted, fontWeight: 500 }}>
        <span style={{ textTransform: "uppercase", letterSpacing: 0.3 }}>{app}</span>
        <span>{now}</span>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>{title}</div>
      <div style={{ fontSize: 15, lineHeight: 1.3 }}>{body}</div>
    </div>
  </div>
);

/** Экран перевода. state: form → sending → done. banner — жёлтая плашка карантина. */
export const TransferScreen: React.FC<{
  t: number;
  title: string;
  amount: string;
  cur: string;
  to: string;
  send: string;
  sending?: string;
  done?: string;
  tapAt: number;
  doneAt?: number;
  banner?: { text: string; at: number };
}> = ({ t, title, amount, cur, to, send, sending, done, tapAt, doneAt, banner }) => {
  const isDone = doneAt !== undefined && t >= doneAt;
  const isSending = !isDone && t >= tapAt + 0.08 && !banner;
  const press = Math.max(0, 1 - Math.abs(t - tapAt) / 0.1);
  if (isDone) {
    const p = seg(t, doneAt!, 0.45);
    const draw = seg(t, doneAt! + 0.15, 0.4);
    return (
      <Screen>
        <AppBar title="" />
        <div style={{ position: "absolute", left: 20, top: 190, width: SW - 40, ...card, borderRadius: 26, padding: "40px 18px 30px", boxSizing: "border-box", textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 14}px)` }}>
          <div style={{ width: 108, height: 108, margin: "0 auto", borderRadius: "50%", background: C.ok, display: "grid", placeItems: "center", transform: `scale(${0.6 + 0.4 * p})`, boxShadow: "0 14px 34px rgba(18,164,107,.35)" }}>
            <svg width={58} height={58} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={`${draw} 1`} />
            </svg>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 22, letterSpacing: -0.4 }}>{done}</div>
          <div style={{ fontSize: 36, fontWeight: 800, marginTop: 6, letterSpacing: -1, fontVariantNumeric: "tabular-nums" }}>
            {nb(amount)} <span style={{ fontSize: 22, color: C.muted }}>{cur}</span>
          </div>
          <div style={{ fontSize: 16, color: C.muted, marginTop: 8 }}>{to}</div>
        </div>
      </Screen>
    );
  }
  const bp = banner ? seg(t, banner.at, 0.4) : 0;
  return (
    <Screen>
      <AppBar title={title} />
      {/* откуда */}
      <div style={{ position: "absolute", left: 20, top: 196, width: SW - 40, ...card, padding: "14px 16px", boxSizing: "border-box", display: "flex", gap: 12, alignItems: "center" }}>
        <div style={{ width: 54, height: 36, borderRadius: 7, background: "linear-gradient(125deg, #5b7cff 0%, #2f5bea 50%, #1a2f8f 100%)" }} />
        <div>
          <div style={{ fontSize: 13, color: C.muted }}>Uzcard •• 2048</div>
          <div style={{ fontSize: 19, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{nb("16 200 000")} <small style={{ fontSize: 14, color: C.muted }}>{cur}</small></div>
        </div>
      </div>
      {/* куда */}
      <div style={{ position: "absolute", left: 20, top: 282, width: SW - 40, ...card, padding: "14px 16px", boxSizing: "border-box", display: "flex", gap: 12, alignItems: "center" }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#E9ECF3", display: "grid", placeItems: "center" }}>
          <Icon name="user-round" size={22} color="#7A8499" strokeWidth={2.2} />
        </div>
        <div style={{ fontSize: 16, fontWeight: 600 }}>{to}</div>
      </div>
      {/* сумма */}
      <div style={{ position: "absolute", left: 20, top: 368, width: SW - 40, ...card, padding: "18px 16px", boxSizing: "border-box" }}>
        <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1.2, fontVariantNumeric: "tabular-nums" }}>
          {nb(amount)} <span style={{ fontSize: 24, color: C.muted }}>{cur}</span>
        </div>
      </div>
      {/* карантин нового устройства */}
      {banner ? (
        <div
          style={{
            position: "absolute",
            left: 20,
            top: 476,
            width: SW - 40,
            boxSizing: "border-box",
            borderRadius: 18,
            padding: "16px 16px",
            background: "#FFF3D1",
            border: "1.5px solid #F2C14E",
            display: "flex",
            gap: 12,
            alignItems: "center",
            opacity: bp,
            transform: `translateY(${(1 - bp) * 16}px) scale(${0.96 + 0.04 * bp})`,
            boxShadow: "0 10px 26px rgba(242,162,12,.22)",
          }}
        >
          <div style={{ width: 40, height: 40, borderRadius: 12, background: "#F2A20C", display: "grid", placeItems: "center", flex: "none" }}>
            <Icon name="clock" size={24} color="#fff" strokeWidth={2.4} />
          </div>
          <div style={{ fontSize: 17, fontWeight: 700, color: "#6B4500", lineHeight: 1.25 }}>{banner.text}</div>
        </div>
      ) : null}
      <Btn label={isSending && sending ? sending : send} y={740} press={press} dim={bp * 0.6} />
    </Screen>
  );
};

/** Экран входа в MyBank: печать номера (typed 0..1), кнопка; waiting — ожидание подтверждения владельца. */
export const LoginScreen: React.FC<{
  t: number;
  title: string;
  label: string;
  phone: string;
  btn: string;
  typeFrom: number;
  typeTo: number;
  tapAt: number;
  waiting?: { text: string; sub: string; at: number };
}> = ({ t, title, label, phone, btn, typeFrom, typeTo, tapAt, waiting }) => {
  // код страны уже стоит в поле, печатается остальное
  const pre = phone.slice(0, 5);
  const rest = phone.slice(5);
  const n = Math.round(interpolate(t, [typeFrom, typeTo], [0, rest.length], cl));
  const typed = pre + rest.slice(0, n);
  const press = Math.max(0, 1 - Math.abs(t - tapAt) / 0.1);
  const caret = n < rest.length && Math.floor(t * 2) % 2 === 0;
  const wp = waiting ? seg(t, waiting.at, 0.45) : 0;
  return (
    <Screen bg="#fff">
      <div style={{ position: "absolute", left: 0, top: 120, width: SW, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <BankLogo size={76} />
        <div style={{ fontSize: 28, fontWeight: 800, marginTop: 18, letterSpacing: -0.6 }}>{title}</div>
      </div>
      <div style={{ position: "absolute", left: 20, top: 330, width: SW - 40, opacity: 1 - wp }}>
        <div style={{ fontSize: 14, color: C.muted, fontWeight: 600, marginBottom: 8 }}>{label}</div>
        <div style={{ height: 60, borderRadius: 16, border: `2px solid ${C.bank}`, display: "flex", alignItems: "center", padding: "0 16px", fontSize: 24, fontWeight: 700, fontVariantNumeric: "tabular-nums", letterSpacing: 0.3 }}>
          {nb(typed)}
          <span style={{ width: 2, height: 28, background: C.bank, marginLeft: 2, opacity: caret ? 1 : 0 }} />
        </div>
      </div>
      {wp > 0 && waiting ? (
        <div style={{ position: "absolute", left: 20, top: 316, width: SW - 40, ...card, borderRadius: 24, padding: "26px 18px", boxSizing: "border-box", textAlign: "center", opacity: wp, transform: `translateY(${(1 - wp) * 14}px)`, border: `1.5px solid ${C.line}` }}>
          <div style={{ width: 64, height: 64, margin: "0 auto", position: "relative" }}>
            <svg width={64} height={64} viewBox="0 0 64 64" style={{ position: "absolute", inset: 0, transform: `rotate(${t * 220}deg)` }}>
              <circle cx="32" cy="32" r="27" fill="none" stroke="#E3E8F2" strokeWidth="5" />
              <circle cx="32" cy="32" r="27" fill="none" stroke={C.bank} strokeWidth="5" strokeLinecap="round" strokeDasharray="50 200" />
            </svg>
            <div style={{ position: "absolute", inset: 18 }}>
              <Icon name="smartphone" size={28} color={C.bank} strokeWidth={2.2} />
            </div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, marginTop: 18, lineHeight: 1.2, letterSpacing: -0.3 }}>{waiting.text}</div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 14, padding: "7px 14px", borderRadius: 20, background: "#FDECEC", color: "#B42328", fontSize: 15, fontWeight: 700 }}>
            <Icon name="lock" size={16} color="#B42328" strokeWidth={2.4} />
            {waiting.sub}
          </div>
        </div>
      ) : null}
      {wp < 1 ? (
        <div style={{ opacity: 1 - wp }}>
          <Btn label={btn} y={480} press={press} />
        </div>
      ) : null}
      <Keypad pressed={t >= typeFrom && t <= typeTo + 0.05 ? pressedKey(rest, t, typeFrom, typeTo) : null} hide={wp} />
    </Screen>
  );
};

/** Цифровая клавиатура iOS (низ экрана). Центр клавиши — keyXY. */
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", ""];
export const keyXY = (k: string) => {
  const i = KEYS.indexOf(k);
  return { x: 70 + (i % 3) * 128, y: 616 + Math.floor(i / 3) * 58 };
};
/** Какая клавиша нажата в момент t при печати номера phone за [a, b]. */
export const pressedKey = (phone: string, t: number, a: number, b: number) => {
  const digits = [...phone].map((c, i) => ({ c, i })).filter((x) => /\d/.test(x.c));
  for (const x of digits) {
    const at = a + ((x.i + 1) / phone.length) * (b - a);
    if (Math.abs(t - at) < 0.05) return x.c;
  }
  return null;
};
/** Моменты нажатий цифр (для большого пальца). */
export const keyTimes = (phone: string, a: number, b: number) =>
  [...phone].map((c, i) => ({ c, at: a + ((i + 1) / phone.length) * (b - a) })).filter((x) => /\d/.test(x.c));

const Keypad: React.FC<{ pressed: string | null; hide: number }> = ({ pressed, hide }) => (
  <div style={{ position: "absolute", left: 0, top: 580, width: SW, height: SCREEN_H - 580, background: "#D1D4DB", opacity: 1 - hide, transform: `translateY(${hide * 280}px)` }}>
    {KEYS.map((k, i) =>
      k ? (
        <div key={i} style={{ position: "absolute", left: 8 + (i % 3) * 128, top: 10 + Math.floor(i / 3) * 58, width: 124, height: 50, borderRadius: 8, background: pressed === k ? "#B4B8C2" : "#fff", boxShadow: "0 1px 0 rgba(0,0,0,0.3)", display: "grid", placeItems: "center", fontSize: 26, fontWeight: 400, color: "#000" }}>
          {k}
        </div>
      ) : null,
    )}
  </div>
);

/** iOS «Сообщения»: ветка с отправителем, серые пузыри слева. */
export const SmsThread: React.FC<{ t: number; sender: string; today: string; msgs: { text: string; at: number; time: string }[]; y0?: number }> = ({ t, sender, today, msgs, y0 = 210 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SCREEN_H, background: "#fff", fontFamily: '-apple-system, "SF Pro Text", Inter, sans-serif', color: "#000", overflow: "hidden" }}>
    <StatusBar />
    {/* шапка ветки */}
    <div style={{ position: "absolute", left: 0, top: 50, width: SW, height: 118, background: "rgba(247,247,249,0.96)", borderBottom: "1px solid #E3E3E8", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", left: 14, top: 40, color: "#0A84FF" }}>
        <Icon name="chevron-left" size={30} color="#0A84FF" strokeWidth={2.6} />
      </div>
      <div style={{ width: 56, height: 56, borderRadius: "50%", background: "linear-gradient(180deg, #A5ABB8, #868C99)", display: "grid", placeItems: "center", color: "#fff", fontSize: 24, fontWeight: 600 }}>M</div>
      <div style={{ fontSize: 13, marginTop: 6, display: "flex", alignItems: "center", gap: 3 }}>
        {sender}
        <Icon name="chevron-right" size={12} color="#8E8E93" strokeWidth={2.6} />
      </div>
    </div>
    <div style={{ position: "absolute", left: 0, top: 182, width: SW, textAlign: "center", fontSize: 12, color: "#8E8E93", fontWeight: 500 }}>
      <b style={{ fontWeight: 600 }}>{today}</b> {msgs[0]?.time}
    </div>
    <div style={{ position: "absolute", left: 14, top: y0, width: SW - 70, display: "flex", flexDirection: "column", gap: 10 }}>
      {msgs.map((m, i) => {
        const p = seg(t, m.at, 0.35);
        if (p <= 0) return null;
        return (
          <div key={i} style={{ alignSelf: "flex-start", background: "#E9E9EB", borderRadius: 20, padding: "10px 14px", fontSize: 17.5, lineHeight: 1.32, opacity: p, transform: `translateY(${(1 - p) * 12}px) scale(${0.94 + 0.06 * p})`, transformOrigin: "0% 100%" }}>
            {m.text}
          </div>
        );
      })}
    </div>
    {/* поле ввода */}
    <div style={{ position: "absolute", left: 0, bottom: 0, width: SW, height: 92, background: "#fff", borderTop: "1px solid #EEE", display: "flex", alignItems: "flex-start", padding: "12px 14px", boxSizing: "border-box", gap: 10 }}>
      <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#E9E9EB", display: "grid", placeItems: "center" }}>
        <Icon name="plus" size={20} color="#8E8E93" strokeWidth={2.4} />
      </div>
      <div style={{ flex: 1, height: 36, borderRadius: 18, border: "1px solid #D1D1D6" }} />
    </div>
  </div>
);

/** Экран «Устройства»: список, кнопка отключить чужое (владельца) устройство. */
export const DevicesScreen: React.FC<{ t: number; title: string; rows: string[]; disable: string; tapAt: number; at: number }> = ({ t, title, rows, disable, tapAt, at }) => {
  const press = Math.max(0, 1 - Math.abs(t - tapAt) / 0.1);
  const p = seg(t, at, 0.35);
  const off = t >= tapAt + 0.1;
  return (
    <Screen>
      <div style={{ opacity: p, transform: `translateX(${(1 - p) * 30}px)` }}>
        <AppBar title={title} />
        <div style={{ position: "absolute", left: 20, top: 196, width: SW - 40, ...card, overflow: "hidden" }}>
          {rows.map((r, i) => {
            const target = i === rows.length - 1;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 16px", borderTop: i ? `1px solid ${C.line}` : undefined, background: target ? (off ? "#FDECEC" : "#F6F8FF") : undefined }}>
                <Icon name={r.startsWith("iPhone") ? "smartphone" : "monitor"} size={24} color={target ? (off ? C.bad : C.bank) : C.muted} strokeWidth={2.2} />
                <div style={{ fontSize: 16.5, fontWeight: 600, flex: 1, textDecoration: target && off ? "line-through" : undefined, color: target && off ? C.bad : C.ink }}>{r}</div>
              </div>
            );
          })}
        </div>
        <Btn label={disable} y={520} press={press} color={C.bad} />
      </div>
    </Screen>
  );
};

/** Сессия оборвана банком: экран гаснет, остаётся замок и текст. p 0..1. */
export const EndedOverlay: React.FC<{ text: string; p: number }> = ({ text, p }) =>
  p <= 0 ? null : (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SCREEN_H, background: `rgba(0,0,0,${0.96 * p})`, zIndex: 80, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: FONT }}>
      <div style={{ opacity: seg(p, 0.5, 0.5), display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ width: 84, height: 84, borderRadius: "50%", border: "3px solid #E5484D", display: "grid", placeItems: "center" }}>
          <Icon name="lock" size={40} color="#E5484D" strokeWidth={2.2} />
        </div>
        <div style={{ color: "#fff", fontSize: 27, fontWeight: 800, textAlign: "center", marginTop: 24, padding: "0 30px", lineHeight: 1.2, letterSpacing: -0.3 }}>{text}</div>
      </div>
    </div>
  );

/** Входящий вызов (тёмный экран iOS). */
export const IncomingCall: React.FC<{ caller: string; incoming: string; answer: string; decline: string; wake: number; t: number; press?: number; answered?: boolean }> = ({
  caller,
  incoming,
  answer,
  decline,
  wake,
  t,
  press = 0,
  answered = false,
}) => {
  const ring = (t % 1.5) / 1.5;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SCREEN_H, background: "#000", fontFamily: '-apple-system, "SF Pro Text", Inter, sans-serif' }}>
      <div style={{ position: "absolute", inset: 0, opacity: wake, background: "linear-gradient(180deg, #34475C 0%, #1D2636 50%, #16121B 100%)" }}>
        <StatusBar dark />
        <div style={{ position: "absolute", top: 108, left: 0, width: SW, textAlign: "center", color: "rgba(255,255,255,0.72)", fontSize: 19 }}>{answered ? "00:01" : incoming}</div>
        <div style={{ position: "absolute", top: 150, left: 0, width: SW, display: "flex", justifyContent: "center" }}>
          <div style={{ width: 96, height: 96, borderRadius: "50%", background: "linear-gradient(160deg, #5A6E84, #34445A)", display: "grid", placeItems: "center" }}>
            <Icon name="shield" size={46} color="#fff" strokeWidth={2} />
          </div>
        </div>
        <div style={{ position: "absolute", top: 272, left: 16, width: SW - 32, textAlign: "center", color: "#fff", fontSize: 42, fontWeight: 600, lineHeight: 1.12 }}>{caller}</div>
        <div style={{ position: "absolute", top: 410, left: 0, width: SW, textAlign: "center", color: "rgba(255,255,255,0.7)", fontSize: 20, fontVariantNumeric: "tabular-nums" }}>+998 71 200 •• ••</div>
        {[
          { x: 52, c: "#E5484D", ic: "phone-off", l: decline },
          { x: 256, c: "#2F9E5B", ic: "phone", l: answer },
        ].map((b, i) => (
          <div key={i} style={{ position: "absolute", top: 650, left: b.x - 20, width: 128, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: answered && i === 0 ? 0.35 : 1 }}>
            <div style={{ position: "relative", width: 84, height: 84 }}>
              {i === 1 && !answered
                ? [0, 0.5].map((o, j) => {
                    const q = (ring + o) % 1;
                    return <div key={j} style={{ position: "absolute", inset: -q * 30, borderRadius: "50%", border: "3px solid #4CD07A", opacity: (1 - q) * 0.5 }} />;
                  })
                : null}
              <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: b.c, display: "grid", placeItems: "center", transform: `scale(${i === 1 ? 1 - 0.1 * press : 1})` }}>
                <Icon name={b.ic} size={38} color="#fff" strokeWidth={2.2} />
              </div>
            </div>
            <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 15, textAlign: "center" }}>{b.l}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
