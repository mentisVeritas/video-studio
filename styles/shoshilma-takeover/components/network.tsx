// Экран аналитика ЦБ (кадр cb): тёмный navy-дашборд, светящийся граф входов.
// Фиолетовый узел-телефон «iPhone 14» → пунктиром к 7 аккаунтам в 4 банках → красные линии к 2 картам-дропам,
// баннер «1 устройство → 7 аккаунтов в 4 банках», затем сигнал всем банкам. Виртуальный экран 1440×810.
import React from "react";
import { interpolate } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../src/engine/anim";
import { Icon } from "../../../src/components";
import { cl, seg } from "./kit";
import { ShieldBadge } from "./screens";

export const VW = 1440;
export const VH = 810;
const F = 'Inter, -apple-system, "Segoe UI", Roboto, sans-serif';
const V = { bg: "#070d1f", line: "rgba(140,170,255,0.14)", ink: "#e8eefa", muted: "#8a97b4", cyan: "#3fd0ff", vio: "#a78bfa", red: "#ff4d5e", green: "#2fd39a" };

export interface NetText {
  title: string;
  sub: string;
  device: string;
  banner: string;
  banks: string[];
  account: string;
  mule: string;
  signal: string;
}

/** Тайминг графа (секунды сцены). */
export const NT = { device: 1.7, edge0: 2.05, edgeStep: 0.28, mule0: 4.25, muleStep: 0.3, banner: 4.9, signal: 5.9 };

// граф в координатах экрана
const DEV = { x: 820, y: 420 };
const CLUSTERS = [
  { x: 560, y: 250, accts: [[-60, -10], [55, 30]] },
  { x: 1080, y: 240, accts: [[-55, 20], [60, -15]] },
  { x: 560, y: 610, accts: [[-50, 15], [65, -20]] },
  { x: 1070, y: 620, accts: [[0, 0]] },
];
const LAST4 = ["2048", "6612", "3307", "9145", "0573", "8820", "4416"];
const ACCTS = CLUSTERS.flatMap((c, ci) => c.accts.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy, ci })));
// дропы и откуда в них уходят деньги
const MULES = [
  { x: 1330, y: 360, from: 3, last4: "4417" },
  { x: 1330, y: 520, from: 6, last4: "0912" },
];
const BG_DOTS = Array.from({ length: 150 }).map((_, i) => ({ x: 330 + rand(i * 7 + 1) * 1090, y: 80 + rand(i * 13 + 5) * 710, r: 1.5 + rand(i * 3) * 2.5, o: 0.15 + rand(i * 11) * 0.35 }));

const BankColors = ["#3f7bff", "#3fd0ff", "#2fd39a", "#f2c14e"];

export const Dashboard: React.FC<{ t: number; text: NetText }> = ({ t, text }) => {
  const devP = seg(t, NT.device, 0.5);
  const bannerP = seg(t, NT.banner, 0.55);
  const sigP = seg(t, NT.signal, 0.5);
  const edgeP = (i: number) => seg(t, NT.edge0 + i * NT.edgeStep, 0.45);
  const acctOn = (i: number) => seg(t, NT.edge0 + i * NT.edgeStep + 0.3, 0.3);
  const muleP = (i: number) => seg(t, NT.mule0 + i * NT.muleStep, 0.45);
  const nAcc = ACCTS.filter((_, i) => t >= NT.edge0 + i * NT.edgeStep + 0.3).length;
  const banksHit = new Set(ACCTS.filter((_, i) => t >= NT.edge0 + i * NT.edgeStep + 0.3).map((a) => a.ci));
  const dash = -t * 30;
  return (
    <div style={{ position: "relative", width: VW, height: VH, overflow: "hidden", color: V.ink, fontFamily: F, background: `radial-gradient(1200px 700px at 30% 0%, #12204a 0%, transparent 60%), radial-gradient(900px 600px at 100% 100%, #1b0f2e 0%, transparent 60%), ${V.bg}` }}>
      {/* шапка */}
      <div style={{ position: "absolute", left: 0, top: 0, width: VW, height: 62, display: "flex", alignItems: "center", gap: 14, padding: "0 22px", boxSizing: "border-box", borderBottom: `1px solid ${V.line}` }}>
        <ShieldBadge size={36} />
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{text.title}</div>
          <div style={{ fontSize: 13, color: V.muted }}>{text.sub}</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: V.muted, fontVariantNumeric: "tabular-nums" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: V.green, boxShadow: `0 0 8px ${V.green}` }} />
          14:41
        </div>
      </div>
      {/* слева: банки */}
      <div style={{ position: "absolute", left: 18, top: 80, width: 290, bottom: 18, borderRadius: 16, background: "rgba(255,255,255,0.03)", border: `1px solid ${V.line}`, padding: 16, boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 12px", borderRadius: 14, background: `rgba(167,139,250,${0.08 + 0.1 * devP})`, border: `1px solid rgba(167,139,250,${0.2 + 0.5 * devP})`, opacity: 0.35 + 0.65 * devP }}>
          <Icon name="smartphone" size={26} color={V.vio} strokeWidth={2.2} />
          <div style={{ fontSize: 20, fontWeight: 700 }}>{text.device}</div>
          <div style={{ marginLeft: "auto", fontSize: 26, fontWeight: 800, color: V.vio, fontVariantNumeric: "tabular-nums" }}>{nAcc}</div>
        </div>
        <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
          {text.banks.map((b, i) => {
            const hit = banksHit.has(i);
            const n = ACCTS.filter((a, j) => a.ci === i && t >= NT.edge0 + j * NT.edgeStep + 0.3).length;
            const sent = seg(t, NT.signal + i * 0.12, 0.35);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 12px", borderRadius: 12, background: hit ? "rgba(255,255,255,0.05)" : "transparent", border: `1px solid ${hit ? "rgba(255,255,255,0.14)" : V.line}` }}>
                <div style={{ width: 12, height: 12, borderRadius: 4, background: BankColors[i], opacity: hit ? 1 : 0.4 }} />
                <div style={{ fontSize: 17, fontWeight: 600, color: hit ? V.ink : V.muted }}>{b}</div>
                <div style={{ marginLeft: "auto", fontSize: 17, fontWeight: 700, color: hit ? V.ink : V.muted, fontVariantNumeric: "tabular-nums" }}>{n}</div>
                <div style={{ width: 24, height: 24, borderRadius: "50%", background: V.green, display: "grid", placeItems: "center", opacity: sent, transform: `scale(${0.5 + 0.5 * sent})` }}>
                  <Icon name="check" size={16} color="#04140d" strokeWidth={3} />
                </div>
              </div>
            );
          })}
        </div>
        {/* сигнал всем банкам */}
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 16, borderRadius: 14, padding: "14px 14px", background: "rgba(47,211,154,0.12)", border: "1px solid rgba(47,211,154,0.5)", display: "flex", gap: 10, alignItems: "center", opacity: sigP, transform: `translateY(${(1 - sigP) * 12}px)` }}>
          <Icon name="radio-tower" size={24} color={V.green} strokeWidth={2.2} />
          <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.25 }}>{text.signal}</div>
        </div>
      </div>
      {/* граф */}
      <div style={{ position: "absolute", left: 322, top: 80, right: 18, bottom: 18, borderRadius: 16, border: `1px solid ${V.line}`, background: "rgba(255,255,255,0.015)", overflow: "hidden" }} />
      <svg width={VW} height={VH} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <filter id="tk-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="tk-clip">
            <rect x={323} y={81} width={VW - 342} height={VH - 100} rx={16} />
          </clipPath>
        </defs>
        <g clipPath="url(#tk-clip)">
          {/* фон: сеть входов */}
          {BG_DOTS.map((d, i) => (
            <circle key={i} cx={d.x + noise2D("bd", i, t * 0.1) * 3} cy={d.y} r={d.r} fill="rgba(63,208,255,1)" opacity={d.o * (1 - 0.6 * devP)} />
          ))}
          {/* банки: облака */}
          {CLUSTERS.map((c, i) => {
            const hit = banksHit.has(i);
            return (
              <g key={i}>
                <ellipse cx={c.x} cy={c.y} rx={130} ry={88} fill={BankColors[i]} opacity={hit ? 0.1 : 0.04} stroke={BankColors[i]} strokeOpacity={hit ? 0.55 : 0.2} strokeWidth={1.5} />
                <text x={c.x} y={c.y - 100} textAnchor="middle" fill={hit ? V.ink : V.muted} fontSize={19} fontWeight={700} fontFamily={F}>
                  {text.banks[i]}
                </text>
              </g>
            );
          })}
          {/* пунктир: устройство → аккаунты */}
          {ACCTS.map((a, i) => {
            const p = edgeP(i);
            if (p <= 0) return null;
            const ex = DEV.x + (a.x - DEV.x) * p;
            const ey = DEV.y + (a.y - DEV.y) * p;
            return <line key={i} x1={DEV.x} y1={DEV.y} x2={ex} y2={ey} stroke={V.vio} strokeWidth={3} strokeDasharray="9 8" strokeDashoffset={dash} opacity={0.9} filter="url(#tk-glow)" />;
          })}
          {/* красные линии: аккаунт → дроп */}
          {MULES.map((m, i) => {
            const p = muleP(i);
            if (p <= 0) return null;
            const a = ACCTS[m.from];
            const ex = a.x + (m.x - a.x) * p;
            const ey = a.y + (m.y - a.y) * p;
            return <line key={i} x1={a.x} y1={a.y} x2={ex} y2={ey} stroke={V.red} strokeWidth={4} opacity={0.95} filter="url(#tk-glow)" />;
          })}
          {/* аккаунты */}
          {ACCTS.map((a, i) => {
            const on = acctOn(i);
            return (
              <g key={i} transform={`translate(${a.x}, ${a.y})`}>
                <circle r={18 + 4 * on} fill={on > 0 ? `rgba(167,139,250,${0.25 * on})` : "rgba(63,208,255,0.12)"} />
                <circle r={11} fill={on > 0.5 ? V.vio : "#5d7bb8"} stroke="#0b1022" strokeWidth={2} />
                <text y={38} textAnchor="middle" fill={on > 0.5 ? V.ink : V.muted} fontSize={15} fontWeight={600} fontFamily={F} opacity={0.4 + 0.6 * on}>
                  {`${text.account} ••${LAST4[i]}`}
                </text>
              </g>
            );
          })}
          {/* дропы */}
          {MULES.map((m, i) => {
            const p = seg(t, NT.mule0 + i * NT.muleStep + 0.3, 0.35);
            return (
              <g key={i} transform={`translate(${m.x}, ${m.y})`} opacity={0.35 + 0.65 * p}>
                <rect x={-20} y={-20} width={40} height={40} rx={8} fill={p > 0.5 ? V.red : "#4a5578"} filter={p > 0.5 ? "url(#tk-glow)" : undefined} />
                <rect x={-12} y={-6} width={24} height={4} fill="#fff" opacity={0.8} />
                <text y={44} textAnchor="middle" fill={p > 0.5 ? "#ffb3ba" : V.muted} fontSize={15} fontWeight={700} fontFamily={F}>
                  {`${text.mule} ••${m.last4}`}
                </text>
              </g>
            );
          })}
          {/* устройство */}
          <g transform={`translate(${DEV.x}, ${DEV.y}) scale(${0.4 + 0.6 * interpolate(devP, [0, 0.7, 1], [0, 1.08, 1], cl)})`} opacity={devP}>
            <circle r={70} fill="rgba(167,139,250,0.16)" />
            <circle r={52 + 6 * Math.sin(t * Math.PI * 0.8)} fill="none" stroke={V.vio} strokeOpacity={0.35} strokeWidth={2} />
            <rect x={-24} y={-40} width={48} height={80} rx={11} fill="#2a1f55" stroke={V.vio} strokeWidth={4} filter="url(#tk-glow)" />
            <rect x={-9} y={-34} width={18} height={5} rx={2.5} fill={V.vio} />
            <text y={74} textAnchor="middle" fill="#ddd2ff" fontSize={21} fontWeight={800} fontFamily={F}>
              {text.device}
            </text>
          </g>
        </g>
      </svg>
      {/* баннер */}
      <div style={{ position: "absolute", left: 322, right: 18, top: 690, display: "flex", justifyContent: "center", opacity: bannerP, transform: `translateY(${(1 - bannerP) * 18}px)` }}>
        <div style={{ padding: "16px 34px", borderRadius: 18, background: "rgba(20,10,30,0.88)", border: "1.5px solid rgba(255,77,94,0.7)", boxShadow: "0 0 50px rgba(255,77,94,0.3)", fontSize: 32, fontWeight: 800, letterSpacing: -0.4, color: "#fff" }}>{text.banner}</div>
      </div>
    </div>
  );
};
