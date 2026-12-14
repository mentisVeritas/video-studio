import { makeGenericScenes } from "../../src/engine/generic-scenes";
import type { StyleDefinition } from "../../src/engine/style";
import type { SceneType } from "../../src/engine/types";
import { KineticCounter, KineticCta, KineticList, KineticStatement, KineticTitle, withScheme } from "./components/scenes";

// Правила стиля: styles/kinetic/style.md
const generic = makeGenericScenes();
const own = {
  title: KineticTitle,
  statement: KineticStatement,
  counter: KineticCounter,
  list: KineticList,
  cta: KineticCta,
} as const;

// Все сцены (свои и generic) получают фон и цвета чередующейся схемы.
const scenes = Object.fromEntries(
  (Object.keys(generic) as SceneType[]).map((t) => [t, withScheme((own as Record<string, any>)[t] ?? generic[t])]),
);

const kinetic: StyleDefinition = {
  id: "kinetic",
  theme: {
    bg: "#101014",
    fg: "#ffffff",
    muted: "#d9d9d9",
    accent: "#FFE600",
    accent2: "#FF2E6E",
    palette: ["#FFE600", "#FF2E6E", "#2EE6D6", "#7C5CFF"],
    surface: "#101014",
    fontDisplay: "Unbounded",
    fontBody: "Unbounded",
    weightDisplay: 900,
    weightBody: 500,
    uppercase: true,
    letterSpacing: "-0.02em",
    glow: 0,
    radius: 0,
    shadow: "none",
    person: "#ffffff",
    personHighlight: "#FFE600",
  },
  transition: "mix",
  enterFrames: 12,
  exitFrames: 4,
  scenes,
  fonts: [{ family: "Unbounded", file: "unbounded", weights: [500, 700, 900] }],
  music: "drive.mp3",
  subtitles: { position: "bottom", box: true, active: "#FFE600" },
};

export default kinetic;
