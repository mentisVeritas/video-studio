// Одна кухня на все кадры: свет и часы по времени, два героя, чашка, дверь, перемотка.
import React from "react";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { Character, type CharacterMood, type CharacterPose } from "../../../src/components/Character";
import type { SceneProps } from "../../../src/engine/style";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GY = 1510; // пол
const H = 860; // рост героя

/** dusk: 0 — закат 19:05, 1 — ночь 21:40. */
const TIMES: Record<string, { clock: number; from?: number; dusk: number }> = {
  slam: { clock: 1300, dusk: 1 },
  standoff: { clock: 1292, from: 1300, dusk: 0.8 },
  dishes: { clock: 1275, from: 1292, dusk: 0.6 },
  door: { clock: 1145, from: 1275, dusk: 0 },
  freeze: { clock: 1145, dusk: 0 },
  retake: { clock: 1145, dusk: 0 },
  final: { clock: 1300, dusk: 0.75 },
};
const hhmm = (m: number) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

const Room: React.FC<{ dusk: number; doorOpen: number; dishes: boolean }> = ({ dusk, doorOpen, dishes }) => {
  const c = (warm: string, cold: string) => interpolateColors(dusk, [0, 1], [warm, cold]);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <rect width={1080} height={1920} fill={c("#FFE3BD", "#4A5276")} />
      {/* окно */}
      <rect x={90} y={420} width={330} height={380} rx={18} fill={c("#FF9E6B", "#131A3C")} stroke={c("#FFF6EA", "#8890B5")} strokeWidth={16} />
      {dusk < 0.4 ? <circle cx={250} cy={720} r={62} fill="#FFD66B" /> : <circle cx={330} cy={500} r={42} fill="#FFF3C4" />}
      <path d="M255,420 V800 M90,610 H420" stroke={c("#FFF6EA", "#8890B5")} strokeWidth={10} />
      {/* дверь */}
      <rect x={750} y={560} width={290} height={GY - 560} fill={c("#FFF2CF", "#0E1230")} />
      <g transform={`translate(1040 0) scale(${1 - doorOpen * 0.78} 1) translate(-1040 0)`}>
        <rect x={750} y={560} width={290} height={GY - 560} fill={c("#C98B5B", "#6A5568")} />
        <rect x={785} y={610} width={220} height={330} rx={10} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth={10} />
        <circle cx={795} cy={1060} r={16} fill={c("#FFE08A", "#C9B36A")} />
      </g>
      <rect x={734} y={544} width={322} height={GY - 544} fill="none" stroke={c("#A86E45", "#37304A")} strokeWidth={18} />
      {/* тумба и мойка */}
      <rect x={0} y={1150} width={470} height={GY - 1150} fill={c("#E2A766", "#6B5A6E")} />
      <rect x={0} y={1122} width={490} height={34} rx={8} fill={c("#C9D3DE", "#7E88A8")} />
      <path d="M150,1270 V1440 M310,1270 V1440" stroke="rgba(0,0,0,0.2)" strokeWidth={10} strokeLinecap="round" />
      {dishes ? (
        <g stroke="#1F2430" strokeWidth={4} fill="#F4F6FA">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ellipse key={i} cx={110 + (i % 2) * 14} cy={1112 - i * 24} rx={84} ry={16} />
          ))}
          <path d="M215,1120 L205,1040 H285 L275,1120 Z" fill="#6FA8FF" />
          <path d="M240,1040 L300,955" strokeWidth={12} strokeLinecap="round" />
        </g>
      ) : null}
      <rect y={GY} width={1080} height={1920 - GY} fill={c("#C89A70", "#332E48")} />
      <rect y={GY} width={1080} height={20} fill="rgba(0,0,0,0.18)" />
    </svg>
  );
};

/** Стол с чашкой (и телефоном), стоит перед героями. */
const Table: React.FC<{ dusk: number; wide: boolean; cup: boolean; steam: boolean; phone: boolean; t: number }> = ({ dusk, wide, cup, steam, phone, t }) => {
  const c = (warm: string, cold: string) => interpolateColors(dusk, [0, 1], [warm, cold]);
  const x = wide ? 150 : 385;
  const w = wide ? 780 : 310;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <rect x={x} y={1250} width={w} height={34} rx={12} fill={c("#A86E45", "#4D3F55")} />
      <rect x={x + 30} y={1284} width={26} height={GY - 1270} fill={c("#8A5A3B", "#3D3246")} />
      <rect x={x + w - 56} y={1284} width={26} height={GY - 1270} fill={c("#8A5A3B", "#3D3246")} />
      {cup ? (
        <g transform="translate(505 1170)">
          <path d="M0,0 H70 V55 Q70,80 45,80 H25 Q0,80 0,55 Z" fill="#E2574C" stroke="#1F2430" strokeWidth={4} />
          <path d="M70,14 Q102,18 92,42 Q86,56 68,52" fill="none" stroke="#1F2430" strokeWidth={8} />
          {steam
            ? [0, 1, 2].map((i) => (
                <path key={i} d={`M${14 + i * 21},-14 q${14 * Math.sin(t * 2 + i)},-28 0,-52 q${-14 * Math.sin(t * 2 + i)},-26 0,-50`} fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" opacity={0.85} />
              ))
            : null}
        </g>
      ) : null}
      {phone ? <rect x={600} y={1232} width={78} height={18} rx={7} fill="#1F2430" /> : null}
    </svg>
  );
};

const Hero: React.FC<{ who: "katya" | "dima"; x: number; mood: CharacterMood; pose?: CharacterPose; talking: boolean; holding?: string; facing?: "left" | "right" }> = ({ who, x, mood, pose = "stand", talking, holding, facing }) => (
  <div style={{ position: "absolute", left: x, top: GY, transform: "translate(-50%, -97%)" }}>
    <Character look={who === "katya" ? "woman" : "man"} height={H} mood={mood} pose={pose} talking={talking} holding={holding} facing={facing ?? (who === "katya" ? "right" : "left")} seed={who === "katya" ? 1 : 4} />
  </div>
);

export const Kitchen: React.FC<SceneProps<any>> = ({ scene, start, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot: string = scene.shot;
  const T = TIMES[shot];
  const lines = (scene.lines ?? []).map((l: any, i: number) => ({
    ...l,
    s: l.start !== undefined ? l.start - start / fps : l.at,
    e: l.end !== undefined ? l.end - start / fps : (scene.data?.cues?.[i]?.[1] ?? l.at + 2),
  }));
  const now = lines.find((l: any) => t >= l.s && t <= l.e);
  const said = (i: number) => lines[i] && t >= lines[i].s;
  const talk = (who: string) => now?.speaker === who;
  // пузырь держим чуть дольше реплики, чтобы успеть прочитать
  const bubble = [...lines].reverse().find((l: any) => l.speaker !== "narrator" && t >= l.s && t <= l.e + 0.9);
  const narr = lines.find((l: any) => l.speaker === "narrator" && t >= l.s);

  const rewinding = T.from !== undefined && t < 1;
  const p = interpolate(t, [0, 1], [0, 1], cl);
  const clock = rewinding ? T.from! + (T.clock - T.from!) * (1 - (1 - p) ** 2) : T.clock;
  const shake = rewinding ? Math.sin(t * Math.PI * 5) * 28 * (1 - p) : 0;

  let heroes: React.ReactNode = null;
  let doorOpen = 0;
  if (shot === "slam") {
    doorOpen = interpolate(t, [0, 0.25], [1, 0], cl);
    heroes = <Hero who="katya" x={330} mood={said(1) ? "sad" : "angry"} pose={said(1) ? "stand" : "shrug"} talking={talk("katya")} />;
  } else if (shot === "standoff") {
    heroes = (
      <>
        <Hero who="katya" x={270} mood="angry" pose={said(1) ? "shrug" : "stand"} talking={talk("katya")} />
        <Hero who="dima" x={800} mood="angry" pose={said(0) && !said(1) ? "point" : "stand"} talking={talk("dima")} />
      </>
    );
  } else if (shot === "dishes") {
    heroes = (
      <>
        <Hero who="katya" x={330} mood="angry" pose={said(1) ? "stand" : "point"} talking={talk("katya")} />
        <Hero who="dima" x={800} mood={said(1) ? "angry" : "calm"} pose={said(1) ? "shrug" : "stand"} talking={talk("dima")} />
      </>
    );
  } else if (shot === "door" || shot === "freeze" || shot === "retake") {
    const enter = shot === "freeze" ? 1 : interpolate(t, shot === "door" ? [0.6, 1.8] : [0.2, 1.4], [0, 1], cl);
    const x = 1230 - 430 * enter;
    doorOpen = shot === "freeze" ? 0 : interpolate(t, [0, 0.3, 1.8, 2.3], [0, 1, 1, 0], cl);
    const ugu = shot === "freeze" || (shot === "door" && said(1));
    const takes = shot === "retake" && lines[1] && t >= lines[1].e;
    const put = shot === "retake" && said(0);
    heroes = (
      <>
        <Hero who="katya" x={270} mood={ugu ? "sad" : shot === "retake" && !takes && put ? "calm" : "happy"} pose="stand" talking={talk("katya")} />
        <Hero who="dima" x={x} mood={takes ? "happy" : put ? "thinking" : "calm"} pose={enter < 0.98 ? "walk" : takes ? "hold" : "stand"} talking={talk("dima")} holding={takes ? "coffee" : put ? undefined : "smartphone"} />
      </>
    );
  } else {
    doorOpen = 1;
    heroes = (
      <>
        <Hero who="katya" x={300} mood="happy" talking={false} />
        <Hero who="dima" x={780} mood="happy" talking={false} />
      </>
    );
  }

  const takes = shot === "retake" && lines[1] && t >= lines[1].e;
  const dim = shot === "freeze" ? interpolate(t, [0, 0.6], [0, 0.62], cl) : 0;
  const pop = (s: number) => interpolate(t, [s, s + 0.25], [0, 1], cl);
  const label = shot === "retake" ? "дубль два" : shot === "freeze" ? "стоп" : null;

  return (
    <AbsoluteFill style={{ overflow: "hidden", fontFamily: "Onest" }}>
      <AbsoluteFill style={{ transform: `translateX(${shake}px) scale(1.03)` }}>
        <Room dusk={T.dusk} doorOpen={doorOpen} dishes={shot === "dishes"} />
        {heroes}
        <Table dusk={T.dusk} wide={shot === "final"} cup={!takes} steam={T.dusk === 0 || shot === "final"} phone={shot === "retake" && !!said(0)} t={t} />
      </AbsoluteFill>

      {dim > 0 ? (
        <>
          <AbsoluteFill style={{ background: `radial-gradient(420px 420px at 640px 1160px, rgba(10,12,28,0) 50%, rgba(10,12,28,${dim}) 100%)` }} />
          <svg width={1080} height={1920} style={{ position: "absolute" }} fill="none" stroke="#FFC857" strokeWidth={9}>
            <circle cx={540} cy={1200} r={105} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pop(0.4)} />
          </svg>
          <div style={{ position: "absolute", left: 640, top: 840, fontSize: 88, fontWeight: 700, color: "#FFC857", opacity: pop(1.2), textShadow: "0 4px 20px #000" }}>«Угу»</div>
        </>
      ) : null}

      {rewinding
        ? [0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ position: "absolute", left: 0, right: 0, top: ((i * 340 - t * 900) % 2040 + 2040) % 2040 - 60, height: 14, background: "rgba(255,255,255,0.35)", opacity: 1 - p }} />
          ))
        : null}

      {/* часы */}
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 22 }}>
        <div style={{ background: "#141827", color: "#FFFFFF", borderRadius: 999, padding: "14px 44px", fontSize: 66, fontWeight: 700, fontVariantNumeric: "tabular-nums", border: "4px solid #FFC857" }}>
          {rewinding ? "◀◀ " : ""}
          {hhmm(clock)}
        </div>
        {label ? <div style={{ background: "#FFC857", color: "#141827", borderRadius: 999, padding: "14px 34px", fontSize: 48, fontWeight: 700 }}>{label}</div> : null}
      </div>

      {bubble && shot !== "freeze" ? (
        <div style={{ position: "absolute", left: bubble.speaker === "katya" ? 70 : 230, width: 780, bottom: 1920 - 640, display: "flex", justifyContent: bubble.speaker === "katya" ? "flex-start" : "flex-end", opacity: pop(bubble.s), transform: `translateY(${(1 - pop(bubble.s)) * 24}px)` }}>
          <div style={{ position: "relative", background: "#FFFFFF", color: "#1F2430", border: "5px solid #1F2430", borderRadius: 48, padding: "28px 40px", fontSize: 54, fontWeight: 700, lineHeight: 1.22 }}>
            {bubble.text}
            <div style={{ position: "absolute", bottom: -24, [bubble.speaker === "katya" ? "left" : "right"]: 120, width: 40, height: 40, background: "#FFFFFF", borderRight: "5px solid #1F2430", borderBottom: "5px solid #1F2430", transform: "rotate(45deg)" }} />
          </div>
        </div>
      ) : null}

      {narr ? (
        <div style={{ position: "absolute", top: 340, left: 80, right: 80, background: "rgba(20,24,39,0.94)", borderRadius: 40, padding: "30px 40px", color: "#FFFFFF", fontSize: 54, fontWeight: 600, lineHeight: 1.3, textAlign: "center", opacity: pop(narr.s), borderBottom: "8px solid #FFC857" }}>
          {narr.text}
        </div>
      ) : null}

      {shot === "final" ? <AbsoluteFill style={{ background: "#141827", opacity: interpolate(frame, [durationInFrames - 8, durationInFrames], [0, 0.25], cl) }} /> : null}
    </AbsoluteFill>
  );
};
