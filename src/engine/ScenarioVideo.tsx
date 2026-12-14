import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig } from "remotion";
import { SceneTransition, Subtitles } from "../components";
import { resolveTransition } from "../components/Transition";
import type { SceneMusic } from "../components/Motion";
import { ensureFonts } from "./fonts";
import { makeGenericScenes } from "./generic-scenes";
import { FORMATS, makeLayout } from "./layout";
import { getStyle } from "./registry";
import type { Theme } from "./style";
import type { Scenario } from "./types";

export const DEFAULT_FPS = 30;

export const sceneFrames = (sc: Scenario) => {
  const fps = sc.fps ?? DEFAULT_FPS;
  let from = 0;
  return sc.scenes.map((s) => {
    const dur = Math.max(15, Math.round(s.duration * fps));
    const r = { from, dur };
    from += dur;
    return r;
  });
};

export const calculateMetadata = ({ props }: { props: Scenario }) => {
  const fps = props.fps ?? DEFAULT_FPS;
  const frames = sceneFrames(props);
  const total = frames.reduce((a, f) => a + f.dur, 0);
  const { width, height } = FORMATS[props.format] ?? FORMATS["9:16"];
  return { fps, width, height, durationInFrames: Math.max(1, total) };
};

/** Громкость музыки с приглушением под голосом (плавные склоны 0.25 c). */
const musicVolume = (t: number, base: number, duck: number, speech: [number, number][], total: number) => {
  const ramp = 0.25;
  let k = 0;
  for (const [s, e] of speech) {
    if (t >= s - ramp && t <= e + ramp) {
      const v = t < s ? (t - (s - ramp)) / ramp : t > e ? 1 - (t - e) / ramp : 1;
      k = Math.max(k, v);
    }
  }
  const fadeIn = interpolate(t, [0, 0.6], [0, 1], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(t, [total - 1.2, total], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (base + (duck - base) * k) * fadeIn * fadeOut;
};

export const ScenarioVideo: React.FC<Scenario> = (sc) => {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const style = getStyle(sc.style);
  ensureFonts(style);
  const layout = makeLayout(width, height);
  const theme: Theme = { ...style.theme, ...(sc.theme as Partial<Theme>) };
  const generic = useMemo(() => makeGenericScenes(style.Panel), [style]);
  const frames = sceneFrames(sc);
  const total = durationInFrames / fps;

  const voiceTrack = sc.voice && sc.voice.mode !== "none" ? sc.voice.track : undefined;
  const speech: [number, number][] =
    sc.voice?.speech ?? (sc.captions?.length ? sc.captions.map((w) => [w.start, w.end] as [number, number]) : []);
  const musicFile = sc.music === null ? undefined : (sc.music?.file ?? style.music);
  const musicBase = sc.music?.volume ?? 0.35;
  const musicDuck = sc.music?.duck ?? 0.1;
  const Bg = style.Background;
  const transitions = sc.scenes.map((scene, i) => resolveTransition(scene.transition ?? style.transition, i));
  // нахлёст сцен = длина входа (обе сцены видны во время перехода)
  const overlap = style.enterFrames;
  const sceneMusic = useMemo(() => musicPerScene(sc, frames, fps, musicFile), [sc, frames, fps, musicFile]);
  const Overlay = style.Overlay;

  return (
    <AbsoluteFill style={{ background: theme.bg, fontFamily: theme.fontBody, color: theme.fg }}>
      {Bg ? <Bg theme={theme} layout={layout} /> : null}
      {sc.scenes.map((scene, i) => {
        const Cmp = (scene.type === "shot" ? style.shots?.[scene.shot] : undefined) ?? style.scenes[scene.type] ?? generic[scene.type] ?? MissingShot;
        const { from, dur } = frames[i];
        const last = i === sc.scenes.length - 1;
        const enter = transitions[i];
        const ov = last ? 0 : overlap;
        return (
          <Sequence key={i} from={from} durationInFrames={dur + ov} name={`${i + 1}. ${scene.type}`}>
            <SceneTransition
              type={enter}
              exit={last ? null : transitions[i + 1]}
              durationInFrames={dur}
              enterFrames={style.enterFrames}
              overlap={ov}
              camera={style.camera ?? 1}
              index={i}
            >
              <Cmp
                scene={scene}
                theme={scene.accent ? { ...theme, accent: scene.accent } : theme}
                layout={layout}
                durationInFrames={dur}
                index={i}
                total={sc.scenes.length}
                start={from}
                music={sceneMusic[i]}
              />
            </SceneTransition>
          </Sequence>
        );
      })}
      {Overlay ? <Overlay theme={theme} layout={layout} /> : null}
      {sc.subtitles && sc.captions?.length ? (
        <Subtitles words={sc.captions} theme={theme} layout={layout} position={style.subtitles?.position} box={style.subtitles?.box ?? true} active={style.subtitles?.active} />
      ) : null}
      {(sc.sfx ?? []).map((x, k) => (
        <Sequence key={`sfx${k}`} from={Math.round(x.at * fps)} durationInFrames={x.dur ? Math.max(1, Math.round(x.dur * fps)) : undefined} name={`sfx: ${x.file}`}>
          <Audio src={staticFile(`music/${x.file}`)} volume={x.volume ?? 1} />
        </Sequence>
      ))}
      {voiceTrack ? <Audio src={staticFile(voiceTrack)} volume={sc.voice?.volume ?? 1} /> : null}
      {musicFile && sc.music?.cues?.length ? (
        <MusicCues cues={sc.music.cues} fallback={musicFile} frames={frames} fps={fps} total={total} base={musicBase} duck={musicDuck} speech={voiceTrack ? speech : []} />
      ) : musicFile ? (
        <Audio
          src={staticFile(`music/${musicFile}`)}
          loop
          volume={(f) => musicVolume(f / fps, musicBase, voiceTrack ? musicDuck : musicBase, voiceTrack ? speech : [], total)}
        />
      ) : null}
    </AbsoluteFill>
  );
};

const MissingShot: React.FC<{ scene: { type: string; shot?: string } }> = ({ scene }) => (
  <AbsoluteFill style={{ background: "#300", color: "#fff", alignItems: "center", justifyContent: "center", fontSize: 60 }}>Нет кадра: {scene.shot ?? scene.type}</AbsoluteFill>
);

/** Какой трек играет под каждой сценой и с какого кадра он начался (для эквалайзера). */
const musicPerScene = (sc: Scenario, frames: { from: number; dur: number }[], fps: number, fallback?: string): (SceneMusic | undefined)[] => {
  if (!fallback) return frames.map(() => undefined);
  const cues = sc.music?.cues?.length ? [...sc.music.cues].sort((a, b) => a.scene - b.scene) : [];
  if (!cues.length) return frames.map(() => ({ file: fallback, from: 0 }));
  if (cues[0].scene > 0) cues.unshift({ file: fallback, scene: 0 });
  const xf = Math.round(XF * fps);
  return frames.map((_, i) => {
    let k = 0;
    cues.forEach((c, j) => {
      if (c.scene <= i) k = j;
    });
    const start = frames[Math.min(cues[k].scene, frames.length - 1)].from;
    return { file: cues[k].file, from: Math.max(0, start - (k ? xf : 0)) };
  });
};

/** Музыка с переключением по сценам: каждый cue играет со своей сцены до следующего, кроссфейд XF секунд. */
const XF = 0.5;
const MusicCues: React.FC<{
  cues: NonNullable<NonNullable<Scenario["music"]>["cues"]>;
  fallback: string;
  frames: { from: number; dur: number }[];
  fps: number;
  total: number;
  base: number;
  duck: number;
  speech: [number, number][];
}> = ({ cues, fallback, frames, fps, total, base, duck, speech }) => {
  const sorted = [...cues].sort((a, b) => a.scene - b.scene);
  if (sorted[0].scene > 0) sorted.unshift({ file: fallback, scene: 0 });
  const totalFrames = Math.round(total * fps);
  return (
    <>
      {sorted.map((c, i) => {
        const start = frames[Math.min(c.scene, frames.length - 1)].from;
        const next = sorted[i + 1];
        const end = next ? frames[Math.min(next.scene, frames.length - 1)].from : totalFrames;
        const xf = Math.round(XF * fps);
        const from = Math.max(0, start - (i ? xf : 0));
        const dur = Math.min(totalFrames, end + (next ? xf : 0)) - from;
        const b = c.volume ?? base;
        const d = c.duck ?? duck;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`music: ${c.file}`}>
            <Audio
              src={staticFile(`music/${c.file}`)}
              loop
              volume={(f) => {
                const tAbs = (from + f) / fps;
                const fadeIn = i ? interpolate(f, [0, xf], [0, 1], { extrapolateRight: "clamp" }) : 1;
                const fadeOut = next ? interpolate(f, [dur - xf, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
                return musicVolume(tAbs, b, speech.length ? d : b, speech, total) * fadeIn * fadeOut;
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
