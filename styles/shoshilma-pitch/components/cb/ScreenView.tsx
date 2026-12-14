// Экран ЦБ крупно: дашборд 1440×810 под экранной камерой (наезды на части интерфейса), резкий при любом зуме.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Vignette } from "../../../shoshilma/components/Cinema";
import { Dashboard, type DashText } from "./Dashboard";
import { VW, cursorAt, screenCamAt } from "./timeline";

export const ScreenView: React.FC<{ t: number; text: DashText }> = ({ t, text }) => {
  const cam = screenCamAt(t);
  const S = (1920 / VW) * cam.z;
  return (
    <AbsoluteFill style={{ background: "#070b16", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${(960 - cam.cx * S).toFixed(2)}px, ${(540 - cam.cy * S).toFixed(2)}px) scale(${S.toFixed(4)})` }}>
        <Dashboard t={t} text={text} cursor={cursorAt(t)} />
      </div>
      {/* лёгкий отсвет стекла и виньетка — экран снят камерой, но интерфейс читается */}
      <AbsoluteFill style={{ background: "linear-gradient(115deg, rgba(160,200,255,0.05) 0%, rgba(160,200,255,0) 40%)", pointerEvents: "none" }} />
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};
