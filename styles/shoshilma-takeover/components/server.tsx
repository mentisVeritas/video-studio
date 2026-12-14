// Панель сервера банка (кадр chain, правая половина split screen): цепочка захвата из 4 шагов загорается по одному,
// красная метка «Захват аккаунта», затем все сессии гаснут («оборвана»). Размер 960×1080 px кадра.
import React from "react";
import { interpolate } from "remotion";
import { Icon } from "../../../src/components";
import { cl, seg } from "./kit";
import { ShieldBadge } from "./screens";

const F = 'Inter, -apple-system, "Segoe UI", Roboto, sans-serif';
const V = { bg: "#0A1122", panel: "#111A30", line: "rgba(150,175,230,0.14)", ink: "#E8EEFA", muted: "#8A97B4", amber: "#FFB020", red: "#FF4D5E", green: "#2FD39A" };
const ICONS = ["smartphone", "key-round", "phone-off", "send"];

export const ServerPanel: React.FC<{
  t: number;
  title: string;
  steps: string[];
  stepAt: number[];
  label: string;
  labelAt: number;
  sessionsTitle: string;
  sessions: string[];
  cut: string;
  cutAt: number;
}> = ({ t, title, steps, stepAt, label, labelAt, sessionsTitle, sessions, cut, cutAt }) => {
  const lp = seg(t, labelAt, 0.45);
  const red = seg(t, labelAt, 0.6);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 960, height: 1080, background: `radial-gradient(800px 600px at 20% 0%, #15244f 0%, transparent 60%), ${V.bg}`, color: V.ink, fontFamily: F, overflow: "hidden" }}>
      {/* шапка */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "44px 60px 0" }}>
        <ShieldBadge size={52} />
        <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: -0.5 }}>{title}</div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, fontSize: 24, color: V.muted, fontVariantNumeric: "tabular-nums" }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", background: V.green, boxShadow: `0 0 12px ${V.green}` }} />
          14:3{Math.min(9, 3 + Math.floor(t / 4))}
        </div>
      </div>
      {/* цепочка */}
      <div style={{ position: "absolute", left: 60, top: 150, width: 840 }}>
        {steps.map((s, i) => {
          const p = seg(t, stepAt[i], 0.35);
          const col = red > 0 ? V.red : V.amber;
          const on = p > 0;
          const lineP = i < steps.length - 1 ? seg(t, stepAt[i] + 0.12, Math.max(0.2, stepAt[i + 1] - stepAt[i] - 0.12), (x) => x) : 0;
          return (
            <div key={i} style={{ position: "relative", height: 112 }}>
              {i < steps.length - 1 ? (
                <>
                  <div style={{ position: "absolute", left: 37, top: 74, width: 4, height: 38, background: V.line, borderRadius: 2 }} />
                  <div style={{ position: "absolute", left: 37, top: 74, width: 4, height: 38 * lineP, background: col, borderRadius: 2, boxShadow: `0 0 10px ${col}` }} />
                </>
              ) : null}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  height: 78,
                  padding: "0 22px 0 0",
                  borderRadius: 20,
                  background: on ? `rgba(${red > 0 ? "255,77,94" : "255,176,32"},${0.1 * p})` : "transparent",
                  border: `2px solid ${on ? `rgba(${red > 0 ? "255,77,94" : "255,176,32"},${0.75 * p})` : V.line}`,
                  boxShadow: on ? `0 0 ${30 * p}px rgba(${red > 0 ? "255,77,94" : "255,176,32"},${0.25 * p})` : undefined,
                }}
              >
                <div style={{ width: 78, height: 74, display: "grid", placeItems: "center" }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: on ? col : "rgba(150,175,230,0.12)", display: "grid", placeItems: "center", transform: `scale(${0.85 + 0.15 * p})` }}>
                    <Icon name={ICONS[i]} size={28} color={on ? "#160A00" : V.muted} strokeWidth={2.4} />
                  </div>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: V.muted, width: 34, fontVariantNumeric: "tabular-nums" }}>{i + 1}</div>
                <div style={{ fontSize: 33, fontWeight: 700, color: on ? V.ink : V.muted, opacity: 0.55 + 0.45 * p }}>{s}</div>
                {on ? (
                  <div style={{ marginLeft: "auto", opacity: p }}>
                    <Icon name="triangle-exclamation-point" size={30} color={col} strokeWidth={2.4} />
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      {/* метка захвата */}
      <div style={{ position: "absolute", left: 60, top: 612, width: 840, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 16,
            padding: "18px 34px",
            borderRadius: 999,
            background: V.red,
            color: "#fff",
            fontSize: 40,
            fontWeight: 800,
            letterSpacing: -0.3,
            opacity: lp,
            transform: `scale(${0.8 + 0.2 * interpolate(lp, [0, 0.7, 1], [0, 1.06, 1], cl)})`,
            boxShadow: `0 0 ${50 * lp}px rgba(255,77,94,0.5)`,
          }}
        >
          <Icon name="shield-exclamation-point" size={44} color="#fff" strokeWidth={2.4} />
          {label}
        </div>
      </div>
      {/* сессии */}
      <div style={{ position: "absolute", left: 60, top: 740, width: 840 }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: V.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 12 }}>{sessionsTitle}</div>
        <div style={{ borderRadius: 20, background: V.panel, border: `1px solid ${V.line}`, overflow: "hidden" }}>
          {sessions.map((s, i) => {
            const c = seg(t, cutAt + i * 0.22, 0.35);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, padding: "0 26px", height: 82, borderTop: i ? `1px solid ${V.line}` : undefined }}>
                <div style={{ width: 16, height: 16, borderRadius: "50%", background: c > 0.5 ? "#5A6478" : V.green, boxShadow: c > 0.5 ? undefined : `0 0 10px ${V.green}` }} />
                <Icon name={s.startsWith("iPhone") ? "smartphone" : "monitor"} size={30} color={c > 0.5 ? "#5A6478" : V.ink} strokeWidth={2.2} />
                <div style={{ fontSize: 30, fontWeight: 600, color: c > 0.5 ? "#6B7590" : V.ink, position: "relative" }}>
                  {s}
                  <div style={{ position: "absolute", left: 0, top: "52%", height: 3, width: `${c * 100}%`, background: "#6B7590" }} />
                </div>
                <div style={{ marginLeft: "auto", fontSize: 26, fontWeight: 700, color: "#9AA4BC", padding: "6px 16px", borderRadius: 12, background: "rgba(150,165,200,0.14)", opacity: c }}>{cut}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
