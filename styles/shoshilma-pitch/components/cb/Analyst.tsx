// Аналитик ЦБ (~35) в манере кит-персонажей styles/shoshilma/components/Characters.tsx: светотень без контуров,
// холодный ключ от монитора, контровой свет. Офис ЦБ (24.0–25.6) и крупный план руки на мыши (freeze 34.0–35.0).
import React, { useId } from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../../src/engine/anim";
import { Grade, Vignette } from "../../../shoshilma/components/Cinema";
import { Dashboard, type DashText } from "./Dashboard";
import { T, VH, VW, cursorAt } from "./timeline";

const W = 800;
const H = 1000;
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const useUid = (p: string) => p + useId().replace(/[^a-zA-Z0-9]/g, "");
const blinkAt = (t: number, seed: number) => {
  const per = 3.6 + (seed % 3) * 0.5;
  const ph = (t + seed * 1.37 + 0.6) % per;
  return ph < 0.16 ? Math.sin((Math.PI * ph) / 0.16) : 0;
};
const Blurs: React.FC<{ u: string }> = ({ u }) => (
  <>
    {[1.2, 2.5, 5, 10, 18].map((s, i) => (
      <filter key={i} id={`${u}b${i}`} filterUnits="userSpaceOnUse" x={-300} y={-300} width={1400} height={1600}>
        <feGaussianBlur stdDeviation={s} />
      </filter>
    ))}
  </>
);

const AC = {
  skinSpec: "#DCEBFF",
  skinLit: "#A7BCDB",
  skinMid: "#617492",
  skinShadow: "#222A3A",
  skinDeep: "#090C14",
  hair: "#0B0D12",
  jacket: "#141B2B",
  jacketLit: "#33456A",
  jacketShadow: "#05070C",
  shirt: "#B9CCE8",
  shirtShadow: "#4A5A78",
  key: "#8FD0FF",
  rim: "#4B6FB0",
};

const FACE =
  "M 446 236 C 520 232 566 268 576 318 C 580 338 572 350 574 362 C 584 384 600 404 608 422 C 614 436 604 446 590 448 C 584 449 582 456 585 464 C 588 472 584 478 586 486 C 587 494 580 498 581 506 C 582 516 580 524 581 534 C 580 556 562 572 534 578 C 496 586 458 578 428 560 C 400 542 386 506 380 470 L 374 330 C 380 280 406 240 446 236 Z";
const HAIR =
  "M 366 436 C 344 344 360 252 436 220 C 500 194 570 214 592 268 C 600 288 596 304 584 300 C 566 284 540 270 500 268 C 470 266 438 276 424 300 C 412 322 414 360 410 392 C 408 412 400 428 388 440 Z";
const TORSO =
  "M 0 1010 C 8 870 64 772 204 732 C 296 706 368 686 426 656 C 488 672 568 676 628 666 C 684 694 726 716 742 746 C 782 816 796 906 802 1010 Z";

export interface AnalystPose {
  height: number;
  facing?: "left" | "right";
  /** Свет монитора 0..1. */
  key?: number;
  /** Взгляд вниз (в экран) 0..1. */
  lookDown?: number;
  seed?: number;
  style?: React.CSSProperties;
  t: number;
}

/** Аналитик: аккуратная стрижка, тёмный пиджак, светлая рубашка, тонкие очки с отсветом экрана. */
export const AnalystFigure: React.FC<AnalystPose> = ({ height, facing = "right", key = 1, lookDown = 0, seed = 3, style, t }) => {
  const u = useUid("an");
  const br = Math.sin((t * 2 * Math.PI) / 4.2);
  const shoulderY = -br * 3;
  const nx = noise2D(`anx${seed}`, t * 0.22, 0);
  const ny = noise2D(`any${seed}`, 0, t * 0.2);
  const headRot = nx * 1.0 + lookDown * 5;
  const headT = `translate(${(nx * 3).toFixed(2)} ${(30 + shoulderY * 0.8 + ny * 2.5 + lookDown * 6).toFixed(2)}) rotate(${headRot.toFixed(2)} 480 610)`;
  const eyes = 1 - 0.92 * blinkAt(t, seed);
  const flip = facing === "left" ? `translate(${W} 0) scale(-1 1)` : undefined;
  const nE = { x: 494, y: 372 };
  const fE = { x: 560, y: 368 };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={(height * W) / H} height={height} style={{ overflow: "visible", display: "block", ...style }}>
      <defs>
        <Blurs u={u} />
        <linearGradient id={`${u}skin`} x1="0" y1="0" x2="1" y2="0.1">
          <stop offset="0" stopColor={AC.skinDeep} />
          <stop offset="0.38" stopColor={AC.skinDeep} />
          <stop offset="0.6" stopColor={AC.skinShadow} />
          <stop offset="0.82" stopColor={AC.skinMid} />
          <stop offset="1" stopColor={AC.skinLit} />
        </linearGradient>
        <linearGradient id={`${u}neck`} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor={AC.skinDeep} />
          <stop offset="0.7" stopColor={AC.skinShadow} />
          <stop offset="1" stopColor={AC.skinMid} />
        </linearGradient>
        <linearGradient id={`${u}jk`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={AC.jacketShadow} />
          <stop offset="0.55" stopColor={AC.jacket} />
          <stop offset="1" stopColor={AC.jacketLit} />
        </linearGradient>
        <linearGradient id={`${u}shirt`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={AC.skinDeep} />
          <stop offset="0.5" stopColor={AC.shirtShadow} />
          <stop offset="1" stopColor={AC.shirt} />
        </linearGradient>
        <linearGradient id={`${u}fadeV`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.65" />
        </linearGradient>
        <radialGradient id={`${u}sock`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={AC.skinDeep} stopOpacity="0.7" />
          <stop offset="1" stopColor={AC.skinDeep} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${u}fc`}>
          <path d={FACE} />
        </clipPath>
      </defs>
      <g transform={flip}>
        {/* шея */}
        <g transform={headT}>
          <path d="M 444 520 C 454 592 450 652 438 722 L 632 722 C 608 652 594 596 588 540 Z" fill={`url(#${u}neck)`} />
          <ellipse cx={530} cy={590} rx={100} ry={32} fill={AC.skinDeep} opacity={0.7} filter={`url(#${u}b3)`} />
          <path d="M 590 612 C 596 634 602 654 610 690" stroke={AC.skinLit} strokeWidth={8} fill="none" opacity={0.3 * key} filter={`url(#${u}b2)`} />
        </g>
        {/* корпус: рубашка, воротник, пиджак, бейдж на ленте */}
        <g transform={`translate(0 ${shoulderY.toFixed(2)})`}>
          <path d={TORSO} fill={`url(#${u}jk)`} />
          <path d="M 440 660 C 470 740 520 800 560 840 C 600 790 628 730 640 668 C 590 684 500 684 440 660 Z" fill={`url(#${u}shirt)`} />
          {/* воротник */}
          <path d="M 432 650 L 500 740 L 540 700 L 470 640 Z" fill={AC.shirt} opacity={0.75} />
          <path d="M 648 660 L 598 742 L 560 702 L 616 640 Z" fill={AC.shirt} />
          <path d="M 616 640 L 648 660 L 598 742" stroke={AC.key} strokeWidth={3} fill="none" opacity={0.5 * key} filter={`url(#${u}b0)`} />
          {/* лацканы пиджака */}
          <path d="M 420 656 C 450 760 500 860 548 1010 L 470 1010 C 440 900 400 800 380 690 Z" fill={AC.jacketShadow} opacity={0.85} />
          <path d="M 654 668 C 640 780 600 880 580 1010 L 660 1010 C 680 900 700 800 704 720 Z" fill={AC.jacket} />
          <path d="M 654 668 C 640 780 600 880 580 1010" stroke={AC.key} strokeWidth={3} fill="none" opacity={0.4 * key} filter={`url(#${u}b0)`} />
          {/* лента бейджа */}
          <path d="M 470 690 C 500 800 520 880 530 960" stroke="#1E4E8C" strokeWidth={12} fill="none" opacity={0.9} />
          <rect x={500} y={950} width={70} height={50} rx={6} fill="#C9D6EA" opacity={0.85} />
          <rect x={508} y={960} width={30} height={6} rx={3} fill="#1E4E8C" />
          <path d={TORSO} fill={`url(#${u}fadeV)`} />
          {/* холодный свет монитора на плече и груди */}
          <path d="M 706 726 C 766 796 792 886 800 1010" stroke={AC.key} strokeWidth={10} fill="none" opacity={0.5 * key} filter={`url(#${u}b2)`} />
          <ellipse cx={640} cy={800} rx={150} ry={90} fill={AC.key} opacity={0.08 * key} filter={`url(#${u}b4)`} />
          {/* контровой */}
          <path d="M 4 1000 C 14 864 70 770 206 734 C 296 710 368 690 428 660" stroke={AC.rim} strokeWidth={6} fill="none" opacity={0.6} filter={`url(#${u}b1)`} />
        </g>
        {/* голова */}
        <g transform={headT}>
          <path d="M 390 392 C 368 392 362 432 368 458 C 374 482 392 488 402 480 L 408 400 Z" fill={AC.skinShadow} />
          <path d="M 386 412 C 378 428 378 452 388 466" stroke={AC.rim} strokeWidth={3} fill="none" opacity={0.5} filter={`url(#${u}b0)`} />
          <path d={FACE} fill={`url(#${u}skin)`} />
          <g clipPath={`url(#${u}fc)`}>
            {/* лёгкая щетина и тень челюсти */}
            <path d="M 470 480 C 500 478 544 470 584 478 L 596 548 C 566 590 480 590 428 560 C 438 526 452 494 470 480 Z" fill="#06080D" opacity={0.22} filter={`url(#${u}b2)`} />
            <ellipse cx={nE.x} cy={nE.y + 2} rx={48} ry={34} fill={`url(#${u}sock)`} />
            <ellipse cx={fE.x} cy={fE.y} rx={24} ry={26} fill={`url(#${u}sock)`} opacity={0.8} />
            <path d="M 526 420 C 546 410 566 410 580 420" stroke={AC.skinSpec} strokeWidth={6} fill="none" opacity={0.35 * key} filter={`url(#${u}b2)`} />
            <path d="M 432 560 C 480 582 532 584 566 570" stroke={AC.skinDeep} strokeWidth={22} fill="none" opacity={0.55} filter={`url(#${u}b2)`} />
            <path d="M 556 524 C 568 544 574 556 570 570" stroke={AC.skinSpec} strokeWidth={5} fill="none" opacity={0.3 * key} filter={`url(#${u}b1)`} />
          </g>
          {/* нос */}
          <path d="M 556 384 C 562 404 564 424 562 442" stroke={AC.skinDeep} strokeWidth={10} fill="none" opacity={0.45} filter={`url(#${u}b2)`} />
          <path d="M 574 360 C 586 384 600 404 606 424" stroke={AC.skinSpec} strokeWidth={4.5} fill="none" opacity={0.85 * key} filter={`url(#${u}b0)`} />
          <path d="M 582 452 C 592 452 602 446 606 438" stroke={AC.skinDeep} strokeWidth={6} fill="none" opacity={0.7} filter={`url(#${u}b1)`} />
          {/* глаза: внимательный взгляд в экран, блик монитора */}
          {[nE, fE].map((e, i) => {
            const rx = i === 0 ? 17 : 10;
            const ry = (i === 0 ? 6.5 : 5.5) * eyes * (1 - lookDown * 0.25);
            return (
              <g key={i}>
                <path d={`M ${e.x - rx} ${e.y} Q ${e.x} ${e.y - ry * 1.4} ${e.x + rx} ${e.y - 1} Q ${e.x} ${e.y + ry * 0.6} ${e.x - rx} ${e.y} Z`} fill="#03050A" opacity={0.92} filter={`url(#${u}b0)`} />
                {eyes > 0.3 ? <rect x={e.x + rx * 0.25} y={e.y - ry * 0.5} width={i === 0 ? 4.5 : 3} height={i === 0 ? 3 : 2.5} fill={AC.key} opacity={(i === 0 ? 0.6 : 0.95) * key * eyes} /> : null}
              </g>
            );
          })}
          {/* брови */}
          <path d={`M ${nE.x - 32} ${nE.y - 26} Q ${nE.x - 2} ${nE.y - 35} ${nE.x + 26} ${nE.y - 28}`} stroke="#06080C" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.85} filter={`url(#${u}b0)`} />
          <path d={`M ${fE.x - 12} ${fE.y - 28} Q ${fE.x} ${fE.y - 35} ${fE.x + 12} ${fE.y - 30}`} stroke="#06080C" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.85} filter={`url(#${u}b0)`} />
          {/* очки: тонкая оправа, голубой отсвет экрана на стекле */}
          <g opacity={0.95}>
            <path d="M 404 372 L 462 360" stroke="#141A26" strokeWidth={5} />
            <rect x={460} y={348} width={68} height={44} rx={10} fill={AC.key} fillOpacity={0.1 * key} stroke="#1A2131" strokeWidth={4} />
            <rect x={538} y={346} width={42} height={42} rx={9} fill={AC.key} fillOpacity={0.14 * key} stroke="#1A2131" strokeWidth={4} />
            <path d="M 528 366 L 538 366" stroke="#1A2131" strokeWidth={4} />
            <path d="M 545 352 L 572 352" stroke={AC.skinSpec} strokeWidth={2.5} opacity={0.55 * key} />
            <path d="M 576 352 C 580 360 580 376 576 384" stroke={AC.key} strokeWidth={2.5} fill="none" opacity={0.7 * key} />
          </g>
          {/* рот: сосредоточен */}
          <path d="M 520 502 Q 548 506 574 500" stroke="#05070B" strokeWidth={3.5} fill="none" opacity={0.8} filter={`url(#${u}b0)`} />
          <path d="M 528 516 Q 550 522 568 514" stroke={AC.skinMid} strokeWidth={4} fill="none" opacity={0.45 * key} filter={`url(#${u}b1)`} />
          {/* профильный ключ монитора */}
          <path d="M 582 474 C 586 494 588 514 584 532 C 582 552 568 568 546 576" stroke={AC.key} strokeWidth={4} fill="none" opacity={0.6 * key} filter={`url(#${u}b0)`} />
          <path d="M 540 252 C 576 270 590 300 588 330" stroke={AC.key} strokeWidth={5} fill="none" opacity={0.5 * key} filter={`url(#${u}b0)`} />
          {/* волосы: короткая аккуратная стрижка с пробором */}
          <path d={HAIR} fill={AC.hair} />
          <path d="M 430 236 C 470 222 530 222 572 244" stroke="#1B2232" strokeWidth={5} fill="none" opacity={0.8} filter={`url(#${u}b0)`} />
          <path d="M 372 400 C 360 330 380 256 446 228 C 510 206 568 228 590 276" stroke={AC.key} strokeWidth={6} fill="none" opacity={0.45 * key} filter={`url(#${u}b1)`} />
          <path d="M 366 420 C 354 340 370 270 418 240" stroke={AC.rim} strokeWidth={5} fill="none" opacity={0.55} filter={`url(#${u}b1)`} />
        </g>
      </g>
    </svg>
  );
};

/** Ночные огни города и далёкие мониторы за стеклом офиса (размыто, холодно-синие с редким тёплым). */
const OfficeBokeh: React.FC<{ t: number; seed?: number; count?: number }> = ({ t, seed = 4, count = 22 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {Array.from({ length: count }).map((_, i) => {
      const r = 18 + rand(seed * 13 + i) * 70;
      const x = rand(seed * 7 + i * 3) * 1920 + noise2D(`ob${seed}`, i, t * 0.08) * 16;
      const y = 80 + rand(seed * 11 + i * 5) * 620;
      const warm = rand(seed + i * 29) < 0.18;
      const c = warm ? "#FFC98A" : ["#3F7BFF", "#5FB8FF", "#2C4FA8", "#88C8FF"][i % 4];
      return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle, ${c} 0%, ${c}aa 45%, ${c}00 72%)`, filter: `blur(${10 + rand(i + seed) * 14}px)`, opacity: 0.18 + rand(seed + i * 17) * 0.3 }} />;
    })}
  </AbsoluteFill>
);

/** Офис ЦБ: аналитик справа смотрит в большой монитор слева, холодный свет экрана на лице. 24.0–25.6. */
export const OfficeShot: React.FC<{ t: number; text: DashText }> = ({ t, text }) => {
  const p = cl((t - T.office) / (T.cut - T.office));
  const push = 1 + 0.045 * p;
  const par = (k: number) => `scale(${1 + (push - 1) * k})`;
  const MW = 1060;
  const k = MW / VW;
  return (
    <AbsoluteFill style={{ background: "#03060d", overflow: "hidden" }}>
      {/* дальний план: стекло, ночной город, потолочные светильники */}
      <AbsoluteFill style={{ transform: par(0.35) }}>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 40% 35%, #0D1A36 0%, #070D1E 50%, #03060D 100%)" }} />
        <OfficeBokeh t={t} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: 160 + i * 460, top: 30, width: 300, height: 14, borderRadius: 7, background: "rgba(200,225,255,0.5)", filter: "blur(10px)", opacity: 0.35 - i * 0.05 }} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={`f${i}`} style={{ position: "absolute", left: i * 420 - 40, top: 60, width: 14, height: 720, background: "rgba(0,0,0,0.55)", filter: "blur(6px)" }} />
        ))}
        <div style={{ position: "absolute", left: 0, top: 760, width: 1920, height: 320, background: "linear-gradient(180deg, #060A16 0%, #020409 100%)" }} />
      </AbsoluteFill>
      {/* монитор */}
      <AbsoluteFill style={{ transform: par(0.75), perspective: 2000 }}>
        <div style={{ position: "absolute", left: 70, top: 150, transform: "rotateY(16deg)", transformOrigin: "0% 50%" }}>
          <div style={{ width: MW + 28, height: VH * k + 28, borderRadius: 16, background: "#0A0D14", padding: 14, boxSizing: "border-box", boxShadow: "0 0 140px rgba(70,140,255,0.28), 0 30px 60px rgba(0,0,0,0.6)" }}>
            <div style={{ width: MW, height: VH * k, overflow: "hidden", borderRadius: 4, position: "relative" }}>
              <div style={{ transform: `scale(${k})`, transformOrigin: "0 0" }}>
                <Dashboard t={t} text={text} cursor={cursorAt(t)} />
              </div>
              <AbsoluteFill style={{ background: "linear-gradient(120deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 38%)" }} />
            </div>
          </div>
          <div style={{ width: 120, height: 150, margin: "0 auto", background: "linear-gradient(180deg, #0B0F18, #05070C)" }} />
        </div>
        {/* свет экрана в комнате */}
        <div style={{ position: "absolute", left: 200, top: -100, width: 1500, height: 1200, borderRadius: "50%", background: "radial-gradient(circle, rgba(70,150,255,0.14) 0%, rgba(70,150,255,0) 60%)", mixBlendMode: "screen" }} />
      </AbsoluteFill>
      {/* аналитик */}
      <AbsoluteFill style={{ transform: par(1), transformOrigin: "70% 40%" }}>
        <div style={{ position: "absolute", left: 1080, top: 40 }}>
          <AnalystFigure height={1180} facing="left" t={t} lookDown={0.12} seed={3} />
        </div>
        {/* холодный свет экрана на лице (со стороны монитора) */}
        <div style={{ position: "absolute", left: 1000, top: 120, width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(120,190,255,0.16) 0%, rgba(120,190,255,0) 65%)", mixBlendMode: "screen" }} />
      </AbsoluteFill>
      {/* стол (передний план) */}
      <AbsoluteFill style={{ transform: par(1.25) }}>
        <div style={{ position: "absolute", left: -60, top: 930, width: 2040, height: 200, background: "linear-gradient(180deg, #0C1324 0%, #03050A 100%)", boxShadow: "0 -2px 0 rgba(110,170,255,0.18)" }} />
        <div style={{ position: "absolute", left: 420, top: 950, width: 620, height: 46, borderRadius: 10, background: "#0A0F1B", boxShadow: "0 -1px 0 rgba(120,180,255,0.25)", filter: "blur(2px)" }} />
      </AbsoluteFill>
      <Grade world="cold" strength={0.35} />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(40,90,255,0.06) 0%, rgba(0,0,0,0) 50%)", mixBlendMode: "screen" }} />
      <Vignette strength={0.7} />
    </AbsoluteFill>
  );
};

/** freeze 34.0–35.0: через плечо аналитика — профиль в холодном свете экрана (передний план вне фокуса),
 *  на мониторе панель решения, курсор идёт к «❄ Заморозить». Решение принимает человек. */
export const DecideShot: React.FC<{ t: number; text: DashText }> = ({ t, text }) => {
  const p = cl((t - T.hand) / (T.screen2 - T.hand));
  const push = 1 + 0.035 * p;
  const S = 1.75;
  const cx = 1040;
  const cy = 330;
  return (
    <AbsoluteFill style={{ background: "#02040A", overflow: "hidden" }}>
      {/* монитор: интерфейс в фокусе, лёгкая перспектива */}
      <AbsoluteFill style={{ perspective: 2200, transform: `scale(${push})`, transformOrigin: "62% 45%" }}>
        <div style={{ position: "absolute", left: 470, top: -40, width: 1640, height: 1160, transform: "rotateY(-13deg)", transformOrigin: "100% 50%", overflow: "hidden", borderRadius: 10, boxShadow: "0 0 160px rgba(70,140,255,0.3)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${(820 - cx * S).toFixed(1)}px, ${(580 - cy * S).toFixed(1)}px) scale(${S})` }}>
            <Dashboard t={t} text={text} cursor={cursorAt(t)} />
          </div>
          <AbsoluteFill style={{ background: "linear-gradient(110deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 35%)" }} />
        </div>
        {/* рамка монитора слева */}
        <div style={{ position: "absolute", left: 452, top: -60, width: 26, height: 1200, background: "#07090F", transform: "rotateY(-13deg)", transformOrigin: "100% 50%" }} />
      </AbsoluteFill>
      {/* свет экрана в комнате */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 80% at 30% 40%, rgba(80,150,255,0.10) 0%, rgba(80,150,255,0) 70%)", mixBlendMode: "screen" }} />
      {/* аналитик: передний план, вне фокуса */}
      <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * p})`, transformOrigin: "10% 60%" }}>
        <div style={{ position: "absolute", left: -560, top: 40, filter: "blur(3px) brightness(0.8)" }}>
          <AnalystFigure height={1500} facing="right" t={t} lookDown={0.1} seed={3} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(2,4,10,0.55) 0%, rgba(2,4,10,0) 35%)" }} />
      <Grade world="cold" strength={0.3} />
      <Vignette strength={0.7} />
    </AbsoluteFill>
  );
};
