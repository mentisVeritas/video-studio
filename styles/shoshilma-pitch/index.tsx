import type { StyleDefinition } from "../../src/engine/style";
import shoshilma from "../shoshilma";
import stat from "./components/shots/stat";
import brother from "./components/shots/brother";
import call from "./components/shots/call";
import stop from "./components/shots/stop";
import cb from "./components/shots/cb";
import freeze from "./components/shots/freeze";
import outro from "./components/shots/outro";

// Питч-демо Shoshilma (45 c, AI Ideathon, трек ЦБ). Наследует кино-стиль shoshilma; экраны — копия реального UI
// (https://shoshilma-demo-0512.web.app и /cb.html). Правила: styles/shoshilma-pitch/style.md
const pitch: StyleDefinition = {
  ...shoshilma,
  id: "shoshilma-pitch",
  shots: { stat, brother, call, stop, cb, freeze, outro },
  fonts: [
    ...shoshilma.fonts,
    { family: "Inter", file: "inter", weights: [400, 500, 600, 700, 800] },
  ],
};

export default pitch;
