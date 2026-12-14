// Дилором для питч-демо: копия DiloromFigure из styles/shoshilma/components/Characters.tsx
// с новым платком — лёгкий, аккуратный, по форме головы, повязан на затылке (ухо и шея открыты, маленький узел
// и короткие концы), тонкая кайма по переднему краю. Интерфейсы DiloromPose / DiloromProps те же.
// Рисуется в координатах 800×1000 лицом вправо; facing="left" — зеркально. Нижний край = height.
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
  scarfShadow: "#9C8A72",
  trim: "#B07A5E",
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
        <pattern id={`${u}print`} width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
          <circle cx="7" cy="7" r="2.6" fill="#B98A78" opacity="0.6" />
          <circle cx="8" cy="8" r="1.2" fill="#FFF8EC" opacity="0.8" />
          <path d="M 15 18 q 3.5 -4.5 7 0 q -3.5 4.5 -7 0 Z" fill="#7F9C98" opacity="0.5" />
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
        <clipPath id={`${u}scarfClip`}>
          <path d={DIL_SCARF} />
        </clipPath>
      </defs>
      <g transform={flip}>
        {/* ── шея (за корпусом). Платок повязан на затылке — шея открыта ── */}
        <g transform={headT}>
          <path d="M 346 468 C 356 540 352 620 338 700 L 604 700 C 586 650 574 594 568 540 L 520 470 Z" fill={`url(#${u}neck)`} />
          <path d="M 352 500 C 360 560 356 630 344 696" stroke={DS.rim} strokeWidth={5} fill="none" opacity={0.45 * rimO} filter={`url(#${u}b1)`} />
          <path d="M 470 548 C 476 600 474 640 468 690" stroke={DS.skinDeep} strokeWidth={10} fill="none" opacity={0.35} filter={`url(#${u}b2)`} />
          <path d="M 524 566 C 548 606 568 646 586 700" stroke={DS.skinLit} strokeWidth={14} fill="none" opacity={0.28} filter={`url(#${u}b3)`} />
          <ellipse cx={524} cy={574} rx={80} ry={26} fill={DS.skinDeep} opacity={0.45} filter={`url(#${u}b3)`} />
          <ellipse cx={420} cy={540} rx={70} ry={30} fill={DS.skinDeep} opacity={0.4} filter={`url(#${u}b3)`} />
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
          {/* ухо (платок повязан назад, ухо открыто) */}
          <path d={DIL_EAR} fill={`url(#${u}hand)`} />
          <path d="M 410 384 C 420 394 422 414 414 432" stroke={DS.skinDeep} strokeWidth={5} fill="none" opacity={0.5} filter={`url(#${u}b0)`} />
          <path d="M 394 380 C 388 400 390 424 400 442" stroke={DS.rim} strokeWidth={3} fill="none" opacity={0.6 * rimO} filter={`url(#${u}b0)`} />
          {/* седая прядь на виске */}
          <path d="M 404 330 C 416 326 428 332 430 344 C 426 356 418 364 408 368 C 402 356 400 342 404 330 Z" fill={DS.hairShadow} opacity={0.85} />
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M ${406 + k * 5} ${334 + k * 2} C ${414 + k * 4} ${342 + k * 3} ${416 + k * 3} ${352 + k * 2} ${410 + k * 3} ${364 - k}`} stroke={DS.hairLit} strokeWidth={1.6} fill="none" opacity={0.6} />
          ))}
          {/* платок: лёгкая ткань по форме головы, кайма по переднему краю */}
          <path d={DIL_SCARF} fill={`url(#${u}scarf)`} />
          <path d={DIL_SCARF} fill={`url(#${u}print)`} opacity={0.35} />
          <g clipPath={`url(#${u}scarfClip)`}>
            {/* подогнутый край: тонкая кайма, светлая линия сгиба и тень под ней */}
            <path d={DIL_SCARF_EDGE} stroke={DS.trim} strokeWidth={6} fill="none" opacity={0.5} />
            <path d={DIL_SCARF_EDGE} transform="translate(-6 -12)" stroke="#FFFDF6" strokeWidth={4} fill="none" opacity={0.7} filter={`url(#${u}b0)`} />
            <path d={DIL_SCARF_EDGE} transform="translate(-9 -19)" stroke={DS.scarfShadow} strokeWidth={5} fill="none" opacity={0.35} filter={`url(#${u}b1)`} />
            {/* складки: ткань собирается к узлу на затылке (тень + свет рядом) */}
            {[
              [342, 500, 470, 236, 34],
              [342, 500, 410, 250, 30],
              [342, 500, 360, 290, 22],
              [342, 500, 318, 352, 14],
              [342, 500, 520, 262, 40],
            ].map(([a, b, c, d, bow], i) => {
              const path = `M ${a} ${b} Q ${(a + c) / 2 + bow} ${(b + d) / 2 + bow * 0.3} ${c} ${d}`;
              return (
                <g key={i}>
                  <path d={path} stroke={DS.scarfShadow} strokeWidth={7} fill="none" opacity={0.32} filter={`url(#${u}b1)`} />
                  <path d={path} transform="translate(7 -3)" stroke="#FFFCF4" strokeWidth={4} fill="none" opacity={0.3} filter={`url(#${u}b1)`} />
                </g>
              );
            })}
            {/* натяжение ткани на макушке — светлый блик */}
            <path d="M 400 254 C 436 238 476 234 516 246" stroke="#FFFCF4" strokeWidth={9} fill="none" opacity={0.4} filter={`url(#${u}b2)`} />
            {/* тень по затылку и у узла */}
            <path d="M 312 330 C 304 380 310 440 334 492" stroke={DS.scarfShadow} strokeWidth={22} fill="none" opacity={0.35} filter={`url(#${u}b3)`} />
            <ellipse cx={346} cy={486} rx={26} ry={18} fill={DS.scarfShadow} opacity={0.4} filter={`url(#${u}b2)`} />
          </g>
          {/* лёгкая тень края платка на лбу и виске */}
          <path d="M 450 300 C 490 294 526 298 548 312" stroke={DS.skinDeep} strokeWidth={4} fill="none" opacity={0.3} filter={`url(#${u}b1)`} />
          {/* концы платка и узел на затылке */}
          <g transform={`rotate(${(nx * 2).toFixed(2)} 342 502)`}>
            <path d="M 334 506 C 324 540 314 576 304 616 C 316 618 326 612 334 604 C 338 572 344 542 352 512 Z" fill={`url(#${u}scarf)`} />
            <path d="M 334 506 C 324 540 314 576 304 616 C 316 618 326 612 334 604 C 338 572 344 542 352 512 Z" fill={`url(#${u}print)`} opacity={0.35} />
            <path d="M 334 506 C 324 540 314 576 304 616" stroke={DS.rim} strokeWidth={3} fill="none" opacity={0.7 * rimO} filter={`url(#${u}b0)`} />
            <path d="M 348 510 C 352 546 356 580 356 618 C 366 620 374 614 378 606 C 370 576 362 544 358 510 Z" fill={DS.scarfMid} />
            <path d="M 304 616 C 316 618 326 612 334 604" stroke={DS.trim} strokeWidth={4} fill="none" opacity={0.7} />
            <path d="M 356 618 C 366 620 374 614 378 606" stroke={DS.trim} strokeWidth={4} fill="none" opacity={0.6} />
          </g>
          <ellipse cx={342} cy={500} rx={17} ry={13} fill={DS.scarfMid} />
          <ellipse cx={342} cy={500} rx={17} ry={13} fill={`url(#${u}print)`} opacity={0.35} />
          <ellipse cx={338} cy={495} rx={9} ry={5} fill={DS.scarfLit} opacity={0.6} filter={`url(#${u}b0)`} />
          {/* контровой свет по затылку и макушке (тонкий, по силуэту платка) */}
          <path d="M 330 500 C 312 478 300 440 300 400 C 300 330 320 286 356 258 C 392 232 440 224 490 228" stroke={`url(#${u}rimG)`} strokeWidth={10} fill="none" opacity={0.45 * rimO} filter={`url(#${u}b2)`} />
          <path d="M 332 498 C 314 476 303 440 303 400 C 303 332 322 289 357 261 C 393 235 440 227 490 231" stroke={`url(#${u}rimG)`} strokeWidth={3} fill="none" opacity={0.9 * rimO} filter={`url(#${u}b0)`} />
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
// Платок по форме головы (макушка 226, затылок 300), передний край по линии волос, над ухом — к узлу на затылке.
const DIL_SCARF =
  "M 548 308 C 524 294 480 290 450 296 C 424 302 408 322 403 350 C 399 368 389 376 383 390 C 375 420 372 458 366 486 C 360 498 350 506 336 506 C 322 500 312 486 307 470 C 298 446 296 410 299 380 C 304 330 322 290 354 262 C 394 232 446 224 494 228 C 530 232 550 252 555 276 C 557 292 555 302 548 308 Z";
/** Передний край платка (для подгиба и каймы). */
const DIL_SCARF_EDGE = "M 548 308 C 524 294 480 290 450 296 C 424 302 408 322 403 350 C 399 368 389 376 383 390 C 375 420 372 458 366 486 C 360 498 350 506 336 506";
const DIL_EAR = "M 398 376 C 412 368 426 380 426 402 C 426 426 418 446 404 450 C 394 452 388 440 388 424 C 388 404 388 384 398 376 Z";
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
