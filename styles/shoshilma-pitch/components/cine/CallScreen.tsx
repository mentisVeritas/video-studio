// Входящий вызов на телефоне Дилором и кухонный стол сверху (для кадра call).
// Экран — в точках 390×844 (корпус Phone из styles/shoshilma). Тёмный экран вызова: пробуждение без вспышки.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Icon } from "../../../../src/components";
import { StatusBar } from "../../../shoshilma/components/Phone";

const PAXTA = "#1F4FA8";

/**
 * Входящий вызов. caller — подпись абонента (крупно, читается в кадре), wake 0..1 — экран просыпается,
 * t — секунды от начала звонка (кольца у кнопки), press 0..1 — нажатие «Ответить», answered — пошёл разговор.
 */
export const IncomingCall: React.FC<{ caller: string; wake: number; t: number; press?: number; answered?: boolean }> = ({ caller, wake, t, press = 0, answered = false }) => {
  const ring = (t % 1.5) / 1.5;
  return (
    <div style={{ position: "absolute", inset: 0, background: "#000" }}>
      <div style={{ position: "absolute", inset: 0, opacity: wake, background: "linear-gradient(180deg, #34475C 0%, #1D2636 50%, #16121B 100%)" }}>
        <div style={{ position: "absolute", left: -60, top: 440, width: 360, height: 360, borderRadius: "50%", background: "#6B4A3A", opacity: 0.4, filter: "blur(60px)" }} />
        <StatusBar dark time="14:32" />
        <div style={{ position: "absolute", top: 104, left: 0, width: 390, textAlign: "center", color: "rgba(255,255,255,0.72)", fontSize: 19, fontWeight: 500 }}>{answered ? "00:00" : "Входящий вызов"}</div>
        <div style={{ position: "absolute", top: 146, left: 0, width: 390, display: "flex", justifyContent: "center" }}>
          <div style={{ width: 96, height: 96, borderRadius: "50%", background: "linear-gradient(160deg, #5A6E84, #34445A)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="landmark" size={46} color="#fff" strokeWidth={2} />
          </div>
        </div>
        <div style={{ position: "absolute", top: 268, left: 18, width: 354, textAlign: "center", color: "#fff", fontSize: 44, fontWeight: 600, lineHeight: 1.12, letterSpacing: "-0.01em" }}>{caller}</div>
        <div style={{ position: "absolute", top: 448, left: 0, width: 390, textAlign: "center", color: "rgba(255,255,255,0.7)", fontSize: 21, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>+998 71 200 •• ••</div>
        {/* кнопки: отклонить / ответить */}
        <div style={{ position: "absolute", top: 640, left: 50, width: 88, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: answered ? 0.35 : 1 }}>
          <div style={{ width: 84, height: 84, borderRadius: "50%", background: "#E5484D", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="phone-off" size={38} color="#fff" strokeWidth={2.2} />
          </div>
          <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 16 }}>Отклонить</span>
        </div>
        <div style={{ position: "absolute", top: 640, left: 252, width: 88, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ position: "relative", width: 84, height: 84 }}>
            {!answered
              ? [0, 0.5].map((o, i) => {
                  const p = (ring + o) % 1;
                  return <div key={i} style={{ position: "absolute", inset: -p * 34, borderRadius: "50%", border: "3px solid #4CD07A", opacity: (1 - p) * 0.55 }} />;
                })
              : null}
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#2F9E5B", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 - 0.1 * press}) rotate(${answered ? 0 : Math.sin(t * Math.PI * 1.6) * 8}deg)` }}>
              <Icon name="phone" size={38} color="#fff" strokeWidth={2.2} />
            </div>
            {/* касание пальца */}
            {press > 0 ? <div style={{ position: "absolute", inset: 10, borderRadius: "50%", background: "rgba(255,255,255,0.35)", opacity: press }} /> : null}
          </div>
          <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 16 }}>Ответить</span>
        </div>
      </div>
    </div>
  );
};

/** Кухонный стол сверху: клеёнка, полоса света из окна, пиала с чаем и чайник (узор «пахта»). */
export const TableTop: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#6E4A30", overflow: "hidden" }}>
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 50%, rgba(255,236,200,0.07) 0 14px, rgba(0,0,0,0) 15px), radial-gradient(circle at 50% 50%, rgba(150,40,30,0.12) 0 30px, rgba(0,0,0,0) 31px)",
        backgroundSize: "120px 120px, 240px 240px",
        transform: "rotate(-8deg) scale(1.3)",
      }}
    />
    <div style={{ position: "absolute", left: -300, top: -200, width: 1500, height: 900, background: "linear-gradient(115deg, rgba(255,226,180,0) 20%, rgba(255,226,180,0.38) 45%, rgba(255,226,180,0) 75%)", filter: "blur(30px)" }} />
    {/* пиала с чаем */}
    <div style={{ position: "absolute", left: 1330, top: 120, width: 300, height: 300, borderRadius: "50%", background: "rgba(0,0,0,0.35)", filter: "blur(24px)", transform: "translate(30px, 30px)" }} />
    <div style={{ position: "absolute", left: 1330, top: 120, width: 300, height: 300, borderRadius: "50%", background: `radial-gradient(circle, #8A4A1C 0 46%, #F4EFE6 47% 58%, ${PAXTA} 59% 64%, #F4EFE6 65% 80%, ${PAXTA} 81% 84%, #EDE6DA 85%)`, filter: "blur(2px)" }}>
      <div style={{ position: "absolute", left: 92, top: 92, width: 60, height: 30, borderRadius: "50%", background: "rgba(255,240,210,0.6)", filter: "blur(6px)", transform: `translateX(${Math.sin(t * 1.3) * 4}px)` }} />
    </div>
    {/* чайник (край кадра, вне фокуса) */}
    <div style={{ position: "absolute", left: 1480, top: 580, width: 520, height: 520, borderRadius: "50%", background: `radial-gradient(circle at 40% 40%, #FFFFFF 0 10%, #EDE6DA 11% 40%, ${PAXTA} 41% 44%, #E8E0D2 45% 70%, #B8AC9A 100%)`, filter: "blur(10px)" }} />
    {/* лепёшка-нон на дастархане, вне фокуса */}
    <div style={{ position: "absolute", left: 90, top: 700, width: 380, height: 380, borderRadius: "50%", background: "radial-gradient(circle, #E9B871 0 30%, #C98A44 31% 36%, #E2AE66 37% 70%, #B97A38 71%)", filter: "blur(12px)", opacity: 0.85 }} />
    <div style={{ position: "absolute", left: 160, top: 120, width: 260, height: 40, borderRadius: 20, background: "linear-gradient(90deg, #C8B8A0, #F4E8D4, #A89880)", transform: "rotate(-24deg)", filter: "blur(5px)", opacity: 0.7 }} />
  </AbsoluteFill>
);
