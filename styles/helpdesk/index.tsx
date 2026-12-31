import type { StyleDefinition } from "../../src/engine/style";
import { Desk } from "./components/Desk";

// «Техподдержка тела»: органы спорят на созвоне. Правила: styles/helpdesk/style.md
const helpdesk: StyleDefinition = {
  id: "helpdesk",
  theme: {
    bg: "#171A33",
    fg: "#FFFFFF",
    muted: "#A9B0D6",
    accent: "#FFD166",
    accent2: "#7BD3EA",
    palette: ["#FFD166", "#FF8FA3", "#7BD3EA", "#F4A261", "#9BE564"],
    surface: "#262B52",
    fontDisplay: "Onest",
    fontBody: "Onest",
    weightDisplay: 700,
    weightBody: 600,
    glow: 0,
    radius: 32,
    shadow: "0 24px 60px rgba(0,0,0,0.4)",
    person: "#2E3360",
    personHighlight: "#FFD166",
  },
  transition: "push",
  enterFrames: 9,
  exitFrames: 6,
  camera: 0.35,
  shots: { desk: Desk },
  scenes: {},
  fonts: [{ family: "Onest", file: "onest", weights: [400, 500, 600, 700] }],
  music: "bright-pluck.mp3",
};

export default helpdesk;
