// Короткие вставки кадра «stop» (по мотивам styles/shoshilma/components/shots/relief.tsx):
// ReliefInsert — тёплая кухня, Дилором опускает телефон от уха, сбрасывает звонок и выдыхает с облегчением;
// DeclinedInsert — тёмная холодная комната, на мониторе мошенника «Перевод отклонён», он стягивает гарнитуру.
// t — абсолютное время ролика, a — начало вставки (с).
import React from "react";
import { AbsoluteFill, interpolate, useVideoConfig } from "remotion";
import { EASE } from "../../../../src/components/Motion";
import { Grade, LightLeak, Vignette } from "../../../shoshilma/components/Cinema";
import { Kitchen } from "../../../shoshilma/components/shots/call";
import { ScammerRoom } from "../../../shoshilma/components/shots/scammer";
import { DiloromFigure } from "../cine/Dilorom";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const k = (t: number, ts: number[], vs: number[], ease: (x: number) => number = EASE.inOut) => interpolate(t, ts, vs, { ...cl, easing: ease });

export const ReliefInsert: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const raise = k(t, [a + 0.02, a + 0.3], [1, 0.12]);
  const lookDown = k(t, [a + 0.08, a + 0.3, a + 0.45, b], [0, 0.5, 0.5, 0.2]);
  // свет экрана на лице, когда она нажимает «сбросить» (мягко, 0.25 c)
  const glow = k(t, [a + 0.22, a + 0.32, a + 0.38, a + 0.55], [0, 0.4, 0.4, 0]);
  const exhale = k(t, [a + 0.3, b + 0.15], [0, 1]);
  const worry = k(t, [a, a + 0.25, a + 0.6], [0.7, 0.55, 0]);
  const smile = k(t, [a + 0.45, b], [0, 0.55], EASE.out);
  const closed = k(t, [a + 0.42, a + 0.62], [0, 0.8]);
  const warm = k(t, [a + 0.2, b], [0, 1]);
  const push = k(t, [a, b], [1.04, 1.07], (x) => x);
  return (
    <AbsoluteFill style={{ background: "#2A1A0F", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + (push - 1) * 0.5})` }}>
        <Kitchen blur={13} camX={-30} warmth={1 + warm * 0.3} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "45% 40%" }}>
        <div style={{ position: "absolute", left: 360, top: 40 }}>
          <DiloromFigure height={1180} phone raise={raise} lookDown={lookDown} screenGlow={glow} exhale={exhale} worry={worry} smile={smile} eyesClosed={closed} breath={4.2} rim={1 + warm * 0.25} seed={3} />
        </div>
      </AbsoluteFill>
      <LightLeak x={0.25} y={0.25} size={1.2} opacity={0.12 + warm * 0.12} color="#FFD9A8" />
      <Grade world="warm" strength={1 - warm * 0.25} />
      <Vignette strength={0.55 - warm * 0.12} />
    </AbsoluteFill>
  );
};

/** Скрипт мошенника — из кадра call (data.script). */
const useScript = (): string[] => {
  const { props } = useVideoConfig();
  const sc = props as unknown as { scenes?: { shot?: string; data?: Record<string, unknown> }[] };
  const s = (sc?.scenes ?? []).find((x) => x.shot === "call");
  return (s?.data?.script as string[] | undefined) ?? [];
};

export const DeclinedInsert: React.FC<{ t: number; a: number; b: number; text: string }> = ({ t, a, b, text }) => {
  const script = useScript();
  const dp = k(t, [a + 0.05, a + 0.3], [0, 1], EASE.out);
  const frustration = k(t, [a + 0.18, a + 0.5], [0, 1], EASE.out);
  const hand = k(t, [a + 0.3, a + 0.5], [0, 1], EASE.out);
  const headset = k(t, [a + 0.5, b + 0.05], [1, 0], EASE.in);
  const red = k(t, [a + 0.05, a + 0.55], [0, 0.45]);
  const push = k(t, [a, b], [1.0, 1.04], (x) => x);
  return (
    <AbsoluteFill style={{ background: "#020607" }}>
      <ScammerRoom
        script={script}
        active={Math.max(0, script.length - 2)}
        t={t + 20}
        push={push}
        declined={{ text, p: dp }}
        pose={{ frustration, hand, headset, redGlow: red, lookDown: 0.05, smile: k(t, [a, a + 0.15], [0.3, 0]), seed: 5 }}
      />
      <Grade world="cold" strength={0.7} />
      <Vignette strength={0.65} />
    </AbsoluteFill>
  );
};
