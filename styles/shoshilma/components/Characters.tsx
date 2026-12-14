// Персонажи фильма (кинематографичные фигуры: светотень + контровой свет, без контуров и мультяшных глаз).
// ИНТЕРФЕЙСЫ DiloromProps / ScammerProps ФИКСИРОВАНЫ — ими пользуются другие кадры.
// Для плавной игры (настроение, подъём телефона, снятие гарнитуры) кадры могут брать DiloromFigure / ScammerFigure
// с непрерывными параметрами 0..1. Фигура — бюст (голова + грудь), нижний край картинки = height; ставьте низом за край кадра.
// Рисуется в координатах 800×1000 лицом вправо; facing="left" — зеркально.
import React, { useId } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";

const W = 800;
const H = 1000;
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const useUid = (p: string) => p + useId().replace(/[^a-zA-Z0-9]/g, "");
/** Моргание: раз в ~3.4–4.6 c, 0.16 c. */
const blinkAt = (t: number, seed: number) => {
  const per = 3.4 + (seed % 3) * 0.6;
  const ph = (t + seed * 1.37 + 1.1) % per;
  return ph < 0.16 ? Math.sin((Math.PI * ph) / 0.16) : 0;
};

/** Общие фильтры размытия (user units). */
const Blurs: React.FC<{ u: string }> = ({ u }) => (
  <>
    {[1.2, 2.5, 5, 10, 18].map((s, i) => (
      <filter key={i} id={`${u}b${i}`} filterUnits="userSpaceOnUse" x={-200} y={-200} width={1200} height={1500}>
        <feGaussianBlur stdDeviation={s} />
      </filter>
    ))}
  </>
);

/** Толстый сужающийся «рукав» от a до b. */
const limb = (ax: number, ay: number, bx: number, by: number, wa: number, wb: number) => {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M ${p(ax + nx * wa / 2, ay + ny * wa / 2)} L ${p(bx + nx * wb / 2, by + ny * wb / 2)} Q ${p(bx + dx / len * wb * 0.35, by + dy / len * wb * 0.35)} ${p(bx - nx * wb / 2, by - ny * wb / 2)} L ${p(ax - nx * wa / 2, ay - ny * wa / 2)} Z`;
};

// ───────────────────────────────── Дилором ─────────────────────────────────

export interface DiloromProps {
  /** Высота фигуры (по пояс) в px кадра. */
  height: number;
  mood?: "calm" | "worried" | "anxious" | "relieved";
  /** Что с телефоном: у уха, в руке перед собой, нет. */
  holding?: "phone-ear" | "phone-hand" | "none";
  /** Говорит (лёгкое движение губ/головы). */
  talking?: boolean;
  /** Куда смотрит. */
  facing?: "left" | "right";
  /** Выдох облегчения 0..1 (плечи опускаются). */
  exhale?: number;
}

/** Непрерывная поза Дилором (для кадров с плавной игрой). */
export interface DiloromPose {
  height: number;
  facing?: "left" | "right";
  /** Тревога 0..1: брови домиком, уголки губ вниз. */
  worry?: number;
  /** Улыбка 0..1. */
  smile?: number;
  /** Глаза прикрыты 0..1. */
  eyesClosed?: number;
  /** Говорит 0..1. */
  talk?: number;
  /** Телефон в руке. */
  phone?: boolean;
  /** 0 — телефон в руке у груди, 1 — у уха. */
  raise?: number;
  /** Выдох облегчения 0..1. */
  exhale?: number;
  /** Наклон головы вниз (смотрит в телефон) 0..1. */
  lookDown?: number;
  /** Период дыхания, c (≥ 3). */
  breath?: number;
  /** Свет экрана телефона на лице 0..1. */
  screenGlow?: number;
  /** Тёплый контровой свет 0..1. */
  rim?: number;
  seed?: number;
  style?: React.CSSProperties;
}

const DS = {
  skinSpec: "#F6D2AE",
  skinLit: "#E3B08A",
  skinMid: "#B57C5B",
  skinShadow: "#6B4231",
  skinDeep: "#3A2219",
  scarfLit: "#F7EFE2",
  scarfMid: "#D9CBB4",
  scarfShadow: "#8E7C66",
  hairLit: "#E4E1DB",
  hairShadow: "#8E8A84",
  cardLit: "#DCC09A",
  cardMid: "#B39272",
  cardShadow: "#5A4331",
  blouse: "#5E2B2E",
  blouseLit: "#8A4544",
  rim: "#FFDDA6",
  frame: "#6E4B2D",
};

export const DiloromFigure: React.FC<DiloromPose> = ({
  height,
  facing = "right",
  worry = 0,
  smile = 0,
  eyesClosed = 0,
  talk = 0,
  phone = false,
  raise = 0,
  exhale = 0,
  lookDown = 0,
  breath = 3.8,
  screenGlow = 0,
  rim = 1,
  seed = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = useUid("dl");
  const t = frame / fps;
  const per = Math.max(3, breath);
  const br = Math.sin((t * 2 * Math.PI) / per);
  // выдох: вдох (плечи вверх) → выдох (плечи ниже обычного), голова чуть назад, потом вниз
  const inh = exhale < 0.35 ? exhale / 0.35 : 1 - (exhale - 0.35) / 0.65;
  const ex = cl((exhale - 0.35) / 0.65);
  const shoulderY = -br * 3.2 - inh * 12 + ex * 7;
  const nx = noise2D(`dlx${seed}`, t * 0.22, 0);
  const ny = noise2D(`dly${seed}`, 0, t * 0.2);
  const talkN = talk > 0 ? cl(0.5 + 0.55 * noise2D(`dlt${seed}`, t * 5.2, 1)) * talk : 0;
  const headRot = nx * 1.3 + lookDown * 8 - inh * 3 + ex * 2.5 + talkN * 0.8 + worry * 1.2;
  const headDx = nx * 4 + lookDown * 8;
  const headDy = 34 + shoulderY * 0.8 + ny * 3 + lookDown * 10 + ex * 3;
  const eyes = 1 - cl(Math.max(eyesClosed, ex * 0.55 * (exhale < 1 ? 1 : 1)) + lookDown * 0.35 + smile * 0.15, 0, 0.92);
  const rimO = rim;
  const eyesB = eyes * (1 - 0.92 * blinkAt(t, seed));

  // точки лица
  const nE = { x: 478, y: 372 };
  const fE = { x: 543, y: 368 };
  const mouthY = 489;
  const corner = -smile * 7 + worry * 4;
  const open = talkN * 9 + inh * 2;

  // рука с телефоном (в координатах фигуры)
  const r = cl(raise);
  const re = r * r * (3 - 2 * r);
  const hx = lerp(560, 404, re) + (re > 0.5 ? headDx : 0) * re;
  const hy = lerp(880, 430, re) + headDy * re + shoulderY * (1 - re);
  const hang = lerp(6, -10, re);
  const ex2 = lerp(300, 236, re);
  const ey2 = lerp(1080, 985, re) + shoulderY;
  const ha = (hang * Math.PI) / 180;
  const wrist = { x: hx - 20 * Math.cos(ha) - 110 * Math.sin(ha), y: hy - 20 * Math.sin(ha) + 110 * Math.cos(ha) };

  const flip = facing === "left" ? `translate(${W} 0) scale(-1 1)` : undefined;
  const headT = `translate(${headDx.toFixed(2)} ${headDy.toFixed(2)}) rotate(${headRot.toFixed(2)} 480 600)`;
  const slen = Math.hypot(wrist.x - ex2, wrist.y - ey2) || 1;
  const sn = { x: (wrist.y - ey2) / slen, y: -(wrist.x - ex2) / slen };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={(height * W) / H} height={height} style={{ overflow: "visible", display: "block", ...style }}>
      <defs>
        <Blurs u={u} />
        <pattern id={`${u}print`} width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
          <circle cx="12" cy="12" r="5" fill="#B9866E" opacity="0.5" />
          <circle cx="12" cy="12" r="2" fill="#F7EFE2" opacity="0.8" />
          <path d="M 30 32 q 6 -8 12 0 q -6 8 -12 0 Z" fill="#8FA6A0" opacity="0.4" />
        </pattern>
        <linearGradient id={`${u}skin`} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor={DS.skinDeep} />
          <stop offset="0.28" stopColor={DS.skinShadow} />
          <stop offset="0.55" stopColor={DS.skinMid} />
          <stop offset="0.82" stopColor={DS.skinLit} />
          <stop offset="1" stopColor={DS.skinSpec} />
        </linearGradient>
        <linearGradient id={`${u}rimG`} gradientUnits="userSpaceOnUse" x1="260" y1="560" x2="520" y2="200">
          <stop offset="0" stopColor={DS.rim} stopOpacity="0.15" />
          <stop offset="0.35" stopColor={DS.rim} stopOpacity="1" />
          <stop offset="0.75" stopColor={DS.rim} stopOpacity="0.9" />
          <stop offset="1" stopColor={DS.rim} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${u}rimB`} gradientUnits="userSpaceOnUse" x1="20" y1="1000" x2="400" y2="660">
          <stop offset="0" stopColor={DS.rim} stopOpacity="0" />
          <stop offset="0.35" stopColor={DS.rim} stopOpacity="0.9" />
          <stop offset="0.7" stopColor={DS.rim} stopOpacity="0.7" />
          <stop offset="1" stopColor={DS.rim} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${u}neck`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={DS.skinDeep} />
          <stop offset="0.5" stopColor={DS.skinShadow} />
          <stop offset="1" stopColor={DS.skinMid} />
        </linearGradient>
        <linearGradient id={`${u}scarf`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={DS.scarfShadow} />
          <stop offset="0.45" stopColor={DS.scarfMid} />
          <stop offset="0.85" stopColor={DS.scarfLit} />
          <stop offset="1" stopColor="#FFF8EC" />
        </linearGradient>
        <linearGradient id={`${u}card`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={DS.cardShadow} />
          <stop offset="0.4" stopColor={DS.cardMid} />
          <stop offset="0.8" stopColor={DS.cardLit} />
          <stop offset="1" stopColor="#E9D3B2" />
        </linearGradient>
        <linearGradient id={`${u}cardV`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={`${u}blouse`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2A1213" />
          <stop offset="0.6" stopColor={DS.blouse} />
          <stop offset="1" stopColor={DS.blouseLit} />
        </linearGradient>
        <linearGradient id={`${u}hair`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={DS.hairShadow} />
          <stop offset="1" stopColor={DS.hairLit} />
        </linearGradient>
        <linearGradient id={`${u}sleeve`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={DS.cardShadow} />
          <stop offset="0.6" stopColor={DS.cardMid} />
          <stop offset="1" stopColor={DS.cardLit} />
        </linearGradient>
        <linearGradient id={`${u}hand`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={DS.skinShadow} />
          <stop offset="0.6" stopColor={DS.skinMid} />
          <stop offset="1" stopColor={DS.skinLit} />
        </linearGradient>
        <linearGradient id={`${u}phone`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4A4E57" />
          <stop offset="0.35" stopColor="#1E2025" />
          <stop offset="1" stopColor="#0B0C0E" />
        </linearGradient>
        <radialGradient id={`${u}cheek`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFD2B0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFD2B0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}socket`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={DS.skinDeep} stopOpacity="0.55" />
          <stop offset="1" stopColor={DS.skinDeep} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#E8F3FF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#E8F3FF" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${u}faceClip`}>
          <path d={DIL_FACE} />
        </clipPath>
      </defs>
      <g transform={flip}>
        {/* ── шея и концы платка (за корпусом) ── */}
        <g transform={headT}>
          <path d="M 300 520 C 282 590 262 640 240 700 C 262 712 292 708 318 690 C 330 640 340 590 340 540 Z" fill={`url(#${u}scarf)`} />
          <path d="M 318 530 C 314 600 312 650 318 700 C 340 706 360 700 372 690 C 364 640 356 590 350 540 Z" fill={DS.scarfMid} />
          <path d="M 300 520 C 282 590 262 640 240 700" stroke={DS.rim} strokeWidth={6} fill="none" opacity={0.8 * rimO} filter={`url(#${u}b1)`} />
          <path d="M 330 560 C 326 610 326 650 330 690" stroke={DS.scarfShadow} strokeWidth={8} fill="none" opacity={0.5} filter={`url(#${u}b2)`} />
          <path d="M 462 520 C 470 580 468 640 458 700 L 604 700 C 586 650 574 594 568 540 Z" fill={`url(#${u}neck)`} />
          <path d="M 336 520 C 380 540 430 548 474 540 C 480 600 476 640 470 690 C 420 700 370 696 340 686 C 336 630 334 570 336 520 Z" fill={`url(#${u}scarf)`} />
          <path d="M 470 548 C 476 600 474 640 468 690" stroke={DS.skinDeep} strokeWidth={10} fill="none" opacity={0.45} filter={`url(#${u}b2)`} />
          <path d="M 524 566 C 548 606 568 646 586 700" stroke={DS.skinLit} strokeWidth={14} fill="none" opacity={0.28} filter={`url(#${u}b3)`} />
          <ellipse cx={524} cy={574} rx={80} ry={26} fill={DS.skinDeep} opacity={0.45} filter={`url(#${u}b3)`} />
        </g>
        {/* ── корпус ── */}
        <g transform={`translate(0 ${shoulderY.toFixed(2)})`}>
          <path d={DIL_TORSO} fill={`url(#${u}card)`} />
          {/* вырез: блузка */}
          <path d="M 420 656 Q 470 770 516 884 Q 560 772 612 664 Q 520 676 420 656 Z" fill={`url(#${u}blouse)`} />
          {/* ворот блузки в тени шеи */}
          <path d="M 430 660 Q 520 700 604 666 Q 520 680 430 660 Z" fill="#1A0B0B" opacity={0.55} filter={`url(#${u}b2)`} />
          {/* края кардигана (планки) */}
          <path d="M 420 656 Q 470 770 516 884 L 520 1010" stroke="#F0DCC0" strokeWidth={6} fill="none" opacity={0.55} filter={`url(#${u}b0)`} />
          <path d="M 612 664 Q 560 772 516 884" stroke="#3E2C1F" strokeWidth={10} fill="none" opacity={0.35} filter={`url(#${u}b1)`} />
          {/* вязка: мягкие вертикальные рубчики на планке */}
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M ${500 + i * 14} 900 L ${503 + i * 14} 1010`} stroke="#4A3626" strokeWidth={3} opacity={0.18} />
          ))}
          <circle cx={517} cy={918} r={9} fill="#7A5A3E" opacity={0.85} />
          <circle cx={516} cy={915} r={4} fill="#F3DDBE" opacity={0.6} filter={`url(#${u}b0)`} />
          <circle cx={519} cy={978} r={9} fill="#7A5A3E" opacity={0.85} />
          {/* затенение низа и спины */}
          <path d={DIL_TORSO} fill={`url(#${u}cardV)`} />
          <path d="M 18 1010 C 26 880 70 792 170 748 C 230 722 280 704 320 690 L 300 1010 Z" fill="#1E140D" opacity={0.45} filter={`url(#${u}b3)`} />
          {/* контровой свет по дальнему плечу */}
          <path d="M 24 1000 C 32 880 74 794 172 750 C 250 716 330 688 400 660" stroke={`url(#${u}rimB)`} strokeWidth={14} fill="none" opacity={0.8 * rimO} filter={`url(#${u}b2)`} />
          <path d="M 30 960 C 40 870 80 794 172 750 C 230 724 280 706 330 690" stroke={`url(#${u}rimB)`} strokeWidth={3} fill="none" opacity={0.9 * rimO} filter={`url(#${u}b0)`} />
          {/* мягкий ключевой свет на ближнем плече */}
          <ellipse cx={640} cy={760} rx={120} ry={60} fill="#FFE9C8" opacity={0.18} filter={`url(#${u}b4)`} />
        </g>

        {/* ── голова ── */}
        <g transform={headT}>
          {/* лицо */}
          <path d={DIL_FACE} fill={`url(#${u}skin)`} />
          <g clipPath={`url(#${u}faceClip)`}>
            {/* объём: щека, скула, глазницы, тень под платком */}
            <ellipse cx={510} cy={428} rx={58} ry={40} fill={`url(#${u}cheek)`} />
            <ellipse cx={nE.x + 2} cy={nE.y + 2} rx={44} ry={28} fill={`url(#${u}socket)`} />
            <ellipse cx={fE.x} cy={fE.y} rx={22} ry={24} fill={`url(#${u}socket)`} />
            <path d="M 372 290 C 430 270 500 270 560 300 L 560 330 C 500 310 430 312 372 330 Z" fill={DS.skinDeep} opacity={0.5} filter={`url(#${u}b3)`} />
            {/* мешки под глазами и носогубка (возраст) */}
            <path d={`M ${nE.x - 30} ${nE.y + 18} Q ${nE.x} ${nE.y + 30} ${nE.x + 30} ${nE.y + 16}`} stroke={DS.skinShadow} strokeWidth={4} fill="none" opacity={0.35} filter={`url(#${u}b1)`} />
            <path d={`M 548 444 Q 526 466 ${522 - smile * 4} ${492 + corner * 0.6}`} stroke={DS.skinShadow} strokeWidth={7} fill="none" opacity={0.42 + smile * 0.15} filter={`url(#${u}b1)`} />
            <path d="M 550 446 Q 532 468 530 488" stroke={DS.skinSpec} strokeWidth={4} fill="none" opacity={0.25} filter={`url(#${u}b1)`} />
            {/* челюсть/подбородок */}
            <path d="M 430 540 C 470 558 510 560 540 548" stroke={DS.skinDeep} strokeWidth={14} fill="none" opacity={0.3} filter={`url(#${u}b2)`} />
            <ellipse cx={536} cy={524} rx={18} ry={13} fill={DS.skinSpec} opacity={0.25} filter={`url(#${u}b2)`} />
            {/* морщинки на лбу (едва) */}
            <path d="M 470 318 Q 505 312 540 322" stroke={DS.skinShadow} strokeWidth={2.5} fill="none" opacity={0.25 + worry * 0.25} filter={`url(#${u}b0)`} />
            {/* свет экрана снизу */}
            {screenGlow > 0 ? <ellipse cx={530} cy={560} rx={140} ry={90} fill={`url(#${u}glow)`} opacity={screenGlow} /> : null}
          </g>
          {/* нос: свет по спинке, тень снизу и от крыла */}
          <path d="M 540 384 C 546 404 548 424 546 442" stroke={DS.skinShadow} strokeWidth={10} fill="none" opacity={0.45} filter={`url(#${u}b2)`} />
          <path d="M 554 360 C 564 384 578 406 584 426" stroke={DS.skinSpec} strokeWidth={6} fill="none" opacity={0.75} filter={`url(#${u}b1)`} />
          <ellipse cx={582} cy={432} rx={6} ry={5} fill="#FFF0DC" opacity={0.6} filter={`url(#${u}b0)`} />
          <path d="M 562 452 C 572 452 582 448 586 440" stroke={DS.skinDeep} strokeWidth={6} fill="none" opacity={0.55} filter={`url(#${u}b1)`} />
          <path d="M 536 432 C 540 446 552 454 564 452" stroke={DS.skinShadow} strokeWidth={7} fill="none" opacity={0.55} filter={`url(#${u}b1)`} />
          {/* глаза: веки, тень складки, взгляд */}
          {[nE, fE].map((e, i) => {
            const rx = i === 0 ? 18 : 10;
            const ry = (i === 0 ? 7.5 : 6.5) * eyesB;
            const tilt = i === 0 ? 0 : 0;
            return (
              <g key={i}>
                <path d={`M ${e.x - rx - 6} ${e.y - 10} Q ${e.x} ${e.y - 20 - worry * 3} ${e.x + rx + 4} ${e.y - 9}`} stroke={DS.skinDeep} strokeWidth={5} fill="none" opacity={0.35} filter={`url(#${u}b1)`} />
                <path d={`M ${e.x - rx} ${e.y + tilt} Q ${e.x} ${e.y - ry * 1.4} ${e.x + rx} ${e.y - 1} Q ${e.x} ${e.y + ry * 0.7} ${e.x - rx} ${e.y + tilt} Z`} fill="#2B1A12" opacity={0.85} filter={`url(#${u}b0)`} />
                {eyesB > 0.35 ? <circle cx={e.x + rx * 0.25} cy={e.y - ry * 0.35} r={i === 0 ? 2.4 : 1.6} fill="#FFF3E0" opacity={0.75 * eyesB} /> : null}
                {/* нижнее веко подсвечено */}
                <path d={`M ${e.x - rx} ${e.y + 2} Q ${e.x} ${e.y + ry * 0.9 + 3} ${e.x + rx} ${e.y + 1}`} stroke={DS.skinLit} strokeWidth={2} fill="none" opacity={0.4} filter={`url(#${u}b0)`} />
              </g>
            );
          })}
          {/* брови (седые, мягкие) */}
          <path d={`M ${nE.x - 32} ${nE.y - 26 + worry * 2} Q ${nE.x} ${nE.y - 38 - worry * 2} ${nE.x + 28} ${nE.y - 32 - worry * 9}`} stroke="#7D6F63" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.55} filter={`url(#${u}b1)`} />
          <path d={`M ${fE.x - 12} ${fE.y - 32 - worry * 8} Q ${fE.x} ${fE.y - 37 - worry * 3} ${fE.x + 10} ${fE.y - 30}`} stroke="#7D6F63" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.5} filter={`url(#${u}b1)`} />
          {/* рот */}
          <path d={`M 500 ${mouthY + corner} Q 528 ${mouthY - 7 - smile * 2} 556 ${mouthY - 2} Q 530 ${mouthY - 2 + open * 0.3} 500 ${mouthY + corner} Z`} fill="#9A5A48" opacity={0.6} filter={`url(#${u}b0)`} />
          <path d={`M 500 ${mouthY + corner} Q 528 ${mouthY + 2 + open + smile * 3} 556 ${mouthY - 1}`} stroke="#4A2419" strokeWidth={3 + open * 0.5} fill={open > 1 ? "#3A1A12" : "none"} opacity={0.75} filter={`url(#${u}b0)`} />
          <path d={`M 508 ${mouthY + 8 + open} Q 530 ${mouthY + 16 + open * 1.1} 552 ${mouthY + 6 + open * 0.6}`} stroke={DS.skinSpec} strokeWidth={4} fill="none" opacity={0.35} filter={`url(#${u}b1)`} />
          {/* седые волосы из-под платка */}
          <path d="M 440 300 C 476 286 522 290 552 308 C 548 320 532 320 520 315 C 494 304 466 303 438 310 Z" fill={`url(#${u}hair)`} />
          <path d="M 446 298 C 480 288 520 292 548 306" stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.5} filter={`url(#${u}b0)`} />
          <path d="M 398 318 C 404 345 400 372 392 392 C 386 365 386 338 398 318 Z" fill={`url(#${u}hair)`} opacity={0.8} />
          {/* платок */}
          <path d={DIL_SCARF} fill={`url(#${u}scarf)`} />
          <path d={DIL_SCARF} fill={`url(#${u}print)`} opacity={0.22} />
          {/* складки от узла к макушке */}
          {[[300, 520, 360, 230], [300, 520, 440, 210], [300, 520, 500, 230], [300, 520, 330, 300]].map(([a, b, c, d], i) => (
            <path key={i} d={`M ${a} ${b} Q ${(a + c) / 2 + 30} ${(b + d) / 2 + 10} ${c} ${d}`} stroke={DS.scarfShadow} strokeWidth={9 - i} fill="none" opacity={0.3} filter={`url(#${u}b2)`} />
          ))}
          <path d="M 386 400 C 388 460 396 500 412 528" stroke={DS.skinDeep} strokeWidth={12} fill="none" opacity={0.45} filter={`url(#${u}b2)`} />
          <path d="M 446 284 C 490 276 528 284 548 300" stroke={DS.scarfShadow} strokeWidth={8} fill="none" opacity={0.35} filter={`url(#${u}b1)`} />
          <path d="M 446 280 C 490 272 526 278 546 294" stroke="#FFFAF0" strokeWidth={4} fill="none" opacity={0.6} filter={`url(#${u}b0)`} />
          {/* узел */}
          <ellipse cx={312} cy={526} rx={34} ry={26} fill={DS.scarfMid} />
          <ellipse cx={312} cy={526} rx={34} ry={26} fill={`url(#${u}print)`} opacity={0.3} />
          <ellipse cx={298} cy={514} rx={20} ry={12} fill={DS.scarfLit} opacity={0.5} filter={`url(#${u}b1)`} />
          {/* контровой свет по затылку и макушке */}
          <path d="M 286 540 C 272 480 272 380 306 298 C 338 234 410 208 482 210" stroke={`url(#${u}rimG)`} strokeWidth={16} fill="none" opacity={0.85 * rimO} filter={`url(#${u}b2)`} />
          <path d="M 288 532 C 276 474 276 382 308 300 C 340 238 410 212 480 213" stroke={`url(#${u}rimG)`} strokeWidth={4} fill="none" opacity={0.95 * rimO} filter={`url(#${u}b0)`} />
          {/* очки для чтения */}
          <g opacity={0.95}>
            <path d={`M 444 ${nE.y + 2} L 394 ${nE.y - 4}`} stroke={DS.frame} strokeWidth={3.5} fill="none" opacity={0.8} />
            <rect x={nE.x - 38} y={nE.y - 24} width={78} height={50} rx={16} fill="#FFF6E8" fillOpacity={0.06} stroke={DS.frame} strokeWidth={3.5} strokeOpacity={0.85} />
            <path d={`M ${nE.x + 40} ${nE.y - 6} Q ${nE.x + 50} ${nE.y - 13} ${fE.x - 12} ${fE.y - 6}`} stroke={DS.frame} strokeWidth={3} fill="none" opacity={0.85} />
            <rect x={fE.x - 12} y={fE.y - 22} width={30} height={46} rx={10} fill="#FFF6E8" fillOpacity={0.06} stroke={DS.frame} strokeWidth={3} strokeOpacity={0.8} />
            {/* блик стёкол */}
            <path d={`M ${nE.x - 18 + nx * 6} ${nE.y + 20} L ${nE.x - 2 + nx * 6} ${nE.y - 20} L ${nE.x + 8 + nx * 6} ${nE.y - 20} L ${nE.x - 8 + nx * 6} ${nE.y + 20} Z`} fill="#FFFFFF" opacity={0.28} filter={`url(#${u}b0)`} />
            <path d={`M ${fE.x + 6} ${fE.y + 16} L ${fE.x + 12} ${fE.y - 16}`} stroke="#FFFFFF" strokeWidth={3} opacity={0.35} filter={`url(#${u}b0)`} />
            <path d={`M ${nE.x - 30} ${nE.y - 24} Q ${nE.x} ${nE.y - 27} ${nE.x + 34} ${nE.y - 24}`} stroke="#FFE9C4" strokeWidth={1.6} fill="none" opacity={0.7} />
          </g>
        </g>

        {/* ── рука с телефоном ── */}
        {phone ? (
          <g>
            <defs>
              <linearGradient id={`${u}slv`} gradientUnits="userSpaceOnUse" x1={(ex2 + wrist.x) / 2 - sn.x * 60} y1={(ey2 + wrist.y) / 2 - sn.y * 60} x2={(ex2 + wrist.x) / 2 + sn.x * 60} y2={(ey2 + wrist.y) / 2 + sn.y * 60}>
                <stop offset="0" stopColor={DS.cardShadow} />
                <stop offset="0.55" stopColor={DS.cardMid} />
                <stop offset="0.85" stopColor={DS.cardLit} />
                <stop offset="1" stopColor={DS.cardMid} />
              </linearGradient>
            </defs>
            <path d={limb(ex2, ey2, wrist.x, wrist.y, 118, 74)} fill={`url(#${u}slv)`} />
            <path d={limb(ex2 - 30, ey2, wrist.x - 22, wrist.y, 24, 14)} fill="#2A1C12" opacity={0.4} filter={`url(#${u}b2)`} />
            <path d={limb(ex2 + 34, ey2, wrist.x + 26, wrist.y, 10, 6)} fill={DS.rim} opacity={0.35 * rimO} filter={`url(#${u}b1)`} />
            <g transform={`translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${hang.toFixed(2)})`}>
              {/* телефон (задняя крышка) */}
              <rect x={-36} y={-92} width={78} height={170} rx={14} fill={`url(#${u}phone)`} />
              <rect x={-36} y={-92} width={78} height={170} rx={14} fill="none" stroke="#9AA0AA" strokeWidth={2} opacity={0.5} />
              <rect x={-24} y={-80} width={30} height={34} rx={9} fill="#0A0B0D" stroke="#555A63" strokeWidth={1.5} />
              <path d="M 40 -84 L 40 70" stroke="#FFFFFF" strokeWidth={2.5} opacity={0.35} filter={`url(#${u}b0)`} />
              {/* кисть: тыльная сторона и пальцы вокруг корпуса */}
              <path d="M -60 10 C -64 50 -56 92 -34 118 L 10 122 C 4 92 0 50 4 10 C -14 0 -44 0 -60 10 Z" fill={`url(#${u}hand)`} />
              {[0, 1, 2, 3].map((i) => (
                <g key={i}>
                  <rect x={-50} y={-30 + i * 27} width={78 - i * 4} height={25} rx={12} fill={`url(#${u}hand)`} />
                  <path d={`M ${-44} ${-6 + i * 27} L ${22 - i * 4} ${-6 + i * 27}`} stroke={DS.skinDeep} strokeWidth={3} opacity={0.45} filter={`url(#${u}b0)`} />
                  <ellipse cx={20 - i * 4} cy={-18 + i * 27} rx={6} ry={4} fill={DS.skinSpec} opacity={0.45} filter={`url(#${u}b0)`} />
                </g>
              ))}
              <path d="M -60 10 C -64 50 -56 92 -34 118" stroke={DS.rim} strokeWidth={4} fill="none" opacity={0.55 * rimO} filter={`url(#${u}b0)`} />
            </g>
            <path d={limb(wrist.x, wrist.y + 18, wrist.x + (hx - wrist.x) * 0.25, wrist.y - 8, 78, 70)} fill={DS.cardMid} opacity={0.95} />
          </g>
        ) : null}
      </g>
    </svg>
  );
};

const DIL_TORSO =
  "M 18 1010 C 26 880 70 792 170 748 C 250 714 340 684 420 652 C 470 664 560 668 612 660 C 660 690 700 712 712 740 C 748 800 760 880 770 1010 Z";
const DIL_FACE =
  "M 455 268 C 515 270 548 300 552 334 C 554 348 546 356 548 366 C 556 386 576 410 586 428 C 592 440 582 450 568 451 C 562 452 560 458 563 464 C 566 472 562 478 564 486 C 565 494 558 498 559 506 C 560 514 552 518 553 526 C 553 544 538 556 516 562 C 486 570 452 564 426 548 C 398 530 378 496 372 454 L 370 300 C 392 280 422 270 455 268 Z";
const DIL_SCARF =
  "M 548 302 C 520 280 472 274 440 282 C 406 292 390 336 388 396 C 386 446 392 492 412 528 C 384 550 352 560 322 556 C 300 552 286 546 284 538 C 270 480 270 380 304 296 C 336 230 410 204 482 206 C 528 208 552 236 556 262 C 558 282 556 296 548 302 Z";
/** Дилором, 62: седые волосы под светлым платком, бежевый кардиган, очки для чтения, смартфон. */
export const Dilorom: React.FC<DiloromProps> = ({ height, mood = "calm", holding = "none", talking = false, facing = "right", exhale = 0 }) => {
  const m = {
    calm: { worry: 0, smile: 0.15, breath: 4 },
    worried: { worry: 0.6, smile: 0, breath: 3.6 },
    anxious: { worry: 1, smile: 0, breath: 3 },
    relieved: { worry: 0, smile: 0.7, breath: 4.5 },
  }[mood];
  return (
    <DiloromFigure
      height={height}
      facing={facing}
      worry={m.worry}
      smile={m.smile}
      breath={m.breath}
      talk={talking ? 1 : 0}
      phone={holding !== "none"}
      raise={holding === "phone-ear" ? 1 : 0}
      lookDown={holding === "phone-hand" ? 0.6 : 0}
      screenGlow={holding === "phone-hand" ? 0.6 : 0}
      eyesClosed={mood === "relieved" ? 0.25 : 0}
      exhale={exhale}
    />
  );
};

// ───────────────────────────────── Мошенник ─────────────────────────────────

export interface ScammerProps {
  height: number;
  mood?: "confident" | "smile" | "frustrated";
  talking?: boolean;
  /** Гарнитура: 1 — на голове, 0 — снята. */
  headset?: number;
  facing?: "left" | "right";
}

/** Непрерывная поза мошенника. */
export interface ScammerPose {
  height: number;
  facing?: "left" | "right";
  /** Улыбка 0..1. */
  smile?: number;
  /** Злость/досада 0..1. */
  frustration?: number;
  talk?: number;
  /** 1 — гарнитура на голове, 0 — снята (уходит вверх-назад). */
  headset?: number;
  /** Рука у гарнитуры 0..1 (поднимается снизу и держит амбушюр). */
  hand?: number;
  /** Свет монитора (холодный ключ) 0..1. */
  key?: number;
  /** Красный отсвет монитора 0..1. */
  redGlow?: number;
  /** Взгляд вниз (в скрипт) 0..1. */
  lookDown?: number;
  breath?: number;
  seed?: number;
  style?: React.CSSProperties;
}

const SS = {
  skinSpec: "#C9F4EC",
  skinLit: "#86BDB3",
  skinMid: "#4E726B",
  skinShadow: "#18282A",
  skinDeep: "#060B0C",
  hair: "#0A0F11",
  hood: "#1A2327",
  hoodLit: "#2F474D",
  hoodShadow: "#050708",
  key: "#5FF0E0",
  rim: "#4A86B8",
};

export const ScammerFigure: React.FC<ScammerPose> = ({
  height,
  facing = "right",
  smile = 0,
  frustration = 0,
  talk = 0,
  headset = 1,
  hand = 0,
  key = 1,
  redGlow = 0,
  lookDown = 0,
  breath = 4,
  seed = 2,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = useUid("sc");
  const t = frame / fps;
  const br = Math.sin((t * 2 * Math.PI) / Math.max(3, breath));
  const shoulderY = -br * 3;
  const nx = noise2D(`scx${seed}`, t * 0.25, 0);
  const ny = noise2D(`scy${seed}`, 0, t * 0.22);
  const talkN = talk > 0 ? cl(0.5 + 0.6 * noise2D(`sct${seed}`, t * 5.6, 3)) * talk : 0;
  const headRot = nx * 1.2 + lookDown * 6 + talkN * 0.9 + frustration * 4 - smile * 1.5;
  const headDx = nx * 4 + frustration * -6;
  const headDy = 36 + shoulderY * 0.8 + ny * 3 + lookDown * 8 + frustration * 6;
  const nE = { x: 486, y: 372 };
  const fE = { x: 552, y: 368 };
  const mouthY = 492;
  const corner = -smile * 10 + frustration * 5;
  const open = talkN * 8;
  const eyes = (1 - cl(smile * 0.35 + lookDown * 0.4 + frustration * 0.2, 0, 0.9)) * (1 - 0.92 * blinkAt(t, seed));
  const flip = facing === "left" ? `translate(${W} 0) scale(-1 1)` : undefined;
  const hs = cl(headset);
  const off = 1 - hs;
  // гарнитура: при снятии уходит вверх-назад вместе с рукой
  const hsT = `translate(${(-60 * off).toFixed(1)} ${(-360 * off * off - 80 * off).toFixed(1)}) rotate(${(-22 * off).toFixed(2)} 396 430)`;
  const handIn = cl(hand);
  const handY = (1 - handIn) * (1 - handIn) * 620;
  const headT = `translate(${headDx.toFixed(2)} ${headDy.toFixed(2)}) rotate(${headRot.toFixed(2)} 480 610)`;
  // запястье следует за амбушюром (тот же сдвиг, что hsT), плечо на месте
  const arm = (() => {
    const sx = 180;
    const sy = 1000 + shoulderY;
    const wx = 352 - 60 * off + headDx;
    const wy = 560 - 360 * off * off - 80 * off + headDy + handY;
    const L = 262;
    const dx = wx - sx;
    const dy = wy - sy;
    const d = Math.hypot(dx, dy) || 1;
    const hh = d < 2 * L ? Math.sqrt(L * L - (d / 2) * (d / 2)) : 0;
    // локоть наружу (назад-влево)
    return { sx, sy, wx, wy, ex: sx + dx / 2 + (dy / d) * hh, ey: sy + dy / 2 - (dx / d) * hh };
  })();

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={(height * W) / H} height={height} style={{ overflow: "visible", display: "block", ...style }}>
      <defs>
        <Blurs u={u} />
        <linearGradient id={`${u}skin`} x1="0" y1="0" x2="1" y2="0.1">
          <stop offset="0" stopColor={SS.skinDeep} />
          <stop offset="0.42" stopColor={SS.skinDeep} />
          <stop offset="0.62" stopColor={SS.skinShadow} />
          <stop offset="0.84" stopColor={SS.skinMid} />
          <stop offset="1" stopColor={SS.skinLit} />
        </linearGradient>
        <linearGradient id={`${u}neck`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor={SS.skinDeep} />
          <stop offset="0.7" stopColor={SS.skinShadow} />
          <stop offset="1" stopColor={SS.skinMid} />
        </linearGradient>
        <linearGradient id={`${u}hood`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={SS.hoodShadow} />
          <stop offset="0.55" stopColor={SS.hood} />
          <stop offset="1" stopColor={SS.hoodLit} />
        </linearGradient>
        <linearGradient id={`${u}hoodV`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={`${u}hand`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={SS.skinDeep} />
          <stop offset="0.6" stopColor={SS.skinShadow} />
          <stop offset="1" stopColor={SS.skinMid} />
        </linearGradient>
        <radialGradient id={`${u}cheek`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={SS.skinSpec} stopOpacity="0.5" />
          <stop offset="1" stopColor={SS.skinSpec} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}sock`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={SS.skinDeep} stopOpacity="0.75" />
          <stop offset="0.5" stopColor={SS.skinDeep} stopOpacity="0.45" />
          <stop offset="1" stopColor={SS.skinDeep} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}red`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FF4A4F" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FF4A4F" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${u}faceClip`}>
          <path d={SC_FACE} />
        </clipPath>
      </defs>
      <g transform={flip}>
        <g transform={headT}>
          <path d="M 446 520 C 456 590 452 650 440 720 L 630 720 C 606 650 592 594 586 540 Z" fill={`url(#${u}neck)`} />
          <ellipse cx={530} cy={588} rx={100} ry={34} fill={SS.skinDeep} opacity={0.7} filter={`url(#${u}b3)`} />
          <path d="M 588 612 C 594 632 600 652 608 690" stroke={SS.skinLit} strokeWidth={8} fill="none" opacity={0.3 * key} filter={`url(#${u}b2)`} />
        </g>
        {/* ── корпус: худи ── */}
        <g transform={`translate(0 ${shoulderY.toFixed(2)})`}>
          <path d={SC_TORSO} fill={`url(#${u}hood)`} />
          {/* капюшон вокруг шеи */}
          <path d="M 400 650 C 420 700 480 726 560 720 C 610 716 636 696 640 664 C 650 716 600 760 520 762 C 440 762 396 720 390 666 Z" fill={SS.hood} />
          <path d="M 400 650 C 420 700 480 726 560 720 C 610 716 636 696 640 664" stroke={SS.key} strokeWidth={3} fill="none" opacity={0.35 * key} filter={`url(#${u}b0)`} />
          {/* шнурки */}
          <path d="M 520 742 C 522 800 518 850 522 900" stroke="#3A4C52" strokeWidth={6} fill="none" opacity={0.8} />
          <path d="M 580 732 C 584 790 586 830 584 870" stroke="#4E6870" strokeWidth={6} fill="none" opacity={0.8} />
          <path d={SC_TORSO} fill={`url(#${u}hoodV)`} />
          {/* холодный свет монитора на груди/плече */}
          <path d="M 700 720 C 760 790 790 880 800 1010" stroke={SS.key} strokeWidth={10} fill="none" opacity={0.45 * key} filter={`url(#${u}b2)`} />
          <ellipse cx={640} cy={800} rx={150} ry={90} fill={SS.key} opacity={0.08 * key} filter={`url(#${u}b4)`} />
          {/* дальний контровой (синий) */}
          <path d="M 6 1000 C 16 860 76 762 212 726 C 300 702 370 682 430 652" stroke={SS.rim} strokeWidth={6} fill="none" opacity={0.55} filter={`url(#${u}b1)`} />
          {redGlow > 0 ? <ellipse cx={660} cy={800} rx={170} ry={110} fill={`url(#${u}red)`} opacity={redGlow} /> : null}
        </g>

        {/* ── голова ── */}
        <g transform={headT}>
          {/* ухо */}
          <path d="M 392 392 C 372 392 366 430 372 456 C 378 480 394 486 404 478 L 410 400 Z" fill={SS.skinShadow} />
          {/* лицо */}
          <path d={SC_FACE} fill={`url(#${u}skin)`} />
          <g clipPath={`url(#${u}faceClip)`}>
            <ellipse cx={530 + smile * 4} cy={430 - smile * 8} rx={52} ry={36} fill={`url(#${u}cheek)`} opacity={0.5 * key} />
            {/* щетина */}
            <path d="M 470 470 C 500 470 540 462 576 468 L 590 540 C 560 580 480 580 430 556 C 440 520 452 490 470 470 Z" fill="#05090A" opacity={0.32} filter={`url(#${u}b2)`} />
            <path d="M 540 458 C 556 456 570 458 580 462 L 578 470 C 566 468 552 468 540 470 Z" fill="#05090A" opacity={0.35} filter={`url(#${u}b0)`} />
            {/* глазницы */}
            <ellipse cx={nE.x} cy={nE.y + 2} rx={50} ry={36} fill={`url(#${u}sock)`} />
            <ellipse cx={fE.x} cy={fE.y} rx={24} ry={28} fill={`url(#${u}sock)`} opacity={0.8} />
            {/* скула и челюсть: свет и тень */}
            <path d="M 520 420 C 540 410 560 410 572 418" stroke={SS.skinSpec} strokeWidth={6} fill="none" opacity={0.35 * key} filter={`url(#${u}b2)`} />
            <path d="M 432 556 C 480 578 530 580 562 566" stroke={SS.skinDeep} strokeWidth={22} fill="none" opacity={0.6} filter={`url(#${u}b2)`} />
            <path d="M 548 520 C 560 540 566 552 562 564" stroke={SS.skinSpec} strokeWidth={5} fill="none" opacity={0.3 * key} filter={`url(#${u}b1)`} />
            {/* складка у носа при улыбке */}
            <path d={`M 556 446 Q ${536 - smile * 6} 470 ${530 - smile * 6} ${496 + corner * 0.5}`} stroke={SS.skinDeep} strokeWidth={6} fill="none" opacity={0.25 + smile * 0.4} filter={`url(#${u}b1)`} />
            {redGlow > 0 ? <ellipse cx={600} cy={430} rx={140} ry={170} fill={`url(#${u}red)`} opacity={redGlow} /> : null}
          </g>
          {/* нос: блик монитора по спинке, тень снизу */}
          <path d="M 548 384 C 554 404 556 424 554 444" stroke={SS.skinDeep} strokeWidth={10} fill="none" opacity={0.5} filter={`url(#${u}b2)`} />
          <path d="M 566 362 C 576 386 590 408 596 428" stroke={SS.skinSpec} strokeWidth={4.5} fill="none" opacity={0.8 * key} filter={`url(#${u}b0)`} />
          <path d="M 574 454 C 584 454 594 448 598 440" stroke={SS.skinDeep} strokeWidth={6} fill="none" opacity={0.7} filter={`url(#${u}b1)`} />
          <path d="M 548 434 C 552 448 564 456 576 454" stroke={SS.skinDeep} strokeWidth={7} fill="none" opacity={0.6} filter={`url(#${u}b1)`} />
          {/* глаза: в тени, только блик монитора */}
          {[nE, fE].map((e, i) => {
            const rx = i === 0 ? 18 : 10;
            const ry = (i === 0 ? 6.5 : 5.5) * eyes;
            return (
              <g key={i}>
                <path d={`M ${e.x - rx} ${e.y} Q ${e.x} ${e.y - ry * 1.4} ${e.x + rx} ${e.y - 1} Q ${e.x} ${e.y + ry * 0.6} ${e.x - rx} ${e.y} Z`} fill="#020405" opacity={0.9} filter={`url(#${u}b0)`} />
                {eyes > 0.3 ? <rect x={e.x + rx * 0.2} y={e.y - ry * 0.5} width={i === 0 ? 4.5 : 3} height={i === 0 ? 3 : 2.5} fill={SS.key} opacity={(i === 0 ? 0.45 : 0.85) * key * eyes} /> : null}
              </g>
            );
          })}
          {/* брови: густые тёмные */}
          <path d={`M ${nE.x - 34} ${nE.y - 26 - smile * 2} Q ${nE.x - 2} ${nE.y - 36 + frustration * 4} ${nE.x + 28} ${nE.y - 28 + frustration * 10}`} stroke="#050809" strokeWidth={10} strokeLinecap="round" fill="none" opacity={0.85} filter={`url(#${u}b0)`} />
          <path d={`M ${fE.x - 12} ${fE.y - 28 + frustration * 9} Q ${fE.x} ${fE.y - 36 + frustration * 3} ${fE.x + 12} ${fE.y - 30}`} stroke="#050809" strokeWidth={8} strokeLinecap="round" fill="none" opacity={0.85} filter={`url(#${u}b0)`} />
          <path d={`M ${fE.x - 10} ${fE.y - 37 + frustration * 5} Q ${fE.x} ${fE.y - 42} ${fE.x + 14} ${fE.y - 34}`} stroke={SS.skinSpec} strokeWidth={3} fill="none" opacity={0.4 * key} filter={`url(#${u}b0)`} />
          {/* рот */}
          <path d={`M ${506 - smile * 4} ${mouthY + corner} Q 536 ${mouthY + 3 + open + smile * 2 - frustration * 2} 568 ${mouthY - smile * 3}`} stroke="#020405" strokeWidth={3.5 + open * 0.5} fill={open > 1 ? "#020405" : "none"} opacity={0.85} filter={`url(#${u}b0)`} />
          <path d={`M 516 ${mouthY + 12 + open} Q 540 ${mouthY + 18 + open} 562 ${mouthY + 10 + open * 0.6}`} stroke={SS.skinMid} strokeWidth={4} fill="none" opacity={0.45 * key} filter={`url(#${u}b1)`} />
          <path d={`M 562 ${mouthY - 2 - smile * 3} Q 570 ${mouthY + 4} 574 ${mouthY + 14}`} stroke={SS.skinSpec} strokeWidth={3} fill="none" opacity={0.45 * key} filter={`url(#${u}b0)`} />
          {/* профильный блик монитора (ключ) */}
          <path d="M 528 260 C 566 280 580 310 578 336" stroke={SS.key} strokeWidth={5} fill="none" opacity={0.55 * key} filter={`url(#${u}b0)`} />
          <path d="M 572 470 C 576 490 578 510 574 528 C 572 548 560 562 540 570" stroke={SS.key} strokeWidth={4} fill="none" opacity={0.6 * key} filter={`url(#${u}b0)`} />
          {/* волосы */}
          <path d={SC_HAIR} fill={SS.hair} />
          <path d="M 372 400 C 360 330 380 258 444 232 C 508 210 566 232 584 286" stroke={SS.key} strokeWidth={6} fill="none" opacity={0.45 * key} filter={`url(#${u}b1)`} />
          <path d="M 368 420 C 356 340 372 270 420 240" stroke={SS.rim} strokeWidth={5} fill="none" opacity={0.5} filter={`url(#${u}b1)`} />
          {/* гарнитура */}
          <g transform={hsT} opacity={cl(1 - off * 1.4 + handIn * off * 1.4)}>
            <path d="M 390 420 C 360 320 400 220 480 206 C 540 198 580 230 590 270" stroke="#0E1214" strokeWidth={16} fill="none" strokeLinecap="round" />
            <path d="M 392 400 C 368 318 404 228 478 214 C 530 206 566 228 582 262" stroke={SS.key} strokeWidth={2.5} fill="none" opacity={0.5 * key} />
            <rect x={358} y={382} width={74} height={104} rx={30} fill="#13181B" />
            <rect x={364} y={388} width={62} height={92} rx={26} fill="none" stroke={SS.key} strokeWidth={2} opacity={0.35 * key} />
            <path d="M 424 470 C 470 520 520 528 572 506" stroke="#101416" strokeWidth={7} fill="none" strokeLinecap="round" transform={`translate(0 ${(talkN * 1.5).toFixed(2)})`} />
            <path d="M 430 468 C 472 514 520 522 566 502" stroke={SS.key} strokeWidth={1.6} fill="none" opacity={0.55 * key} transform={`translate(0 ${(talkN * 1.5).toFixed(2)})`} />
            <ellipse cx={578} cy={504 + talkN * 1.5} rx={13} ry={10} fill="#1B2226" />
            <ellipse cx={582} cy={500 + talkN * 1.5} rx={5} ry={3.5} fill={SS.key} opacity={0.5 * key} filter={`url(#${u}b0)`} />
          </g>
        </g>

        {/* ── рука у гарнитуры (снимает её) ── */}
        {handIn > 0 ? (
          <>
          {/* рука: плечо → локоть → запястье (простая IK, плечо неподвижно) */}
          <path d={limb(arm.sx, arm.sy, arm.ex, arm.ey, 140, 118)} fill={`url(#${u}hood)`} />
          <path d={limb(arm.ex, arm.ey, arm.wx, arm.wy, 118, 84)} fill={`url(#${u}hood)`} />
          <path d={limb(arm.ex + 30, arm.ey, arm.wx + 30, arm.wy, 8, 6)} fill={SS.key} opacity={0.3 * key} filter={`url(#${u}b1)`} />
          <g transform={`translate(${headDx.toFixed(1)} ${(headDy + handY).toFixed(1)}) ${hsT}`}>
            {/* ладонь за амбушюром */}
            <path d="M 318 470 C 312 430 330 396 362 388 C 388 384 404 400 404 430 L 404 500 C 402 540 384 566 352 568 C 326 568 314 540 318 470 Z" fill={`url(#${u}hand)`} />
            {/* пальцы обхватывают амбушюр */}
            {[0, 1, 2, 3].map((i) => {
              const y = 398 + i * 24;
              const len = [58, 62, 58, 48][i];
              return (
                <g key={i} transform={`rotate(${-8 + i * 4} 372 ${y})`}>
                  <rect x={366} y={y - 10} width={len} height={21} rx={10.5} fill={`url(#${u}hand)`} />
                  <path d={`M 372 ${y + 10} L ${366 + len - 8} ${y + 10}`} stroke={SS.skinDeep} strokeWidth={3} opacity={0.7} filter={`url(#${u}b0)`} />
                  <ellipse cx={366 + len - 9} cy={y - 3} rx={6} ry={4} fill={SS.skinSpec} opacity={0.35 * key} filter={`url(#${u}b0)`} />
                </g>
              );
            })}
            {/* большой палец снизу */}
            <path d="M 372 500 C 392 506 410 500 420 488 C 426 498 416 516 394 522 C 380 524 370 516 372 500 Z" fill={SS.skinShadow} />
            <path d="M 404 430 C 418 460 418 500 410 530" stroke={SS.key} strokeWidth={3} fill="none" opacity={0.35 * key} filter={`url(#${u}b0)`} />
          </g>
          </>
        ) : null}
      </g>
    </svg>
  );
};

const SC_TORSO =
  "M 0 1010 C 10 860 70 760 210 724 C 300 700 370 680 430 650 C 490 666 570 668 626 660 C 680 690 720 712 736 740 C 776 810 792 900 800 1010 Z";
const SC_FACE =
  "M 450 250 C 520 250 562 286 570 330 C 572 346 562 354 564 366 C 572 386 590 410 598 428 C 604 440 594 450 580 452 C 574 452 572 458 575 466 C 578 474 574 480 576 488 C 577 496 570 500 571 508 C 572 518 570 524 572 532 C 572 552 558 566 532 572 C 496 580 456 574 426 558 C 400 542 386 506 380 470 L 376 330 C 382 286 410 256 450 250 Z";
const SC_HAIR =
  "M 368 430 C 348 340 366 256 440 228 C 512 204 576 230 590 292 C 592 308 580 312 570 304 C 552 282 506 272 460 280 C 426 286 410 320 408 378 C 407 400 402 420 392 432 Z";

/** Мошенник, ~30: лицо наполовину в тени, гарнитура. */
export const Scammer: React.FC<ScammerProps> = ({ height, mood = "confident", talking = false, headset = 1, facing = "right" }) => (
  <ScammerFigure
    height={height}
    facing={facing}
    smile={mood === "smile" ? 1 : mood === "confident" ? 0.15 : 0}
    frustration={mood === "frustrated" ? 1 : 0}
    talk={talking ? 1 : 0}
    headset={headset}
  />
);
