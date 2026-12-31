import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../src/engine/style";
import { CAST, Organ, type Who } from "./Organs";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#161326";
const ORDER: Who[] = ["operator", "brain", "lungs", "jaw", "eyes"];

interface Data {
  who: Who;
  mood?: "calm" | "panic" | "sly" | "guilty" | "wow";
  /** счётчик зевков до сцены */
  count: number;
  /** зевок говорящего: секунды от начала сцены */
  yawnAt?: number;
  /** зевают все участники */
  allYawn?: boolean;
  card?: { kind: "ticket" | "evidence" | "stamp" | "alert" | "next"; title: string; text: string };
}

/** 0→1→0 за зевок длиной 1.5 c */
const yawnCurve = (t: number, at?: number) =>
  at === undefined ? 0 : interpolate(t, [at, at + 0.5, at + 1.15, at + 1.6], [0, 1, 1, 0], clamp);

export const Desk: React.FC<SceneProps<any>> = ({ scene, layout, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const d = scene.data as Data;
  const u = layout.u;
  const me = CAST[d.who];
  const line = scene.lines?.[0];
  const from = line?.start !== undefined ? line.start - start / fps : (line?.at ?? 0.2);
  const to = line?.end !== undefined ? line.end - start / fps : from + 2;
  const talking = t >= from && t <= to;
  const talk = talking ? Math.abs(Math.sin(t * 17) * 0.7 + Math.sin(t * 7.3) * 0.3) : 0;
  const yawn = yawnCurve(t, d.yawnAt);
  const blink = (frame + 20) % 95 < 4;
  const pop = (delay: number) => spring({ frame: frame - delay, fps, config: { damping: 13, mass: 0.7 } });
  const count = d.count + (d.yawnAt !== undefined && t > d.yawnAt + 0.4 ? (d.allYawn ? 5 : 1) : 0);
  const bump = d.yawnAt !== undefined ? interpolate(t, [d.yawnAt + 0.4, d.yawnAt + 0.55, d.yawnAt + 0.9], [1, 1.18, 1], clamp) : 1;
  const words: string[] = (line?.text ?? "").split(" ");
  const shown = interpolate(t, [from, from + (to - from) * 0.85], [1, words.length], clamp);
  const card = d.card;

  return (
    <AbsoluteFill style={{ background: "#171A33", fontFamily: "Onest", color: "#fff" }}>
      {/* шапка */}
      <div style={{ position: "absolute", left: 60 * u, right: 60 * u, top: 130 * u, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 46 * u, fontWeight: 700, lineHeight: 1.15 }}>
          Техподдержка тела
          <div style={{ fontSize: 44 * u, fontWeight: 500, color: "#A9B0D6" }}>Заявка №1</div>
        </div>
        <div style={{ background: "#fff", color: INK, borderRadius: 28 * u, padding: `${10 * u}px ${26 * u}px`, textAlign: "center", transform: `scale(${bump})` }}>
          <div style={{ fontSize: 44 * u, fontWeight: 600 }}>Зевков</div>
          <div style={{ fontSize: 76 * u, fontWeight: 700, lineHeight: 1 }}>{count}</div>
        </div>
      </div>

      {/* окно звонка */}
      <div style={{ position: "absolute", left: 60 * u, right: 60 * u, top: 320 * u, height: 800 * u, borderRadius: 48 * u, background: me.room, border: `${8 * u}px solid ${me.color}`, overflow: "hidden" }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ position: "absolute", left: (i * 190 - 60) * u, top: (i % 2 ? 90 : 250) * u + Math.sin(t * 1.3 + i) * 10 * u, width: 120 * u, height: 120 * u, borderRadius: "50%", background: me.color, opacity: 0.1 }} />
        ))}
        <div style={{ position: "absolute", left: (card ? 230 : 190) * u, top: (card ? 215 : 100) * u, width: (card ? 500 : 580) * u, height: (card ? 500 : 580) * u, transform: `scale(${0.85 + 0.15 * pop(0)}) translateY(${Math.sin(t * 2.4) * 8 * u}px) rotate(${talking ? Math.sin(t * 5) * 1.6 : 0}deg)` }}>
          <Organ who={d.who} talk={talk} yawn={yawn} blink={blink} mood={d.mood} />
        </div>
        <div style={{ position: "absolute", left: 28 * u, bottom: 24 * u, background: "rgba(10,10,24,0.75)", borderRadius: 20 * u, padding: `${8 * u}px ${22 * u}px`, fontSize: 44 * u, fontWeight: 700 }}>
          {me.name} <span style={{ fontWeight: 500, color: me.color }}>· {me.role}</span>
        </div>
        {card && (
          <div style={{ position: "absolute", left: 40 * u, right: 40 * u, top: 36 * u, background: card.kind === "alert" ? "#FFE156" : "#FFF8EC", color: INK, borderRadius: 28 * u, border: `${6 * u}px solid ${INK}`, padding: `${18 * u}px ${30 * u}px`, transform: `translateY(${(1 - pop(8)) * -420 * u}px) rotate(${card.kind === "stamp" ? -3 : -1}deg)` }}>
            <div style={{ fontSize: 44 * u, fontWeight: 600, color: "#B23A48" }}>{card.title}</div>
            <div style={{ fontSize: 56 * u, fontWeight: 700, lineHeight: 1.15, whiteSpace: "pre-line" }}>{card.text}</div>
          </div>
        )}
        {card?.kind === "stamp" && (
          <div style={{ position: "absolute", right: 30 * u, top: 250 * u, fontSize: 60 * u, fontWeight: 700, color: "#FF4D6D", border: `${8 * u}px solid #FF4D6D`, borderRadius: 18 * u, padding: `${4 * u}px ${20 * u}px`, background: "#fff", transform: `rotate(12deg) scale(${interpolate(pop(40), [0, 1], [2, 1])})`, opacity: Math.min(1, pop(40)) }}>
            ВЕРСИЯ
          </div>
        )}
      </div>

      {/* реплика */}
      <div style={{ position: "absolute", left: 60 * u, right: 60 * u, top: 1150 * u, height: 330 * u, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: "100%", background: "#fff", color: INK, borderRadius: 40 * u, padding: `${24 * u}px ${36 * u}px`, fontSize: 58 * u, fontWeight: 700, lineHeight: 1.18, textAlign: "center", opacity: interpolate(t, [from - 0.15, from], [0, 1], clamp) }}>
          {words.map((w, i) => (
            <span key={i} style={{ opacity: i < shown ? 1 : 0.18 }}>{w} </span>
          ))}
        </div>
      </div>

      {/* участники */}
      <div style={{ position: "absolute", left: 60 * u, right: 60 * u, top: 1520 * u, display: "flex", justifyContent: "space-between" }}>
        {ORDER.map((w, i) => {
          const on = w === d.who;
          const y = d.allYawn ? yawnCurve(t, (d.yawnAt ?? 0) + 0.15 * i) : on ? yawn : 0;
          return (
            <div key={w} style={{ width: 176 * u, height: 176 * u, borderRadius: 32 * u, background: CAST[w].room, border: `${6 * u}px solid ${on ? CAST[w].color : "#2E3360"}`, padding: 14 * u, transform: `translateY(${on ? -18 * u : 0}px)` }}>
              <Organ who={w} yawn={y} talk={on ? talk : 0} blink={(frame + i * 23) % 110 < 4} mood={on ? d.mood : "calm"} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
