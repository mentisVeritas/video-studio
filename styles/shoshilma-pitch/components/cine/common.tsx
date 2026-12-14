// Общее для кино-кадров питч-демо (stat, call, outro): клампы, перевод абсолютных секунд в кадры сцены,
// фирменный знак Shoshilma как в реальном UI (https://shoshilma-demo-0512.web.app: аватар бота `.bot`).
import React from "react";

export const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Абсолютная секунда ролика → кадр внутри сцены (start — абсолютный кадр начала сцены). */
export const atFrame = (start: number, fps: number) => (abs: number) => abs * fps - start;

/** Цвета Shoshilma из CSS реального приложения (:root --sh, --sh-2, --sh-soft, --ink, --muted). */
export const SH = {
  teal: "#0fa47a",
  teal2: "#0b7d5d",
  soft: "#e7f7f1",
  ink: "#0d1526",
  muted: "#7a8499",
  line: "#e8ecf3",
};

/**
 * Круглый бирюзовый логотип-щит: круг с градиентом 135° (--sh → --sh-2), белый щит с галочкой
 * (SVG из исходника: path "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" + "M9 12l2 2 4-4", stroke 2.4).
 * draw 0..1 — прорисовка контура щита, check 0..1 — прорисовка галочки.
 */
export const ShieldLogo: React.FC<{ size: number; draw?: number; check?: number; shadow?: boolean }> = ({ size, draw = 1, check = 1, shadow = true }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: `linear-gradient(135deg, ${SH.teal}, ${SH.teal2})`,
      boxShadow: shadow ? `0 ${size * 0.13}px ${size * 0.33}px rgba(15,164,122,0.3)` : undefined,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", overflow: "visible" }}>
      {draw > 0.001 ? <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" pathLength={1} strokeDasharray={`${Math.min(1, draw)} 1`} /> : null}
      {check > 0.001 ? <path d="M9 12l2 2 4-4" pathLength={1} strokeDasharray={`${Math.max(0, Math.min(1, check))} 1`} /> : null}
    </svg>
  </div>
);
