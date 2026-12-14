// Сцена `lottie`: Lottie-анимация (JSON из public/lottie/ — свои, из скилла text-to-lottie или
// бесплатные с лицензией) как герой кадра + заголовок рядом (в 9:16 — снизу).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Lottie, type LottieAnimationData } from "@remotion/lottie";
import type { Theme } from "../engine/style";
import type { Layout } from "../engine/layout";
import type { LottieScene as LottieSceneT } from "../engine/types";
import { Caption } from "./Caption";
import { EASE, tween } from "./Motion";

interface P {
  scene: LottieSceneT;
  theme: Theme;
  layout: Layout;
}

export const LottieScene: React.FC<P> = ({ scene, theme, layout }) => {
  const frame = useCurrentFrame();
  const [data, setData] = useState<LottieAnimationData | null>(null);
  const [handle] = useState(() => delayRender(`lottie ${scene.src}`));
  useEffect(() => {
    fetch(staticFile(scene.src))
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        continueRender(handle);
      })
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
  }, [handle, scene.src]);

  const hasText = !!(scene.title || scene.sub);
  const v = layout.vertical || !hasText;
  const size = v ? Math.min(layout.content.width, layout.content.height * (hasText ? 0.55 : 0.85)) : layout.content.height * 0.9;
  const p = tween(frame, 0, 14, EASE.out);
  const ac = scene.accent ?? theme.accent;
  const anim = data ? (
    <div style={{ width: size, height: size, opacity: p, transform: `scale(${0.92 + 0.08 * p})` }}>
      <Lottie animationData={data} loop={scene.loop !== false} playbackRate={scene.speed ?? 1} style={{ width: "100%", height: "100%" }} />
    </div>
  ) : null;
  const text = hasText ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 * layout.u, alignItems: v ? "center" : "flex-start", maxWidth: v ? layout.content.width : layout.content.width * 0.48 }}>
      {scene.title ? (
        <Caption text={scene.title} size={layout.text.title} color={theme.fg} font={theme.fontDisplay} weight={theme.weightDisplay} animation="mask" stagger={3} delay={8} align={v ? "center" : "left"} maxWidth={v ? layout.content.width : layout.content.width * 0.48} highlight={scene.highlight} accent={ac} />
      ) : null}
      {scene.sub ? <div style={{ fontFamily: theme.fontBody, fontSize: layout.text.body * 0.8, color: theme.muted, textAlign: v ? "center" : "left", opacity: tween(frame, 16, 14, EASE.out) }}>{scene.sub}</div> : null}
    </div>
  ) : null;
  return (
    <AbsoluteFill style={{ padding: `${layout.safe.top}px ${layout.safe.right}px ${layout.safe.bottom}px ${layout.safe.left}px`, display: "flex", flexDirection: v ? "column" : scene.side === "right" ? "row-reverse" : "row", alignItems: "center", justifyContent: "center", gap: 60 * layout.u }}>
      {anim}
      {text}
    </AbsoluteFill>
  );
};
