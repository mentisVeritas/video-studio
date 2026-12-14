import type { StyleDefinition } from "../../src/engine/style";
import { AlgoBackground } from "./components/kit";
import { Base, Bfs, CodeShot, Complexity, Define, Formula, Hook, Outro, Trace } from "./components/shots";

// Разбор алгоритмов: тёмный «редактор кода», дерево с анимацией, подсветка Python. Правила: styles/algo/style.md
const algo: StyleDefinition = {
  id: "algo",
  theme: {
    bg: "#0B1020",
    fg: "#E6EDF7",
    muted: "#8B98B5",
    accent: "#4FD1FF",
    accent2: "#FFB547",
    palette: ["#4FD1FF", "#FFB547", "#3DDC97", "#A78BFA", "#FF6B8B"],
    surface: "#111830",
    fontDisplay: "Manrope",
    fontBody: "Manrope",
    weightDisplay: 800,
    weightBody: 600,
    glow: 0,
    radius: 24,
    shadow: "0 30px 80px rgba(0,0,0,0.45)",
    person: "#8B98B5",
    personHighlight: "#4FD1FF",
  },
  transition: "fade",
  enterFrames: 10,
  exitFrames: 6,
  camera: 0.35,
  Background: AlgoBackground,
  shots: { hook: Hook, define: Define, formula: Formula, base: Base, code: CodeShot, trace: Trace, complexity: Complexity, bfs: Bfs, outro: Outro },
  scenes: {},
  fonts: [
    { family: "Manrope", file: "manrope", weights: [400, 600, 700, 800] },
    { family: "JetBrains Mono", file: "jetbrains-mono", weights: [400, 700] },
  ],
  music: "calm-pulse.mp3",
  subtitles: { position: "bottom", box: true, active: "#4FD1FF" },
};

export default algo;
