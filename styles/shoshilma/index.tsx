import type { StyleDefinition } from "../../src/engine/style";
import { Grain } from "./components/Cinema";
import call from "./components/shots/call";
import chat from "./components/shots/chat";
import honest from "./components/shots/honest";
import outro from "./components/shots/outro";
import relief from "./components/shots/relief";
import rewind from "./components/shots/rewind";
import scammer from "./components/shots/scammer";
import stat from "./components/shots/stat";
import stop from "./components/shots/stop";
import transfer from "./components/shots/transfer";

// Кинематографичный стиль для демо-фильма Shoshilma. Правила: styles/shoshilma/style.md
const shoshilma: StyleDefinition = {
  id: "shoshilma",
  theme: {
    bg: "#000000",
    fg: "#FFFFFF",
    muted: "#9AA4AE",
    accent: "#12A594",
    accent2: "#E5484D",
    palette: ["#12A594", "#2F9E5B", "#E5484D", "#F2C14E", "#6B7785"],
    surface: "#0F1B2D",
    fontDisplay: "Onest",
    fontBody: "Onest",
    weightDisplay: 700,
    weightBody: 500,
    glow: 0,
    radius: 20,
    shadow: "0 24px 60px rgba(0,0,0,0.35)",
    person: "#CBD2DE",
    personHighlight: "#12A594",
  },
  // монтаж: в основном прямые склейки, свои переходы кадры делают сами
  transition: "none",
  enterFrames: 10,
  exitFrames: 6,
  camera: 0,
  Overlay: () => <Grain opacity={0.07} />,
  shots: { stat, call, scammer, transfer, rewind, chat, stop, relief, honest, outro },
  scenes: {},
  fonts: [{ family: "Onest", file: "onest", weights: [400, 500, 600, 700] }],
  music: "calm-pulse.mp3",
  subtitles: { position: "bottom", box: false },
};

export default shoshilma;
