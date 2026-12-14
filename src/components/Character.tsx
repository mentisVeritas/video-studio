// Мультяшный персонаж для сцены `story` (и любых своих сцен).
// Плоский стиль, собирается из параметров: кожа, волосы, причёска, одежда, очки, борода.
// Умеет: моргать, говорить (рот двигается), настроение (брови+рот), позы рук, ходьбу, держать предмет.
// Движение — только от кадра (детерминизм), без резких вспышек.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { resolveIcon } from "./Icon";

export type CharacterMood = "calm" | "happy" | "sad" | "surprised" | "angry" | "thinking";
export type CharacterPose = "stand" | "wave" | "point" | "think" | "celebrate" | "shrug" | "walk" | "hold";
export type HairStyle = "short" | "long" | "bun" | "curly" | "bald" | "ponytail";

export interface CharacterLook {
  skin?: string;
  hair?: string;
  hairStyle?: HairStyle;
  top?: string;
  bottom?: string;
  shoes?: string;
  glasses?: boolean;
  beard?: boolean;
  /** 1 = взрослый; дети ~0.72. */
  scale?: number;
}

/** Готовые внешности. В сценарии: "look": "woman" или объект CharacterLook (можно "preset" + правки). */
export const CHARACTER_PRESETS: Record<string, CharacterLook> = {
  woman: { skin: "#F2C7A5", hair: "#4A2C1D", hairStyle: "long", top: "#E2574C", bottom: "#2F3A56", shoes: "#2B2B2B" },
  man: { skin: "#E0AC86", hair: "#2B1E16", hairStyle: "short", top: "#3B7DD8", bottom: "#33373F", shoes: "#3A2A20" },
  girl: { skin: "#F5D0B5", hair: "#C9772F", hairStyle: "ponytail", top: "#F2B33D", bottom: "#4F6BD8", shoes: "#E2574C", scale: 0.72 },
  boy: { skin: "#C98E68", hair: "#1E1E1E", hairStyle: "curly", top: "#27AE7A", bottom: "#2F3A56", shoes: "#F4F4F4", scale: 0.72 },
  grandma: { skin: "#EFC4A6", hair: "#D9D9DE", hairStyle: "bun", top: "#8E5BB5", bottom: "#4B4453", shoes: "#3A2A20", glasses: true },
  grandpa: { skin: "#DDA885", hair: "#CFCFD4", hairStyle: "bald", top: "#7A8C5A", bottom: "#5A4A3C", shoes: "#2B2B2B", glasses: true, beard: true },
  office: { skin: "#B97E5A", hair: "#151515", hairStyle: "short", top: "#F4F4F4", bottom: "#2B3140", shoes: "#151515", glasses: true },
  student: { skin: "#F0C29E", hair: "#6B4226", hairStyle: "bun", top: "#5B8DEF", bottom: "#3D4250", shoes: "#F4F4F4" },
};

export const resolveLook = (look?: string | (CharacterLook & { preset?: string })): Required<Omit<CharacterLook, "glasses" | "beard">> & CharacterLook => {
  const base = CHARACTER_PRESETS.man;
  const obj = typeof look === "string" ? CHARACTER_PRESETS[look] ?? base : { ...(look?.preset ? CHARACTER_PRESETS[look.preset] : base), ...(look ?? {}) };
  return { skin: base.skin!, hair: base.hair!, hairStyle: "short", top: base.top!, bottom: base.bottom!, shoes: base.shoes!, scale: 1, ...obj } as never;
};

export interface CharacterProps {
  look?: string | (CharacterLook & { preset?: string });
  /** Высота взрослого персонажа в px (дети меньше по look.scale). */
  height: number;
  mood?: CharacterMood;
  pose?: CharacterPose;
  talking?: boolean;
  facing?: "left" | "right";
  /** Lucide-иконка в руке (coffee, smartphone, gift…) — поза hold. */
  holding?: string;
  seed?: number;
  style?: React.CSSProperties;
}

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

const W = 200;
const H = 520;

export const Character: React.FC<CharacterProps> = ({ look, height, mood = "calm", pose = "stand", talking = false, facing = "right", holding, seed = 0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = resolveLook(look);
  const t = frame / fps + seed * 1.7;
  const sc = L.scale ?? 1;
  const hPx = height * sc;
  const wPx = (hPx * W) / H;

  // ── дыхание, кивки ──
  const breathe = Math.sin(t * Math.PI * 0.8) * 2;
  const nod = talking ? Math.sin(t * Math.PI * 2.1) * 2.2 : Math.sin(t * Math.PI * 0.5) * 0.8;

  // ── руки: [плечо, локоть] для задней и передней руки (градусы, 0 = вниз) ──
  const s = Math.sin(t * Math.PI * 2.2);
  let back: [number, number] = [10, 6];
  let front: [number, number] = [-10, -6];
  let lLeg = 0;
  let rLeg = 0;
  if (pose === "wave") front = [-150 + Math.sin(t * Math.PI * 2) * 14, -25 + Math.sin(t * Math.PI * 2) * 22];
  else if (pose === "point") front = [-84, -4];
  else if (pose === "think") front = [-28, -138];
  else if (pose === "celebrate") {
    back = [152 + Math.sin(t * Math.PI * 1.4) * 6, 12];
    front = [-152 - Math.sin(t * Math.PI * 1.4) * 6, -12];
  } else if (pose === "shrug") {
    back = [42, 88];
    front = [-42, -88];
  } else if (pose === "walk") {
    back = [s * 24, 10];
    front = [-s * 24, -10];
    lLeg = -s * 22;
    rLeg = s * 22;
  } else if (pose === "hold" || holding) front = [-12, -112];
  if (talking && pose === "stand") front = [-16 + Math.sin(t * Math.PI * 1.3) * 8, -32 + Math.sin(t * Math.PI * 1.7) * 14];

  // ── моргание: раз в ~3.4 с ──
  const bp = (t + seed * 0.9) % 3.4;
  const blink = bp < 0.12 ? Math.abs(bp - 0.06) / 0.06 : 1;
  const eyeRy = Math.max(0.8, 8 * blink * (mood === "surprised" ? 1.2 : 1));

  // ── рот ──
  const open = talking ? 3 + Math.abs(Math.sin(t * Math.PI * 6.5) * 0.7 + Math.sin(t * Math.PI * 9.3) * 0.3) * 13 : 0;
  const mx = 108;
  const my = 132;
  let mouth: React.ReactNode;
  if (talking) {
    mouth = (
      <g>
        <ellipse cx={mx} cy={my + open / 2} rx={11} ry={Math.max(2, open / 2 + 1)} fill="#5A1E24" />
        {open > 8 ? <ellipse cx={mx} cy={my + open * 0.8} rx={6} ry={Math.max(1, open / 5)} fill="#E36D6D" /> : null}
      </g>
    );
  } else if (mood === "happy") mouth = <path d={`M${mx - 15},${my} Q${mx},${my + 18} ${mx + 15},${my} Z`} fill="#5A1E24" />;
  else if (mood === "sad") mouth = <path d={`M${mx - 11},${my + 8} Q${mx},${my - 3} ${mx + 11},${my + 8}`} stroke="#5A1E24" strokeWidth={4} fill="none" strokeLinecap="round" />;
  else if (mood === "surprised") mouth = <ellipse cx={mx} cy={my + 4} rx={7} ry={9} fill="#5A1E24" />;
  else if (mood === "angry") mouth = <path d={`M${mx - 11},${my + 4} L${mx + 11},${my + 2}`} stroke="#5A1E24" strokeWidth={4.5} strokeLinecap="round" />;
  else if (mood === "thinking") mouth = <path d={`M${mx - 9},${my + 4} Q${mx + 2},${my + 1} ${mx + 10},${my - 2}`} stroke="#5A1E24" strokeWidth={4} fill="none" strokeLinecap="round" />;
  else mouth = <path d={`M${mx - 11},${my + 1} Q${mx},${my + 10} ${mx + 11},${my + 1}`} stroke="#5A1E24" strokeWidth={4} fill="none" strokeLinecap="round" />;

  // ── брови ──
  const ex = [86, 128];
  const ey = 98;
  const brow = (x: number, side: -1 | 1) => {
    let tilt = 0;
    let lift = 0;
    if (mood === "angry") tilt = -14 * side;
    else if (mood === "sad") tilt = 12 * side;
    else if (mood === "surprised") lift = -8;
    else if (mood === "thinking") lift = side === 1 ? -6 : 0;
    return <line key={x} x1={x - 10} y1={ey - 18 + lift} x2={x + 10} y2={ey - 18 + lift} stroke={shade(L.hair, 0.7)} strokeWidth={5} strokeLinecap="round" transform={`rotate(${tilt} ${x} ${ey - 18 + lift})`} />;
  };

  const hair = L.hair;
  const hairDark = shade(hair, 0.82);
  const top = L.top;
  const topDark = shade(top, 0.8);

  const arm = (x: number, y: number, [a1, a2]: [number, number], color: string, key: string, item?: string) => {
    const Ico = item ? resolveIcon(item) : null;
    return (
      <g key={key} transform={`rotate(${a1} ${x} ${y})`}>
        <line x1={x} y1={y} x2={x} y2={y + 72} stroke={color} strokeWidth={24} strokeLinecap="round" />
        <g transform={`rotate(${a2} ${x} ${y + 72})`}>
          <line x1={x} y1={y + 72} x2={x} y2={y + 132} stroke={color} strokeWidth={21} strokeLinecap="round" />
          <circle cx={x} cy={y + 140} r={13} fill={L.skin} />
          {Ico ? (
            <g transform={`translate(${x - 22} ${y + 118}) rotate(${-(a1 + a2)} 22 22)`}>
              <rect x={-4} y={-4} width={52} height={52} rx={14} fill="#FFFFFF" stroke="#1F2430" strokeWidth={3} />
              <Ico size={44} color="#1F2430" strokeWidth={2.2} />
            </g>
          ) : null}
        </g>
      </g>
    );
  };

  const leg = (x: number, a: number, key: string) => (
    <g key={key} transform={`rotate(${a} ${x} 322)`}>
      <line x1={x} y1={322} x2={x} y2={478} stroke={L.bottom} strokeWidth={32} strokeLinecap="round" />
      <ellipse cx={x + 9} cy={494} rx={25} ry={13} fill={L.shoes} />
    </g>
  );

  const backHair =
    L.hairStyle === "long" ? (
      <path d="M36,92 C30,36 80,18 104,22 C152,26 174,60 166,104 L172,206 C150,218 132,206 124,194 L78,194 C66,208 48,216 28,204 Z" fill={hairDark} />
    ) : L.hairStyle === "ponytail" ? (
      <path d={`M150,70 C190,${86 + Math.sin(t * Math.PI * 1.5) * 4} 196,150 ${178 + Math.sin(t * Math.PI * 1.5) * 4},196 C168,170 160,130 146,104 Z`} fill={hairDark} />
    ) : L.hairStyle === "bun" ? (
      <circle cx={100} cy={30} r={26} fill={hairDark} />
    ) : null;

  const frontHair =
    L.hairStyle === "bald" ? (
      <path d="M38,104 C36,92 40,84 46,80 L50,112 Z M162,104 C164,92 160,84 154,80 L150,112 Z" fill={hair} />
    ) : L.hairStyle === "curly" ? (
      <g fill={hair}>
        {[
          [52, 72, 20], [70, 50, 22], [96, 40, 24], [124, 44, 22], [148, 62, 20], [160, 86, 16], [42, 94, 15], [84, 58, 18], [116, 58, 18],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
    ) : (
      <path
        d={
          L.hairStyle === "long" || L.hairStyle === "ponytail"
            ? "M36,108 C30,44 78,22 106,24 C152,28 172,62 164,108 C156,80 140,68 118,62 C100,74 70,82 44,84 C40,92 38,100 36,108 Z"
            : "M38,104 C34,44 80,22 108,26 C150,30 170,62 162,102 C152,78 128,66 104,68 C80,70 56,80 38,104 Z"
        }
        fill={hair}
      />
    );

  const flip = facing === "left" ? `translate(${W} 0) scale(-1 1)` : "";

  return (
    <svg width={wPx} height={hPx} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible", ...style }}>
      {/* тень на полу */}
      <ellipse cx={W / 2} cy={506} rx={78} ry={11} fill="rgba(0,0,0,0.16)" />
      <g transform={flip}>
        <g transform={`translate(0 ${breathe * 0.5})`}>
          {leg(82, lLeg, "ll")}
          {leg(118, rLeg, "rl")}
          {arm(52, 178, back, topDark, "ba")}
          {/* туловище */}
          <path d="M44,176 C44,160 62,152 100,152 C138,152 156,160 156,176 L150,320 C150,332 140,338 128,338 L72,338 C60,338 50,332 50,320 Z" fill={top} />
          <path d="M80,152 L100,176 L120,152 Z" fill={shade(L.skin, 0.92)} />
          {/* голова */}
          <g transform={`translate(0 ${breathe}) rotate(${nod} 100 150)`}>
            {backHair}
            <rect x={88} y={138} width={24} height={24} rx={8} fill={shade(L.skin, 0.9)} />
            <circle cx={100} cy={96} r={62} fill={L.skin} />
            <ellipse cx={38} cy={104} rx={9} ry={13} fill={shade(L.skin, 0.94)} />
            {frontHair}
            {L.beard ? <path d="M48,112 C52,160 76,176 104,176 C132,176 154,160 156,112 C146,140 124,146 104,146 C82,146 58,140 48,112 Z" fill={hair} /> : null}
            {/* щёки */}
            <circle cx={74} cy={122} r={10} fill="#FF8A8A" opacity={0.28} />
            <circle cx={142} cy={122} r={10} fill="#FF8A8A" opacity={0.28} />
            {/* глаза */}
            {ex.map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={ey} rx={6.5} ry={eyeRy} fill="#1F2430" />
                {blink > 0.6 ? <circle cx={x + 2.5} cy={ey - 3} r={2.2} fill="#FFFFFF" /> : null}
              </g>
            ))}
            {brow(ex[0], -1)}
            {brow(ex[1], 1)}
            {L.glasses ? (
              <g fill="none" stroke="#1F2430" strokeWidth={4}>
                <circle cx={ex[0]} cy={ey} r={17} />
                <circle cx={ex[1]} cy={ey} r={17} />
                <path d={`M${ex[0] + 17},${ey - 2} Q${(ex[0] + ex[1]) / 2},${ey - 8} ${ex[1] - 17},${ey - 2}`} />
              </g>
            ) : null}
            {/* нос */}
            <path d="M112,104 Q122,116 110,120" stroke={shade(L.skin, 0.75)} strokeWidth={4} fill="none" strokeLinecap="round" />
            {mouth}
          </g>
          {arm(148, 178, front, top, "fa", holding)}
        </g>
      </g>
    </svg>
  );
};
