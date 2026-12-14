import type { StyleDefinition } from "../../src/engine/style";
import { CleanBackground, CleanChart, CleanCounter, CleanCta, CleanList, CleanPanel, CleanTitle } from "./components/scenes";

// Правила стиля: styles/clean/style.md
const clean: StyleDefinition = {
  id: "clean",
  theme: {
    bg: "#F5F7FB",
    fg: "#111827",
    muted: "#6B7280",
    accent: "#3B6CFF",
    accent2: "#10B981",
    palette: ["#3B6CFF", "#10B981", "#F59E0B", "#8B5CF6", "#94A3B8"],
    surface: "#111827",
    fontDisplay: "Onest",
    fontBody: "Onest",
    weightDisplay: 700,
    weightBody: 500,
    glow: 0,
    radius: 32,
    shadow: "0 24px 60px rgba(17,24,39,0.10)",
    person: "#CBD2DE",
    personHighlight: "#3B6CFF",
  },
  transition: "slide",
  enterFrames: 14,
  exitFrames: 7,
  Background: CleanBackground,
  Panel: CleanPanel,
  scenes: {
    title: CleanTitle,
    counter: CleanCounter,
    chart: CleanChart,
    list: CleanList,
    cta: CleanCta,
  },
  fonts: [{ family: "Onest", file: "onest", weights: [400, 500, 600, 700] }],
  music: "bright-pluck.mp3",
  subtitles: { position: "bottom", box: true, active: "#8FB0FF" },
};

export default clean;
