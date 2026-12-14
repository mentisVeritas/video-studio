// Общая композиция кадров chat и stop: телефон крупно в руке, тёплая кухня за ним, чат Shoshilma на экране.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Vignette } from "../Cinema";
import { ChatData, ChatScreen, MIC_PT, MIC_TAP_T } from "./chatUI";
import { ForegroundBlur, handheld, HeldPhone, Kitchen, kf, thumbAt } from "./common";

const A = { x: 1000, y: 545, h: 1040 };

/** Камера 25–42 c: медленный наезд, к концу — ближе к низу экрана (статус перевода). */
export const chatCam = (t: number) => {
  const T = [25, 33, 40.6, 42];
  return {
    qx: kf(t, T, [1005, 990, 985, 975]),
    qy: kf(t, T, [548, 540, 515, 470]),
    s: kf(t, T, [1.0, 1.04, 1.075, 1.11]),
    r: kf(t, T, [-2.6, -1.6, -1.2, -0.9]),
  };
};

const THUMB = [
  { t: 24, x: 404, y: 660 },
  { t: 28.1, x: 404, y: 664 },
  { t: MIC_TAP_T, x: MIC_PT.x + 8, y: MIC_PT.y, tap: true },
  { t: 28.95, x: 404, y: 668 },
  { t: 50, x: 404, y: 668 },
];

export const ChatStage: React.FC<{ t: number; data: ChatData; bgBlur: number; light?: number }> = ({ t, data, bgBlur, light = 1 }) => {
  const c = chatCam(t);
  const hh = handheld("ch", t, 1);
  const qx = c.qx + hh.x;
  const qy = c.qy + hh.y;
  return (
    <AbsoluteFill style={{ background: "#2A1A0E" }}>
      <Kitchen blur={bgBlur} dx={(qx - 1000) * 0.3 - 60} dy={(qy - 545) * 0.25} scale={1.02 + (c.s - 1) * 0.35} mood={light} bokeh={0.55} />
      <AbsoluteFill style={{ transform: `translate(${qx - c.s * A.x}px, ${qy - c.s * A.y}px) scale(${c.s})`, transformOrigin: "0 0" }}>
        <HeldPhone cx={A.x} cy={A.y} height={A.h} rot={c.r + hh.r} thumb={thumbAt(t, THUMB)}>
          <ChatScreen t={t} data={data} />
        </HeldPhone>
      </AbsoluteFill>
      <ForegroundBlur dx={-(qx - 1000) * 0.8 - (c.s - 1) * 900} dy={-(qy - 545) * 0.6 + (c.s - 1) * 600} opacity={0.85} />
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};
