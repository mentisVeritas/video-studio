import type { StyleDefinition } from "../../src/engine/style";
import { FlatBackground, FlatChart, FlatCounter, FlatList, FlatPanel, FlatPeople, FlatTitle } from "./components/scenes";

// Правила стиля: styles/flat/style.md
const flat: StyleDefinition = {
  id: "flat",
  theme: {
    bg: "#FFF4E4",
    fg: "#1F2A55",
    muted: "#5B6385",
    accent: "#FF6B57",
    accent2: "#14B8A6",
    // coral, teal, yellow, navy, violet
    palette: ["#FF6B57", "#14B8A6", "#FFC53D", "#1F2A55", "#7C6CF2"],
    surface: "#1F2A55",
    fontDisplay: "Rubik",
    fontBody: "Rubik",
    weightDisplay: 800,
    weightBody: 500,
    glow: 0,
    radius: 36,
    shadow: "0 12px 0 rgba(31,42,85,0.12)",
    person: "#1F2A55",
    personHighlight: "#FF6B57",
  },
  transition: "mix",
  enterFrames: 14,
  exitFrames: 6,
  Background: FlatBackground,
  Panel: FlatPanel,
  scenes: {
    title: FlatTitle,
    counter: FlatCounter,
    chart: FlatChart,
    list: FlatList,
    people: FlatPeople,
  },
  fonts: [{ family: "Rubik", file: "rubik", weights: [400, 500, 700, 800] }],
  music: "bright-pluck.mp3",
  subtitles: { position: "bottom", box: true, active: "#FFC53D" },
};

export default flat;
