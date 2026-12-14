// Экран перевода (кадр transfer) как функция «виртуального времени» tv (абсолютные секунды кадра transfer).
// Тот же экран кадр rewind проигрывает назад (tv убывает) — поэтому всё здесь зависит только от tv.
import React from "react";
import { interpolate } from "remotion";
import { Icon } from "../../../../src/components";
import { EASE } from "../../../../src/components/Motion";
import { Button, CheckCircle, Field, Notification, SCREEN_W, StatusBar, UI } from "../Phone";
import { bump, clamp, keyCenter, Keypad, kf, seg, ThumbKey, thumbAt, Zoom } from "./common";

export interface TransferData {
  card: string;
  amount: string;
  code: string;
  done: string;
}

// ключевые моменты (с)
export const CARD_A = 15.3;
export const CARD_B = 16.8;
export const AMOUNT_T = 17.0;
export const PRESS_T = 17.6;
export const SMS_T = 18.0;
export const CODE_T = [18.4, 18.6, 18.8, 19.0];
export const DONE_T = 19.3;

const cardTap = (i: number) => CARD_A + (i + 0.5) * ((CARD_B - CARD_A) / 16);
const AMT_KEYS = ["1", "5", "000", "000"];
const AMT_SHOW = ["1", "15", "15 000"];
const amtTap = (i: number) => AMOUNT_T + 0.02 + i * 0.09;

const digitsOf = (card: string) => card.replace(/\s/g, "");

/** Сколько символов номера карты видно (с пробелами между группами). */
const cardTyped = (tv: number) => {
  let d = 0;
  for (let i = 0; i < 16; i++) if (tv >= cardTap(i)) d++;
  return d + Math.floor(Math.max(0, d - 1) / 4);
};

/** Нажатая клавиша в момент tv (подсветка ~0.06 с). */
const pressedKey = (tv: number, data: TransferData): string | null => {
  const dg = digitsOf(data.card);
  for (let i = 0; i < 16; i++) if (Math.abs(tv - cardTap(i)) < 0.04) return dg[i];
  for (let i = 0; i < 4; i++) if (Math.abs(tv - amtTap(i)) < 0.04) return AMT_KEYS[i];
  for (let i = 0; i < 4; i++) if (Math.abs(tv - CODE_T[i]) < 0.06) return data.code[i];
  return null;
};

const BTN_FORM_TOP = 500;
const BTN_LOW_TOP = 742;
const BTN_H = 70;

/** Ключевые точки большого пальца для перевода. */
export const transferThumbKeys = (data: TransferData): ThumbKey[] => {
  const dg = digitsOf(data.card);
  const keys: ThumbKey[] = [{ t: 14.8, x: 300, y: 690 }];
  for (let i = 0; i < 16; i++) keys.push({ t: cardTap(i), ...keyCenter(dg[i]), tap: true });
  keys.push({ t: 16.95, x: 220, y: 700 });
  for (let i = 0; i < 4; i++) keys.push({ t: amtTap(i), ...keyCenter(AMT_KEYS[i]), tap: true });
  keys.push({ t: 17.42, x: 250, y: 720 });
  keys.push({ t: PRESS_T, x: 210, y: BTN_LOW_TOP + BTN_H / 2, tap: true });
  keys.push({ t: 17.95, x: 280, y: 700 });
  for (let i = 0; i < 4; i++) keys.push({ t: CODE_T[i], ...keyCenter(data.code[i]), tap: true });
  keys.push({ t: 19.45, x: 404, y: 640 });
  keys.push({ t: 30, x: 404, y: 640 });
  return keys;
};

export const transferThumb = (tv: number, data: TransferData) => thumbAt(tv, transferThumbKeys(data));

/** Камера кадра transfer: Q — где на экране центр телефона, s — масштаб, r — наклон. */
export const transferCam = (tv: number) => {
  const T = [15.0, 16.6, 17.9, 18.35, 19.15, 19.7, 21.0];
  return {
    qx: kf(tv, T, [1270, 1210, 1195, 1225, 1225, 1215, 1210]),
    qy: kf(tv, T, [575, 560, 560, 800, 700, 610, 595]),
    s: kf(tv, T, [1.0, 1.03, 1.06, 1.24, 1.22, 1.14, 1.17]),
    r: kf(tv, [15, 21], [-5.5, -3]),
  };
};

/** Экран приложения в момент tv. */
export const TransferScreen: React.FC<{ tv: number; data: TransferData }> = ({ tv, data }) => {
  const typed = cardTyped(tv);
  let amtN = 0;
  for (let i = 0; i < 4; i++) if (tv >= amtTap(i)) amtN++;
  const amount = amtN === 0 ? "" : amtN >= 4 ? data.amount : `${AMT_SHOW[amtN - 1]} сум`;
  const kbForm = interpolate(tv, [17.33, 17.5], [0, 280], { ...clamp, easing: EASE.in });
  const btnTop = interpolate(tv, [17.36, 17.52], [BTN_FORM_TOP, BTN_LOW_TOP], { ...clamp, easing: EASE.inOut });
  const swap = seg(tv, 17.72, 17.92, EASE.inOut);
  const kbCode = interpolate(tv, [17.8, 17.98, 19.12, 19.3], [280, 0, 0, 280], { ...clamp, easing: EASE.inOut });
  const nIn = seg(tv, SMS_T, SMS_T + 0.32, EASE.out);
  const nOut = seg(tv, 19.1, 19.3, EASE.in);
  let codeN = 0;
  for (const c of CODE_T) if (tv >= c) codeN++;
  const done = seg(tv, DONE_T - 0.08, DONE_T + 0.14, EASE.out);
  const pk = pressedKey(tv, data);
  const cardActive = tv < 16.88;
  const amtActive = tv >= 16.88 && tv < 17.4;

  const Header: React.FC<{ title: string }> = ({ title }) => (
    <div style={{ position: "absolute", top: 54, left: 0, width: SCREEN_W, height: 60, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", boxSizing: "border-box" }}>
      <Icon name="chevron-left" size={28} color={UI.ink} strokeWidth={2.2} />
      <div style={{ fontSize: 21, fontWeight: 600 }}>{title}</div>
    </div>
  );

  return (
    <>
      <StatusBar />
      {/* экран 1: форма перевода */}
      {swap < 1 ? (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${-swap * SCREEN_W}px)` }}>
          <Header title="Перевод по номеру карты" />
          <Zoom z={1.25} top={124}>
            <div style={{ position: "absolute", left: 10, right: 10, top: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              <Field label="Номер карты получателя" value={data.card} typed={typed} active={cardActive} mono style={{ padding: "12px 12px" }} />
              <Field label="Сумма" value={amount} active={amtActive} big style={{ padding: "12px 12px" }} />
              <div style={{ fontSize: 14, color: UI.muted, padding: "0 4px", display: "flex", alignItems: "center", gap: 6 }}>
                <Icon name="credit-card" size={16} color={UI.muted} />
                Со своей карты •• 2290
              </div>
            </div>
          </Zoom>
          <Zoom z={1.2} top={btnTop}>
            <div style={{ position: "absolute", left: 10, right: 10, top: 0 }}>
              <Button label="Перевести" press={interpolate(tv, [PRESS_T - 0.06, PRESS_T + 0.1], [0, 1], clamp)} />
            </div>
          </Zoom>
          <Keypad y={kbForm} pressed={pk} />
        </div>
      ) : null}
      {/* экран 2: подтверждение кодом из SMS */}
      {swap > 0 ? (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - swap) * SCREEN_W}px)`, background: UI.bg }}>
          <Header title="Подтверждение" />
          <Zoom z={1.25} top={250}>
            <div style={{ position: "absolute", left: 12, right: 12, top: 10, textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 600 }}>Введите код из SMS</div>
              <div style={{ fontSize: 14, color: UI.muted, marginTop: 4 }}>{data.amount}</div>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 22 }}>
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 52,
                      height: 64,
                      borderRadius: 14,
                      background: UI.bg2,
                      border: `2px solid ${i === codeN && codeN < 4 ? UI.teal : "transparent"}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 32,
                      fontWeight: 700,
                      transform: `scale(${1 + 0.08 * bump(tv, CODE_T[i] + 0.04, 0.1)})`,
                    }}
                  >
                    {i < codeN ? data.code[i] : ""}
                  </div>
                ))}
              </div>
            </div>
          </Zoom>
          <Keypad y={kbCode} pressed={pk} />
        </div>
      ) : null}
      {/* SMS */}
      {nIn > 0 && nOut < 1 ? (
        <Zoom z={1.4}>
          <Notification title="SMS · Банк" text={`Код подтверждения: ${data.code}`} p={nIn * (1 - nOut)} />
        </Zoom>
      ) : null}
      {/* экран 3: успех */}
      {done > 0 ? (
        <div style={{ position: "absolute", inset: 0, background: UI.bg, opacity: done, zIndex: 70 }}>
          <StatusBar />
          <Zoom z={1.25} top={150}>
            <div style={{ position: "absolute", left: 12, right: 12, top: 30, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
              <CheckCircle size={120} p={seg(tv, DONE_T, DONE_T + 0.6, (x) => x)} />
              <div style={{ fontSize: 27, fontWeight: 700, marginTop: 22, opacity: seg(tv, DONE_T + 0.08, DONE_T + 0.3) }}>{data.done}</div>
              <div style={{ fontSize: 22, fontWeight: 600, marginTop: 8, opacity: seg(tv, DONE_T + 0.16, DONE_T + 0.4) }}>{data.amount}</div>
              <div style={{ fontSize: 15, color: UI.muted, marginTop: 6, opacity: seg(tv, DONE_T + 0.2, DONE_T + 0.45) }}>
                {`${data.card.slice(0, 4)} •••• •••• ${data.card.slice(-4)}`}
              </div>
            </div>
          </Zoom>
        </div>
      ) : null}
    </>
  );
};
