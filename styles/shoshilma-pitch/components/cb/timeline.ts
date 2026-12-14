// Таймлайн кадров cb (24–34 c) и freeze (34–41 c): одно состояние дашборда ЦБ как функция АБСОЛЮТНОЙ секунды ролика.
// Шаги разбора повторяют analyze() из cb.html (setNode / edgeSt / ripples / fitIds), но привязаны к брифу.
import { Easing } from "remotion";
import { RING } from "./data";

export const T = {
  office: 24.0, // офис ЦБ: аналитик у монитора
  cut: 25.6, // склейка: экран крупно
  click: 26.1, // клик по жалобе SHERZOD M. во «Входящих»
  s1: 26.3, // 1 · Жалоба: точка красная + ударная волна, подпись «жалоба»
  s2: 27.5, // 2 · След денег: сборщик краснеет, наезд камеры
  s3: 27.8, // 3 · Кольцо: фон гаснет, подписи карт
  s4: 28.1, // 4 · 4 карты оранжевые (шаг 0.25 c)
  s4step: 0.25,
  s5: 29.0, // 5 · посредник/банкомат, ИП
  s6: 29.5, // баннер «1 жалоба → кольцо из 6 карт» + блок решения
  hand: 34.0, // freeze: рука на мыши
  screen2: 35.0, // freeze: экран крупно, курсор к «Заморозить»
  freeze: 36.0, // клик «❄ Заморозить»
  result: 37.0, // тост с текстом результата
  warn: 39.0, // клик «📣 Предупредить банки»
};

export const COL = { base: "63,208,255", red: "255,77,94", amber: "255,176,32", vio: "167,139,250", green: "47,211,154", victim: "159,176,214", ice: "160,220,255" } as const;
export type NodeState = keyof typeof COL | "base";

const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (t: number, at: number) => t >= at;

/** Виртуальная раскладка экрана (CSS px окна 1440×810; кадр 1920 = ×1.333). */
export const VW = 1440;
export const VH = 810;
export const CANVAS = { x: 313, y: 161, w: 754, h: 480 };

// ---------- роли и состояния карт ----------
const sib = RING.siblings;
export const sibAt = (i: number) => T.s4 + i * T.s4step;
export const ringSet = new Set<number>([...RING.ring, ...RING.intermediaries, ...RING.cashout]);

export interface NodeInfo {
  state: NodeState;
  since: number; // когда сменилось состояние (для вспышки)
  tag?: string;
  reveal: number; // подпись карты 0..1
}

export const nodeAt = (i: number, t: number, watch: string, complaint: string): NodeInfo => {
  let state: NodeState = "base";
  let since = -1;
  let tag: string | undefined;
  let revealFrom = -1;
  if (i === RING.complaint && step(t, T.s1)) { state = "red"; since = T.s1; tag = complaint; revealFrom = T.s1 + 0.1; }
  else if (RING.collectors.includes(i) && step(t, T.s2)) { state = "red"; since = T.s2; tag = "сборщик · 1 шаг"; }
  else if (sib.includes(i) && step(t, sibAt(sib.indexOf(i)))) { state = "amber"; since = sibAt(sib.indexOf(i)); tag = watch; }
  else if (RING.intermediaries.includes(i) && step(t, T.s5)) { state = "vio"; since = T.s5; tag = "посредник · без блока"; }
  else if (RING.cashout.includes(i) && step(t, T.s5)) { state = "vio"; since = T.s5; tag = "наличные"; }
  else if (RING.merchants.includes(i) && step(t, T.s5)) { state = "green"; since = T.s5; tag = "ИП · норма"; }
  else if (RING.victims.includes(i) && step(t, T.s3)) { state = "victim"; since = T.s3; }
  if (ringSet.has(i) && revealFrom < 0) revealFrom = T.s3;
  const reveal = revealFrom >= 0 && t >= revealFrom ? 1 - Math.exp(-4 * (t - revealFrom)) : 0;
  return { state, since, tag, reveal };
};

/** Горячие рёбра: [from, to, состояние, с какого момента, частиц во всплеске]. */
export const HOT: [number, number, NodeState, number, number][] = (() => {
  const out: [number, number, NodeState, number, number][] = [];
  const c = RING.complaint;
  const y = RING.collectors[0];
  for (const v of RING.victims) out.push([v, c, "green", T.s1, 2]);
  out.push([c, y, "red", T.s2, 10]);
  sib.forEach((z, i) => {
    out.push([z, y, "red", sibAt(i), 7]);
    for (const v of RING.victims) out.push([v, z, "green", sibAt(i), 2]);
  });
  for (const k of [...RING.intermediaries, ...RING.cashout]) out.push([y, k, "red", T.s5, 6]);
  return out;
})();

/** Насколько фон сети приглушён (bgFade из cb.html: 1 → 0.12 после шага 3). */
export const bgFadeAt = (t: number) => (t < T.s3 ? 1 : Math.max(0.12, 1 - ((t - T.s3) / 0.66) * 0.88));

// ---------- камера графа (cam из cb.html) ----------
const camEase = Easing.bezier(0.33, 0, 0.2, 1);
type Cam = { x: number; y: number; s: number };
export const FIT: Cam = { x: 500, y: 320, s: Math.min(CANVAS.w / 1000, CANVAS.h / 640) * 0.98 };
export const RINGCAM: Cam = { x: 540, y: 330, s: 1.05 };
export const FREEZECAM: Cam = { x: 427, y: 330, s: 1.0 };
const lerpCam = (a: Cam, b: Cam, p: number): Cam => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, s: a.s + (b.s - a.s) * p });
export const graphCamAt = (t: number): Cam => {
  if (t >= T.hand) return FREEZECAM; // после склейки аналитик сдвинул сеть ближе к панели решения
  const p = camEase(cl((t - T.s3) / 1.1));
  return lerpCam(FIT, RINGCAM, p);
};

// ---------- экранная камера (наезд на части дашборда) ----------
export type ScreenCam = { t: number; cx: number; cy: number; z: number };
const CAM_CB: ScreenCam[] = [
  { t: T.cut, cx: 720, cy: 405, z: 1.0 },
  { t: 26.12, cx: 704, cy: 400, z: 1.06 },
  { t: 26.95, cx: 700, cy: 345, z: 2.0 }, // крупно жалоба: «жалоба» ≥ 28 px
  { t: 27.5, cx: 704, cy: 348, z: 2.04 },
  { t: 28.7, cx: 745, cy: 385, z: 2.0 }, // кольцо: подписи «под наблюдением» ≥ 28 px
  { t: 29.25, cx: 746, cy: 388, z: 2.0 },
  { t: 29.95, cx: 748, cy: 415, z: 1.72 }, // отъезд: кольцо + баннер
  { t: 31.0, cx: 750, cy: 415, z: 1.74 },
  { t: 33.9, cx: 1000, cy: 420, z: 1.72 }, // к панели решения справа
];
const CAM_FREEZE: ScreenCam[] = [
  { t: T.screen2, cx: 1090, cy: 335, z: 2.25 },
  { t: 36.1, cx: 1096, cy: 335, z: 2.3 },
  { t: 36.95, cx: 978, cy: 392, z: 1.62 },
  { t: 41.5, cx: 972, cy: 390, z: 1.67 }, // тост, кольцо и обе кнопки в кадре до конца
];
const interpCam = (keys: ScreenCam[], t: number) => {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (t <= b.t) {
      const p = camEase((t - a.t) / (b.t - a.t));
      return { t, cx: a.cx + (b.cx - a.cx) * p, cy: a.cy + (b.cy - a.cy) * p, z: a.z + (b.z - a.z) * p };
    }
  }
  return keys[keys.length - 1];
};
export const screenCamAt = (t: number) => interpCam(t >= T.hand ? CAM_FREEZE : CAM_CB, t);

// ---------- курсор ----------
// координаты — виртуальные px экрана; click — 0..1 нажатие
export const INBOX_ITEM = { x: 186, y: 262 };
export const DECIDE = { y: 238, h: 53 };
export const BTN_WARN = { x: 1178, y: DECIDE.y + 62 };
export const BTN_FREEZE = { x: 1325, y: DECIDE.y + 62 };
type CurKey = { t: number; x: number; y: number };
const CUR_CB: CurKey[] = [
  { t: T.cut, x: 420, y: 470 },
  { t: 26.0, x: INBOX_ITEM.x, y: INBOX_ITEM.y },
  { t: 26.6, x: INBOX_ITEM.x + 6, y: INBOX_ITEM.y + 4 },
  { t: 27.4, x: 260, y: 420 },
];
const CUR_FREEZE: CurKey[] = [
  { t: T.hand, x: 880, y: 470 },
  { t: T.screen2, x: 1010, y: 420 },
  { t: 35.75, x: BTN_FREEZE.x + 34, y: BTN_FREEZE.y + 13 },
  { t: 36.4, x: BTN_FREEZE.x + 37, y: BTN_FREEZE.y + 15 },
  { t: 38.4, x: BTN_FREEZE.x + 40, y: BTN_FREEZE.y + 17 },
  { t: 38.85, x: BTN_WARN.x + 40, y: BTN_WARN.y + 14 },
  { t: 41.5, x: BTN_WARN.x + 44, y: BTN_WARN.y + 17 },
];
const curEase = Easing.bezier(0.45, 0, 0.15, 1);
export const cursorAt = (t: number) => {
  const keys = t >= T.hand ? CUR_FREEZE : CUR_CB;
  let x = keys[0].x;
  let y = keys[0].y;
  if (t >= keys[keys.length - 1].t) ({ x, y } = keys[keys.length - 1]);
  else
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1];
      const b = keys[i];
      if (t >= a.t && t <= b.t) {
        const p = curEase((t - a.t) / (b.t - a.t));
        x = a.x + (b.x - a.x) * p;
        y = a.y + (b.y - a.y) * p;
        break;
      }
    }
  const clicks = t >= T.hand ? [T.freeze, T.warn] : [T.click];
  let click = 0;
  for (const c of clicks) click = Math.max(click, t >= c - 0.06 && t <= c + 0.14 ? Math.sin(((t - c + 0.06) / 0.2) * Math.PI) : 0);
  // в cb курсор уходит из кадра после клика (камера едет к сети)
  const visible = t >= T.hand ? 1 : cl(1 - (t - 27.0) / 0.4);
  return { x, y, click, visible };
};

/** Плавное счётное число (countTo из cb.html: 600 мс). */
export const countAt = (t: number, steps: [number, number][]) => {
  let v = 0;
  for (const [at, to] of steps) {
    if (t < at) break;
    const from = v;
    v = from + (to - from) * cl((t - at) / 0.6);
  }
  return Math.round(v);
};
