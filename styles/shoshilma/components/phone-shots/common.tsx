// Общие части крупных планов телефона: тёплая размытая кухня, рука с телефоном,
// «крупный шрифт» на экране (Zoom), клавиатура, записка с номером карты от руки, хелперы времени.
// Всё детерминировано: только время сцены (useCurrentFrame) + interpolate/noise.
import React from "react";
import { AbsoluteFill, getInputProps, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { Icon } from "../../../../src/components";
import { EASE } from "../../../../src/components/Motion";
import { Bokeh, LightLeak } from "../Cinema";
import { Phone, SCREEN_H, SCREEN_W, UI } from "../Phone";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0..1 между моментами a и b (секунды). */
export const seg = (t: number, a: number, b: number, ease: (x: number) => number = EASE.out) =>
  interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });

/** Ключевые кадры по времени (плавно в каждом отрезке). */
export const kf = (t: number, times: number[], vals: number[], ease: (x: number) => number = EASE.inOut) =>
  interpolate(t, times, vals, { ...clamp, easing: ease });

/** Абсолютное время ролика в секундах. */
export const useTime = (start: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (start + frame) / fps;
};

/** Треугольный «тап» 0..1..0 вокруг момента at (полуширина w с). */
export const bump = (t: number, at: number, w = 0.06) => Math.max(0, 1 - Math.abs(t - at) / w);

/** Геометрия корпуса телефона (как в Phone). */
export const phoneGeom = (height: number) => {
  const width = (height * (SCREEN_W + 24)) / (SCREEN_H + 24);
  const bezel = (height * 12) / (SCREEN_H + 24);
  const k = (width - bezel * 2) / SCREEN_W;
  return { width, height, bezel, k };
};

/* ------------------------------------------------------------------ */
/* Кухня Дилором: тёплый дневной свет, окно с занавеской, полка, чайник. Сильно размыта (малая ГРИП). */

export const Kitchen: React.FC<{
  blur?: number;
  dx?: number;
  dy?: number;
  scale?: number;
  /** 0 — напряжённо (темнее, приглушённо), 1 — тепло и светло. */
  mood?: number;
  bokeh?: number;
}> = ({ blur = 16, dx = 0, dy = 0, scale = 1, mood = 1, bokeh = 0.5 }) => {
  const { width } = useVideoConfig();
  const u = width / 1920;
  const box = (x: number, y: number, w: number, h: number, style: React.CSSProperties) => (
    <div style={{ position: "absolute", left: x * u, top: y * u, width: w * u, height: h * u, ...style }} />
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#2A1A0E" }}>
      <div
        style={{
          position: "absolute",
          left: -80 * u,
          top: -80 * u,
          width: 2080 * u,
          height: 1240 * u,
          transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
          filter: `blur(${blur * u}px) saturate(${0.78 + 0.22 * mood}) brightness(${0.78 + 0.22 * mood})`,
        }}
      >
        <div style={{ position: "absolute", left: 80 * u, top: 80 * u, width: 1920 * u, height: 1080 * u }}>
          {/* стена */}
          {box(-80, -80, 2080, 1240, { background: "linear-gradient(180deg, #6A4A30 0%, #4A311E 50%, #2E1D10 100%)" })}
          {box(700, -200, 1400, 1100, { background: "radial-gradient(ellipse 50% 50% at 60% 40%, rgba(255,214,160,0.55), rgba(255,214,160,0) 70%)" })}
          {/* окно */}
          {box(1230, 60, 600, 600, { background: "#7A5638", borderRadius: 8 * u })}
          {box(1250, 80, 560, 560, { background: "linear-gradient(180deg, #FFF6E4 0%, #FFE6BC 55%, #F6CB8E 100%)", borderRadius: 4 * u })}
          {box(1300, 430, 240, 210, { background: "radial-gradient(circle, #A9BE82 0%, rgba(169,190,130,0) 70%)" })}
          {box(1560, 380, 260, 260, { background: "radial-gradient(circle, #96B077 0%, rgba(150,176,119,0) 70%)" })}
          {box(1522, 80, 16, 560, { background: "#7A5638" })}
          {box(1250, 330, 560, 16, { background: "#7A5638" })}
          {box(1210, 640, 640, 34, { background: "#A07850", borderRadius: 4 * u })}
          {/* цветок на подоконнике */}
          {box(1600, 520, 150, 130, { background: "radial-gradient(circle, #4E6B3A 0%, #3A5229 50%, rgba(58,82,41,0) 72%)" })}
          {box(1640, 600, 70, 50, { background: "#B5653C", borderRadius: `0 0 ${14 * u}px ${14 * u}px` })}
          {/* занавеска */}
          {box(1120, 30, 190, 760, {
            background: "repeating-linear-gradient(90deg, #F2D7AE 0px, #FBE7C8 22px, #DDB487 46px, #F2D7AE 64px)",
            borderRadius: `0 0 ${40 * u}px ${10 * u}px`,
            opacity: 0.95,
          })}
          {box(1780, 30, 120, 760, {
            background: "repeating-linear-gradient(90deg, #E9C99C 0px, #F8E2C0 20px, #D7AC7E 44px)",
            opacity: 0.9,
          })}
          {/* полка с банками и пиалами */}
          {box(90, 300, 700, 20, { background: "#3C2414", borderRadius: 4 * u })}
          {[0, 1, 2].map((i) => box(120 + i * 95, 180, 74, 120, { background: "linear-gradient(180deg, #E0A868, #A86C34)", borderRadius: 16 * u, opacity: 0.9 }))}
          {[0, 1].map((i) => box(450 + i * 120, 230, 100, 70, { background: "linear-gradient(180deg, #F6F2EA 0%, #F6F2EA 40%, #2F5E9E 40%, #2F5E9E 58%, #F1ECE2 58%)", borderRadius: `${8 * u}px ${8 * u}px ${46 * u}px ${46 * u}px` }))}
          {box(90, 520, 700, 20, { background: "#3C2414", borderRadius: 4 * u })}
          {[0, 1, 2, 3].map((i) => box(110 + i * 160, 420, 120, 100, { background: i % 2 ? "#C2874F" : "#E8D9BE", borderRadius: `${50 * u}px ${50 * u}px ${12 * u}px ${12 * u}px`, opacity: 0.85 }))}
          {/* стол */}
          {box(-80, 840, 2080, 320, { background: "linear-gradient(180deg, #A47448 0%, #6E4628 18%, #4A2E18 100%)" })}
          {box(-80, 836, 2080, 10, { background: "#D6A878", opacity: 0.8 })}
          {/* чайник и пиалы на столе (узбекский узор — только намёк) */}
          {box(200, 690, 230, 170, { background: "radial-gradient(ellipse at 40% 30%, #FFFFFF 0%, #F0EADF 45%, #C9BFAE 100%)", borderRadius: "50% 50% 44% 44%" })}
          {box(200, 760, 230, 26, { background: "#2F5E9E", opacity: 0.85 })}
          {box(410, 720, 90, 26, { background: "#E6DED0", borderRadius: 14 * u, transform: "rotate(-30deg)" })}
          {box(285, 662, 60, 34, { background: "#E6DED0", borderRadius: "50% 50% 20% 20%" })}
          {box(560, 790, 120, 70, { background: "linear-gradient(180deg, #F6F2EA 0%, #F6F2EA 35%, #2F5E9E 35%, #2F5E9E 55%, #EDE6DA 55%)", borderRadius: `${6 * u}px ${6 * u}px ${60 * u}px ${60 * u}px` })}
          {box(1480, 780, 300, 90, { background: "radial-gradient(ellipse, #E6C08A 0%, rgba(230,192,138,0) 70%)" })}
        </div>
      </div>
      <Bokeh world="warm" count={14} seed={7} blur={22} opacity={bokeh * (0.7 + 0.3 * mood)} drift={24} />
      <LightLeak x={0.8} y={0.22} size={1.0} opacity={0.18 + 0.3 * mood} />
      {/* напряжение: приглушаем свет */}
      <AbsoluteFill style={{ background: "rgba(16,9,5,1)", opacity: 0.34 * (1 - mood), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/** Размытый передний план (край пиалы/чайника) — даёт глубину и параллакс. */
export const ForegroundBlur: React.FC<{ dx?: number; dy?: number; opacity?: number }> = ({ dx = 0, dy = 0, opacity = 0.9 }) => {
  const { width } = useVideoConfig();
  const u = width / 1920;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: -170 * u + dx,
          top: 770 * u + dy,
          width: 520 * u,
          height: 420 * u,
          borderRadius: "50%",
          background: "radial-gradient(ellipse at 60% 30%, #F4E6CF 0%, #C9A57A 35%, #5A3A20 75%)",
          filter: `blur(${30 * u}px)`,
          opacity,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -60 * u + dx,
          top: 860 * u + dy,
          width: 380 * u,
          height: 60 * u,
          background: "#2F5E9E",
          filter: `blur(${26 * u}px)`,
          opacity: opacity * 0.6,
        }}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* Рука с телефоном (правая, хват одной рукой): ладонь и пальцы за корпусом, кончики пальцев на левой грани,
   большой палец спереди — им она нажимает на экран. Мягкий градиент кожи, чуть не в фокусе. */

const SKIN = { hi: "#F2C8A6", mid: "#DCA27D", lo: "#B07352", deep: "#86523A", nail: "#F4D9CB" };

// пальцы на левой грани: y — центр (доля высоты), h — толщина (доля ширины), len — насколько выступают слева
const FINGERS = [
  { y: 0.475, h: 0.2, len: 0.07 },
  { y: 0.578, h: 0.215, len: 0.085 },
  { y: 0.682, h: 0.21, len: 0.08 },
  { y: 0.78, h: 0.18, len: 0.062 },
];

export interface ThumbPose {
  /** Кончик большого пальца в координатах экрана (pt, 390×844). Можно за пределами экрана (на грани). */
  x: number;
  y: number;
  /** Нажатие 0..1. */
  press?: number;
}

export const HeldPhone: React.FC<{
  cx: number;
  cy: number;
  height: number;
  rot?: number;
  thumb?: ThumbPose | null;
  /** Размытие телефона (фокус-перевод), px. */
  focus?: number;
  handBlur?: number;
  children: React.ReactNode;
}> = ({ cx, cy, height, rot = 0, thumb, focus = 0, handBlur = 1.6, children }) => {
  const g = phoneGeom(height);
  const W = g.width;
  const H = g.height;
  const ox = W * 0.6;
  const oy = H * 0.3;
  const vb = `${-ox} ${-oy} ${W * 2.2} ${H * 2}`;
  const svgStyle: React.CSSProperties = { position: "absolute", left: -ox, top: -oy, width: W * 2.2, height: H * 2, overflow: "visible", pointerEvents: "none" };

  // большой палец: основание у правой грани (подушечка ладони), кончик — на экране
  const tp = thumb ?? { x: 400, y: 600, press: 0 };
  const tx = g.bezel + tp.x * g.k;
  const ty = g.bezel + tp.y * g.k;
  const press = tp.press ?? 0;
  const bx = W * 1.1 + (tx - W * 0.7) * 0.22;
  const by = H * 0.84 + (ty - H * 0.72) * 0.18;
  const w0 = W * 0.27;
  const w1 = W * 0.185;
  const dist = Math.hypot(tx - bx, ty - by);
  const L = dist + w1 * 0.42;
  const ang = (Math.atan2(ty - by, tx - bx) * 180) / Math.PI;
  const thumbPath = `M ${-w0 * 0.2} ${-w0 / 2} C ${L * 0.35} ${-w0 * 0.6}, ${L * 0.72} ${-w1 * 0.62}, ${L - w1 / 2} ${-w1 / 2} A ${w1 / 2} ${w1 / 2} 0 0 1 ${L - w1 / 2} ${w1 / 2} C ${L * 0.72} ${w1 * 0.56}, ${L * 0.35} ${w0 * 0.54}, ${-w0 * 0.2} ${w0 / 2} A ${w0 / 2} ${w0 / 2} 0 0 1 ${-w0 * 0.2} ${-w0 / 2} Z`;
  const sh = 1 - press * 0.75;
  const palmPath = `M ${W * 0.42} ${H * 0.72} C ${W * 0.74} ${H * 0.6}, ${W * 1.04} ${H * 0.57}, ${W * 1.15} ${H * 0.64} C ${W * 1.28} ${H * 0.72}, ${W * 1.33} ${H * 0.9}, ${W * 1.22} ${H * 1.02} C ${W * 1.16} ${H * 1.1}, ${W * 1.13} ${H * 1.22}, ${W * 1.12} ${H * 1.45} L ${W * 0.18} ${H * 1.45} C ${W * 0.22} ${H * 1.2}, ${W * 0.3} ${H * 1.02}, ${W * 0.44} ${H * 0.95} Z`;

  const skinDefs = (
    <>
      <radialGradient id="hp-palm" cx="0.62" cy="0.12" r="0.95">
        <stop offset="0" stopColor={SKIN.hi} />
        <stop offset="0.4" stopColor={SKIN.mid} />
        <stop offset="1" stopColor={SKIN.deep} />
      </radialGradient>
      <linearGradient id="hp-finger" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SKIN.hi} />
        <stop offset="0.45" stopColor={SKIN.mid} />
        <stop offset="1" stopColor={SKIN.lo} />
      </linearGradient>
    </>
  );

  return (
    <div style={{ position: "absolute", left: cx - W / 2, top: cy - H / 2, width: W, height: H, transform: `rotate(${rot}deg)` }}>
      {/* ладонь и пальцы — за корпусом */}
      <svg viewBox={vb} style={{ ...svgStyle, filter: `blur(${handBlur + focus}px)` }}>
        <defs>
          {skinDefs}
          <linearGradient id="hp-sleeve" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E3CFAE" />
            <stop offset="1" stopColor="#A88D68" />
          </linearGradient>
        </defs>
        <path d={palmPath} fill="url(#hp-palm)" />
        <path d={`M ${W * 0.1} ${H * 1.2} C ${W * 0.45} ${H * 1.13}, ${W * 0.85} ${H * 1.12}, ${W * 1.22} ${H * 1.16} L ${W * 1.28} ${H * 1.7} L ${W * 0.05} ${H * 1.7} Z`} fill="url(#hp-sleeve)" />
        {[...FINGERS].reverse().map((f, j) => {
          const i = FINGERS.length - 1 - j;
          const y = f.y * H;
          const fh = f.h * W;
          const x0 = -f.len * W;
          return (
            <g key={i} transform={`rotate(${-6 + i * 3} 0 ${y})`}>
              <rect x={x0} y={y - fh / 2} width={-x0 + W * 0.4} height={fh} rx={fh * 0.46} fill="url(#hp-finger)" stroke="rgba(110,60,36,0.5)" strokeWidth={1.4} />
              {/* сгиб сустава и блик */}
              <path d={`M ${x0 + fh * 0.42} ${y - fh * 0.34} q ${-fh * 0.08} ${fh * 0.3} 0 ${fh * 0.6}`} fill="none" stroke="rgba(120,70,45,0.3)" strokeWidth={1.4} strokeLinecap="round" />
              <ellipse cx={x0 + fh * 0.5} cy={y - fh * 0.22} rx={fh * 0.42} ry={fh * 0.12} fill="#fff" opacity={0.2} />
            </g>
          );
        })}
      </svg>

      <div style={{ position: "absolute", inset: 0, filter: focus > 0.05 ? `blur(${focus}px)` : undefined }}>
        <Phone height={height}>{children}</Phone>
      </div>

      {/* подушечки пальцев чуть заходят на грань; большой палец и его основание — перед экраном */}
      <svg viewBox={vb} style={{ ...svgStyle, filter: `blur(${handBlur * 0.75 + focus}px)` }}>
        <defs>
          {skinDefs}
          <linearGradient id="hp-thumb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={SKIN.hi} />
            <stop offset="0.45" stopColor={SKIN.mid} />
            <stop offset="1" stopColor={SKIN.lo} />
          </linearGradient>
          <linearGradient id="hp-nail" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF1EA" />
            <stop offset="1" stopColor="#E8BFAE" />
          </linearGradient>
          <filter id="hp-shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={W * 0.025} />
          </filter>
          <clipPath id="hp-right">
            <rect x={W * 0.985} y={-H} width={W * 2} height={H * 4} />
          </clipPath>
        </defs>
        {FINGERS.map((f, i) => (
          <g key={i} transform={`rotate(${-6 + i * 3} 0 ${f.y * H})`}>
            <ellipse cx={W * 0.004} cy={f.y * H} rx={W * 0.022} ry={f.h * W * 0.4} fill="url(#hp-finger)" />
          </g>
        ))}
        {/* часть ладони справа от корпуса — в одном слое с большим пальцем */}
        <path d={palmPath} fill="url(#hp-palm)" clipPath="url(#hp-right)" />
        {/* тень пальца на стекле */}
        <g transform={`translate(${bx + W * 0.03 * sh} ${by + W * 0.05 * sh}) rotate(${ang})`} opacity={0.3 - press * 0.1}>
          <path d={thumbPath} fill="#000" filter="url(#hp-shadow)" />
        </g>
        <g transform={`translate(${bx} ${by}) rotate(${ang})`}>
          <path d={thumbPath} fill="url(#hp-thumb)" />
          {/* контур только по краю пальца (не по основанию) */}
          <path d={`M ${L * 0.25} ${-w0 * 0.56} C ${L * 0.5} ${-w0 * 0.6}, ${L * 0.72} ${-w1 * 0.62}, ${L - w1 / 2} ${-w1 / 2} A ${w1 / 2} ${w1 / 2} 0 0 1 ${L - w1 / 2} ${w1 / 2} C ${L * 0.72} ${w1 * 0.56}, ${L * 0.5} ${w0 * 0.53}, ${L * 0.25} ${w0 * 0.52}`} fill="none" stroke="rgba(110,60,36,0.4)" strokeWidth={1.3} />
          {/* сустав */}
          <path d={`M ${L * 0.52} ${-w1 * 0.58} q ${w1 * 0.12} ${w1 * 0.28} 0 ${w1 * 0.56}`} fill="none" stroke="rgba(120,70,45,0.32)" strokeWidth={1.6} strokeLinecap="round" />
          <path d={`M ${L * 0.56} ${-w1 * 0.46} q ${w1 * 0.09} ${w1 * 0.22} 0 ${w1 * 0.44}`} fill="none" stroke="rgba(120,70,45,0.22)" strokeWidth={1.2} strokeLinecap="round" />
          {/* ноготь */}
          <ellipse cx={L - w1 * 0.64} cy={-w1 * 0.04} rx={w1 * 0.38} ry={w1 * 0.29} fill="url(#hp-nail)" stroke="rgba(150,95,70,0.4)" strokeWidth={1} />
          <ellipse cx={L - w1 * 0.58} cy={-w1 * 0.13} rx={w1 * 0.2} ry={w1 * 0.07} fill="#fff" opacity={0.5} />
          {/* блик сверху */}
          <path d={`M ${L * 0.15} ${-w0 * 0.34} C ${L * 0.4} ${-w0 * 0.4}, ${L * 0.7} ${-w1 * 0.4}, ${L - w1 * 1.1} ${-w1 * 0.34}`} fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={w1 * 0.12} strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
};

/** Плавная траектория большого пальца по ключевым точкам {t, x, y, tap?}. */
export interface ThumbKey {
  t: number;
  x: number;
  y: number;
  tap?: boolean;
}
export const thumbAt = (t: number, keys: ThumbKey[]): ThumbPose => {
  const ts = keys.map((k) => k.t);
  const x = interpolate(t, ts, keys.map((k) => k.x), { ...clamp, easing: EASE.inOut });
  const y = interpolate(t, ts, keys.map((k) => k.y), { ...clamp, easing: EASE.inOut });
  let press = 0;
  for (const k of keys) if (k.tap) press = Math.max(press, bump(t, k.t, 0.05));
  return { x, y, press };
};

/* ------------------------------------------------------------------ */
/** Слой «крупного шрифта» на экране: содержимое рисуется в узкой колонке и масштабируется в z раз. */
export const Zoom: React.FC<{ z: number; top?: number; bottom?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ z, top = 0, bottom = 0, children, style }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top,
      width: SCREEN_W / z,
      height: (SCREEN_H - top - bottom) / z,
      transform: `scale(${z})`,
      transformOrigin: "0 0",
      ...style,
    }}
  >
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/** Цифровая клавиатура приложения (крупные клавиши). y — сдвиг вниз (pt) для выезда. */
export const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "del"];
export const KEYPAD_TOP = 590;
const KEY_W = (SCREEN_W - 16) / 3;
const KEY_H = 60;
export const keyCenter = (key: string) => {
  const i = Math.max(0, KEYS.indexOf(key));
  return { x: 8 + KEY_W * ((i % 3) + 0.5), y: KEYPAD_TOP + 6 + KEY_H * (Math.floor(i / 3) + 0.5) };
};

export const Keypad: React.FC<{ y?: number; pressed?: string | null }> = ({ y = 0, pressed }) => (
  <div style={{ position: "absolute", left: 0, top: KEYPAD_TOP, width: SCREEN_W, height: SCREEN_H - KEYPAD_TOP, background: "#ECEFF3", transform: `translateY(${y}px)`, zIndex: 20 }}>
    {KEYS.map((key, i) => (
      <div
        key={key}
        style={{
          position: "absolute",
          left: 8 + KEY_W * (i % 3) + 3,
          top: 6 + KEY_H * Math.floor(i / 3) + 3,
          width: KEY_W - 6,
          height: KEY_H - 6,
          borderRadius: 10,
          background: key === "del" ? "transparent" : pressed === key ? "#D3D9E0" : "#FFFFFF",
          boxShadow: key === "del" ? undefined : "0 1px 0 rgba(0,0,0,0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: key === "000" ? 26 : 30,
          fontWeight: 500,
          color: UI.ink,
        }}
      >
        {key === "del" ? <Icon name="delete" size={28} color={UI.ink} strokeWidth={2} /> : key}
      </div>
    ))}
  </div>
);

/* ------------------------------------------------------------------ */
/* Цифры «от руки»: штрихи ручки в поле 10×16. */
const DIGITS: Record<string, string> = {
  "0": "M5 1 C1.6 1 0.8 5.5 1 9 C1.2 13 3 15 5 15 C7.8 15 9.3 12 9.1 7.5 C8.9 3.4 7.4 1 5 1",
  "1": "M2.6 4.2 L6 1 L6 15",
  "2": "M1.2 4.2 C1.6 1.8 3.8 0.8 5.8 1 C8.8 1.4 9.4 4.4 8 6.9 C6.4 9.8 3.4 12.4 1 15 L9.6 14.7",
  "3": "M1.6 2.6 C3 0.8 8 0.6 8.4 3.6 C8.8 6 6.2 7.4 4.2 7.6 C7 7.6 9.4 9.4 9 12 C8.6 15 3.2 15.6 1 13.4",
  "4": "M7 15 L7 1 L1 10.4 L9.8 10.4",
  "5": "M8.8 1.2 L2.6 1.2 L1.9 7 C3.6 5.8 7.4 5.6 8.7 8.6 C9.9 11.6 8 15 4.9 15 C3.1 15 1.9 14.2 1.1 13",
  "6": "M8 1.4 C5 1 1.6 4 1.3 9.4 C1.1 13 3 15 5.2 15 C8 15 9.3 12.8 9 10.4 C8.7 8 6.5 7 5 7.2 C3 7.4 1.7 9 1.4 10.4",
  "7": "M1 1.6 L9.4 1.2 C7 5 5 9 4 15",
  "8": "M5 7.5 C2.2 6.8 1.6 4.6 2 3 C2.8 1 7.2 0.8 8 3 C8.6 5 7 6.8 5 7.5 C2 8.3 0.9 10.5 1.3 12.5 C2 15.1 8 15.4 9 12.5 C9.6 10 7.5 8.2 5 7.5",
  "9": "M8.8 4.8 C8.5 2 6.6 1 5 1 C2.6 1 1.3 3 1.5 5 C1.8 7.4 4.5 8.4 6.5 7.5 C8 6.8 8.8 5.6 8.8 4.6 L8.5 9 C8.3 12 7 15 4 15",
};

export const Handwritten: React.FC<{ text: string; size: number; color?: string; seed?: number }> = ({ text, size, color = "#24378F", seed = 1 }) => {
  const w = size * 0.62;
  let x = 0;
  const glyphs: React.ReactNode[] = [];
  text.split("").forEach((ch, i) => {
    if (ch === " ") {
      x += w * 0.7;
      return;
    }
    const d = DIGITS[ch];
    if (!d) return;
    const r = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    const j = r - Math.floor(r);
    const rot = (j - 0.5) * 8;
    const dy = (j - 0.5) * size * 0.08;
    glyphs.push(
      <g key={i} transform={`translate(${x} ${dy}) rotate(${rot} ${w / 2} ${size / 2}) skewX(-8) scale(${w / 10} ${size / 16})`}>
        <path d={d} fill="none" stroke={color} strokeWidth={0.95} strokeLinecap="round" strokeLinejoin="round" vectorEffect="none" />
      </g>,
    );
    x += w * 1.08;
  });
  return (
    <svg width={x + w} height={size * 1.2} viewBox={`${-w * 0.2} ${-size * 0.1} ${x + w} ${size * 1.2}`} style={{ overflow: "visible", display: "block" }}>
      {glyphs}
    </svg>
  );
};

/** Листок из тетради с номером карты, написанным от руки, и ручка рядом. */
export const PaperNote: React.FC<{ card: string; x: number; y: number; rot?: number; blur?: number; scale?: number }> = ({ card, x, y, rot = -9, blur = 0, scale = 1 }) => {
  const groups = card.split(" ");
  const line1 = groups.slice(0, 2).join(" ");
  const line2 = groups.slice(2).join(" ");
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg) scale(${scale})`, transformOrigin: "50% 50%", filter: blur > 0.05 ? `blur(${blur}px)` : undefined }}>
      {/* ручка */}
      <div style={{ position: "absolute", left: 300, top: 300, width: 420, height: 20, borderRadius: 10, background: "linear-gradient(180deg, #3B4C8F 0%, #1A2557 60%, #0E1536 100%)", transform: "rotate(14deg)", boxShadow: "0 16px 24px rgba(0,0,0,0.45)" }}>
        <div style={{ position: "absolute", left: -26, top: 4, width: 34, height: 12, borderRadius: "10px 2px 2px 10px", background: "linear-gradient(180deg, #E5E7EB, #9AA1AB)" }} />
        <div style={{ position: "absolute", left: 300, top: -3, width: 90, height: 26, borderRadius: 8, background: "linear-gradient(180deg, #4A5CA8, #1A2557)" }} />
      </div>
      <div
        style={{
          position: "relative",
          width: 580,
          height: 320,
          background: "linear-gradient(170deg, #FBF5E6 0%, #F1E8D2 100%)",
          backgroundImage: "linear-gradient(170deg, rgba(251,245,230,1) 0%, rgba(241,232,210,1) 100%)",
          boxShadow: "0 30px 50px rgba(0,0,0,0.5), 0 4px 8px rgba(0,0,0,0.25)",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(180deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 52px, rgba(70,110,180,0.28) 52px, rgba(70,110,180,0.28) 54px)" }} />
        <div style={{ position: "absolute", left: 62, top: 0, bottom: 0, width: 2, background: "rgba(214,80,80,0.5)" }} />
        <div style={{ position: "absolute", left: 96, top: 40 }}>
          <Handwritten text={line1} size={66} seed={3} />
        </div>
        <div style={{ position: "absolute", left: 110, top: 150 }}>
          <Handwritten text={line2} size={66} seed={9} />
        </div>
        {/* лёгкая тень от руки/света */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(120deg, rgba(255,240,210,0.25) 0%, rgba(0,0,0,0) 40%, rgba(60,30,10,0.18) 100%)" }} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/** Появление сообщения в чате: высота растёт (ленту плавно подталкивает вверх). est — примерная высота. */
export const Grow: React.FC<{ p: number; est: number; children: React.ReactNode }> = ({ p, est, children }) => {
  if (p <= 0) return null;
  const q = interpolate(p, [0, 0.55], [0, 1], { ...clamp, easing: EASE.out });
  return <div style={{ maxHeight: q < 1 ? q * est : undefined, overflow: q < 1 ? "hidden" : undefined, flexShrink: 0 }}>{children}</div>;
};

/** Доля «произнесённого» текста: по символам, паузы на знаках препинания. Возвращает число произнесённых слов (дробное). */
export const spokenWords = (text: string, t: number, a: number, b: number) => {
  const words = text.split(" ");
  const weights = words.map((w) => w.length + 1 + (/[.!?]$/.test(w) ? 6 : /[,:;—]$/.test(w) ? 3 : 0) + (w === "—" ? 3 : 0));
  const total = weights.reduce((s, x) => s + x, 0);
  const prog = interpolate(t, [a, b], [0, total], clamp);
  let acc = 0;
  for (let i = 0; i < words.length; i++) {
    if (prog < acc + weights[i]) return i + (prog - acc) / weights[i];
    acc += weights[i];
  }
  return words.length;
};

/** Мягкое «дыхание» руки/камеры: шум, очень медленно. */
export const handheld = (seed: string, t: number, amp = 1) => ({
  x: noise2D(`${seed}x`, t * 0.22, 0) * 6 * amp,
  y: noise2D(`${seed}y`, 0, t * 0.22) * 5 * amp,
  r: noise2D(`${seed}r`, t * 0.18, 3) * 0.35 * amp,
});

/** data соседнего кадра (из сценария во входных пропсах), иначе — запасные значения. */
export const otherShotData = (shot: string, fallback: Record<string, string>): Record<string, string> => {
  try {
    const props = getInputProps() as { scenes?: { shot?: string; data?: Record<string, string> }[] };
    const sc = props?.scenes?.find((s) => s.shot === shot);
    return { ...fallback, ...(sc?.data ?? {}) };
  } catch {
    return fallback;
  }
};
