import { AbsoluteFill } from "remotion";
import type { StyleDefinition } from "../../src/engine/style";
import { Grain } from "../shoshilma/components/Cinema";
import { shots } from "./components/shots";

// Немая притча: белые стикмены и дом-характер. Правила: styles/stickhouse/style.md
const stickhouse: StyleDefinition = {
  id: "stickhouse",
  theme: {
    bg: "#07090f", fg: "#FFFFFF", muted: "#A9B4CC", accent: "#FFCE7A", accent2: "#38AAA1",
    palette: ["#FFCE7A", "#38AAA1", "#DC6A4B", "#A9B4CC", "#D8505A"], surface: "#141A28",
    fontDisplay: "Manrope", fontBody: "Manrope", weightDisplay: 800, weightBody: 700,
    glow: 0, radius: 24, shadow: "0 24px 60px rgba(0,0,0,0.45)", person: "#FFFFFF", personHighlight: "#FFCE7A",
  },
  transition: "none", enterFrames: 15, exitFrames: 8, camera: 0,
  Overlay: () => (<><AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 52%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.3) 100%)" }} /><Grain opacity={0.05} /></>),
  shots, scenes: {},
  fonts: [{ family: "Rubik", file: "rubik", weights: [800] }, { family: "Manrope", file: "manrope", weights: [700, 800] }],
};
export default stickhouse;
