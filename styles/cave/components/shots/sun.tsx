// Кадр «sun» (36.17–39.70 с): общий план, он стоит на зелёном холме под солнцем и медленно поднимает руки.
// Позади в скалах маленький тёмный вход в пещеру. Трава и деревья на ветру, облака плывут, птицы.
// Титр «Всё это время — тени» (тёмный на ярком небе) проявляется 12→38 (36.6→37.4 с). Руки: 14→84 (36.6→39.0 с).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE, tween } from "../../../../src/components/Motion";
import { Figure, POSES, Title, blendPose } from "../World";
import { Birds, DriftClouds, Flowers, Grass, Hill, OUT, RockOutcrop, Sky, Sun, Tree, ridge, type CloudItem } from "../outdoor/Nature";

const MAN_X = 430;
const frontY = (x: number) => ridge(x, 1232, 14, 81, 0.003) + Math.pow((x - MAN_X) / 600, 2) * 280;
const midY = (x: number) => ridge(x, 1175, 30, 82, 0.002) - (x - 540) * 0.1;

const CLOUDS: CloudItem[] = [
  { x: 230, y: 470, w: 440, seed: 11, opacity: 0.9 },
  { x: 1010, y: 300, w: 300, seed: 12, opacity: 0.85 },
  { x: 260, y: 900, w: 330, seed: 13 },
  { x: 1010, y: 1000, w: 250, seed: 14 },
];

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const arms = tween(f, 14, 70, EASE.inOut);
  const pose = blendPose(POSES.stand, { ...POSES.arms_up, armNear: [160, 8], armFar: [126, 16], head: -16 }, arms);
  const title = (scene.data?.title as string | undefined) ?? "";
  const tp = tween(f, 12, 26);
  const layer = (k: number): React.CSSProperties => ({ position: "absolute", inset: 0, transform: `translateX(${-t * k}px)` });
  const manY = frontY(MAN_X) + 4;
  return (
    <AbsoluteFill style={{ background: OUT.skyMid, overflow: "hidden" }}>
      <Sky top={0} height={1500} colors={["#3A93EA", "#5FAEF2", "#9ED3FA", "#DDF3FF"]} />
      <Sun x={800} y={640} r={80} seed={4} />
      <DriftClouds items={CLOUDS} speed={12} />
      <Birds count={5} y0={560} y1={760} x0={930} speed={-85} seed={29} size={20} spacing={70} />
      {/* дальние горы в дымке */}
      <div style={layer(2)}>
        <Hill id="sun-far" y={1075} amp={85} seed={14} colors={OUT.far} bottom={1500} blur={2} />
        <div style={{ position: "absolute", left: -80, width: 1240, top: 980, height: 300, background: "linear-gradient(180deg, rgba(234,247,255,0) 0%, rgba(234,247,255,0.6) 65%, rgba(234,247,255,0) 100%)" }} />
      </div>
      {/* средний холм со скалами и входом в пещеру */}
      <div style={layer(5)}>
        <Hill id="sun-mid" y={1175} amp={30} seed={82} freq={0.002} shape={(x) => -(x - 540) * 0.1} colors={OUT.hill} bottom={1700} rim="#E8FFB0" rimOpacity={0.3} texture={0.35} />
        <Tree x={150} y={midY(150) + 6} h={130} seed={51} sway={0.5} shadow={false} />
        <Tree x={250} y={midY(250) + 4} h={100} seed={52} sway={0.5} shadow={false} />
        <RockOutcrop id="sun-rock" x={905} y={midY(905) + 18} w={330} h={210} seed={6} light={1} mouth={{ x: 880, w: 74, h: 96 }} />
        <Grass id="sun-rockg" y={(x) => midY(x) + 22} x0={720} x1={1120} count={70} h={[14, 34]} seed={83} width={3} />
        <Grass id="sun-midg" y={midY} x0={-60} x1={760} count={110} h={[12, 26]} depth={40} seed={84} width={2.6} />
      </div>
      {/* ближний холм, где он стоит */}
      <div style={layer(10)}>
        <Hill id="sun-front" y={1232} amp={14} seed={81} freq={0.003} shape={(x) => Math.pow((x - MAN_X) / 600, 2) * 280} colors={[OUT.hillNear[0], "#4DAA2E", OUT.hillNear[1], "#1F5E17"]} bottom={2000} rim="#E4FFA8" rimOpacity={0.55} texture={0.5} />
        <Tree x={70} y={frontY(70) + 40} h={660} seed={13} light={1} />
        {/* его тень на траве (солнце справа) */}
        <div style={{ position: "absolute", left: MAN_X - 250, top: manY - 14, width: 260, height: 30, borderRadius: "50%", background: "radial-gradient(ellipse at 85% 50%, rgba(15,50,10,0.55), rgba(15,50,10,0) 70%)" }} />
        <Grass id="sun-fg1" y={frontY} x0={-60} x1={1140} count={720} h={[20, 52]} depth={560} seed={85} width={3} colors={[OUT.grass[1], OUT.grass[2], OUT.grass[3], OUT.grass[0]]} />
        <Flowers y={(x) => frontY(x) + 30} x0={-20} x1={1100} depth={460} count={46} seed={86} size={13} stem={[24, 54]} />
        <Figure x={MAN_X} y={manY} h={340} pose={pose} facing={1} color="#1f150e" rim="#FFF2C4" rimDir={1} rimWidth={3} robe />
        <Grass id="sun-fg2" y={(x) => frontY(x) + 2} x0={MAN_X - 90} x1={MAN_X + 90} count={40} h={[14, 30]} seed={87} width={3} />
      </div>
      {/* передний план: высокая трава внизу (за плашкой субтитров) */}
      <div style={layer(16)}>
        <Grass id="sun-fg3" y={1790} depth={160} count={150} h={[90, 210]} seed={88} width={6} />
        <Flowers y={1800} depth={140} count={14} seed={89} size={20} stem={[70, 150]} />
      </div>
      {/* тёплый солнечный свет */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 45% at 74% 33%, rgba(255,232,170,0.35), rgba(255,232,170,0) 70%)", mixBlendMode: "screen", pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 60%, rgba(10,40,20,0.28) 100%)", pointerEvents: "none" }} />
      {title && <Title text={title} p={tp} top={270} size={100} dark />}
    </AbsoluteFill>
  );
};
export default Shot;
