import React from "react";

export type Who = "operator" | "brain" | "lungs" | "jaw" | "eyes";

export const CAST: Record<Who, { name: string; role: string; color: string; room: string }> = {
  operator: { name: "Нейрон", role: "оператор", color: "#FFD166", room: "#2B3A67" },
  brain: { name: "Мозг", role: "начальник", color: "#FF8FA3", room: "#4A2545" },
  lungs: { name: "Лёгкие", role: "отдел дыхания", color: "#7BD3EA", room: "#14434E" },
  jaw: { name: "Челюсть", role: "исполнитель", color: "#F4A261", room: "#4A3020" },
  eyes: { name: "Глаза", role: "отдел новостей", color: "#9BE564", room: "#1E4230" },
};

const INK = "#161326";
const S = { stroke: INK, strokeWidth: 9, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export interface OrganProps {
  who: Who;
  /** открытие рта при разговоре 0..1 */
  talk?: number;
  /** зевок 0..1 */
  yawn?: number;
  blink?: boolean;
  mood?: "calm" | "panic" | "sly" | "guilty" | "wow";
}

const Mouth: React.FC<{ x: number; y: number; talk: number; yawn: number; mood: string }> = ({ x, y, talk, yawn, mood }) => {
  if (yawn > 0.05)
    return (
      <g>
        <ellipse cx={x} cy={y + 14 * yawn} rx={20 + 20 * yawn} ry={8 + 46 * yawn} fill="#4B1430" {...S} />
        <ellipse cx={x} cy={y + 14 * yawn + 28 * yawn} rx={20 * yawn} ry={12 * yawn} fill="#FF7A8A" />
      </g>
    );
  if (talk > 0.08) return <ellipse cx={x} cy={y} rx={26} ry={5 + 24 * talk} fill="#4B1430" {...S} />;
  const d = mood === "panic" || mood === "guilty" ? `M${x - 30} ${y + 8} Q${x} ${y - 16} ${x + 30} ${y + 8}` : mood === "sly" ? `M${x - 30} ${y} Q${x + 8} ${y + 20} ${x + 34} ${y - 12}` : `M${x - 32} ${y - 4} Q${x} ${y + 22} ${x + 32} ${y - 4}`;
  return <path d={d} fill="none" {...S} />;
};

const Eye: React.FC<{ x: number; y: number; r?: number; closed: boolean; mood: string }> = ({ x, y, r = 24, closed, mood }) =>
  closed ? (
    <path d={`M${x - r} ${y} Q${x} ${y + r * 0.8} ${x + r} ${y}`} fill="none" {...S} />
  ) : (
    <g>
      <circle cx={x} cy={y} r={mood === "panic" || mood === "wow" ? r * 1.25 : r} fill="#fff" {...S} />
      <circle cx={x + (mood === "sly" || mood === "guilty" ? r * 0.35 : 0)} cy={y + (mood === "guilty" ? r * 0.3 : 3)} r={r * 0.45} fill={INK} />
    </g>
  );

/** Орган в квадрате 400×400. */
export const Organ: React.FC<OrganProps> = ({ who, talk = 0, yawn = 0, blink = false, mood = "calm" }) => {
  const c = CAST[who].color;
  const closed = blink || yawn > 0.45;
  return (
    <svg viewBox="0 0 400 400" width="100%" height="100%" style={{ overflow: "visible" }}>
      {who === "brain" && (
        <g>
          <path d="M200 70C240 40 300 58 310 100C360 108 382 160 355 200C385 245 350 305 300 300C285 345 225 350 200 320C175 350 115 345 100 300C50 305 15 245 45 200C18 160 40 108 90 100C100 58 160 40 200 70Z" fill={c} {...S} />
          <path d="M200 74V150M105 135Q140 125 135 165M295 135Q260 125 265 165M80 225Q115 210 130 240M320 225Q285 210 270 240" fill="none" stroke="#D95D7A" strokeWidth={10} strokeLinecap="round" />
          <Eye x={160} y={196} closed={closed} mood={mood} />
          <Eye x={240} y={196} closed={closed} mood={mood} />
          <circle cx={160} cy={196} r={40} fill="none" {...S} />
          <circle cx={240} cy={196} r={40} fill="none" {...S} />
          <Mouth x={200} y={262} talk={talk} yawn={yawn} mood={mood} />
          <path d="M200 322L184 345L200 395L216 345Z" fill="#3D5AFE" {...S} />
        </g>
      )}
      {who === "lungs" && (
        <g>
          <path d="M200 20V150M200 110L160 150M200 110L240 150" fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" />
          <path d="M200 20V150M200 110L160 150M200 110L240 150" fill="none" stroke="#E8F6FA" strokeWidth={14} strokeLinecap="round" />
          <path d="M172 130C110 90 40 190 35 300C32 370 70 385 120 365C160 350 185 345 185 300Z" fill={c} {...S} />
          <path d="M228 130C290 90 360 190 365 300C368 370 330 385 280 365C240 350 215 345 215 300Z" fill={c} {...S} />
          <Eye x={118} y={220} closed={closed} mood={mood} />
          <Eye x={282} y={220} closed={closed} mood={mood} />
          <Mouth x={200} y={300} talk={talk} yawn={yawn} mood={mood} />
          {mood === "panic" && <path d="M352 170q22 34 0 46q-22-12 0-46Z" fill="#CFF4FF" {...S} />}
        </g>
      )}
      {who === "jaw" && (
        <g>
          <path d={`M55 ${130 + yawn * 40}C55 320 120 370 200 370C280 370 345 320 345 ${130 + yawn * 40}L300 ${130 + yawn * 40}C295 230 270 270 200 270C130 270 105 230 100 ${130 + yawn * 40}Z`} fill="#FFF3DC" {...S} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={118 + i * 42} y={258 + (i === 0 || i === 3 ? -14 : 0)} width={38} height={36} rx={10} fill="#fff" {...S} />
          ))}
          <path d="M95 110C100 30 300 30 305 110Z" fill={c} {...S} />
          <path d="M70 112H330" fill="none" {...S} strokeWidth={22} />
          <Eye x={78} y={180 + yawn * 40} r={22} closed={closed} mood={mood} />
          <Eye x={322} y={180 + yawn * 40} r={22} closed={closed} mood={mood} />
          <Mouth x={200} y={325} talk={talk} yawn={yawn * 0.6} mood={mood} />
        </g>
      )}
      {who === "eyes" && (
        <g>
          {[115, 285].map((x) => (
            <g key={x}>
              <circle cx={x} cy={170} r={88} fill="#fff" {...S} />
              {closed ? <path d={`M${x - 66} 170Q${x} 222 ${x + 66} 170`} fill="none" {...S} /> : (
                <g>
                  <circle cx={x} cy={176} r={42} fill={c} {...S} />
                  <circle cx={x} cy={176} r={20} fill={INK} />
                  <circle cx={x + 14} cy={160} r={10} fill="#fff" />
                </g>
              )}
              <path d={`M${x - 70} 62Q${x} ${mood === "wow" ? 26 : 48} ${x + 70} 62`} fill="none" {...S} strokeWidth={14} />
            </g>
          ))}
          <Mouth x={200} y={318} talk={talk} yawn={yawn} mood={mood} />
        </g>
      )}
      {who === "operator" && (
        <g>
          <path d="M70 90L140 150M340 80L262 150M40 250L125 232M365 265L275 236M130 372L170 300M280 368L232 300" fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" />
          <path d="M70 90L140 150M340 80L262 150M40 250L125 232M365 265L275 236M130 372L170 300M280 368L232 300" fill="none" stroke={c} strokeWidth={17} strokeLinecap="round" />
          <circle cx={200} cy={220} r={112} fill={c} {...S} />
          <Eye x={160} y={195} closed={closed} mood={mood} />
          <Eye x={240} y={195} closed={closed} mood={mood} />
          <Mouth x={200} y={262} talk={talk} yawn={yawn} mood={mood} />
          <path d="M82 215C75 60 325 60 318 215" fill="none" stroke={INK} strokeWidth={18} strokeLinecap="round" />
          <rect x={62} y={188} width={42} height={76} rx={18} fill="#EF476F" {...S} />
          <rect x={296} y={188} width={42} height={76} rx={18} fill="#EF476F" {...S} />
          <path d="M82 262Q90 310 150 306" fill="none" {...S} />
          <circle cx={156} cy={305} r={13} fill={INK} />
        </g>
      )}
    </svg>
  );
};
