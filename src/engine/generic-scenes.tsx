import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Burst, Caption, Screen, Chart, Counter, Crowd, DrawLine, EASE, Equalizer, Float, Icon, Person, Pulse, Rings, tween, useEnter, usePop } from "../components";
import { glowText } from "../components/glow";
import { Photo } from "../components/Photo";
import { Story } from "../components/Story";
import { LottieScene } from "../components/LottieScene";
import type { SceneProps, StyleDefinition, Theme } from "./style";
import type {
  ChartScene,
  CompareScene,
  CounterScene,
  CtaScene,
  ScreenScene,
  PhotoScene,
  StoryScene,
  LottieScene as LottieSceneT,
  IconsScene,
  ListScene,
  PeopleScene,
  QuoteScene,
  SceneType,
  StatementScene,
  TitleScene,
} from "./types";
import type { Layout } from "./layout";

// Generic-сцены: используются, если стиль не переопределил сцену своим компонентом.
// Они собраны только из общих компонентов и токенов темы.

type PanelCmp = StyleDefinition["Panel"];

export const Stage: React.FC<{ layout: Layout; children: React.ReactNode; gap?: number; justify?: React.CSSProperties["justifyContent"] }> = ({
  layout,
  children,
  gap,
  justify = "center",
}) => (
  <AbsoluteFill
    style={{
      paddingTop: layout.safe.top,
      paddingBottom: layout.safe.bottom,
      paddingLeft: layout.safe.left,
      paddingRight: layout.safe.right,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: justify,
      gap: gap ?? 48 * layout.u,
    }}
  >
    {children}
  </AbsoluteFill>
);

const accentOf = (theme: Theme, scene: { accent?: string }) => scene.accent ?? theme.accent;

export const Heading: React.FC<{ text?: string; theme: Theme; layout: Layout; delay?: number; size?: number }> = ({ text, theme, layout, delay = 0, size }) =>
  text ? (
    <Caption
      text={text}
      size={size ?? layout.text.title * 0.8}
      color={theme.fg}
      font={theme.fontDisplay}
      weight={theme.weightDisplay}
      uppercase={theme.uppercase}
      letterSpacing={theme.letterSpacing}
      glow={theme.glow}
      delay={delay}
      maxWidth={layout.content.width}
    />
  ) : null;

export const Sub: React.FC<{ text?: string; theme: Theme; layout: Layout; delay?: number }> = ({ text, theme, layout, delay = 0 }) =>
  text ? (
    <Caption
      text={text}
      size={layout.text.body}
      color={theme.muted}
      font={theme.fontBody}
      weight={theme.weightBody}
      delay={delay}
      maxWidth={layout.content.width}
      glow={theme.glow * 0.4}
    />
  ) : null;

const Wrap: React.FC<{ Panel: PanelCmp; theme: Theme; layout: Layout; children: React.ReactNode; style?: React.CSSProperties }> = ({
  Panel,
  theme,
  layout,
  children,
  style,
}) =>
  Panel ? (
    <Panel theme={theme} layout={layout} style={style}>
      {children}
    </Panel>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", ...style }}>{children}</div>
  );


/** Хореография появления элемента i в сцене с номером index: соседние сцены выглядят по-разному. */
export const CHOREO = ["left", "alternate", "pop", "drop", "flip"] as const;
export type Choreo = (typeof CHOREO)[number];
export const choreoOf = (index: number): Choreo => CHOREO[index % CHOREO.length];

export const itemEnter = (kind: Choreo, i: number, frame: number, delay: number, fps: number, u: number): React.CSSProperties => {
  const p = tween(frame, delay, 14, EASE.out);
  const sp = spring({ frame: frame - delay, fps, config: { damping: 12, stiffness: 170, mass: 0.6 } });
  switch (kind) {
    case "left":
      return { opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * -120 * u}px)` };
    case "alternate": {
      const dir = i % 2 ? 1 : -1;
      return { opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * 160 * u * dir}px) rotate(${(1 - p) * 4 * dir}deg)` };
    }
    case "pop":
      return { opacity: Math.min(1, sp * 2), transform: `scale(${0.4 + 0.6 * sp})` };
    case "drop":
      return { opacity: Math.min(1, sp * 2), transform: `translateY(${(1 - sp) * -140 * u}px)` };
    case "flip":
      return { opacity: Math.min(1, p * 1.6), transform: `perspective(${1400 * u}px) rotateX(${(1 - p) * -95}deg)`, transformOrigin: "50% 0%" };
  }
};

export const makeGenericScenes = (Panel?: PanelCmp): Partial<Record<SceneType, React.FC<SceneProps<any>>>> => ({
  title: ({ scene, theme, layout, index, start, music }: SceneProps<TitleScene>) => {
    const frame = useCurrentFrame();
    const pop = usePop(2, "pop");
    const draw = tween(frame, 2, 18, EASE.inOut);
    const ac = accentOf(theme, scene);
    const iconSize = 140 * layout.u;
    return (
      <Stage layout={layout} gap={36 * layout.u}>
        {scene.icon ? (
          <Pulse music={music} sceneStart={start}>
            {(e) => (
              <div style={{ position: "relative", transform: `scale(${(0.6 + 0.4 * pop) * (1 + 0.035 * e)})` }}>
                <Rings size={iconSize * 3.2} color={ac} delay={10} period={48} thickness={3 * layout.u} opacity={0.35} />
                <Burst size={iconSize * 3} colors={theme.palette} delay={8} seed={index + 1} thickness={7 * layout.u} />
                <Float seed={`t${index}`} amp={8 * layout.u} rotate={3}>
                  <Icon name={scene.icon} size={iconSize} color={ac} glow={theme.glow} variant="line" strokeWidth={1.6} draw={draw} />
                </Float>
              </div>
            )}
          </Pulse>
        ) : null}
        {scene.kicker ? (
          <Caption text={scene.kicker} size={layout.text.small} color={ac} font={theme.fontBody} weight={700} uppercase letterSpacing="0.12em" glow={theme.glow * 0.5} animation="blur" delay={8} />
        ) : null}
        <Caption
          text={scene.title}
          size={layout.text.hero}
          color={theme.fg}
          font={theme.fontDisplay}
          weight={theme.weightDisplay}
          uppercase={theme.uppercase}
          letterSpacing={theme.letterSpacing}
          animation="mask"
          stagger={3}
          delay={6}
          glow={theme.glow}
          lineHeight={1.05}
          maxWidth={layout.content.width}
        />
        <Sub text={scene.subtitle} theme={theme} layout={layout} delay={18} />
        {scene.icon && music ? (
          <Equalizer music={music} sceneStart={start} width={layout.content.width * 0.6} height={110 * layout.u} bands={14} colors={[ac]} delay={12} mirror glow={theme.glow ? ac : undefined} />
        ) : null}
      </Stage>
    );
  },

  statement: ({ scene, theme, layout, index }: SceneProps<StatementScene>) => {
    const frame = useCurrentFrame();
    const pop = usePop(2, "pop");
    const ac = accentOf(theme, scene);
    const words = scene.text.split(/\s+/).length;
    return (
      <Stage layout={layout}>
        {scene.icon ? (
          <Float seed={`s${index}`} amp={8 * layout.u} rotate={4}>
            <div style={{ transform: `scale(${pop}) rotate(${(1 - pop) * -25}deg)` }}>
              <Icon name={scene.icon} size={120 * layout.u} color={ac} glow={theme.glow} variant="line" strokeWidth={1.6} draw={tween(frame, 2, 16)} />
            </div>
          </Float>
        ) : null}
        <Caption
          text={scene.text}
          size={layout.text.title}
          color={theme.fg}
          font={theme.fontDisplay}
          weight={theme.weightDisplay}
          uppercase={theme.uppercase}
          letterSpacing={theme.letterSpacing}
          highlight={scene.highlight}
          accent={ac}
          highlightMode={theme.glow ? "color" : "underline"}
          animation={index % 2 ? "mask" : "pop"}
          stagger={3}
          delay={4}
          glow={theme.glow}
          maxWidth={layout.content.width}
        />
        <DrawLine width={layout.content.width * 0.3} thickness={8 * layout.u} color={ac} delay={8 + words * 3} dur={14} />
        <Sub text={scene.sub} theme={theme} layout={layout} delay={20} />
      </Stage>
    );
  },

  counter: ({ scene, theme, layout, durationInFrames }: SceneProps<CounterScene>) => (
    <Stage layout={layout} gap={30 * layout.u}>
      {scene.icon ? <Icon name={scene.icon} size={110 * layout.u} color={accentOf(theme, scene)} glow={theme.glow} strokeWidth={1.6} /> : null}
      <Heading text={scene.label} theme={theme} layout={layout} />
      <Wrap Panel={Panel} theme={theme} layout={layout}>
        <Counter
          from={scene.from}
          to={scene.to}
          prefix={scene.prefix}
          suffix={scene.suffix}
          decimals={scene.decimals}
          delay={8}
          duration={Math.min(48, durationInFrames * 0.55)}
          size={fitNumber(scene, layout)}
          color={accentOf(theme, scene)}
          font={theme.fontDisplay}
          weight={Math.max(700, theme.weightDisplay)}
          glow={theme.glow}
        />
      </Wrap>
      <Sub text={scene.sub} theme={theme} layout={layout} delay={24} />
    </Stage>
  ),

  chart: ({ scene, theme, layout, durationInFrames }: SceneProps<ChartScene>) => {
    const w = layout.content.width * (layout.vertical ? 1 : 0.8);
    const h = Math.min(layout.content.height * 0.55, w * (scene.chart === "donut" ? 1 : 0.75));
    return (
      <Stage layout={layout}>
        <Heading text={scene.title} theme={theme} layout={layout} />
        <Wrap Panel={Panel} theme={theme} layout={layout}>
          <Chart
            kind={scene.chart}
            data={scene.data}
            width={Panel ? w * 0.86 : w}
            height={h}
            color={theme.fg}
            accent={accentOf(theme, scene)}
            palette={theme.palette}
            labelColor={theme.fg}
            font={theme.fontBody}
            labelSize={layout.text.small * 0.9}
            unit={scene.unit}
            highlightIndex={scene.highlightIndex}
            delay={8}
            duration={Math.min(45, durationInFrames * 0.55)}
            glow={theme.glow}
            grid={theme.glow ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)"}
          />
        </Wrap>
      </Stage>
    );
  },

  people: ({ scene, theme, layout }: SceneProps<PeopleScene>) => {
    const single = scene.count <= 1;
    return (
      <Stage layout={layout}>
        <Heading text={scene.label} theme={theme} layout={layout} />
        {single ? (
          <Person size={layout.content.height * 0.42} color={theme.person} glow={theme.glow} pose="wave" delay={6} />
        ) : (
          <Crowd
            count={scene.count}
            highlight={scene.highlight}
            color={theme.person}
            highlightColor={theme.personHighlight}
            width={layout.content.width}
            height={layout.content.height * 0.5}
            glow={theme.glow}
            delay={6}
            stagger={Math.max(1, Math.round(20 / scene.count))}
          />
        )}
        <Sub text={scene.sub} theme={theme} layout={layout} delay={28} />
      </Stage>
    );
  },

  list: ({ scene, theme, layout, durationInFrames, index }: SceneProps<ListScene>) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();
    const step = Math.max(6, Math.min(16, (durationInFrames * 0.5) / Math.max(1, scene.items.length)));
    const size = layout.text.body;
    const kind = choreoOf(index);
    const ac = accentOf(theme, scene);
    return (
      <Stage layout={layout} gap={40 * layout.u}>
        {scene.title ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 * layout.u }}>
            <Caption text={scene.title} size={layout.text.title * 0.8} color={theme.fg} font={theme.fontDisplay} weight={theme.weightDisplay} uppercase={theme.uppercase} letterSpacing={theme.letterSpacing} glow={theme.glow} animation="mask" maxWidth={layout.content.width} />
            <DrawLine width={layout.content.width * 0.35} thickness={6 * layout.u} color={ac} delay={6} dur={14} style={{ boxShadow: theme.glow ? `0 0 ${theme.glow}px ${ac}` : undefined }} />
          </div>
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", gap: 28 * layout.u, width: Panel ? layout.content.width : undefined, maxWidth: layout.content.width, alignItems: Panel ? undefined : "flex-start" }}>
          {scene.items.map((item, i) => {
            const d = 10 + i * step;
            const icon = scene.icons?.[i];
            const ip = spring({ frame: frame - d - 6, fps, config: { damping: 10, stiffness: 180, mass: 0.6 } });
            return (
              <Float key={i} seed={`l${index}-${i}`} amp={5 * layout.u} speed={0.2}>
                <Wrap Panel={Panel} theme={theme} layout={layout} style={itemEnter(kind, i, frame, d, fps, layout.u)}>
                  <div style={{ display: "flex", alignItems: "center", gap: 28 * layout.u, width: "100%" }}>
                    <div style={{ position: "relative", transform: `scale(${ip}) rotate(${(1 - ip) * -40}deg)` }}>
                      <Burst size={size * 2.6} colors={theme.glow ? [theme.fg] : theme.palette} delay={d + 8} count={8} seed={index * 10 + i} thickness={5 * layout.u} dur={18} />
                      {icon ? (
                        <Icon name={icon} size={size * 0.9} color={ac} glow={theme.glow} draw={tween(frame, d + 4, 14)} />
                      ) : (
                        <div style={{ fontFamily: theme.fontDisplay, fontWeight: 800, fontSize: size, color: ac, minWidth: size * 1.2, textShadow: glowText(ac, theme.glow) }}>
                          {scene.numbered === false ? "•" : i + 1}
                        </div>
                      )}
                    </div>
                    <div style={{ fontFamily: theme.fontBody, fontWeight: 700, fontSize: size, color: theme.fg, lineHeight: 1.15, textShadow: glowText(theme.fg, theme.glow * 0.4) }}>
                      {item}
                    </div>
                  </div>
                </Wrap>
              </Float>
            );
          })}
        </div>
      </Stage>
    );
  },

  icons: ({ scene, theme, layout, index, durationInFrames }: SceneProps<IconsScene>) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();
    const n = scene.items.length;
    // колонок столько, чтобы самая длинная подпись влезала в ячейку
    const longest = Math.max(...scene.items.map((it) => it.label.length), 4);
    const minCell = longest * layout.text.small * 0.62;
    const fit = Math.max(1, Math.floor(layout.content.width / minCell));
    const cols = Math.min(n, 4, fit, layout.vertical ? 2 : 4);
    const cellW = layout.content.width / cols;
    const iconSize = Math.min(130 * layout.u, cellW * 0.32);
    const step = Math.max(4, Math.min(8, (durationInFrames * 0.45) / n));
    return (
      <Stage layout={layout}>
        {scene.title ? <Caption text={scene.title} size={layout.text.title * 0.8} color={theme.fg} font={theme.fontDisplay} weight={theme.weightDisplay} uppercase={theme.uppercase} letterSpacing={theme.letterSpacing} glow={theme.glow} animation="mask" maxWidth={layout.content.width} /> : null}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", width: layout.content.width, rowGap: 50 * layout.u }}>
          {scene.items.map((it, i) => {
            const d = 8 + i * step;
            const sp = spring({ frame: frame - d, fps, config: { damping: 11, stiffness: 170, mass: 0.6 } });
            const lp = tween(frame, d + 6, 12);
            const c = theme.palette[i % theme.palette.length];
            return (
              <div key={i} style={{ width: cellW, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 * layout.u }}>
                <Float seed={`i${index}-${i}`} amp={9 * layout.u} rotate={4} speed={0.22}>
                  <div style={{ position: "relative", opacity: Math.min(1, sp * 2), transform: `scale(${sp}) rotate(${(1 - sp) * (i % 2 ? 30 : -30)}deg)` }}>
                    <Burst size={iconSize * 2.8} colors={theme.glow ? [theme.fg] : [c, theme.accent]} delay={d + 6} count={9} seed={i + 3} thickness={6 * layout.u} dur={18} />
                    <Icon name={it.icon} size={iconSize} color={c} glow={theme.glow} variant={Panel ? "filled" : "line"} strokeWidth={Panel ? 2.2 : 1.6} draw={tween(frame, d + 2, 16)} />
                  </div>
                </Float>
                <div style={{ overflow: "hidden", paddingBottom: 6 * layout.u }}>
                  <div style={{ fontFamily: theme.fontBody, fontWeight: 700, fontSize: layout.text.small, color: theme.fg, textAlign: "center", lineHeight: 1.15, maxWidth: cellW * 0.92, transform: `translateY(${(1 - lp) * 110}%)` }}>
                    {it.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Stage>
    );
  },

  compare: ({ scene, theme, layout }: SceneProps<CompareScene>) => {
    const frame = useCurrentFrame();
    const sides = [scene.left, scene.right];
    const dir = layout.vertical ? "column" : "row";
    return (
      <Stage layout={layout}>
        <Heading text={scene.title} theme={theme} layout={layout} />
        <div style={{ display: "flex", flexDirection: dir, gap: 40 * layout.u, alignItems: "center", width: layout.content.width, justifyContent: "center" }}>
          {sides.map((s, i) => {
            const p = tween(frame, 8 + i * 10, 16);
            const win = scene.winner === (i === 0 ? "left" : "right");
            const color = win ? accentOf(theme, scene) : theme.muted;
            const wp = win ? interpolate(frame, [34, 42, 50], [1, 1.06, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
            const off = (1 - p) * (i ? 1 : -1) * 200 * layout.u;
            return (
              <Wrap key={i} Panel={Panel} theme={theme} layout={layout} style={{ opacity: Math.min(1, p * 1.5), flex: 1, width: layout.vertical ? "100%" : undefined, position: "relative", transform: `${layout.vertical ? `translateX(${off}px)` : `translateY(${off}px)`} scale(${wp})` }}>
                {win ? <Burst size={300 * layout.u} colors={theme.glow ? [theme.fg] : theme.palette} delay={36} seed={7} thickness={7 * layout.u} /> : null}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 * layout.u, padding: 10 * layout.u }}>
                  {s.icon ? <Icon name={s.icon} size={90 * layout.u} color={color} glow={win ? theme.glow : 0} /> : null}
                  {s.value ? (
                    <div
                      style={{
                        fontFamily: theme.fontDisplay,
                        fontWeight: 800,
                        whiteSpace: "nowrap",
                        fontSize: Math.min(layout.text.title, ((layout.vertical ? layout.content.width : layout.content.width / 2) * 0.8) / (s.value.length * 0.62)),
                        color,
                        textShadow: glowText(color, win ? theme.glow : 0),
                      }}
                    >
                      {s.value}
                    </div>
                  ) : null}
                  <div style={{ fontFamily: theme.fontBody, fontWeight: 600, fontSize: layout.text.body * 0.9, color: theme.fg, textAlign: "center" }}>{s.label}</div>
                </div>
              </Wrap>
            );
          })}
        </div>
      </Stage>
    );
  },

  quote: ({ scene, theme, layout }: SceneProps<QuoteScene>) => (
    <Stage layout={layout}>
      <div style={{ fontFamily: theme.fontDisplay, fontSize: layout.text.hero * 1.6, color: accentOf(theme, scene), lineHeight: 0.6, textShadow: glowText(accentOf(theme, scene), theme.glow) }}>«</div>
      <Caption text={scene.text} size={layout.text.title * 0.85} color={theme.fg} font={theme.fontDisplay} weight={theme.weightDisplay} animation="mask" stagger={3} delay={6} glow={theme.glow} maxWidth={layout.content.width} />
      <Sub text={scene.author ? `— ${scene.author}` : undefined} theme={theme} layout={layout} delay={20} />
    </Stage>
  ),

  story: ({ scene, theme, layout, start, durationInFrames }: SceneProps<StoryScene>) => <Story scene={scene} theme={theme} layout={layout} start={start} durationInFrames={durationInFrames} />,
  lottie: ({ scene, theme, layout }: SceneProps<LottieSceneT>) => <LottieScene scene={scene} theme={theme} layout={layout} />,
  photo: ({ scene, theme, layout, index, durationInFrames }: SceneProps<PhotoScene>) => <Photo scene={scene} theme={theme} layout={layout} index={index} durationInFrames={durationInFrames} />,
  screen: ({ scene, theme, layout, index, durationInFrames }: SceneProps<ScreenScene>) => <Screen scene={scene} theme={theme} layout={layout} index={index} durationInFrames={durationInFrames} />,
  cta: ({ scene, theme, layout, index }: SceneProps<CtaScene>) => {
    const frame = useCurrentFrame();
    const words = scene.text.split(/\s+/).length;
    const bd = 8 + words * 4;
    const bp = usePop(bd, "pop");
    const ip = usePop(0, "pop");
    const ac = accentOf(theme, scene);
    // стрелка/иконка подпрыгивает раз в 2 c (без мигания)
    const hop = Math.max(0, Math.sin(((frame - bd - 20) / 60) * Math.PI * 2)) * 10 * layout.u;
    return (
      <Stage layout={layout}>
        {scene.icon ? (
          <div style={{ position: "relative", transform: `scale(${ip}) translateY(${-hop}px)` }}>
            <Rings size={360 * layout.u} color={ac} delay={6} period={54} thickness={3 * layout.u} opacity={0.35} />
            <Icon name={scene.icon} size={130 * layout.u} color={ac} glow={theme.glow} strokeWidth={1.6} draw={tween(frame, 0, 16)} />
          </div>
        ) : null}
        <Caption
          text={scene.text}
          size={layout.text.hero}
          color={theme.fg}
          font={theme.fontDisplay}
          weight={theme.weightDisplay}
          uppercase={theme.uppercase}
          animation="pop"
          stagger={4}
          delay={4}
          glow={theme.glow}
          maxWidth={layout.content.width}
        />
        {scene.sub ? (
          <div style={{ position: "relative", opacity: Math.min(1, bp * 2), transform: `translateY(${(1 - bp) * 60 * layout.u}px) scale(${0.6 + 0.4 * bp})` }}>
            <Burst size={620 * layout.u} colors={theme.glow ? [theme.fg] : theme.palette} delay={bd + 6} count={14} seed={index + 5} thickness={8 * layout.u} dur={24} />
            <div
              style={{
                fontFamily: theme.fontBody,
                fontWeight: 800,
                fontSize: layout.text.body,
                color: theme.glow ? theme.fg : "#fff",
                background: theme.glow ? "transparent" : ac,
                border: theme.glow ? `3px solid ${theme.fg}` : undefined,
                boxShadow: theme.glow ? `0 0 ${theme.glow}px ${theme.fg}` : theme.shadow,
                padding: `${22 * layout.u}px ${48 * layout.u}px`,
                borderRadius: 999,
              }}
            >
              {scene.sub}
            </div>
          </div>
        ) : null}
      </Stage>
    );
  },
});

/** Размер числа так, чтобы оно влезало по ширине. */
export const fitNumber = (scene: CounterScene, layout: Layout) => {
  const chars = (scene.prefix ?? "").length * 0.5 + (scene.suffix ?? "").length * 0.5 + Math.abs(scene.to).toLocaleString("ru-RU").length + (scene.decimals ?? 0);
  const byWidth = (layout.content.width * 0.92) / (chars * 0.62);
  return Math.min(layout.text.number, byWidth);
};
