// «Из браузера в приложение»: два окна и знак, который перелетает из одного в другое
import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { EASE } from "./Motion";

export const FgBridge: React.FC<{ t: number; line: string; fill: string; text: string; accent: string; scale?: number; labels?: [string, string] }> = ({ t, line, fill, text, accent, scale = 1, labels = ["Браузер", "Приложение"] }) => {
  const s = (a: number, d: number, e = EASE.out) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
  const fly = s(0.55, 0.75, EASE.inOut);
  const win = (x: number, label: string, on: number, app: boolean) => (
    <div style={{ position: "absolute", left: x, top: 60, width: 300, opacity: s(app ? 0.15 : 0, 0.35), transform: `translateY(${(1 - s(app ? 0.15 : 0, 0.45)) * 30}px) scale(${app ? 1 + 0.04 * on : 1})` }}>
      <div style={{ height: 200, borderRadius: 22, background: fill, border: `4px solid ${app && on > 0.5 ? accent : line}`, position: "relative" }}>
        <div style={{ position: "absolute", left: 18, top: 16, display: "flex", gap: 8 }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 11, height: 11, borderRadius: 6, background: line }} />)}</div>
        {app ? null : <div style={{ position: "absolute", left: 76, right: 18, top: 12, height: 20, borderRadius: 10, background: line, opacity: 0.6 }} />}
        {app ? <div style={{ position: "absolute", left: 0, top: 42, bottom: 0, width: 62, borderRight: `3px solid ${line}` }} /> : null}
      </div>
      <div style={{ textAlign: "center", marginTop: 16, fontSize: 30, fontWeight: 700, color: text }}>{label}</div>
    </div>
  );
  return (
    <div style={{ position: "relative", width: 820, height: 330, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
      {win(0, labels[0], 0, false)}
      {win(520, labels[1], s(1.2, 0.3), true)}
      <div style={{ position: "absolute", left: interpolate(fly, [0, 1], [112, 648]), top: 132 - Math.sin(fly * Math.PI) * 96, width: 76, height: 76, borderRadius: 22, background: accent, display: "grid", placeItems: "center", transform: `scale(${s(0.25, 0.3, EASE.back)}) rotate(${Math.sin(fly * Math.PI) * 14}deg)` }}>
        <Img src={staticFile("brand/fundgate-mark.png")} style={{ height: 42, filter: "brightness(0)" }} />
      </div>
    </div>
  );
};
