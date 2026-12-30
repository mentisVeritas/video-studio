import React from "react";
import { Easing } from "remotion";
import type { SceneProps } from "../../../src/engine/style";
import { CutRoom } from "./House";
import { POSE, Stick, handPos, headPos, mixPose, poseAt, ramp, walk, type Mood, type Pose, type V, type Who } from "./Stick";
import { Box, Bubble, Drawing, Easel, G, Heart, Hill, Rain, Room, Says, Spark, Stage, Town, Umbrella, above, linesOf, talking, useT } from "./World";

const back = Easing.out(Easing.back(1.6));
const lin = (t: number, a: number, b: number) => ramp(t, a, b, Easing.linear);
const fall = Easing.in(Easing.quad);
const HX = 165, HY = G + 95, HS = 0.78; // герой у дома
/** Настроение по ключам [секунда, настроение]. */
const moodAt = (t: number, keys: [number, Mood][]) => keys.reduce((m, k) => (t >= k[0] ? k[1] : m), keys[0][1]);
const L = (a: number, b: number, p: number) => a + (b - a) * p;

// ── дом ──
const hook: React.FC<SceneProps> = () => {
  const t = useT();
  const f = lin(t, 0.75, 1.25);
  const pose = poseAt(t, [[0, POSE.stand], [1.15, POSE.stand], [1.4, mixPose(POSE.stand, POSE.fling, 0.45)], [2.1, POSE.slump]]);
  return <Stage zoom={1.06 + ramp(t, 0, 2.8) * 0.05} cy={985}><Hill k1={0} k2={0} k3={0} t={t} fall={f}><Stick x={HX} y={HY} s={HS} pose={pose} t={t} mood={moodAt(t, [[0, "calm"], [1.15, "surprised"], [1.9, "sad"]])} /></Hill></Stage>;
};
const grow = (stage: 1 | 2 | 3, iris: V): React.FC<SceneProps> => function Grow() {
  const t = useT();
  const k = lin(t, 0.35, 1.75);
  const keys: [number, Pose][] = stage === 1 ? [[0, POSE.slump], [0.5, POSE.stand], [1.0, POSE.lookUp]] : stage === 2 ? [[0, POSE.stand], [0.6, POSE.lookUp], [1.2, POSE.cheer], [1.9, POSE.proud]] : [[0, POSE.lookUp], [0.9, POSE.lookUp], [1.5, POSE.proud]];
  return (
    <Stage iris={iris} zoom={1.09 - ramp(t, 0, 2.2) * 0.05} cy={985}>
      <Hill k1={stage === 1 ? k : 1} k2={stage === 2 ? k : stage > 2 ? 1 : 0} k3={stage === 3 ? k : 0} t={t}>
        <Stick x={HX} y={HY} s={HS} pose={poseAt(t, keys)} t={t} mood={moodAt(t, [[0, stage === 1 ? "sad" : "calm"], [0.6, "surprised"], [1.3, "happy"]])} />
      </Hill>
    </Stage>
  );
};

// ── поступок 1: коробки ──
const S = 1.12, GY = G + 40;
type Act = (t: number, talk?: (w: string) => boolean) => { hero: { x: number; pose: Pose }; mood: Mood; el: React.ReactNode; over: Record<string, V> };
const mute = () => false;
const boxesAct: Act = (t, talk = mute) => {
  const other = poseAt(t, [[0, mixPose(POSE.hold, POSE.fling, 0.3)], [0.3, POSE.fling], [0.8, POSE.slump], [1.1, POSE.kneel], [1.5, POSE.kneel], [1.9, POSE.hold]]);
  const base = poseAt(t, [[0, POSE.stand], [0.95, POSE.stand], [1.35, POSE.bend], [1.5, POSE.bend], [2.0, POSE.high]]);
  const w = walk(t, [[0, 60], [1.05, 400], [1.55, 400], [2.05, 590]], base, S, t < 0.9);
  const ox = 800;
  const oh = handPos(other, ox, GY, S, -1), hh = handPos(w.pose, w.x, GY, S);
  const two = ramp(t, 1.3, 1.55), one = ramp(t, 1.3, 1.45), put = ramp(t, 2.05, 2.3);
  const f = ramp(t, 0.12, 0.62, fall);
  const stack: V = [oh[0] - 8, oh[1] - 34];
  const b1: V = [L(L(stack[0], 690, f), stack[0], two), L(L(stack[1], GY - 50, f), stack[1], two)];
  const b2: V = [L(L(stack[0] - 5, 890, f), stack[0], two), L(L(stack[1] - 95, GY - 50, f), stack[1] - 95, two)];
  const g3: V = [L(stack[0] - 14, 505, f), L(stack[1] - 190, GY - 50, f) - Math.sin(Math.PI * f) * 60];
  const top: V = [stack[0], stack[1] - 190];
  const h3: V = [L(g3[0], hh[0] + 20, one), L(g3[1], hh[1] - 30, one)];
  const b3: V = [L(h3[0], top[0], put), L(h3[1], top[1], put)];
  return { hero: w, mood: "happy", over: { hero: above(w.pose, w.x, GY, S), courier: above(other, ox, GY, S, -1) }, el: (<>
    <Stick x={ox} y={GY} s={S} face={-1} pose={other} t={t} who="courier" talk={talk("courier")} mood={moodAt(t, [[0, "surprised"], [0.8, "sad"], [1.5, "calm"], [2.1, "happy"]])} />
    <Box x={b1[0]} y={b1[1]} r={f * 90 * (1 - two)} /><Box x={b2[0]} y={b2[1]} r={f * 172 * (1 - two)} />
    <Stick x={w.x} y={GY} s={S} pose={w.pose} t={t} talk={talk("hero")} mood={moodAt(t, [[0, "calm"], [0.35, "surprised"], [1.1, "happy"]])} />
    <Box x={b3[0]} y={b3[1]} r={-f * 95 * (1 - one)} />
  </>) };
};
const help: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const a = boxesAct(t, (w) => talking(scene, t, w));
  return <Stage zoom={1.04 + ramp(t, 0, 3.2) * 0.06} cx={560} cy={1010}><Town t={t} seed={1}>{a.el}<Spark x={690} y={800} p={lin(t, 2.25, 2.8)} /><Says scene={scene} t={t} over={a.over} /></Town></Stage>;
};

// ── поступок 2: рисунок ──
const EX = 600;
const drawAct: Act = (t, talk = mute) => {
  const c = 0.5 - 0.5 * Math.cos(Math.max(0, t - 1.0) * Math.PI * 4); // хлопки, 2 в секунду
  const base = poseAt(t, [[0, POSE.stand], [0.6, POSE.stand], [0.95, POSE.clapA]]);
  const w = walk(t, [[0, 40], [0.8, 270]], t > 0.95 ? mixPose(POSE.clapA, POSE.clapB, c) : base, S);
  const other = poseAt(t, [[0, POSE.show], [1.1, POSE.show], [1.5, POSE.cheer], [2.4, POSE.cheer]]);
  const jump = Math.abs(Math.sin(Math.max(0, Math.min(t, 2.6) - 1.45) * Math.PI * 1.7)) * 46;
  return { hero: w, mood: "happy", over: { hero: above(w.pose, w.x, GY, S), artist: above(POSE.show, 890, GY, S, -1) }, el: (<>
    <Easel x={EX} y={GY + 6}><Drawing x={0} y={-275} /></Easel>
    <Stick x={890} y={GY - jump} s={S} face={-1} pose={other} t={t} who="artist" talk={talk("artist")} mood={moodAt(t, [[0, "worried"], [1.4, "happy"]])} />
    <Stick x={w.x} y={GY} s={S} pose={w.pose} t={t} talk={talk("hero")} mood="happy" />
  </>) };
};
const praise: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const a = drawAct(t, (w) => talking(scene, t, w));
  const h = lin(t, 1.15, 2.7);
  return (
    <Stage zoom={1.03 + ramp(t, 0, 2.8) * 0.05} cx={550} cy={1010}><Town t={t} seed={2}>{a.el}
      {h > 0 ? <><Heart x={400 + h * 300} y={985 - Math.sin(h * Math.PI * 0.6) * 90} s={1.5 * ramp(t, 1.15, 1.5, back)} o={1 - Math.max(0, h - 0.8) * 5} /></> : null}<Says scene={scene} t={t} over={a.over} />
    </Town></Stage>
  );
};

// ── поступок 3: зонт ──
const umbAct: Act = (t, talk = mute) => {
  const base = poseAt(t, [[0, POSE.umb], [1.0, POSE.umb], [1.45, POSE.umbGive], [1.9, POSE.umbGive], [2.3, POSE.stand]]);
  const w = walk(t, [[0, 90], [1.15, 480]], base, S, false);
  const other = poseAt(t, [[0, POSE.cold], [1.45, POSE.cold], [1.9, POSE.umb], [2.8, mixPose(POSE.umb, POSE.lookUp, 0.35)]]);
  const g = ramp(t, 1.6, 1.95);
  const a = handPos(w.pose, w.x, GY, S), b = handPos(other, 800, GY, S * 0.92, -1);
  return { hero: w, mood: "happy", over: { hero: above(w.pose, w.x, GY, S), granny: above(other, 800, GY, S * 0.92, -1) }, el: (<>
    <Stick x={800} y={GY} s={S * 0.92} face={-1} pose={other} t={t} who="granny" talk={talk("granny")} mood={moodAt(t, [[0, "sad"], [1.6, "surprised"], [2.0, "happy"]])} />
    <Umbrella x={L(a[0], b[0], g)} y={L(a[1], b[1], g)} r={Math.sin(t * 2) * 2 + Math.sin(g * Math.PI) * 8} s={1.25} />
    <Stick x={w.x} y={GY} s={S} pose={w.pose} t={t} talk={talk("hero")} mood={moodAt(t, [[0, "calm"], [0.7, "happy"]])} />
  </>) };
};
const umbrella: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const a = umbAct(t, (w) => talking(scene, t, w));
  return <Stage zoom={1.03 + ramp(t, 0, 2.8) * 0.05} cx={560} cy={1000}><Town t={t} seed={3} rain={1}>{a.el}<Spark x={735} y={1060} p={lin(t, 1.95, 2.5)} /></Town><Says scene={scene} t={t} over={{ hero: [a.over.hero[0], a.over.hero[1] - 215 * (1 - ramp(t, 1.6, 1.95))], granny: [a.over.granny[0], a.over.granny[1] - (t > 1.6 ? 215 : 0)] }} /></Stage>;
};

// ── гордость: входит в дом ──
const pride: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const base = poseAt(t, [[0, POSE.proud], [0.7, POSE.proud], [1.0, POSE.stand], [1.75, POSE.stand], [2.0, POSE.reach]]);
  const w = walk(t, [[0, HX], [0.75, HX], [1.85, 505], [2.35, 505], [2.9, 585]], base, HS);
  const y = HY - ramp(t, 0.75, 1.85) * 72 - ramp(t, 2.35, 2.9) * 20;
  const z = ramp(t, 1.9, 3.35, Easing.in(Easing.cubic));
  const pass = walk(t, [[0, 990], [0.5, 955]], poseAt(t, [[0, POSE.stand], [0.5, POSE.point], [1.4, POSE.cheer]]), HS);
  return (
    <Stage zoom={1.04 + z * 8} cx={L(540, 585, Math.min(1, z * 3))} cy={L(985, G - 150, Math.min(1, z * 3))}>
      <Hill k1={1} k2={1} k3={1} t={t + 5} door={ramp(t, 1.95, 2.4)}>
        <Stick x={pass.x} y={HY + 20} s={HS} face={-1} pose={pass.pose} t={t} who="fan1" mood="happy" talk={talking(scene, t, "fan1")} />
        <Stick x={775} y={HY + 60} s={HS} face={-1} pose={poseAt(t, [[0, POSE.clapA], [0.3, POSE.clapB], [0.6, POSE.clapA], [0.9, POSE.clapB], [1.2, POSE.clapA], [1.6, POSE.proud]])} t={t + 1} who="fan2" mood="happy" talk={talking(scene, t, "fan2")} />
        <Stick x={w.x} y={y} s={HS * (1 - ramp(t, 0.75, 1.85) * 0.06)} pose={w.pose} opacity={1 - ramp(t, 2.5, 2.95)} t={t} mood="smug" />
        <Says scene={scene} t={t} until={2.0} over={{ fan1: [945, HY - 275], fan2: [762, HY - 235] }} />
      </Hill>
    </Stage>
  );
};

// ── внутри ──
const RS = 1.2, RY = 1440;
const inside: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const base = poseAt(t, [[0, POSE.proud], [1.2, POSE.stand], [1.6, POSE.stand], [2.1, POSE.lookUp], [2.7, POSE.lookUp], [3.2, POSE.slump]]);
  const w = walk(t, [[0, 30], [1.4, 400]], base, RS);
  return <Stage bg="#050507" zoom={1.16 - ramp(t, 0, 3.4) * 0.12} cy={960}><g opacity={ramp(t, 0, 0.5)}><Room t={t} cracks={0} open={1 - ramp(t, 1.5, 2.4) * 0.85}><Stick x={w.x} y={RY} s={RS} pose={w.pose} t={t} talk={talking(scene, t, "hero")} mood={moodAt(t, [[0, "smug"], [0.75, "surprised"], [2.0, "worried"]])} /><Says scene={scene} t={t} over={{ hero: above(w.pose, w.x, RY, RS) }} /></Room></g></Stage>;
};
const crack = (n: number): React.FC<SceneProps> => function Crack() {
  const t = useT();
  const from = [POSE.slump, mixPose(POSE.slump, POSE.clutch, 0.6), POSE.clutch][n], to = [mixPose(POSE.slump, POSE.clutch, 0.6), POSE.clutch, mixPose(POSE.clutch, POSE.kneel, 0.75)][n];
  const sh = Math.sin(t * 22) * 7 * (ramp(t, 0.12, 0.2) - ramp(t, 0.3, 0.75));
  return <Stage bg="#050507" zoom={1.1 + n * 0.08 + ramp(t, 0, 1.4) * 0.03} cx={540 + sh - n * 25} cy={980 + n * 25}><Room t={t + 4 + n} cracks={n + ramp(t, 0.12, 0.5, Easing.out(Easing.quad))} dust={lin(t, 0.15, 1.35)}><Stick x={400} y={RY} s={RS} pose={poseAt(t, [[0.1, from], [0.5, to]])} t={t} mood={n === 0 ? "surprised" : n === 1 ? "worried" : "sad"} /></Room></Stage>;
};

// ── мысли ──
const flash = (act: Act, t0: number, seed: number, Thought: React.FC<{ t: number }>, rain = 0): React.FC<SceneProps> => function Flash({ scene }) {
  const t = useT();
  const q = t0 + t * 0.55; // тот же поступок, медленнее
  const { hero, el } = act(q);
  return (
    <Stage zoom={1.02 + ramp(t, 0, 2.8) * 0.03} cy={975}>
      <g style={{ filter: "saturate(0.3) brightness(0.42)" }}><Town t={q} seed={seed} rain={rain}>{el}</Town></g>
      <Stick x={hero.x} y={GY} s={S} pose={hero.pose} t={q} shadow={false} mood={t > 0.7 ? "smug" : "happy"} />
      <Bubble from={headPos(hero.pose, hero.x, GY, S)} t={t} kind="bad" text={linesOf(scene)[0]?.text}><Thought t={t} /></Bubble>
    </Stage>
  );
};
/** Корона — метка героя в его дурных мыслях. */
const Crown: React.FC<{ pose: Pose; x: number; y: number; s: number }> = ({ pose, x, y, s }) => { const h = headPos(pose, x, y, s); return <path transform={`translate(${h[0] + 2} ${h[1] - 74 * s}) rotate(${pose.head * 0.6 + pose.lean * 0.5}) scale(${s * 1.35})`} d="M-30 0L-36-38L-14-18L0-46L14-18L36-38L30 0Z" fill="#ffce7a" />; };
const tBoxes: React.FC<{ t: number }> = ({ t }) => {
  const d = (i: number) => ramp(t, 1.0 + i * 0.12, 1.4 + i * 0.12, fall);
  const hp = poseAt(t, [[0.8, POSE.crossed], [1.7, POSE.crossed], [2.1, POSE.proud]]);
  const o = poseAt(t, [[0.9, POSE.hold], [1.25, POSE.fling], [1.6, POSE.lying]]);
  return (<g>
    <path d="M-330 235H330" stroke="#d8505a" strokeWidth={6} opacity={0.6} />
    {/* герой на пьедестале */}
    <path d="M-270 235V100H-90V235Z" fill="#7a2630" /><path d="M-270 100H-90V120H-270Z" fill="#a83a46" />
    <Stick x={-180} y={98} s={0.76} pose={hp} t={t} shadow={false} mood="smug" /><Crown pose={hp} x={-180} y={98} s={0.76} />
    <Stick x={150} y={232} s={0.74} pose={o} who="courier" mood="sad" t={t} shadow={false} />
    {[0, 1, 2].map((i) => <Box key={i} s={0.62} x={L(210, [130, 235, 205][i], d(i))} y={L(60 - i * 58, [205, 205, 148][i], d(i))} r={d(i) * [80, 190, 20][i]} />)}
  </g>);
};
const tDraw: React.FC<{ t: number }> = ({ t }) => {
  const tear = ramp(t, 1.0, 1.35, Easing.out(Easing.cubic));
  return (<g>
    <path d="M-330 235H330" stroke="#d8505a" strokeWidth={6} opacity={0.6} />
    <Drawing x={200} y={-175 + tear * 30} s={0.95} tear={Math.max(0.001, tear)} />
    <Stick x={215} y={232} s={0.74} face={-1} pose={poseAt(t, [[0.9, POSE.stand], [1.5, POSE.slump], [2.1, POSE.kneel]])} who="artist" mood="sad" t={t} shadow={false} />
    {[-335, -210, -75].map((x, i) => { const s = Math.sin((t * 2.2 + i * 0.3) * Math.PI * 2) * 5; const q = mixPose(POSE.point, POSE.bend, i === 1 ? 0.35 : 0.08); return <g key={x}><Stick x={x} y={232 + s} s={0.74} pose={q} who={(["fan1", "fan2", "hero"] as Who[])[i]} mood="happy" t={t} shadow={false} />{i === 2 ? <Crown pose={q} x={x} y={232 + s} s={0.74} /> : null}</g>; })}
  </g>);
};
const tUmb: React.FC<{ t: number }> = ({ t }) => {
  const b = t > 1.15 ? 1 : 0;
  const o = poseAt(t, [[1.0, POSE.umb], [1.35, mixPose(POSE.umb, POSE.fling, 0.35)], [1.9, mixPose(POSE.umb, POSE.cold, 0.8)]]);
  const h = handPos(o, 90, 232, 0.72);
  const hp = poseAt(t, [[1.2, POSE.stand], [1.6, POSE.crossed]]);
  return (<g>
    <path d="M-330 235H330" stroke="#d8505a" strokeWidth={6} opacity={0.6} />
    <ellipse cx={95} cy={238} rx={40 + 150 * ramp(t, 1.3, 2.5)} ry={13} fill="#6f86bd" opacity={b * 0.8} />
    <g fill="#8c98b8" transform="translate(0 42)"><ellipse cx={100} cy={-240} rx={150} ry={42} /><ellipse cx={70} cy={-272} rx={78} ry={46} /><ellipse cx={145} cy={-265} rx={62} ry={38} /></g>
    <Rain t={t} x={-10} w={230} y={-180} h={b ? 400 : 60} n={26} o={1.8} />
    <Stick x={90} y={232} s={0.72} pose={o} who="granny" mood="sad" t={t} shadow={false} />
    <Umbrella x={h[0]} y={h[1]} s={0.72} broken={b} r={b * 24 * ramp(t, 1.15, 1.5)} />
    <Stick x={-220} y={232} s={0.72} pose={hp} t={t} shadow={false} mood="smug" /><Crown pose={hp} x={-220} y={232} s={0.72} />
  </g>);
};

// ── осознание: дом в разрезе ──
const cutaway: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const c = ramp(t, 0.6, 1.8);
  return (
    <Stage zoom={1.02 + ramp(t, 0.4, 3.6) * 0.16} cx={L(540, 590, ramp(t, 0.4, 3.6))} cy={L(985, 1040, ramp(t, 0.4, 3.6))}>
      <Hill k1={1} k2={1} k3={1} t={t + 9} cut={c} inside={<CutRoom><Stick x={150} y={-24} s={0.95} pose={POSE.sit} t={t} shadow={false} mood="sad" talk={talking(scene, t, "hero")} /></CutRoom>} />
      <Says scene={scene} t={t} over={{ hero: [770, G - 215] }} right={960} />
    </Stage>
  );
};

// ── искренний поступок, никто не видит ──
const sincere: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const base = poseAt(t, [[0, POSE.stand], [0.75, POSE.stand], [1.15, POSE.bend], [1.3, POSE.bend], [1.9, POSE.high], [2.25, POSE.high], [2.7, POSE.stand], [3.4, POSE.lookUp]]);
  const w = walk(t, [[0, 30], [0.85, 235], [1.3, 235], [1.9, 385], [2.4, 385], [2.95, 320]], base, S, t < 0.7 || t > 2.6);
  const h = handPos(w.pose, w.x, GY, S);
  const one = ramp(t, 1.1, 1.3), put = ramp(t, 1.9, 2.2);
  const dx = L(L(345, h[0] + 20, one), EX, put), dy = L(L(GY - 14, h[1] - 10, one), GY - 269, put);
  return (
    <Stage zoom={1.02 + ramp(t, 0, 4.4) * 0.04} cy={975}>
      <g><Town t={t} seed={4}>
        <Easel x={EX} y={GY + 6} />
        <Stick x={830} y={GY} s={S} face={-1} pose={POSE.asleep} t={t} who="artist" mood="sleep" />
        <Stick x={w.x} y={GY} s={S} pose={w.pose} t={t} mood={moodAt(t, [[0, "calm"], [0.5, "surprised"], [1.3, "calm"], [2.2, "happy"]])} />
        <Drawing x={dx} y={dy} r={L(L(84, 10, one), 0, put)} s={L(0.9, 1, put)} />
      </Town></g>
      <Bubble from={headPos(w.pose, w.x, GY, S)} t={t} at={1.95} kind="good" text={linesOf(scene)[0]?.text} textAt={2.5}>
        <path d="M-330 235H330" stroke="#ffce7a" strokeWidth={6} opacity={0.6} />
        <path d="M-10 235V120H190V235Z" fill="#a8742c" /><path d="M-10 120H190V138H-10Z" fill="#d79a45" />
        <Stick x={60} y={118} s={0.72} pose={mixPose(POSE.cheer, POSE.proud, 0.15 + 0.15 * Math.sin(t * 3))} t={t} shadow={false} who="artist" mood="happy" />
        <Drawing x={215} y={-60} s={0.72} r={6} />
        {[-310, -215, -115].map((x, i) => <Stick key={x} x={x} y={232 - Math.abs(Math.sin(t * 3.4 + i)) * 16} s={0.62} pose={mixPose(POSE.clapA, POSE.cheer, i === 1 ? 1 : 0.5 + 0.5 * Math.sin(t * 5 + i))} t={t} shadow={false} who={(["fan1", "courier", "fan2"] as Who[])[i]} mood="happy" />)}
      </Bubble>
    </Stage>
  );
};
const mend: React.FC<SceneProps> = ({ scene }) => {
  const t = useT();
  const { title = [], titleAt = 1.2 } = ((scene as { data?: { title?: string[]; titleAt?: number } }).data ?? {});
  const fix = ramp(t, 0.55, 1.25, Easing.out(Easing.back(1.1)));
  return (
    <Stage bg="#050507" iris={[330, 900]} zoom={1.12 - ramp(t, 0, 3.8) * 0.08} cy={970} over={title.map((s, i) => { const p = ramp(t, titleAt + i * 0.6, titleAt + 0.4 + i * 0.6, Easing.out(Easing.cubic)); return <text key={i} x={540} y={300 + i * 104 + (1 - p) * 26} opacity={p} textAnchor="middle" fontFamily="Rubik" fontWeight={800} fontSize={84} fill={i ? "#ffce7a" : "#fff"} stroke="#0a0806" strokeWidth={16} strokeLinejoin="round" paintOrder="stroke">{s}</text>; })}>
      <Room t={t + 12} cracks={3} fix={t < 0.5 ? 0 : Math.max(0.001, fix)} lamp={ramp(t, 1.45, 2.6)}>
        <Stick x={330} y={RY} s={RS} pose={poseAt(t, [[0, POSE.slump], [0.6, POSE.slump], [1.1, POSE.stand], [1.6, POSE.stand], [2.4, POSE.lookUp]])} t={t} mood={moodAt(t, [[0, "sad"], [0.7, "surprised"], [1.7, "happy"]])} />
      </Room>
    </Stage>
  );
};

export const shots = {
  hook, help, house1: grow(1, [690, 900]), praise, house2: grow(2, [600, 1000]), umbrella, house3: grow(3, [760, 950]), pride, inside,
  think1: flash(boxesAct, 1.75, 1, tBoxes), crack1: crack(0), think2: flash(drawAct, 1.1, 2, tDraw), crack2: crack(1), think3: flash(umbAct, 1.5, 3, tUmb, 1), crack3: crack(2),
  cutaway, sincere, mend,
};
