import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Icon } from "../../src/components";
import { MaskWords } from "../../src/components/Motion";
import type { SceneProps, StyleDefinition, Theme } from "../../src/engine/style";
import { At, B, Box, GREEN, INK, RED, T, YELLOW, pop, ramp, tw, wob } from "./components/kit";
import { VISUALS } from "./components/visuals";

// Правила стиля: styles/sticker/style.md
type Band = { title: string; part: string; qs: [number, number, number][] };
const Bg: React.FC<{ theme: Theme }> = ({ theme }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: theme.bg, backgroundImage: "radial-gradient(rgba(22,22,29,.10) 4px, transparent 4.5px)", backgroundSize: "54px 54px", backgroundPosition: `${f * 0.3}px ${f * 0.2}px` }} />;
};

/** Полоса части: не двигается при переходах, заполняется по вопросам. */
const TopBand: React.FC<{ theme: Theme }> = ({ theme }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const raw = (theme as unknown as { band?: string }).band;
  if (!raw) return null;
  const b = JSON.parse(raw) as Band;
  const t = f / fps;
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 62 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}><T size={44}>{b.title}</T><T size={44}>{b.part}</T></div>
      <div style={{ display: "flex", gap: 12 }}>
        {b.qs.map(([a, e, q]) => (
          <div key={q} style={{ flex: 1, height: 22, borderRadius: 12, border: `4px solid ${INK}`, background: "#fff", overflow: "hidden", boxSizing: "border-box" }}><div style={{ height: "100%", background: INK, width: `${ramp(t, [a, e], [0, 100])}%` }} /></div>
        ))}
      </div>
    </div>
  );
};

const rich = (s: string) => s.split("*").map((x, i) => (i % 2 ? <span key={i} style={{ fontWeight: 800, background: YELLOW, borderRadius: 8, padding: "0 8px", margin: "0 -4px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{x}</span> : <React.Fragment key={i}>{x}</React.Fragment>));
const cuesOf = (d: any) => ((d.cues ?? []) as number[]).map((x) => Math.round(x * 30));

const Qa: React.FC<SceneProps<any>> = ({ scene }) => {
  const f = useCurrentFrame();
  const d = scene.data;
  const V = VISUALS[d.visual];
  const a = Math.round((d.ansAt ?? 2) * 30);
  const size = d.en.length > 62 ? 50 : 58;
  return (
    <AbsoluteFill>
      <Box x={80} y={190} w={912} h={236} at={3} bg={INK} sh={0}>
        <At x={30} y={34} w={124} h={124} s={pop(f, 8)} r={-5} style={{ background: YELLOW, borderRadius: 30, display: "flex", alignItems: "center", justifyContent: "center", top: 50 }}><T size={d.q > 9 ? 58 : 66}>{`Q${d.q}`}</T></At>
        <div style={{ position: "absolute", left: 182, right: 26, top: 0, bottom: 0, display: "flex", alignItems: "center" }}><MaskWords text={d.en} align="left" delay={8} stagger={2} style={{ fontSize: size, fontWeight: 700, color: "#fff", lineHeight: 1.16 }} gap={0.24} /></div>
      </Box>
      <div style={{ position: "absolute", left: 80, top: 478, width: 920, height: 720 }}><V f={f} c={cuesOf(d)} /></div>
      <div style={{ position: "absolute", left: 80, top: 1250, width: 912, height: 250, border: `5px dashed ${INK}`, borderRadius: 30, boxSizing: "border-box", opacity: 0.4 * (1 - tw(f, a, 8)), display: "flex", alignItems: "center", justifyContent: "center" }}><T size={90}>?</T></div>
      <Box x={80} y={1250} w={912} h={250} at={a} style={{ alignItems: "flex-start", textAlign: "left", padding: "0 34px" }}>
        <div style={{ position: "absolute", left: 30, top: -38, background: GREEN, border: `${B}px solid ${INK}`, borderRadius: 34, padding: "4px 26px" }}><T size={40} color="#fff">Answer</T></div>
        <div style={{ fontSize: 46, fontWeight: 500, lineHeight: 1.3, color: INK }}>{rich(d.ans)}</div>
      </Box>
    </AbsoluteFill>
  );
};

const Hook: React.FC<SceneProps<any>> = ({ scene }) => {
  const f = useCurrentFrame();
  const d = scene.data;
  const V = VISUALS[d.visual];
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 80, right: 80, top: 210 }}><MaskWords text={d.title} align="left" delay={2} style={{ fontSize: 124, fontWeight: 800, color: INK, lineHeight: 1.02, letterSpacing: "-0.03em" }} gap={0.2} /></div>
      <Box x={80} y={492} w={250} h={92} at={12} rad={46} r={-2} sh={6}><T size={48}>{d.range}</T></Box>
      <div style={{ position: "absolute", left: 80, top: 610, width: 920, height: 900 }}><V f={f} c={cuesOf(d)} /></div>
    </AbsoluteFill>
  );
};

const Ready: React.FC<SceneProps<any>> = ({ scene }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 80, right: 80, top: 400 }}><MaskWords text="Your turn!" delay={6} style={{ fontSize: 170, fontWeight: 800, color: INK, letterSpacing: "-0.03em" }} gap={0.2} /></div>
      <Box x={320} y={740} w={440} h={440} rad={230} at={12} bg={RED} sh={14} r={wob(f, 80, 4)}><Icon name="mic" size={230} color="#fff" strokeWidth={2} /></Box>
      <Box x={230} y={1280} w={620} h={120} at={26} rad={60}><T size={54}>{scene.data.n} questions, 3 sec</T></Box>
    </AbsoluteFill>
  );
};

const Blitz: React.FC<SceneProps<any>> = ({ scene }) => {
  const f = useCurrentFrame();
  const d = scene.data;
  const rv = Math.round(d.reveal * 30), st = rv - 90;
  const left = ramp(f, [st, rv], [1, 0]);
  const keys = d.keys as string[];
  const h = keys.length > 3 ? 160 : 190;
  const C = 2 * Math.PI * 190;
  return (
    <AbsoluteFill>
      <Box x={80} y={220} w={912} h={380} at={2} bg={INK} sh={0}>
        <At x={0} y={40} w={900}><T size={50} color={YELLOW}>{`Q${d.q}`}</T></At>
        <div style={{ position: "absolute", left: 40, right: 40, top: 96, bottom: 20, display: "flex", alignItems: "center", justifyContent: "center" }}><MaskWords text={d.en} delay={5} stagger={2} style={{ fontSize: d.en.length > 27 ? 68 : 82, fontWeight: 800, color: "#fff", lineHeight: 1.1 }} gap={0.22} /></div>
      </Box>
      {f < rv + 8 ? (
        <At x={300} y={800} w={480} h={480} s={pop(f, 8) * (1 - tw(f, rv - 2, 10))}>
          <svg width="480" height="480" viewBox="-240 -240 480 480"><circle r="220" fill="#fff" stroke={INK} strokeWidth="8" /><circle r="190" fill="none" stroke={RED} strokeWidth="38" strokeDasharray={`${C * left} ${C}`} transform="rotate(-90)" /></svg>
          <At x={0} y={150} w={480} style={{ textAlign: "center" }}><T size={170}>{Math.max(1, Math.ceil(left * 3))}</T></At>
        </At>
      ) : null}
      {keys.map((k, i) => (
        <Box key={k} x={110} y={690 + i * (h + 34)} w={852} h={h} at={rv + 4 + i * 6} bg={i % 2 ? "#fff" : "#7ADBA8"} r={i % 2 ? 0.8 : -0.8} style={{ flexDirection: "row", gap: 26, justifyContent: "flex-start", padding: "0 36px", textAlign: "left" }}>
          <div style={{ flexShrink: 0 }}><Icon name="Check" size={76} color={i % 2 ? GREEN : INK} strokeWidth={4} /></div><T size={60}>{k}</T>
        </Box>
      ))}
    </AbsoluteFill>
  );
};

const End: React.FC<SceneProps<any>> = ({ scene }) => {
  const f = useCurrentFrame();
  const d = scene.data;
  return (
    <AbsoluteFill>
      <Box x={320} y={380} w={440} h={440} rad={230} at={4} bg={GREEN} sh={14} r={wob(f, 90, 3)}><Icon name={d.next ? "Check" : "trophy"} size={240} color="#fff" strokeWidth={d.next ? 3.4 : 2} /></Box>
      <div style={{ position: "absolute", left: 0, right: 0, top: 890, display: "flex", gap: 22, justifyContent: "center" }}>{[1, 2, 3, 4, 5].map((i) => <div key={i} style={{ width: 96, height: 96, borderRadius: 60, border: `${B}px solid ${INK}`, background: i <= d.part ? INK : "#fff", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${pop(f, 10 + i * 4)})` }}><T size={48} color={i <= d.part ? "#fff" : INK}>{i}</T></div>)}</div>
      <Box x={100} y={1080} w={872} h={230} at={30}>{d.next ? <><T size={46} w={500}>Next</T><T size={72}>{d.next}</T></> : <T size={84}>20 / 20</T>}</Box>
    </AbsoluteFill>
  );
};

const sticker: StyleDefinition = {
  id: "sticker",
  theme: {
    bg: "#FFD447", fg: INK, muted: "#4A4A58", accent: RED, accent2: GREEN, palette: [RED, GREEN, YELLOW, "#2F6BFF", "#B58CFF"], surface: INK,
    fontDisplay: "Rubik", fontBody: "Rubik", weightDisplay: 800, weightBody: 500, glow: 0, radius: 30, shadow: `9px 9px 0 ${INK}`, person: INK, personHighlight: RED,
  },
  transition: "push",
  enterFrames: 14,
  exitFrames: 6,
  camera: 0.25,
  Background: Bg,
  Overlay: TopBand,
  shots: { qa: Qa, hook: Hook, ready: Ready, blitz: Blitz, end: End },
  scenes: {},
  fonts: [{ family: "Rubik", file: "rubik", weights: [400, 500, 700, 800] }, { family: "JetBrains Mono", file: "jetbrains-mono", weights: [400, 700] }],
  music: "bright-pluck.mp3",
  subtitles: { position: "bottom", box: true, active: YELLOW },
};
export default sticker;
