// Смартфон в руке крупным планом (по мотивам styles/shoshilma/components/phone-shots/common.tsx):
// корпус как у .phone в демо (чёрная рамка 12 pt, радиус 48, «остров» 110×30) + тонкий металлический кант,
// ладонь и пальцы за корпусом, большой палец перед экраном — им нажимают. Экран рисуется в координатах 396×856.
import React from "react";
import { interpolate } from "remotion";
import { EASE } from "../../../../src/components/Motion";
import { SH, SW } from "./ui";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Кант + рамка вокруг экрана, pt. */
export const RIM = 3;
export const BEZEL = 12;
export const EDGE = RIM + BEZEL;
export const BODY_W = SW + EDGE * 2;
export const BODY_H = SH + EDGE * 2;

const SKIN = { hi: "#F2C8A6", mid: "#DCA27D", lo: "#B07352", deep: "#86523A" };
const FINGERS = [
  { y: 0.475, h: 0.2, len: 0.07 },
  { y: 0.578, h: 0.215, len: 0.085 },
  { y: 0.682, h: 0.21, len: 0.08 },
  { y: 0.78, h: 0.18, len: 0.062 },
];

export interface ThumbPose {
  /** Кончик большого пальца в координатах экрана (pt). */
  x: number;
  y: number;
  press?: number;
}
export interface ThumbKey {
  t: number;
  x: number;
  y: number;
  tap?: boolean;
}
const bump = (t: number, at: number, w: number) => Math.max(0, 1 - Math.abs(t - at) / w);
export const thumbAt = (t: number, keys: ThumbKey[]): ThumbPose => {
  const ts = keys.map((k) => k.t);
  const x = interpolate(t, ts, keys.map((k) => k.x), { ...cl, easing: EASE.inOut });
  const y = interpolate(t, ts, keys.map((k) => k.y), { ...cl, easing: EASE.inOut });
  let press = 0;
  for (const k of keys) if (k.tap) press = Math.max(press, bump(t, k.t, 0.06));
  return { x, y, press };
};

/** Телефон в руке. K — px кадра на 1 pt экрана. Левый верхний угол корпуса — (0,0) локальных координат. */
export const HeldPhone: React.FC<{
  K: number;
  thumb?: ThumbPose | null;
  handBlur?: number;
  /** Блик стекла 0..1 и его сдвиг (−1..1) — тёплый дневной свет из окна. */
  glare?: number;
  glareShift?: number;
  children: React.ReactNode;
}> = ({ K, thumb, handBlur = 2, glare = 1, glareShift = 0, children }) => {
  const W = BODY_W * K;
  const H = BODY_H * K;
  const ox = W * 0.6;
  const oy = H * 0.3;
  const vb = `${-ox} ${-oy} ${W * 2.2} ${H * 2}`;
  const svgStyle: React.CSSProperties = { position: "absolute", left: -ox, top: -oy, width: W * 2.2, height: H * 2, overflow: "visible", pointerEvents: "none" };

  const tp = thumb ?? { x: 430, y: 720, press: 0 };
  const tx = (EDGE + tp.x) * K;
  const ty = (EDGE + tp.y) * K;
  const press = tp.press ?? 0;
  const bx = W * 1.1 + (tx - W * 0.7) * 0.22;
  const by = H * 0.84 + (ty - H * 0.72) * 0.18;
  const w0 = W * 0.27;
  const w1 = W * 0.185 * (1 - press * 0.04);
  const dist = Math.hypot(tx - bx, ty - by);
  const L = dist + w1 * 0.42;
  const ang = (Math.atan2(ty - by, tx - bx) * 180) / Math.PI;
  const thumbPath = `M ${-w0 * 0.2} ${-w0 / 2} C ${L * 0.35} ${-w0 * 0.6}, ${L * 0.72} ${-w1 * 0.62}, ${L - w1 / 2} ${-w1 / 2} A ${w1 / 2} ${w1 / 2} 0 0 1 ${L - w1 / 2} ${w1 / 2} C ${L * 0.72} ${w1 * 0.56}, ${L * 0.35} ${w0 * 0.54}, ${-w0 * 0.2} ${w0 / 2} A ${w0 / 2} ${w0 / 2} 0 0 1 ${-w0 * 0.2} ${-w0 / 2} Z`;
  const sh = 1 - press * 0.75;
  const palmPath = `M ${W * 0.42} ${H * 0.72} C ${W * 0.74} ${H * 0.6}, ${W * 1.04} ${H * 0.57}, ${W * 1.15} ${H * 0.64} C ${W * 1.28} ${H * 0.72}, ${W * 1.33} ${H * 0.9}, ${W * 1.22} ${H * 1.02} C ${W * 1.16} ${H * 1.1}, ${W * 1.13} ${H * 1.22}, ${W * 1.12} ${H * 1.45} L ${W * 0.18} ${H * 1.45} C ${W * 0.22} ${H * 1.2}, ${W * 0.3} ${H * 1.02}, ${W * 0.44} ${H * 0.95} Z`;
  const skinDefs = (
    <>
      <radialGradient id="php-palm" cx="0.62" cy="0.12" r="0.95">
        <stop offset="0" stopColor={SKIN.hi} />
        <stop offset="0.4" stopColor={SKIN.mid} />
        <stop offset="1" stopColor={SKIN.deep} />
      </radialGradient>
      <linearGradient id="php-finger" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SKIN.hi} />
        <stop offset="0.45" stopColor={SKIN.mid} />
        <stop offset="1" stopColor={SKIN.lo} />
      </linearGradient>
    </>
  );
  const R = 48 * K;
  const gx = 30 + glareShift * 12;

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H }}>
      {/* ладонь, рукав и пальцы за корпусом */}
      <svg viewBox={vb} style={{ ...svgStyle, filter: `blur(${handBlur}px)` }}>
        <defs>
          {skinDefs}
          <linearGradient id="php-sleeve" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E3CFAE" />
            <stop offset="1" stopColor="#A88D68" />
          </linearGradient>
        </defs>
        <path d={palmPath} fill="url(#php-palm)" />
        <path d={`M ${W * 0.1} ${H * 1.2} C ${W * 0.45} ${H * 1.13}, ${W * 0.85} ${H * 1.12}, ${W * 1.22} ${H * 1.16} L ${W * 1.28} ${H * 1.7} L ${W * 0.05} ${H * 1.7} Z`} fill="url(#php-sleeve)" />
        {[...FINGERS].reverse().map((f, j) => {
          const i = FINGERS.length - 1 - j;
          const y = f.y * H;
          const fh = f.h * W;
          const x0 = -f.len * W;
          return (
            <g key={i} transform={`rotate(${-6 + i * 3} 0 ${y})`}>
              <rect x={x0} y={y - fh / 2} width={-x0 + W * 0.4} height={fh} rx={fh * 0.46} fill="url(#php-finger)" stroke="rgba(110,60,36,0.5)" strokeWidth={1.4} />
              <path d={`M ${x0 + fh * 0.42} ${y - fh * 0.34} q ${-fh * 0.08} ${fh * 0.3} 0 ${fh * 0.6}`} fill="none" stroke="rgba(120,70,45,0.3)" strokeWidth={1.4} strokeLinecap="round" />
              <ellipse cx={x0 + fh * 0.5} cy={y - fh * 0.22} rx={fh * 0.42} ry={fh * 0.12} fill="#fff" opacity={0.2} />
            </g>
          );
        })}
      </svg>

      {/* корпус: металлический кант + чёрная рамка + экран */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: R + RIM * K,
          background: "linear-gradient(135deg, #C9C2B8 0%, #6E6A66 22%, #3A3836 50%, #8C857C 78%, #D8D0C4 100%)",
          boxShadow: `0 ${30 * K}px ${70 * K}px rgba(40,20,5,0.5), 0 ${6 * K}px ${14 * K}px rgba(40,20,5,0.35)`,
        }}
      >
        <div style={{ position: "absolute", inset: RIM * K, borderRadius: R, background: "#0b0e14", boxShadow: `inset 0 0 0 ${K}px #2a2f3a` }}>
          <div style={{ position: "absolute", left: BEZEL * K, top: BEZEL * K, width: SW * K, height: SH * K, borderRadius: (48 - 12) * K, overflow: "hidden", background: "#f4f6fa" }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, transform: `scale(${K})`, transformOrigin: "0 0" }}>
              {children}
              {/* «остров» камеры (.phone::before) */}
              <div style={{ position: "absolute", top: 10, left: SW / 2 - 55, width: 110, height: 30, borderRadius: 20, background: "#0b0e14", zIndex: 20 }} />
            </div>
            {/* блик стекла: тёплый свет из окна, едва заметный */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background: `linear-gradient(118deg, rgba(255,246,228,${0.16 * glare}) 0%, rgba(255,246,228,${0.05 * glare}) ${gx}%, rgba(255,255,255,0) ${gx + 14}%, rgba(255,255,255,0) 74%, rgba(255,236,206,${0.08 * glare}) 100%)`,
              }}
            />
          </div>
        </div>
        {/* боковые кнопки */}
        <div style={{ position: "absolute", right: -2.2 * K, top: H * 0.22, width: 3 * K, height: H * 0.09, borderRadius: K, background: "linear-gradient(90deg, #8C857C, #4A4643)" }} />
        <div style={{ position: "absolute", left: -2.2 * K, top: H * 0.17, width: 3 * K, height: H * 0.05, borderRadius: K, background: "linear-gradient(90deg, #4A4643, #8C857C)" }} />
      </div>

      {/* кончики пальцев на грани; большой палец перед экраном */}
      <svg viewBox={vb} style={{ ...svgStyle, filter: `blur(${handBlur * 0.75}px)` }}>
        <defs>
          {skinDefs}
          <linearGradient id="php-thumb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={SKIN.hi} />
            <stop offset="0.45" stopColor={SKIN.mid} />
            <stop offset="1" stopColor={SKIN.lo} />
          </linearGradient>
          <linearGradient id="php-nail" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF1EA" />
            <stop offset="1" stopColor="#E8BFAE" />
          </linearGradient>
          <filter id="php-shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={W * 0.025} />
          </filter>
          <linearGradient id="php-palmShade" x1="0" y1="0" x2="1" y2="0.35">
            <stop offset="0.5" stopColor="#5A2E1A" stopOpacity="0" />
            <stop offset="0.8" stopColor="#5A2E1A" stopOpacity="0.32" />
            <stop offset="1" stopColor="#3A1C10" stopOpacity="0.55" />
          </linearGradient>
          <clipPath id="php-right">
            <rect x={W * 0.985} y={-H} width={W * 2} height={H * 4} />
          </clipPath>
        </defs>
        {FINGERS.map((f, i) => (
          <g key={i} transform={`rotate(${-6 + i * 3} 0 ${f.y * H})`}>
            <ellipse cx={W * 0.004} cy={f.y * H} rx={W * 0.022} ry={f.h * W * 0.4} fill="url(#php-finger)" />
          </g>
        ))}
        <path d={palmPath} fill="url(#php-palm)" clipPath="url(#php-right)" />
        <path d={palmPath} fill="url(#php-palmShade)" clipPath="url(#php-right)" />
        <g transform={`translate(${bx + W * 0.03 * sh} ${by + W * 0.05 * sh}) rotate(${ang})`} opacity={0.3 - press * 0.1}>
          <path d={thumbPath} fill="#000" filter="url(#php-shadow)" />
        </g>
        <g transform={`translate(${bx} ${by}) rotate(${ang})`}>
          <path d={thumbPath} fill="url(#php-thumb)" />
          <path d={`M ${L * 0.25} ${-w0 * 0.56} C ${L * 0.5} ${-w0 * 0.6}, ${L * 0.72} ${-w1 * 0.62}, ${L - w1 / 2} ${-w1 / 2} A ${w1 / 2} ${w1 / 2} 0 0 1 ${L - w1 / 2} ${w1 / 2} C ${L * 0.72} ${w1 * 0.56}, ${L * 0.5} ${w0 * 0.53}, ${L * 0.25} ${w0 * 0.52}`} fill="none" stroke="rgba(110,60,36,0.4)" strokeWidth={1.3} />
          <path d={`M ${L * 0.52} ${-w1 * 0.58} q ${w1 * 0.12} ${w1 * 0.28} 0 ${w1 * 0.56}`} fill="none" stroke="rgba(120,70,45,0.32)" strokeWidth={1.6} strokeLinecap="round" />
          <path d={`M ${L * 0.56} ${-w1 * 0.46} q ${w1 * 0.09} ${w1 * 0.22} 0 ${w1 * 0.44}`} fill="none" stroke="rgba(120,70,45,0.22)" strokeWidth={1.2} strokeLinecap="round" />
          <ellipse cx={L - w1 * 0.64} cy={-w1 * 0.04} rx={w1 * 0.38} ry={w1 * 0.29} fill="url(#php-nail)" stroke="rgba(150,95,70,0.4)" strokeWidth={1} />
          <ellipse cx={L - w1 * 0.58} cy={-w1 * 0.13} rx={w1 * 0.2} ry={w1 * 0.07} fill="#fff" opacity={0.5} />
          <path d={`M ${L * 0.15} ${-w0 * 0.34} C ${L * 0.4} ${-w0 * 0.4}, ${L * 0.7} ${-w1 * 0.4}, ${L - w1 * 1.1} ${-w1 * 0.34}`} fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={w1 * 0.12} strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
};
