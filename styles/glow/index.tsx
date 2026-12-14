import type { StyleDefinition } from "../../src/engine/style";
import { GlowBackground, GlowOverlay } from "./components/Decor";
import { GlowChart, GlowCompare, GlowCounter, GlowCta, GlowPeople, GlowStatement, GlowTitle } from "./components/scenes";

// Правила стиля: styles/glow/style.md
const glow: StyleDefinition = {
  id: "glow",
  theme: {
    bg: "#0b0b0b",
    fg: "#ffffff",
    muted: "#9a9a9a",
    accent: "#ffffff",
    accent2: "#cfcfcf",
    palette: ["#ffffff", "#c8c8c8", "#8f8f8f", "#5c5c5c"],
    surface: "#111111",
    fontDisplay: "Manrope",
    fontBody: "Manrope",
    weightDisplay: 800,
    weightBody: 600,
    glow: 22,
    radius: 999,
    shadow: "none",
    person: "#ffffff",
    personHighlight: "#ffffff",
  },
  transition: "mix",
  enterFrames: 16,
  exitFrames: 8,
  Background: GlowBackground,
  Overlay: GlowOverlay,
  scenes: {
    title: GlowTitle,
    statement: GlowStatement,
    counter: GlowCounter,
    people: GlowPeople,
    chart: GlowChart,
    compare: GlowCompare,
    cta: GlowCta,
  },
  fonts: [{ family: "Manrope", file: "manrope", weights: [400, 600, 700, 800] }],
  music: "calm-pulse.mp3",
  subtitles: { position: "bottom", box: false },
};

export default glow;
