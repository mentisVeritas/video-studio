import type { StyleDefinition } from "../../src/engine/style";
import pitch from "../shoshilma-pitch";
import breach from "./components/shots/breach";
import ring from "./components/shots/ring";
import sms from "./components/shots/sms";
import chain from "./components/shots/chain";
import cb from "./components/shots/cb";
import end from "./components/shots/end";

// Демо Shoshilma «захват аккаунта» (45 c, RU/UZ — один видеоряд, тексты из сценария). Правила: style.md
const takeover: StyleDefinition = {
  ...pitch,
  id: "shoshilma-takeover",
  shots: { breach, ring, sms, chain, cb, end },
};

export default takeover;
