// Кадр 6 «end» (39–45 c, локально 0–6): белая финальная карточка. Вход наплывом.
// 0.3 бирюзовый щит с перелётом (контур 0.35–0.8, галочка 0.7–0.95); 0.9 слоган по словам; 1.6 мелкая строка.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE, Float, MaskWords, tween } from "../../../../src/components/Motion";
import { SH, ShieldLogo } from "../../../shoshilma-pitch/components/cine/common";
import { dataOf } from "../kit";

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = dataOf<{ tagline: string; note: string }>(scene);
  const at = (s: number) => s * fps;
  const logoIn = tween(frame, at(0.3), 13, EASE.back);
  const draw = tween(frame, at(0.35), 11, EASE.out);
  const check = tween(frame, at(0.7), 6, EASE.out);
  const glow = tween(frame, at(0.3), 24, EASE.out);
  const noteP = tween(frame, at(1.6), 12, EASE.out);
  const lineP = tween(frame, at(1.65), 16, EASE.out);
  const cam = EASE.inOut(Math.min(1, frame / durationInFrames));
  // «Shoshilma» — бирюзовым; после тире — чёрным
  const words = d.tagline.split(/\s+/).filter(Boolean);
  return (
    <AbsoluteFill style={{ background: "#FFFFFF", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 42% 38% at 50% 36%, rgba(15,164,122,0.09) 0%, rgba(15,164,122,0) 70%)", opacity: glow }} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.025 * cam})`, alignItems: "center", justifyContent: "center", flexDirection: "column", paddingBottom: 20 }}>
        <Float seed="tk-outro" amp={4} speed={0.12}>
          <div style={{ transform: `scale(${Math.max(0, logoIn)})`, opacity: Math.min(1, logoIn * 2) }}>
            <ShieldLogo size={200} draw={draw} check={check} />
          </div>
        </Float>
        <div style={{ height: 70 }} />
        <MaskWords
          text={d.tagline}
          delay={at(0.9)}
          stagger={3}
          dur={14}
          style={{ fontFamily: "Onest", fontWeight: 700, fontSize: words.join(" ").length > 36 ? 82 : 92, lineHeight: 1.1, color: SH.ink, letterSpacing: "-0.015em", textAlign: "center", maxWidth: 1700 }}
          wordStyle={(i) => (i === 0 ? { color: SH.teal2 } : undefined)}
        />
        <div style={{ height: 50 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 24, opacity: noteP, transform: `translateY(${(1 - noteP) * 16}px)` }}>
          <div style={{ width: 70, height: 3, borderRadius: 2, background: SH.teal, opacity: 0.8, transform: `scaleX(${lineP})`, transformOrigin: "right center" }} />
          <div style={{ fontFamily: "Onest", fontWeight: 500, fontSize: 48, color: "#55607A" }}>{d.note}</div>
          <div style={{ width: 70, height: 3, borderRadius: 2, background: SH.teal, opacity: 0.8, transform: `scaleX(${lineP})`, transformOrigin: "left center" }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
export default Shot;
