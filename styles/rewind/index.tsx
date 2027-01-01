import type { StyleDefinition } from "../../src/engine/style";
import { Kitchen } from "./components/Kitchen";

// Правила: styles/rewind/style.md
const rewind: StyleDefinition = {
  id: "rewind",
  theme: {
    bg: "#1B2038", fg: "#FFFFFF", muted: "#C7CBE0", accent: "#FFC857", accent2: "#6FA8FF",
    palette: ["#FFC857", "#6FA8FF", "#E2574C", "#5DAA5B"],
    surface: "#141827", fontDisplay: "Onest", fontBody: "Onest", weightDisplay: 700, weightBody: 600,
    glow: 0, radius: 32, shadow: "0 20px 50px rgba(0,0,0,0.3)", person: "#888", personHighlight: "#FFC857",
  },
  transition: "none",
  enterFrames: 1,
  exitFrames: 1,
  camera: 0.5,
  shots: { slam: Kitchen, standoff: Kitchen, dishes: Kitchen, door: Kitchen, freeze: Kitchen, retake: Kitchen, final: Kitchen },
  scenes: {},
  fonts: [{ family: "Onest", file: "onest", weights: [600, 700] }],
};

export default rewind;
