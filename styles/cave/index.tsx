import type { StyleDefinition } from "../../src/engine/style";
import { Grain } from "../shoshilma/components/Cinema";
import hook from "./components/shots/hook";
import prisoners from "./components/shots/prisoners";
import fire from "./components/shots/fire";
import wall from "./components/shots/wall";
import freed from "./components/shots/freed";
import glare from "./components/shots/glare";
import ascent from "./components/shots/ascent";
import sun from "./components/shots/sun";
import ret from "./components/shots/return";
import threat from "./components/shots/threat";
import modern from "./components/shots/modern";
import question from "./components/shots/question";
import cta from "./components/shots/cta";

// Кинематографичный иллюстрированный стиль «Пещера» (аллегория Платона). Правила: styles/cave/style.md
const cave: StyleDefinition = {
  id: "cave",
  theme: {
    bg: "#050302",
    fg: "#FFF4E2",
    muted: "#C9B79C",
    accent: "#FF9A3C",
    accent2: "#5DBB3A",
    palette: ["#FF9A3C", "#FFD27A", "#5DBB3A", "#2F8FE8", "#C9B79C"],
    surface: "#0b0806",
    fontDisplay: "Cormorant Garamond",
    fontBody: "Manrope",
    weightDisplay: 700,
    weightBody: 700,
    glow: 0,
    radius: 24,
    shadow: "0 24px 60px rgba(0,0,0,0.45)",
    person: "#0b0705",
    personHighlight: "#FFD27A",
  },
  transition: "fade",
  enterFrames: 14,
  exitFrames: 8,
  camera: 0.8,
  Overlay: () => <Grain opacity={0.06} />,
  shots: { hook, prisoners, fire, wall, freed, glare, ascent, sun, return: ret, threat, modern, question, cta },
  scenes: {},
  fonts: [
    { family: "Cormorant Garamond", file: "cormorant-garamond", weights: [600, 700] },
    { family: "Manrope", file: "manrope", weights: [600, 700, 800] },
  ],
  music: "calm-pulse.mp3",
  subtitles: { position: "bottom", box: true, active: "#FFD27A" },
};

export default cave;
