import React from "react";
import { AbsoluteFill, Easing, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { rand } from "../../../src/engine/anim";
import { House } from "./House";
import { ramp, type V } from "./Stick";

export const G = 1360; // линия земли
export const useT = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps; };

/** Полотно кадра 1080×1920 с камерой. iris — точка, из которой раскрывается новый кадр. */
export const Stage: React.FC<{ children: React.ReactNode; zoom?: number; cx?: number; cy?: number; iris?: V; bg?: string; tint?: boolean }> = ({ children, zoom = 1, cx = 540, cy = 1000, iris, bg = "#0e1320", tint }) => {
  const t = useT();
  const r = iris ? ramp(t, 0, 0.5, Easing.inOut(Easing.cubic)) * 1900 : 0;
  const open = !iris || t >= 0.5;
  return (
    <AbsoluteFill style={open ? undefined : { clipPath: `circle(${r}px at ${iris![0]}px ${iris![1]}px)` }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ background: bg, filter: tint ? "saturate(0.25) brightness(0.8)" : undefined }}>
        <defs>
          <radialGradient id="heroGlow"><stop offset="0" stopColor="#fff" stopOpacity={0.24} /><stop offset="0.5" stopColor="#fff" stopOpacity={0.07} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
          <radialGradient id="warm"><stop offset="0" stopColor="#ffc867" stopOpacity={0.75} /><stop offset="0.45" stopColor="#ff9d3c" stopOpacity={0.25} /><stop offset="1" stopColor="#ff9d3c" stopOpacity={0} /></radialGradient>
        </defs>
        <g transform={`translate(540 960) scale(${zoom}) translate(${-cx} ${-cy})`}>{children}</g>
      </svg>
      {open ? null : (
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
          <circle cx={iris![0]} cy={iris![1]} r={Math.max(0, r - 5)} fill="none" stroke="#ffe2a6" strokeWidth={10} />
        </svg>
      )}
    </AbsoluteFill>
  );
};

/** Холм с домом: небо теплеет вместе с домом (level 0..3). */
export const Hill: React.FC<{ k1: number; k2: number; k3: number; t: number; door?: number; fall?: number; cut?: number; inside?: React.ReactNode; children?: React.ReactNode }> = ({ k1, k2, k3, t, door, fall, cut, inside, children }) => {
  const lv = k1 + k2 + k3;
  const c = (a: string[]) => interpolateColors(lv, [0, 1, 2, 3], a);
  return (
    <g>
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={c(["#0b101b", "#101a30", "#18294c", "#22407a"])} />
        <stop offset="1" stopColor={c(["#222a3b", "#33405e", "#66607f", "#d08a6d"])} />
      </linearGradient></defs>
      <rect x={-400} y={-400} width={1880} height={1800} fill="url(#sky)" />
      {Array.from({ length: 46 }).map((_, i) => <circle key={i} cx={rand(i) * 1300 - 110} cy={rand(i + 60) * 800 - 60} r={1.5 + rand(i + 120) * 2.6} fill="#fff" opacity={(0.55 + 0.2 * Math.sin(t * 1.5 + i)) * (1 - k3 * 0.65)} />)}
      {[0, 1, 2].map((i) => {
        const x = ((rand(i + 20) * 1400 + t * (10 + i * 5)) % 1600) - 260, y = 250 + i * 135;
        return <g key={i} fill={c(["#1b2231", "#2c3854", "#5a6388", "#f3c6ac"])} opacity={0.55}><ellipse cx={x} cy={y} rx={150} ry={26} /><ellipse cx={x + 40} cy={y - 24} rx={76} ry={32} /></g>;
      })}
      <path d="M-400 1210Q0 1020 380 1170T1480 1080V1500H-400Z" fill={c(["#161d2a", "#1f2a40", "#33415f", "#5d5f7c"])} />
      {[-40, 60, 985, 1075, 1150].map((x, i) => <path key={i} d={`M${x} 1330l-58 0 40-90-26 0 44-100 44 100-26 0 40 90z`} fill={c(["#111824", "#182336", "#243450", "#3c4d66"])} />)}
      <path d={`M-400 ${G - 20}Q540 ${G - 62} 1480 ${G - 20}V2400H-400Z`} fill={c(["#1a2027", "#1f2c31", "#26403b", "#2f5a45"])} />
      <path d={`M-400 ${G + 170}Q540 ${G + 100} 1480 ${G + 190}V2400H-400Z`} fill="#000" opacity={0.18} />
      <path d={`M505 ${G}L665 ${G}Q640 ${G + 200} 760 2400L250 2400Q400 ${G + 220} 505 ${G}Z`} fill={c(["#252a31", "#2d3539", "#4b5550", "#b99a72"])} opacity={0.7} />
      {k2 > 0 ? <ellipse cx={585} cy={G - 200} rx={620} ry={520} fill="url(#warm)" opacity={k2 * 0.4} /> : null}
      <g transform={`translate(585 ${G})`}><House k1={k1} k2={k2} k3={k3} t={t} door={door} fall={fall} cut={cut} inside={inside} /></g>
      {children}
    </g>
  );
};

/** Город-сцена для поступков: серо-синий, чтобы цвет оставался только у дома. */
export const Town: React.FC<{ t: number; seed?: number; rain?: number; children: React.ReactNode }> = ({ t, seed = 1, rain = 0, children }) => (
  <g>
    <defs>
      <linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c111d" /><stop offset="1" stopColor="#2c3750" /></linearGradient>
      <radialGradient id="lamp"><stop offset="0" stopColor="#dfe8ff" stopOpacity={0.32} /><stop offset="1" stopColor="#dfe8ff" stopOpacity={0} /></radialGradient>
    </defs>
    <rect x={-400} y={-400} width={1880} height={1800} fill="url(#tsky)" />
    {[0, 1].map((l) => Array.from({ length: 9 }).map((_, i) => {
      const id = seed * 100 + l * 30 + i;
      const h = 330 + rand(id) * 420 - l * 130, x = -190 + i * 165 + rand(id + 7) * 40, w = 130 + rand(id + 3) * 60;
      return (
        <g key={`${l}${i}`}>
          <rect x={x} y={G - 30 - h} width={w} height={h} fill={l ? "#1a2335" : "#222c42"} />
          {Array.from({ length: 10 }).map((_, k) => rand(id * 3 + k) < 0.3 ? <rect key={k} x={x + 22 + (k % 2) * 52} y={G - h + 20 + Math.floor(k / 2) * 74} width={26} height={36} fill="#8b9bbd" opacity={0.3} /> : null)}
        </g>
      );
    }))}
    <rect x={-400} y={G - 40} width={1880} height={1100} fill="#202839" />
    <rect x={-400} y={G - 40} width={1880} height={8} fill="#3a4660" />
    <ellipse cx={540} cy={G + 20} rx={620} ry={120} fill="url(#lamp)" />
    {children}
    {rain ? <Rain t={t} o={rain} /> : null}
  </g>
);
export const Rain: React.FC<{ t: number; o?: number; x?: number; w?: number; y?: number; h?: number; n?: number }> = ({ t, o = 1, x = -60, w = 1240, y = -40, h = 1500, n = 90 }) => (
  <g stroke="#a9bde6" strokeWidth={4} strokeLinecap="round" opacity={0.5 * o}>
    {Array.from({ length: n }).map((_, i) => { const p = (rand(i + 900) + t * (1.1 + rand(i + 30) * 0.4)) % 1; const X = x + rand(i + 950) * w, Y = y + p * h; return <path key={i} d={`M${X} ${Y}l-8 ${46 * Math.min(1, h / 800)}`} />; })}
  </g>
);

export const Box: React.FC<{ x: number; y: number; r?: number; s?: number }> = ({ x, y, r = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-62} y={-46} width={124} height={92} rx={5} fill="#8d97ad" /><rect x={-62} y={-46} width={124} height={24} rx={5} fill="#a5afc5" /><rect x={-13} y={-46} width={26} height={92} fill="#737e96" />
  </g>
);
/** Рисунок: солнце и цветок. tear — разорван пополам. */
export const Drawing: React.FC<{ x: number; y: number; r?: number; s?: number; tear?: number }> = ({ x, y, r = 0, s = 1, tear = 0 }) => {
  const art = (<>
    <rect x={-95} y={-75} width={190} height={150} rx={4} fill="#f4f6fb" />
    <circle cx={-45} cy={-28} r={20} fill="none" stroke="#39445c" strokeWidth={8} />
    <path d="M-95 45Q-20 15 95 42M35 38V-20M35-20m-20 0a20 20 0 1 0 40 0a20 20 0 1 0-40 0M35 14q20-6 24-22" fill="none" stroke="#39445c" strokeWidth={8} />
  </>);
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {tear <= 0 ? art : (<>
        <g transform={`translate(${-tear * 62} ${tear * 26}) rotate(${-tear * 24})`}><g clipPath="url(#tearL)">{art}</g></g>
        <g transform={`translate(${tear * 62} ${tear * 44}) rotate(${tear * 28})`}><g clipPath="url(#tearR)">{art}</g></g>
        <defs>
          <clipPath id="tearL"><path d="M-100-80H5L-12-45L14-15L-10 18L12 48L0 80H-100Z" /></clipPath>
          <clipPath id="tearR"><path d="M100-80H5L-12-45L14-15L-10 18L12 48L0 80H100Z" /></clipPath>
        </defs>
      </>)}
    </g>
  );
};
export const Easel: React.FC<{ x: number; y: number; s?: number; children?: React.ReactNode }> = ({ x, y, s = 1, children }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-80 0L-12-430M80 0L12-430M0-20V-400M-100-190H100" stroke="#77839c" strokeWidth={13} strokeLinecap="round" />{children}</g>
);
export const Umbrella: React.FC<{ x: number; y: number; r?: number; s?: number; broken?: number }> = ({ x, y, r = 0, s = 1, broken = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M0 20V-215M0 20q0 26 22 22" stroke="#aeb9d0" strokeWidth={10} fill="none" strokeLinecap="round" />
    {broken < 0.5
      ? <path d="M-170-190Q-160-335 0-345Q160-335 170-190Q142-216 113-190Q85-216 57-190Q28-216 0-190Q-28-216-57-190Q-85-216-113-190Q-142-216-170-190Z" fill="#8492b4" stroke="#c3cde2" strokeWidth={7} strokeLinejoin="round" />
      : <g><path d="M0-215L-140-345L-88-330L-70-385L-28-318L0-215L52-350L66-300L150-330Z" fill="#8492b4" stroke="#c3cde2" strokeWidth={7} strokeLinejoin="round" /><path d="M0-215L-178-250M0-215L172-215M0-215L118-150" stroke="#c3cde2" strokeWidth={6} /></g>}
  </g>
);
export const Heart: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 34C-60-6-46-48-20-48C-6-48 0-36 0-30C0-36 6-48 20-48C46-48 60-6 0 34Z" fill="#ffe2a6" opacity={o} />;
/** Искры доброго поступка: кольцо и лучи. p 0..1 */
export const Spark: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => p <= 0 || p >= 1 ? null : (
  <g transform={`translate(${x} ${y})`} stroke="#ffe2a6" strokeLinecap="round" fill="none" opacity={1 - p * p}>
    {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M0 ${-34 - p * 60}V${-52 - p * 88}`} strokeWidth={8 * (1 - p) + 2} transform={`rotate(${i * 36})`} />)}
  </g>
);

/** Облако мысли из головы. Внутри — своя сцена 800×560 с центром (0,0), земля на y=230. */
export const Bubble: React.FC<{ from: V; t: number; at?: number; kind: "bad" | "good"; children: React.ReactNode; x?: number; y?: number }> = ({ from, t, at = 0.25, kind, children, x = 540, y = 520 }) => {
  const p = ramp(t, at + 0.2, at + 0.75, Easing.out(Easing.back(1.2)));
  const bad = kind === "bad";
  const fill = bad ? "#2a0f16" : "#3b2a16", line = bad ? "#d8505a" : "#ffce7a";
  const blobs: [number, number, number, number][] = [[-250, -150, 190, 150], [0, -200, 230, 150], [250, -150, 190, 150], [-330, 40, 160, 165], [330, 40, 160, 165], [-190, 180, 200, 130], [190, 180, 200, 130], [0, 200, 220, 120], [0, 0, 380, 250]];
  const wob = (i: number) => Math.sin(t * 1.4 + i * 1.7) * 5;
  const end: V = [x + (from[0] - x) * 0.35, y + 320];
  return (
    <g>
      {[0.12, 0.45, 0.8].map((q, i) => { const a = ramp(t, at + i * 0.09, at + 0.2 + i * 0.09, Easing.out(Easing.cubic)); return <circle key={i} cx={from[0] + (end[0] - from[0]) * q + 34} cy={from[1] - 62 + (end[1] - from[1] + 62) * q} r={(12 + i * 10) * a} fill={fill} stroke={line} strokeWidth={6 * a} />; })}
      <g transform={`translate(${from[0] + (x - from[0]) * p} ${from[1] + (y - from[1]) * p}) scale(${Math.max(0.001, p * 0.9)})`}>
        {blobs.map((b, i) => <ellipse key={i} cx={b[0]} cy={b[1] + wob(i)} rx={b[2] + 8} ry={b[3] + 8} fill={line} />)}
        {blobs.map((b, i) => <ellipse key={i} cx={b[0]} cy={b[1] + wob(i)} rx={b[2]} ry={b[3]} fill={fill} />)}
        {children}
      </g>
    </g>
  );
};

/** Комната внутри дома. cracks 0..3, fix — доска на месте, lamp — тёплый свет, open — дверь слева. */
export const Room: React.FC<{ t: number; cracks: number; fix?: number; lamp?: number; open?: number; dust?: number; children?: React.ReactNode }> = ({ t, cracks, fix = 0, lamp = 0, open = 0, dust = 0, children }) => {
  const paths = ["M720 330L640 470L712 560L596 690L668 800L575 930L640 1040", "M1080 560L960 640L1005 750L880 850L930 990L820 1120L850 1290", "M330 330L410 450L352 560L455 690L395 820L500 940L440 1090L480 1220"];
  const floor = 1330;
  return (
    <g>
      <defs>
        <linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.75} /><stop offset="0.45" stopColor="#000" stopOpacity={0.15} /><stop offset="1" stopColor="#000" stopOpacity={0.35} /></linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9fb4e0" stopOpacity={0.34} /><stop offset="1" stopColor="#9fb4e0" stopOpacity={0} /></linearGradient>
        <linearGradient id="doorl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffbf80" stopOpacity={0.5} /><stop offset="1" stopColor="#ffbf80" stopOpacity={0} /></linearGradient>
      </defs>
      <rect x={-400} y={-400} width={1880} height={2800} fill="#090a0f" />
      {Array.from({ length: 13 }).map((_, i) => {
        const hole = i === 7 || i === 10;
        const x = -60 + i * 95, top = 300 + rand(i + 600) * 34;
        if (hole) return <g key={i} fill="#3a2f28"><path d={`M${x} ${top}H${x + 88}V${top + 150}l-24 34-22-26-20 40-22-22z`} /><path d={`M${x} ${floor}V${floor - 210}l20-30 26 24 22-40 20 22V${floor}z`} /></g>;
        return <g key={i} transform={`rotate(${(rand(i + 620) - 0.5) * 3} ${x + 44} 800)`}><rect x={x} y={top} width={88} height={floor - top} fill={interpolateColors(rand(i + 640), [0, 1], ["#362c26", "#483a30"])} /><path d={`M${x + 24} ${top + 60}V${floor - 90}M${x + 60} ${top + 140}V${floor - 40}`} stroke="#000" opacity={0.18} strokeWidth={4} /></g>;
      })}
      {/* доска, которую чинит настоящий поступок (дыра №7) */}
      {fix > 0 ? <g transform={`translate(${649 + (1 - fix) * 40} ${790 + (1 - fix) * 440}) rotate(${(1 - fix) * 62})`}><rect x={-46} y={-480} width={92} height={1000} fill="#c98d4f" /><path d="M-18-420V460M16-440V430" stroke="#8d5c2d" strokeWidth={5} opacity={0.6} />{[-430, 470].map((y) => <circle key={y} cx={0} cy={y} r={8} fill="#5a3a1c" />)}</g> : null}
      <rect x={-400} y={-400} width={1880} height={1740} fill="url(#wallg)" opacity={1 - lamp * 0.45} />
      {paths.map((d, i) => { const p = Math.max(0, Math.min(1, cracks - i)); return p > 0 ? <g key={i} fill="none" strokeLinejoin="bevel"><path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke="#020203" strokeWidth={20} /><path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke="#7d6a5c" strokeWidth={3} transform="translate(12 0)" /></g> : null; })}
      {/* балки, паутина */}
      <path d="M-60 300H1140" stroke="#2b221c" strokeWidth={52} /><path d="M690 250L1130 470" stroke="#3a2d24" strokeWidth={44} />
      <path d="M1090 330L930 330M1090 330L960 440M1090 330L1040 500M930 330Q975 380 960 440Q1005 440 1040 500M985 330Q1010 360 1003 402Q1030 410 1058 440" stroke="#aeb6c8" strokeWidth={3} fill="none" opacity={0.4} />
      <path d="M830 -100L1080 -100L720 1340L250 1340Z" fill="url(#beam)" opacity={1 - lamp * 0.6} />
      {/* пол */}
      <rect x={-400} y={floor} width={1880} height={1200} fill="#241c17" />
      {Array.from({ length: 13 }).map((_, i) => <path key={i} d={`M${540 + (i - 6) * 95} ${floor}L${540 + (i - 6) * 260} 2300`} stroke="#0d0a08" strokeWidth={6} />)}
      <path d="M640 1480L860 1465L905 1590L760 1560L700 1620Z" fill="#050506" /><path d="M640 1480L700 1500L690 1545Z" fill="#3b2e25" />
      {/* сломанный стул и стол */}
      <g stroke="#5a4738" strokeWidth={20} strokeLinecap="round" fill="none"><path d="M850 1345L1010 1300M880 1340L860 1410M1000 1302L1030 1395M1010 1300L1000 1160" /></g>
      <g fill="#4a3a2e"><path d="M80 1395L330 1330L336 1352L88 1420Z" /><path d="M300 1340h22v90h-22z" /></g>
      {/* лампа */}
      <g transform={`rotate(${Math.sin(t * 1.5) * (2.2 - lamp)} 540 300)`}>
        <path d="M540 300V520" stroke="#5b5148" strokeWidth={7} />
        {lamp > 0 ? <circle cx={540} cy={580} r={820} fill="url(#warm)" opacity={lamp * 0.75} /> : null}
        <circle cx={540} cy={582} r={32} fill={interpolateColors(lamp, [0, 1], ["#33302e", "#fff0c4"])} /><path d="M478 572Q486 510 540 508Q594 510 602 572Z" fill="#6e6257" />
      </g>
      {/* открытая дверь */}
      <rect x={-60} y={760} width={150} height={floor - 760} fill="#0a0808" />
      {open > 0 ? <><rect x={-60} y={760} width={150} height={floor - 760} fill="#f0a774" opacity={open} /><path d={`M90 760L620 ${floor + 260}H-60V${floor}H90Z`} fill="url(#doorl)" opacity={open * 0.6} /></> : null}
      <path d={`M90 ${floor}V752H-60`} stroke="#5a4738" strokeWidth={22} fill="none" />
      {children}
      {Array.from({ length: 26 }).map((_, i) => { const p = (rand(i + 700) + t * 0.05) % 1; return <circle key={i} cx={260 + rand(i + 730) * 700 + Math.sin(t * 0.8 + i) * 16} cy={250 + p * 1100} r={2 + rand(i + 760) * 3} fill="#d9e2f5" opacity={0.35} />; })}
      {dust > 0 && dust < 1 ? Array.from({ length: 18 }).map((_, i) => <circle key={i} cx={280 + rand(i + 770) * 620} cy={330 + dust * dust * 1050 * (0.6 + rand(i + 780) * 0.4)} r={5 + rand(i + 790) * 9} fill="#7d6a5c" opacity={1 - dust * dust} />) : null}
    </g>
  );
};
