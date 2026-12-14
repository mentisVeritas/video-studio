// Кадр «outro» (41.0–44.5 c, кадры 984–1067): чистая белая финальная карточка.
// Вход — наплыв (transition "fade" в сценарии, 41.0–41.42). Абсолютные секунды:
// 41.3 — круглый бирюзовый логотип-щит (как аватар Shoshilma в реальном UI) с перелётом, контур щита 41.35–41.8,
//        галочка 41.7–41.95; вордмарк data.brand выезжает из-за знака 41.45–42.0;
// 41.9 — слоган data.tagline по словам; 42.5 — мелкая строка data.note. Держится до конца, медленный наезд.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE, Float, MaskWords, tween } from "../../../../src/components/Motion";
import { atFrame, SH, ShieldLogo } from "../cine/common";

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = atFrame(start, fps);
  const brand = String(scene.data?.brand ?? "Shoshilma");
  const tagline = String(scene.data?.tagline ?? "");
  const note = String(scene.data?.note ?? "");

  const LOGO = at(41.3);
  const TAG = at(41.9);
  const NOTE = at(42.5);

  const logoIn = tween(frame, LOGO, 13, EASE.back);
  const draw = tween(frame, LOGO + 1, 11, EASE.out);
  const check = tween(frame, at(41.7), 6, EASE.out);
  const wordIn = tween(frame, at(41.45), 13, EASE.out);
  const glow = tween(frame, LOGO, 24, EASE.out);
  const noteP = tween(frame, NOTE, 12, EASE.out);
  const lineP = tween(frame, NOTE + 2, 16, EASE.out);
  const cam = EASE.inOut(Math.min(1, frame / durationInFrames));
  // слова «Мы проверим.» — цвет Shoshilma (--sh-2)
  const words = tagline.split(/\s+/).filter(Boolean);
  const accentFrom = Math.max(0, words.findIndex((w) => /^Мы$/i.test(w)));

  return (
    <AbsoluteFill style={{ background: "#FFFFFF", overflow: "hidden" }}>
      {/* мягкое бирюзовое свечение под логотипом (появляется плавно, малая площадь) */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 42% 38% at 50% 40%, rgba(15,164,122,0.09) 0%, rgba(15,164,122,0) 70%)", opacity: glow }} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.025 * cam})`, alignItems: "center", justifyContent: "center", flexDirection: "column", paddingBottom: 30 }}>
        <Float seed="pitch-outro" amp={4} speed={0.12}>
          <div style={{ display: "flex", alignItems: "center", gap: 46 }}>
            <div style={{ transform: `scale(${Math.max(0, logoIn)})`, opacity: Math.min(1, logoIn * 2) }}>
              <ShieldLogo size={190} draw={draw} check={check} />
            </div>
            <div style={{ overflow: "hidden", padding: "0 6px 14px 0", marginBottom: -14 }}>
              <div style={{ transform: `translateX(${(1 - wordIn) * -70}px)`, opacity: wordIn, clipPath: `inset(-10% ${(1 - wordIn) * 100}% -10% 0)` }}>
                <span style={{ fontFamily: "Onest", fontWeight: 700, fontSize: 160, lineHeight: 1, letterSpacing: "-0.025em", color: SH.ink }}>{brand}</span>
              </div>
            </div>
          </div>
        </Float>
        <div style={{ height: 66 }} />
        <MaskWords
          text={tagline}
          delay={TAG}
          stagger={3}
          dur={14}
          style={{ fontFamily: "Onest", fontWeight: 600, fontSize: 76, lineHeight: 1.1, color: SH.ink, letterSpacing: "-0.01em" }}
          wordStyle={(i) => (accentFrom > 0 && i >= accentFrom ? { color: SH.teal2 } : undefined)}
        />
        <div style={{ height: 46 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 24, opacity: noteP, transform: `translateY(${(1 - noteP) * 16}px)` }}>
          <div style={{ width: 70, height: 3, borderRadius: 2, background: SH.teal, opacity: 0.8, transform: `scaleX(${lineP})`, transformOrigin: "right center" }} />
          <div style={{ fontFamily: "Onest", fontWeight: 500, fontSize: 46, color: "#55607A" }}>{note}</div>
          <div style={{ width: 70, height: 3, borderRadius: 2, background: SH.teal, opacity: 0.8, transform: `scaleX(${lineP})`, transformOrigin: "left center" }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
export default Shot;
