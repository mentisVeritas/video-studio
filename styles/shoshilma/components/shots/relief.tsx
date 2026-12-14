// Кадр «relief» (42–48 c).
// 42.0–45.0 — кухня: Дилором опускает телефон от уха (42.25), сбрасывает звонок в 42.6, выдыхает с облегчением (42.9–44.3), свет теплеет.
// 45.0 — склейка на мошенника: на мониторе «Перевод отклонён» в 45.2, досада с 45.4, снимает гарнитуру в 46.2.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Grade, LightLeak, Vignette } from "../Cinema";
import { DiloromFigure } from "../Characters";
import { Kitchen } from "./call";
import { ScammerRoom } from "./scammer";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Скрипт мошенника (тот же, что в кадре scammer) — берём из сценария. */
const useScript = (): string[] => {
  const { props } = useVideoConfig();
  const sc = props as unknown as { scenes?: { shot?: string; data?: Record<string, unknown> }[] };
  const s = (sc?.scenes ?? []).find((x) => x.shot === "scammer");
  return (s?.data?.script as string[] | undefined) ?? [];
};

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps; // от начала кадра (42.0)
  const at = (abs: number) => (abs - 42) * fps; // абсолютная секунда → кадр сцены
  const script = useScript();
  const declinedText = String(scene.data?.declined ?? "");

  if (frame < Math.round(at(45))) {
    // ── Дилором: отбой и выдох ──
    const raise = interpolate(frame, [at(42.25), at(42.6)], [1, 0.12], { ...cl, easing: EASE.inOut });
    const lookDown = interpolate(frame, [at(42.35), at(42.6), at(43.0), at(43.6)], [0, 0.55, 0.55, 0.15], { ...cl, easing: EASE.inOut });
    const glow = interpolate(frame, [at(42.4), at(42.6), at(42.62), at(42.9)], [0, 0.45, 0.45, 0], cl);
    const exhale = interpolate(frame, [at(42.9), at(44.3)], [0, 1], { ...cl, easing: EASE.inOut });
    const worry = interpolate(frame, [0, at(42.6), at(43.4)], [0.75, 0.6, 0], cl);
    const smile = interpolate(frame, [at(43.4), at(44.4)], [0, 0.65], { ...cl, easing: EASE.out });
    const closed = interpolate(frame, [at(43.3), at(43.8), at(44.5), at(44.9)], [0, 0.85, 0.85, 0.35], cl);
    const warm = interpolate(frame, [at(43.0), at(44.6)], [0, 1], { ...cl, easing: EASE.inOut });
    const push = interpolate(frame, [0, at(45)], [1.03, 1.065], cl);
    return (
      <AbsoluteFill style={{ background: "#2A1A0F", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${1 + (push - 1) * 0.5})` }}>
          <Kitchen blur={13} camX={-30} warmth={1 + warm * 0.3} />
        </AbsoluteFill>
        <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "45% 40%" }}>
          <div style={{ position: "absolute", left: 360, top: 40 }}>
            <DiloromFigure height={1180} phone raise={raise} lookDown={lookDown} screenGlow={glow} exhale={exhale} worry={worry} smile={smile} eyesClosed={closed} breath={exhale > 0.9 ? 4.6 : 3.4} rim={1 + warm * 0.25} seed={3} />
          </div>
        </AbsoluteFill>
        {/* мягчающий тёплый свет (медленно, без вспышки) */}
        <LightLeak x={0.25} y={0.25} size={1.2} opacity={0.12 + warm * 0.12} color="#FFD9A8" />
        <Grade world="warm" strength={1 - warm * 0.25} />
        <Vignette strength={0.55 - warm * 0.12} />
      </AbsoluteFill>
    );
  }

  // ── мошенник: перевод отклонён ──
  const dp = interpolate(frame, [at(45.2), at(45.2) + 6], [0, 1], { ...cl, easing: EASE.out });
  const frustration = interpolate(frame, [at(45.4), at(46.0)], [0, 1], { ...cl, easing: EASE.out });
  const hand = interpolate(frame, [at(45.85), at(46.2)], [0, 1], { ...cl, easing: EASE.out });
  const headset = interpolate(frame, [at(46.2), at(46.75)], [1, 0], { ...cl, easing: EASE.in });
  const red = interpolate(frame, [at(45.2), at(45.7)], [0, 0.45], cl);
  const push = interpolate(frame, [at(45), at(48.4)], [1.0, 1.05], cl);
  return (
    <AbsoluteFill style={{ background: "#020607" }}>
      <ScammerRoom
        script={script}
        active={script.length - 1}
        t={t + 35}
        push={push}
        declined={{ text: declinedText, p: dp }}
        pose={{ frustration, hand, headset, redGlow: red, lookDown: 0.05, smile: interpolate(frame, [at(45), at(45.3)], [0.3, 0], cl), seed: 5 }}
      />
      <Grade world="cold" strength={0.7} />
      <Vignette strength={0.65} />
    </AbsoluteFill>
  );
};
export default Shot;
