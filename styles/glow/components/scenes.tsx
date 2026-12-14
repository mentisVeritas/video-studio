import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Burst, Caption, Chart, Counter, Crowd, EASE, Float, Icon, MaskWords, Person, Rings, Spectrum, tween, usePop } from "../../../src/components";
import type { Pose } from "../../../src/components";
import { fitNumber } from "../../../src/engine/generic-scenes";
import type { SceneProps } from "../../../src/engine/style";
import type { ChartScene, CompareScene, CounterScene, CtaScene, PeopleScene, StatementScene, TitleScene } from "../../../src/engine/types";
import { GlowText, Ground, Label, Motes, Pill, Sparkles, Spotlight, breath, glowWordAt, groundY } from "./Decor";
import { DrawCircle, RadialBars, SideBars, SpikeRing, WaveLines, bassOf } from "./Viz";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
type L = SceneProps["layout"];

const Top: React.FC<{ layout: L; children: React.ReactNode; gap?: number }> = ({ layout, children, gap }) => (
  <div
    style={{
      position: "absolute",
      top: layout.safe.top,
      left: layout.safe.left,
      right: layout.safe.right,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: gap ?? 34 * layout.u,
    }}
  >
    {children}
  </div>
);

/** Фигура, стоящая на линии земли. */
const Standing: React.FC<{ layout: L; x: number; h: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ layout, x, h, children, style }) => (
  <div style={{ position: "absolute", left: x - h * 0.25, top: groundY(layout) - h, width: h * 0.5, height: h, ...style }}>{children}</div>
);

const Below: React.FC<{ layout: L; children: React.ReactNode }> = ({ layout, children }) => (
  <div
    style={{
      position: "absolute",
      top: groundY(layout) + 60 * layout.u,
      left: layout.safe.left,
      right: layout.safe.right,
      display: "flex",
      justifyContent: "center",
    }}
  >
    {children}
  </div>
);

/** Точка-якорь: дочерние Rings/Burst центрируются в (x, y). */
const At: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>{children}</div>
);

/** Подпись под землёй: слова выезжают из-под маски, серым. */
const SubLine: React.FC<{ text: string; layout: L; theme: SceneProps["theme"]; delay: number; color?: string }> = ({ text, layout, theme, delay, color }) => (
  <Below layout={layout}>
    <MaskWords
      text={text}
      delay={delay}
      stagger={3}
      dur={16}
      style={{ fontFamily: theme.fontBody, fontWeight: 600, fontSize: layout.text.body, color: color ?? theme.muted, maxWidth: layout.content.width, lineHeight: 1.15 }}
    />
  </Below>
);

/** Иконка glow: контур прорисовывается светящимся штрихом → свечение расцветает → мягкая посадка 0.9→1. */
const GlowIcon: React.FC<{ name: string; x: number; y: number; size: number; delay: number; glow: number; pulse?: number; strokeWidth?: number }> = ({
  name,
  x,
  y,
  size,
  delay,
  glow,
  pulse = 0,
  strokeWidth = 1.5,
}) => {
  const frame = useCurrentFrame();
  const draw = tween(frame, delay, 18, EASE.inOut);
  const bloom = interpolate(frame, [delay + 12, delay + 22, delay + 42], [0.25, 1.7, 1], clamp);
  const settle = usePop(delay + 14, "soft");
  const s = (0.9 + 0.1 * settle) * (1 + 0.035 * pulse);
  if (frame < delay) return null;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `scale(${s})` }}>
      <Icon name={name} size={size} color="#fff" glow={glow * bloom} strokeWidth={strokeWidth} draw={draw} />
    </div>
  );
};

/** Мягкий ореол за визуализацией (очень низкая яркость, медленное дыхание). */
const Halo: React.FC<{ x: number; y: number; r: number; p: number; k?: number }> = ({ x, y, r, p, k = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: "50%",
      opacity: p * k,
      background: "radial-gradient(circle, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.04) 40%, transparent 70%)",
    }}
  />
);

const heroH = (layout: L) => (layout.vertical ? 400 : 330) * layout.u;

// ─────────────────────────── title ───────────────────────────

type Viz = "radial" | "bars" | "wave" | "spike" | "dots" | "silk";
/** Жанры по номеру из kicker («жанр N»): каждый со своей визуализацией. */
const VIZ_BY_GENRE: Viz[] = ["bars", "wave", "spike", "dots", "silk"];
const pickViz = (scene: TitleScene, index: number): Viz => {
  const n = Number(/(\d+)/.exec(scene.kicker ?? "")?.[1] ?? 0);
  if (n > 0) return VIZ_BY_GENRE[(n - 1) % VIZ_BY_GENRE.length];
  if (index === 0) return "radial";
  return (["radial", "spike", "silk", "bars"] as Viz[])[index % 4];
};

export const GlowTitle: React.FC<SceneProps<TitleScene>> = ({ scene, theme, layout, index, start, music }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const viz = pickViz(scene, index);
  const gy = groundY(layout);
  const cx = layout.width / 2;
  const cy = layout.vertical ? layout.height * 0.475 : layout.height * 0.55;
  const R = (layout.vertical ? 270 : 200) * u;
  const appear = tween(frame, 10, 28, EASE.out);
  const g = theme.glow * (0.8 + 0.35 * breath(frame, fps, 3, index));
  const iconDelay = 4;
  const iconDone = iconDelay + 18;
  const t = frame / fps;
  const h = heroH(layout) * 0.85;

  const visual = (lv: number[]) => {
    const e = bassOf(lv);
    const common = { lv, appear, glow: g, u };
    const icon = (size: number, y = cy, x = cx) => (scene.icon ? <GlowIcon name={scene.icon} x={x} y={y} size={size} delay={iconDelay} glow={theme.glow} pulse={e} /> : null);
    switch (viz) {
      case "radial":
        return (
          <>
            <DrawCircle cx={cx} cy={cy} r={R * 0.5} p={tween(frame, 6, 22, EASE.inOut)} width={3 * u} glow={g * 0.6} opacity={0.8} />
            <RadialBars {...common} cx={cx} cy={cy} r0={R * 0.5} len={R * 0.42} count={60} rotate={t * 4} />
            {icon(R * 0.5)}
          </>
        );
      case "bars":
        return (
          <>
            <DrawCircle cx={cx} cy={cy} r={R * 0.42} p={tween(frame, 6, 22, EASE.inOut)} width={3 * u} glow={g * 0.6} opacity={0.85} />
            <SideBars {...common} cx={cx} cy={cy} inner={R * 0.56} outer={layout.content.width / 2} height={R * 1.1} count={10} />
            {icon(R * 0.44)}
          </>
        );
      case "spike":
        return (
          <>
            <DrawCircle cx={cx} cy={cy} r={R * 0.4} p={tween(frame, 6, 22, EASE.inOut)} width={2.5 * u} opacity={0.5} />
            <SpikeRing {...common} cx={cx} cy={cy} r0={R * 0.52} amp={R * 0.46} rotate={-t * 6} />
            {icon(R * 0.42)}
          </>
        );
      case "dots":
        return (
          <>
            <DrawCircle cx={cx} cy={cy} r={R * 0.44} p={tween(frame, 6, 22, EASE.inOut)} width={3 * u} glow={g * 0.5} opacity={0.8} />
            <DrawCircle cx={cx} cy={cy} r={R * 1.02} p={appear} width={3 * u} dash={10 * u} rotate={t * 9} opacity={0.45} />
            <RadialBars {...common} cx={cx} cy={cy} r0={R * 0.46} len={R * 0.44} count={36} dotted rotate={-t * 6} />
            {icon(R * 0.44)}
          </>
        );
      case "silk":
        return (
          <>
            <WaveLines {...common} x={layout.safe.left} y={cy} width={layout.content.width} amp={R * 0.62} t={t} lines={3} cycles={2.2} calm={0.16} thickness={4.5} base={0.35} />
            <div style={{ position: "absolute", left: cx - R * 0.42, top: cy - R * 0.42, width: R * 0.84, height: R * 0.84, borderRadius: "50%", background: "#0a0a0a", opacity: appear }} />
            <DrawCircle cx={cx} cy={cy} r={R * 0.42} p={tween(frame, 6, 22, EASE.inOut)} width={3 * u} glow={g * 0.6} opacity={0.85} />
            {icon(R * 0.44)}
          </>
        );
      case "wave":
      default: {
        const iy = gy - h - R * 0.48;
        return (
          <>
            <WaveLines {...common} x={layout.safe.left * 0.5} y={gy} width={layout.width - layout.safe.left} amp={R * 0.42} t={t} lines={2} cycles={7} calm={0.14} thickness={4} />
            <Standing layout={layout} x={cx} h={h} style={{ transform: `translateY(${-e * 6 * u}px)` }}>
              <Person size={h} color="#fff" glow={theme.glow} pose="wave" delay={6} />
            </Standing>
            <At x={cx} y={iy}>
              <Rings size={R * 1.1} color="rgba(255,255,255,0.6)" delay={iconDone} period={75} count={2} thickness={2.5 * u} opacity={0.4} />
            </At>
            <Float seed={`ti${index}`} amp={8 * u} speed={0.2} style={{ position: "absolute", inset: 0 }}>
              {icon(R * 0.42, iy)}
            </Float>
          </>
        );
      }
    }
  };

  const vizCenterY = viz === "wave" ? gy - h * 0.6 : cy;
  return (
    <AbsoluteFill>
      {viz === "wave" ? (
        <Spotlight x={cx} y={gy + 20 * u} w={h * 2.4} h={gy * 0.85} delay={2} sweep={3} />
      ) : (
        <>
          <Ground layout={layout} theme={theme} opacity={0.6} />
          <Halo x={cx} y={cy} r={R * 1.5} p={appear} k={0.85 + 0.15 * breath(frame, fps, 3.4)} />
          <At x={cx} y={cy}>
            <Rings size={R * 2.6} color="rgba(255,255,255,0.5)" delay={iconDone} period={90} count={3} thickness={2 * u} opacity={0.3} />
          </At>
        </>
      )}
      <Motes cx={cx} cy={vizCenterY} w={R * 2.4} h={R * 2.8} count={18} seed={index + 1} layout={layout} delay={8} />
      <Spectrum music={music} sceneStart={start} bands={16}>
        {visual}
      </Spectrum>
      <At x={cx} y={viz === "wave" ? gy - h - R * 0.48 : cy}>
        <Burst size={R * (viz === "wave" ? 1.3 : 1.9)} colors={["#ffffff", "#cfcfcf"]} delay={iconDone} count={10} seed={index + 3} thickness={5 * u} dur={26} />
      </At>
      <Top layout={layout}>
        {scene.kicker ? <Pill text={scene.kicker} layout={layout} theme={theme} delay={0} /> : null}
        <GlowText text={scene.title} size={layout.text.hero * 0.9} theme={theme} layout={layout} delay={6} glow={theme.glow * 0.6} maxWidth={layout.content.width} />
      </Top>
      {scene.subtitle ? <SubLine text={scene.subtitle} layout={layout} theme={theme} delay={22} /> : null}
    </AbsoluteFill>
  );
};

// ─────────────────────────── statement ───────────────────────────

/** Смена позы героя: новая поза проявляется поверх, старая гаснет (тело перекрыто — без провала яркости). */
const PoseSwap: React.FC<{ size: number; from: Pose; to: Pose; at: number; glow: number; delay?: number; color?: string }> = ({ size, from, to, at, glow, delay = 0, color = "#fff" }) => {
  const frame = useCurrentFrame();
  const p = tween(frame, at, 12, EASE.inOut);
  const b = Math.min(1, p * 2);
  const a = 1 - Math.max(0, p * 2 - 1);
  const lift = Math.sin(Math.PI * p) * size * 0.03;
  return (
    <div style={{ position: "relative", width: size * 0.5, height: size, transform: `translateY(${-lift}px)` }}>
      {a > 0 ? (
        <div style={{ position: "absolute", inset: 0, opacity: a }}>
          <Person size={size} color={color} glow={glow} pose={from} delay={delay} />
        </div>
      ) : null}
      {b > 0 ? (
        <div style={{ position: "absolute", inset: 0, opacity: b }}>
          <Person size={size} color={color} glow={glow} pose={to} delay={delay} seed={2} />
        </div>
      ) : null}
    </div>
  );
};

export const GlowStatement: React.FC<SceneProps<StatementScene>> = ({ scene, theme, layout, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const h = heroH(layout) * 0.85;
  const gy = groundY(layout);
  const textDelay = 6;
  const hlWord = scene.highlight?.[0];
  const hlAt = (hlWord ? glowWordAt(scene.text, hlWord.split(/\s+/)[0], textDelay) : null) ?? textDelay + 24;
  const words = scene.text.split(/\s+/).filter(Boolean);
  const norm = (w: string) => w.toLowerCase().replace(/[.,!?:;«»"'()—–-]/g, "");
  const punchAtEnd = !!hlWord && norm(words[words.length - 1]) === norm(hlWord.split(/\s+/).pop() ?? "");
  const toPose: Pose = punchAtEnd ? "celebrate" : "stand";
  const px = layout.width / 2 - (scene.icon ? h * 0.45 : 0);
  const ix = layout.width / 2 + h * 0.5;
  const iy = gy - h * 0.95;
  const iconSize = h * 0.4;
  const react = hlAt + 4;
  // мягкое кольцо-реакция вокруг героя в момент ключевого слова
  const ring = tween(frame, react, 40, EASE.out);
  const halo = 0.85 + 0.15 * breath(frame, fps, 3.2, index);
  return (
    <AbsoluteFill>
      <Ground layout={layout} theme={theme} />
      <Spotlight x={px} y={gy + 20 * u} w={h * 2.2} h={gy * 0.8} delay={react - 6} />
      <Motes cx={px} cy={gy - h * 0.6} w={h * 1.6} h={h * 1.8} count={12} seed={index + 7} layout={layout} delay={6} />
      {ring > 0 && ring < 1 ? (
        <div
          style={{
            position: "absolute",
            left: px - h * (0.3 + ring * 0.5),
            top: gy - h * 0.55 - h * (0.3 + ring * 0.5),
            width: h * (0.6 + ring),
            height: h * (0.6 + ring),
            borderRadius: "50%",
            border: `${2.5 * u}px solid rgba(255,255,255,0.7)`,
            opacity: (1 - ring) * 0.6,
            boxShadow: `0 0 ${12 * u}px rgba(255,255,255,0.4)`,
          }}
        />
      ) : null}
      <Top layout={layout}>
        {scene.sub ? <Pill text={scene.sub} layout={layout} theme={theme} /> : null}
        <GlowText
          text={scene.text}
          size={layout.text.title}
          theme={theme}
          layout={layout}
          color="#a8a8a8"
          accent="#ffffff"
          highlight={scene.highlight}
          delay={textDelay}
          glow={theme.glow * 0.6}
          maxWidth={layout.content.width}
          lineHeight={1.12}
        />
      </Top>
      <Standing layout={layout} x={px} h={h}>
        <Float seed={`st${index}`} amp={4 * u} speed={0.18}>
          <PoseSwap size={h} from="think" to={toPose} at={react} glow={theme.glow * halo} delay={4} />
        </Float>
      </Standing>
      {punchAtEnd ? <Sparkles cx={px} cy={gy - h * 0.62} rx={h * 0.62} ry={h * 0.55} size={30 * u} count={7} seed={index} delay={react + 4} /> : null}
      {scene.icon ? (
        <>
          <At x={ix} y={iy}>
            <Rings size={iconSize * 2.6} color="rgba(255,255,255,0.55)" delay={30} period={80} count={2} thickness={2 * u} opacity={0.3} />
            <Burst size={iconSize * 2.2} colors={["#fff", "#cfcfcf"]} delay={30} count={9} seed={index + 5} thickness={4 * u} dur={24} />
          </At>
          <Float seed={`si${index}`} amp={12 * u} speed={0.22} style={{ position: "absolute", inset: 0 }}>
            <GlowIcon name={scene.icon} x={ix} y={iy} size={iconSize} delay={12} glow={theme.glow * halo} />
          </Float>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

// ─────────────────────────── counter ───────────────────────────

interface Fig {
  x: number;
  row: number;
  h: number;
  feet: number;
  color: string;
  glow: number;
  order: number;
}

/** Фигурки толпы в 3 ряда с перспективой: задние мельче и темнее. */
const crowdFigures = (layout: L, R: number): Fig[] => {
  const u = layout.u;
  const rows = [
    { n: 11, h: 84 * u, dy: 150 * u, color: "#6a6a6a", glow: 0.2, w: 0.6 },
    { n: 10, h: 112 * u, dy: 75 * u, color: "#ababab", glow: 0.5, w: 0.72 },
    { n: 9, h: 146 * u, dy: 0, color: "#ffffff", glow: 1, w: 0.84 },
  ];
  const cx = layout.width / 2;
  const gy = groundY(layout);
  const figs: Omit<Fig, "order">[] = [];
  rows.forEach((r, ri) => {
    const rowW = 2 * R * r.w;
    for (let i = 0; i < r.n; i++) {
      const x = cx + (i - (r.n - 1) / 2) * (rowW / Math.max(1, r.n - 1));
      figs.push({ x, row: ri, h: r.h, feet: gy - r.dy, color: r.color, glow: r.glow });
    }
  });
  // порядок заполнения: от центра к краям, ряды вперемешку
  const sorted = figs.map((f, i) => ({ f, i, k: Math.abs(f.x - cx) / R + (2 - f.row) * 0.04 })).sort((a, b) => a.k - b.k);
  const order = new Array(figs.length);
  sorted.forEach((s, k) => (order[s.i] = k));
  return figs.map((f, i) => ({ ...f, order: order[i] }));
};

export const GlowCounter: React.FC<SceneProps<CounterScene>> = ({ scene, theme, layout, durationInFrames, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const cx = layout.width / 2;
  const gy = groundY(layout);
  const d0 = 10;
  const countDur = Math.round(Math.min(54, durationInFrames * 0.45));
  const end = d0 + countDur;
  const t = tween(frame, d0, countDur, EASE.out);
  const pop = interpolate(frame, [end - 4, end + 3, end + 18], [1, 1.06, 1], { ...clamp, easing: EASE.inOut });
  const R = Math.min(layout.content.width * 0.47, gy - layout.safe.top - 330 * u);
  const figs = crowdFigures(layout, R);
  const N = figs.length;
  // фигурки появляются равномерно за время счёта (по одной каждые ~1.5 кадра), от центра к краям
  const frameAt = (q: number) => d0 + q * countDur;
  const track = tween(frame, 2, 20, EASE.out);
  const ticks = 19;
  const theta = Math.PI - t * Math.PI;
  const hx = cx + Math.cos(theta) * R;
  const hy = gy - Math.sin(theta) * R;
  const arcPath = `M ${cx - R} ${gy} A ${R} ${R} 0 0 1 ${cx + R} ${gy}`;
  const g = theme.glow * (0.8 + 0.3 * breath(frame, fps, 3, index));
  const iconY = gy - R * 0.75;
  return (
    <AbsoluteFill>
      <Ground layout={layout} theme={theme} />
      <Halo x={cx} y={gy - R * 0.45} r={R * 1.2} p={track} />
      {/* дуга-шкала: дорожка, деления, светящаяся дуга с «головой» */}
      <svg width={layout.width} height={layout.height} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={arcPath} fill="none" stroke="#fff" strokeOpacity={0.14} strokeWidth={3 * u} pathLength={1} strokeDasharray={`${track} 1`} />
        {Array.from({ length: ticks }).map((_, i) => {
          const q = i / (ticks - 1);
          const a = Math.PI - q * Math.PI;
          const lit = t >= q - 0.001;
          const r1 = R + 16 * u;
          const r2 = R + (i % 3 === 0 ? 40 : 28) * u;
          return (
            <line
              key={i}
              x1={cx + Math.cos(a) * r1}
              y1={gy - Math.sin(a) * r1}
              x2={cx + Math.cos(a) * r2}
              y2={gy - Math.sin(a) * r2}
              stroke="#fff"
              strokeWidth={3 * u}
              strokeLinecap="round"
              opacity={track * (lit ? 0.85 : 0.2)}
            />
          );
        })}
        <path d={arcPath} fill="none" stroke="#fff" strokeWidth={6 * u} strokeLinecap="round" pathLength={1} strokeDasharray={`${t} 1`} style={{ filter: `drop-shadow(0 0 ${g * 0.35}px #fff) drop-shadow(0 0 ${g}px rgba(255,255,255,0.6))` }} />
      </svg>
      {t > 0 ? (
        <div
          style={{
            position: "absolute",
            left: hx - 11 * u,
            top: hy - 11 * u,
            width: 22 * u,
            height: 22 * u,
            borderRadius: "50%",
            background: "#fff",
            boxShadow: `0 0 ${14 * u}px #fff, 0 0 ${40 * u}px rgba(255,255,255,0.7)`,
            opacity: interpolate(frame, [end + 6, end + 20], [1, 0.6], clamp),
          }}
        />
      ) : null}
      {/* толпа заполняется вместе со счётом: от центра к краям */}
      {figs
        .slice()
        .sort((a, b) => a.row - b.row)
        .map((f, i) => (
          <div key={i} style={{ position: "absolute", left: f.x - f.h * 0.25, top: f.feet - f.h, width: f.h * 0.5, height: f.h }}>
            <Person size={f.h} color={f.color} glow={theme.glow * 0.6 * f.glow} delay={frameAt(f.order / N) - 4} seed={i + 3} />
          </div>
        ))}
      {scene.icon ? (
        <Float seed={`ci${index}`} amp={8 * u} speed={0.2} style={{ position: "absolute", inset: 0 }}>
          <GlowIcon name={scene.icon} x={cx} y={iconY} size={86 * u} delay={end - 6} glow={theme.glow} strokeWidth={1.6} />
        </Float>
      ) : null}
      <At x={cx} y={iconY}>
        <Burst size={260 * u} colors={["#fff", "#cfcfcf"]} delay={end + 2} count={10} seed={index + 11} thickness={4 * u} dur={24} />
      </At>
      <Motes cx={cx} cy={gy - R * 0.5} w={R * 1.8} h={R * 1.3} count={12} seed={index + 21} layout={layout} delay={end} opacity={0.8} />
      <Top layout={layout} gap={18 * u}>
        {scene.label ? <Label text={scene.label} layout={layout} theme={theme} delay={2} /> : null}
        <div style={{ transform: `scale(${pop})` }}>
          <Counter
            from={scene.from}
            to={scene.to}
            prefix={scene.prefix}
            suffix={scene.suffix}
            decimals={scene.decimals}
            delay={d0}
            duration={countDur}
            size={fitNumber(scene, layout) * 0.9}
            color="#fff"
            font={theme.fontDisplay}
            weight={800}
            glow={theme.glow * interpolate(frame, [end - 4, end + 4, end + 24], [1, 1.5, 1], clamp)}
            style={{ opacity: tween(frame, d0 - 6, 10), filter: frame < d0 + 4 ? `blur(${(1 - tween(frame, d0 - 6, 10)) * 10 * u}px)` : undefined }}
          />
        </div>
      </Top>
      {scene.sub ? <SubLine text={scene.sub} layout={layout} theme={theme} delay={end - 10} /> : null}
    </AbsoluteFill>
  );
};

// ─────────────────────────── people ───────────────────────────

export const GlowPeople: React.FC<SceneProps<PeopleScene>> = ({ scene, theme, layout, index }) => {
  const n = Math.max(1, scene.count);
  const u = layout.u;
  const crowdH = Math.min(layout.content.height * 0.42, (layout.vertical ? 760 : 520) * u);
  const gy = groundY(layout);
  return (
    <AbsoluteFill>
      <Ground layout={layout} theme={theme} />
      <Motes cx={layout.width / 2} cy={gy - crowdH * 0.5} w={layout.content.width} h={crowdH * 1.2} count={14} seed={index + 31} layout={layout} delay={10} opacity={0.8} />
      <Top layout={layout}>{scene.label ? <Pill text={scene.label} layout={layout} theme={theme} /> : null}</Top>
      <div style={{ position: "absolute", left: layout.safe.left, right: layout.safe.right, top: gy - crowdH, height: crowdH, display: "flex", justifyContent: "center", alignItems: "flex-end" }}>
        <Float seed={`pp${index}`} amp={5 * u} speed={0.15}>
          {n === 1 ? (
            <Person size={crowdH * 0.7} color="#fff" glow={theme.glow} pose="wave" delay={6} />
          ) : (
            <Crowd
              count={n}
              highlight={scene.highlight}
              color="#5f5f5f"
              highlightColor="#ffffff"
              width={layout.content.width}
              height={crowdH}
              glow={theme.glow}
              delay={4}
              stagger={Math.max(1, Math.round(18 / n))}
              highlightAt={26}
            />
          )}
        </Float>
      </div>
      {scene.sub ? <SubLine text={scene.sub} layout={layout} theme={theme} delay={30} color="#fff" /> : null}
    </AbsoluteFill>
  );
};

// ─────────────────────────── chart ───────────────────────────

export const GlowChart: React.FC<SceneProps<ChartScene>> = ({ scene, theme, layout, durationInFrames, index }) => {
  const gy = groundY(layout);
  const top = layout.safe.top + 150 * layout.u;
  const w = layout.content.width;
  const h = gy - top - 30 * layout.u;
  return (
    <AbsoluteFill>
      <Motes cx={layout.width / 2} cy={top + h * 0.5} w={w} h={h * 1.1} count={12} seed={index + 41} layout={layout} delay={20} opacity={0.7} />
      <Top layout={layout}>{scene.title ? <Pill text={scene.title} layout={layout} theme={theme} /> : null}</Top>
      <div style={{ position: "absolute", left: layout.safe.left, top, width: w, height: h + layout.text.small * 1.6, display: "flex", justifyContent: "center" }}>
        <Chart
          kind={scene.chart}
          data={scene.data}
          width={scene.chart === "donut" ? Math.min(w, h) : w}
          height={scene.chart === "donut" ? Math.min(w, h) : h + layout.text.small * 1.6}
          color="#ffffff"
          accent="#ffffff"
          palette={theme.palette}
          labelColor="#d0d0d0"
          font={theme.fontBody}
          labelSize={layout.text.small * 0.85}
          unit={scene.unit}
          highlightIndex={scene.highlightIndex}
          delay={6}
          duration={Math.min(50, durationInFrames * 0.6)}
          glow={theme.glow * 0.7}
          grid="rgba(255,255,255,0.08)"
        />
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────── compare ───────────────────────────

export const GlowCompare: React.FC<SceneProps<CompareScene>> = ({ scene, theme, layout, index }) => {
  const h = heroH(layout) * 0.85;
  const u = layout.u;
  const gap = layout.content.width * 0.26;
  const gy = groundY(layout);
  const sides = [
    { s: scene.left, x: layout.width / 2 - gap, win: scene.winner === "left" },
    { s: scene.right, x: layout.width / 2 + gap, win: scene.winner === "right" },
  ];
  return (
    <AbsoluteFill>
      <Ground layout={layout} theme={theme} />
      <Top layout={layout}>{scene.title ? <Pill text={scene.title} layout={layout} theme={theme} /> : null}</Top>
      {sides.map(({ s, x, win }, i) => {
        const color = win || !scene.winner ? "#fff" : "#6a6a6a";
        return (
          <React.Fragment key={i}>
            {win ? <Spotlight x={x} y={gy + 20 * u} w={h * 1.8} h={gy * 0.75} delay={20} /> : null}
            <div style={{ position: "absolute", left: x - gap, width: gap * 2, top: gy - h - 230 * u, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 * u }}>
              <Label text={s.label} layout={layout} theme={theme} delay={6 + i * 8} />
              {s.value ? (
                <Caption
                  text={s.value.replace(/ /g, " ")}
                  size={Math.min(layout.text.title, (gap * 1.8) / (s.value.length * 0.62))}
                  color={color}
                  font={theme.fontDisplay}
                  weight={800}
                  animation="blur"
                  delay={10 + i * 8}
                  glow={win ? theme.glow * 0.6 : 0}
                />
              ) : null}
            </div>
            <Standing layout={layout} x={x} h={h}>
              <Float seed={`cmp${index}${i}`} amp={4 * u} speed={0.18}>
                <Person size={h} color={color} glow={win ? theme.glow : theme.glow * 0.3} pose={win ? "celebrate" : "stand"} delay={2 + i * 8} />
              </Float>
            </Standing>
            {win ? <Sparkles cx={x} cy={gy - h * 0.6} rx={h * 0.6} ry={h * 0.5} size={26 * u} count={6} seed={index + i} delay={24} /> : null}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

// ─────────────────────────── cta ───────────────────────────

/** Контурная кнопка: обводка прорисовывается, затем проявляется текст и мягкое внутреннее свечение. */
const DrawButton: React.FC<{ text: string; layout: L; theme: SceneProps["theme"]; delay: number }> = ({ text, layout, theme, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const outline = tween(frame, delay, 22, EASE.inOut);
  const txt = tween(frame, delay + 12, 18, EASE.out);
  const fill = tween(frame, delay + 20, 20, EASE.out) * (0.85 + 0.15 * breath(frame, fps, 2.8));
  const sw = 3 * u;
  if (frame < delay) return null;
  return (
    <div
      style={{
        position: "relative",
        borderRadius: 999,
        padding: `${18 * u}px ${44 * u}px`,
        color: "#fff",
        fontFamily: theme.fontBody,
        fontWeight: 800,
        fontSize: layout.text.body * 0.85,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        boxShadow: `0 0 ${theme.glow * fill}px rgba(255,255,255,${0.5 * fill}), inset 0 0 ${theme.glow * 0.6 * fill}px rgba(255,255,255,${0.25 * fill})`,
      }}
    >
      <svg width="100%" height="100%" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <rect x={0} y={0} width="100%" height="100%" rx={60 * u} fill="none" stroke="#fff" strokeWidth={sw} pathLength={1} strokeDasharray={`${outline} 1`} style={{ filter: `drop-shadow(0 0 ${6 * u}px #fff)` }} />
      </svg>
      <span style={{ display: "inline-block", opacity: txt, letterSpacing: `${0.06 + (1 - txt) * 0.25}em`, filter: txt < 1 ? `blur(${(1 - txt) * 6 * u}px)` : undefined }}>{text}</span>
    </div>
  );
};

export const GlowCta: React.FC<SceneProps<CtaScene>> = ({ scene, theme, layout, index }) => {
  const u = layout.u;
  const h = heroH(layout) * 0.9;
  const gy = groundY(layout);
  const cx = layout.width / 2;
  const iy = gy - h - 120 * u;
  return (
    <AbsoluteFill>
      <Ground layout={layout} theme={theme} />
      <Spotlight x={cx} y={gy + 20 * u} w={h * 2.4} h={gy * 0.85} sweep={6} />
      <Motes cx={cx} cy={gy - h * 0.7} w={h * 2} h={h * 2} count={16} seed={index + 51} layout={layout} delay={6} />
      <Sparkles cx={cx} cy={gy - h * 0.62} rx={h * 0.85} ry={h * 0.62} size={34 * u} count={9} seed={index + 2} delay={16} />
      <At x={cx} y={gy - h * 0.8}>
        <Burst size={h * 1.5} colors={["#fff", "#cfcfcf"]} delay={14} count={12} seed={index + 9} thickness={5 * u} dur={28} />
      </At>
      <Top layout={layout}>
        <GlowText text={scene.text} size={layout.text.hero * 0.85} theme={theme} layout={layout} delay={4} glow={theme.glow * 0.6} maxWidth={layout.content.width} />
      </Top>
      <Standing layout={layout} x={cx} h={h}>
        <Float seed={`cta${index}`} amp={5 * u} speed={0.2}>
          <Person size={h} color="#fff" glow={theme.glow} pose="celebrate" delay={6} />
        </Float>
      </Standing>
      {scene.icon ? (
        <Float seed={`ctai${index}`} amp={10 * u} speed={0.22} style={{ position: "absolute", inset: 0 }}>
          <GlowIcon name={scene.icon} x={cx} y={iy} size={100 * u} delay={10} glow={theme.glow} />
        </Float>
      ) : null}
      {scene.sub ? (
        <Below layout={layout}>
          <DrawButton text={scene.sub} layout={layout} theme={theme} delay={18} />
        </Below>
      ) : null}
    </AbsoluteFill>
  );
};
