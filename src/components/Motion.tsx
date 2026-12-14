// Моушн-кит: общие приёмы моушн-дизайна для всех стилей.
// Всё детерминировано (кадры рендерятся параллельно): только useCurrentFrame, spring, noise, rand.
// Правила: колебания с периодом ≥ 2 c, без вспышек крупных областей (WCAG 2.3.1).
import React, { useMemo } from "react";
import { Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { useAudioData, visualizeAudio, type AudioData } from "@remotion/media-utils";
import { rand } from "../engine/anim";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Кривые: out — быстрый старт и долгое мягкое торможение (основная), back — с перелётом, whip — для переходов. */
export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  whip: Easing.bezier(0.76, 0, 0.24, 1),
  back: Easing.bezier(0.34, 1.56, 0.64, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
};

/** 0→1 за dur кадров после delay. */
export const tween = (frame: number, delay: number, dur: number, easing = EASE.out) =>
  interpolate(frame, [delay, delay + Math.max(1, dur)], [0, 1], { ...clamp, easing });

/** Пружины: snappy — быстро и почти без перелёта, pop — с заметным перелётом, soft — плавно. */
export const SPRINGS = {
  snappy: { damping: 20, stiffness: 200, mass: 0.6 },
  pop: { damping: 11, stiffness: 160, mass: 0.6 },
  soft: { damping: 26, stiffness: 90, mass: 1 },
} as const;

export const usePop = (delay = 0, kind: keyof typeof SPRINGS = "pop") => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: SPRINGS[kind] });
};

/** Органичный дрейф на шуме: значения −1..1, очень медленно (speed ≈ 0.15–0.4 оборота в секунду). */
export const drift = (seed: string | number, frame: number, fps: number, speed = 0.25) => ({
  x: noise2D(`${seed}x`, (frame / fps) * speed, 0),
  y: noise2D(`${seed}y`, 0, (frame / fps) * speed),
});

/** Обёртка «никогда не стоит на месте»: мягкое парение по шуму. */
export const Float: React.FC<{ seed?: string | number; amp?: number; rotate?: number; speed?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  seed = 0,
  amp = 10,
  rotate = 0,
  speed = 0.25,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = drift(seed, frame, fps, speed);
  return <div style={{ transform: `translate(${d.x * amp}px, ${d.y * amp}px) rotate(${d.x * rotate}deg)`, ...style }}>{children}</div>;
};

/** Текст по словам «из-под маски»: каждое слово выезжает снизу из-за невидимой линии. */
export const MaskWords: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  dur?: number;
  style?: React.CSSProperties;
  wordStyle?: (i: number, word: string) => React.CSSProperties | undefined;
  align?: "center" | "left";
  gap?: number;
}> = ({ text, delay = 0, stagger = 3, dur = 14, style, wordStyle, align = "center", gap = 0.28 }) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const size = typeof style?.fontSize === "number" ? style.fontSize : 60;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start", columnGap: size * gap, ...style }}>
      {words.map((w, i) => {
        const p = tween(frame, delay + i * stagger, dur);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.08em", marginBottom: "-0.08em" }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 110}%) rotate(${(1 - p) * 6}deg)`, transformOrigin: "left bottom", whiteSpace: "nowrap", ...wordStyle?.(i, w) }}>
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Маркер: плашка «прорисовывается» слева направо за текстом. */
export const Marker: React.FC<{ color: string; delay?: number; dur?: number; children: React.ReactNode; style?: React.CSSProperties; pad?: number }> = ({
  color,
  delay = 0,
  dur = 12,
  children,
  style,
  pad = 0.12,
}) => {
  const frame = useCurrentFrame();
  const p = tween(frame, delay, dur, EASE.inOut);
  return (
    <span
      style={{
        display: "inline-block",
        padding: `0 ${pad}em`,
        backgroundImage: `linear-gradient(${color}, ${color})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${p * 100}% 100%`,
        backgroundPosition: "left center",
        borderRadius: "0.08em",
        ...style,
      }}
    >
      {children}
    </span>
  );
};

/** Линия, которая прорисовывается (подчёркивание/разделитель). */
export const DrawLine: React.FC<{ width: number; thickness: number; color: string; delay?: number; dur?: number; align?: "left" | "center"; style?: React.CSSProperties }> = ({
  width,
  thickness,
  color,
  delay = 0,
  dur = 14,
  align = "center",
  style,
}) => {
  const frame = useCurrentFrame();
  const p = tween(frame, delay, dur, EASE.inOut);
  return (
    <div style={{ width, height: thickness, display: "flex", justifyContent: align === "center" ? "center" : "flex-start", ...style }}>
      <div style={{ width: width * p, height: thickness, background: color, borderRadius: thickness }} />
    </div>
  );
};

/** Вспышка частиц (не яркости): точки и штрихи разлетаются из центра и гаснут. */
export const Burst: React.FC<{
  size: number;
  colors: string[];
  delay?: number;
  count?: number;
  seed?: number;
  dur?: number;
  thickness?: number;
  style?: React.CSSProperties;
}> = ({ size, colors, delay = 0, count = 12, seed = 1, dur = 22, thickness = 8, style }) => {
  const frame = useCurrentFrame();
  const t = (frame - delay) / dur;
  if (t <= 0 || t >= 1) return null;
  const p = EASE.out(t);
  const fade = interpolate(t, [0.5, 1], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, pointerEvents: "none", ...style }}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2 + rand(seed * 31 + i) * 0.5;
        const r0 = size * 0.32;
        const r = r0 + (size * 0.5 - r0) * p * (0.75 + rand(seed + i * 7) * 0.5);
        const len = thickness * (i % 2 ? 1 : 2.6) * (1 - p * 0.6);
        const c = colors[i % colors.length];
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: Math.cos(a) * r - len / 2,
              top: Math.sin(a) * r - thickness / 2,
              width: len,
              height: thickness,
              borderRadius: thickness,
              background: c,
              opacity: fade,
              transform: `rotate(${(a * 180) / Math.PI}deg)`,
            }}
          />
        );
      })}
    </div>
  );
};

/** Расходящиеся кольца (тонкие контуры). period ≥ 30 кадров, чтобы не рябило. */
export const Rings: React.FC<{ size: number; color: string; delay?: number; period?: number; count?: number; thickness?: number; opacity?: number }> = ({
  size,
  color,
  delay = 0,
  period = 45,
  count = 3,
  thickness = 4,
  opacity = 0.5,
}) => {
  const frame = useCurrentFrame() - delay;
  if (frame < 0) return null;
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const local = frame - (i * period) / count;
        if (local < 0) return null;
        const t = (local % period) / period;
        const s = size * (0.45 + 0.55 * EASE.out(t));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: -s / 2,
              top: -s / 2,
              width: s,
              height: s,
              borderRadius: "50%",
              border: `${thickness}px solid ${color}`,
              opacity: opacity * (1 - t),
              boxSizing: "border-box",
            }}
          />
        );
      })}
    </div>
  );
};

/** Музыка, которая играет под сценой (из ScenarioVideo): файл и абсолютный кадр начала трека. */
export interface SceneMusic {
  file: string;
  from: number;
}

/** Уровни музыки по полосам (0..1): лог-шкала частот, sqrt-яркость, мгновенная атака и спад ~8 кадров (без дрожи). */
const computeLevels = (data: AudioData, fps: number, frame: number, sceneStart: number, from: number, bands: number) => {
  const len = Math.max(1, Math.floor(data.durationInSeconds * fps));
  const raw = (f: number) => {
    const abs = sceneStart + f - from;
    const af = ((abs % len) + len) % len;
    return visualizeAudio({ fps, frame: af, audioData: data, numberOfSamples: 64, optimizeFor: "speed" });
  };
  const REL = 8;
  const out: number[] = new Array(bands).fill(0);
  for (let k = 0; k <= REL; k++) {
    const fr = raw(frame - k);
    const w = 1 - k / (REL + 1);
    for (let b = 0; b < bands; b++) {
      const lo = Math.floor(Math.pow(b / bands, 1.7) * 44);
      const hi = Math.max(lo + 1, Math.floor(Math.pow((b + 1) / bands, 1.7) * 44));
      let sum = 0;
      for (let q = lo; q < hi; q++) sum += fr[q];
      const v = Math.min(1, Math.sqrt((sum / (hi - lo)) * (3 + b * 0.5)));
      out[b] = Math.max(out[b], v * w);
    }
  }
  return out;
};

const fakeLevels = (frame: number, fps: number, bands: number) =>
  Array.from({ length: bands }, (_, i) => 0.4 + 0.3 * noise2D("eq", i * 0.4, (frame / fps) * 0.9));

type LevelsFn = (lv: number[]) => React.ReactNode;

const AudioSpectrum: React.FC<{ music: SceneMusic; sceneStart: number; bands: number; children: LevelsFn }> = ({ music, sceneStart, bands, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const data = useAudioData(staticFile(`music/${music.file}`));
  const lv = useMemo(
    () => (data ? computeLevels(data, fps, frame, sceneStart, music.from, bands) : new Array(bands).fill(0)),
    [data, fps, frame, sceneStart, music.from, bands],
  );
  return <>{children(lv)}</>;
};

const FakeSpectrum: React.FC<{ bands: number; children: LevelsFn }> = ({ bands, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <>{children(fakeLevels(frame, fps, bands))}</>;
};

/** Уровни музыки сцены: <Spectrum music={music} sceneStart={start} bands={16}>{(lv) => …}</Spectrum>. Без музыки — мягкий шум. */
export const Spectrum: React.FC<{ music?: SceneMusic; sceneStart: number; bands?: number; children: LevelsFn }> = ({ music, sceneStart, bands = 16, children }) =>
  music ? (
    <AudioSpectrum music={music} sceneStart={sceneStart} bands={bands}>
      {children}
    </AudioSpectrum>
  ) : (
    <FakeSpectrum bands={bands}>{children}</FakeSpectrum>
  );

/** Эквалайзер: столбики двигаются под музыку сцены. Маленькая площадь — без вспышек. */
export const Equalizer: React.FC<{
  music?: SceneMusic;
  sceneStart: number;
  width: number;
  height: number;
  bands?: number;
  colors: string[];
  delay?: number;
  mirror?: boolean;
  radius?: number;
  glow?: string;
}> = ({ music, sceneStart, width, height, bands = 16, colors, delay = 0, mirror = false, radius, glow }) => {
  const frame = useCurrentFrame();
  const bw = (width / bands) * 0.62;
  return (
    <Spectrum music={music} sceneStart={sceneStart} bands={bands}>
      {(levels) => (
        <div style={{ position: "relative", width, height, display: "flex", alignItems: mirror ? "center" : "flex-end", justifyContent: "space-between" }}>
          {levels.map((v, i) => {
            const appear = tween(frame, delay + i * 1.2, 14);
            const h = Math.max(bw, height * (0.12 + 0.88 * v) * appear);
            return <div key={i} style={{ width: bw, height: h, borderRadius: radius ?? bw / 2, background: colors[i % colors.length], boxShadow: glow ? `0 0 ${bw}px ${glow}` : undefined }} />;
          })}
        </div>
      )}
    </Spectrum>
  );
};

/** Пульс в такт (0..1, басы) — для лёгкого «дыхания» масштаба ≤ 4%: <Pulse music={music} sceneStart={start}>{(e) => …}</Pulse>. */
export const Pulse: React.FC<{ music?: SceneMusic; sceneStart: number; children: (energy: number) => React.ReactNode }> = ({ music, sceneStart, children }) => (
  <Spectrum music={music} sceneStart={sceneStart} bands={6}>
    {(lv) => children(Math.min(1, lv[0] * 0.6 + lv[1] * 0.4))}
  </Spectrum>
);
