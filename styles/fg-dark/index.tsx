import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps, StyleDefinition } from "../../src/engine/style";
import type { ShotScene } from "../../src/engine/types";
import { EASE } from "../../src/components/Motion";
import { FgBridge } from "../../src/components/FgBridge";
import tutorial from "../tutorial";

const Bridge: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const f = useCurrentFrame();
  const { fps, props } = useVideoConfig();
  const br = (props as { strings?: { bridge?: { browser: string; app: string } } }).strings?.bridge;
  const t = f / fps;
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const p = interpolate(t, [0.05, 0.5], [0, 1], { ...cl, easing: EASE.out });
  const out = interpolate(f, [durationInFrames - 8, durationInFrames], [1, 0], cl);
  return (
    <AbsoluteFill style={{ background: "#07090D", fontFamily: "Onest", color: "#F2F5F8" }}>
      <div style={{ position: "absolute", left: -200, top: -380, width: 1300, height: 900, borderRadius: "50%", background: "radial-gradient(circle, #1FC79624, transparent 65%)" }} />
      <div style={{ position: "absolute", right: -300, bottom: -460, width: 1300, height: 900, borderRadius: "50%", background: "radial-gradient(circle, rgba(63,123,255,0.14), transparent 65%)" }} />
      <AbsoluteFill style={{ opacity: out, alignItems: "center", paddingTop: 190 }}>
        <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: "-0.02em", marginBottom: 60, opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>{(scene.data as { title: string }).title}</div>
        <div style={{ width: 1066, height: 430 }}><FgBridge t={t} line="#3A4452" fill="#12161D" text="#C9D1DC" accent="#1FC796" scale={1.3} labels={br ? [br.browser, br.app] : undefined} /></div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const style: StyleDefinition = { ...tutorial, id: "fg-dark", shots: { ...tutorial.shots, bridge: Bridge } };
export default style;
