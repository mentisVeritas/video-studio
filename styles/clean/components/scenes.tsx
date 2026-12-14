import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Caption, Chart, Counter, Icon, useEnter } from "../../../src/components";
import { Stage, fitNumber } from "../../../src/engine/generic-scenes";
import type { Layout } from "../../../src/engine/layout";
import type { SceneProps, Theme } from "../../../src/engine/style";
import type { ChartScene, CounterScene, CtaScene, ListScene, TitleScene } from "../../../src/engine/types";

/** Светлый фон: лёгкий градиент + еле заметная сетка точек. */
export const CleanBackground: React.FC<{ theme: Theme; layout: Layout }> = ({ theme, layout }) => (
  <AbsoluteFill style={{ background: theme.bg }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 50% at 15% 0%, rgba(59,108,255,0.10) 0%, transparent 70%), radial-gradient(ellipse 70% 45% at 100% 100%, rgba(16,185,129,0.08) 0%, transparent 70%)" }} />
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(rgba(17,24,39,0.10) ${1.6 * layout.u}px, transparent ${1.8 * layout.u}px)`,
        backgroundSize: `${44 * layout.u}px ${44 * layout.u}px`,
        maskImage: "linear-gradient(180deg, transparent 0%, black 30%, black 70%, transparent 100%)",
      }}
    />
  </AbsoluteFill>
);

/** Белая карточка с мягкой многослойной тенью. */
export const CleanPanel: React.FC<{ theme: Theme; layout: Layout; children: React.ReactNode; style?: React.CSSProperties }> = ({ theme, layout, children, style }) => (
  <div
    style={{
      background: "#ffffff",
      borderRadius: theme.radius * layout.u,
      padding: `${40 * layout.u}px ${48 * layout.u}px`,
      boxShadow: `0 ${24 * layout.u}px ${60 * layout.u}px rgba(17,24,39,0.10), 0 ${4 * layout.u}px ${12 * layout.u}px rgba(17,24,39,0.05)`,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      boxSizing: "border-box",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Плавный подъём карточки при появлении. */
const useRise = (delay: number) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return { opacity: p, transform: `translateY(${(1 - p) * 40}px)` } as React.CSSProperties;
};

const Chip: React.FC<{ text: string; theme: Theme; layout: Layout; delay?: number }> = ({ text, theme, layout, delay = 0 }) => (
  <div
    style={{
      ...useRise(delay),
      display: "flex",
      alignItems: "center",
      gap: 14 * layout.u,
      background: "#ffffff",
      color: theme.fg,
      fontFamily: theme.fontBody,
      fontWeight: 600,
      fontSize: layout.text.small,
      padding: `${12 * layout.u}px ${28 * layout.u}px`,
      borderRadius: 999,
      boxShadow: `0 ${8 * layout.u}px ${24 * layout.u}px rgba(17,24,39,0.08)`,
    }}
  >
    <div style={{ width: 14 * layout.u, height: 14 * layout.u, borderRadius: "50%", background: theme.accent }} />
    {text}
  </div>
);

export const CleanTitle: React.FC<SceneProps<TitleScene>> = ({ scene, theme, layout }) => (
  <Stage layout={layout} gap={40 * layout.u}>
    {scene.kicker ? <Chip text={scene.kicker} theme={theme} layout={layout} /> : null}
    {scene.icon ? (
      <div style={useRise(4)}>
        <CleanPanel theme={theme} layout={layout} style={{ padding: 32 * layout.u, borderRadius: 40 * layout.u }}>
          <Icon name={scene.icon} size={110 * layout.u} color={theme.accent} strokeWidth={1.8} />
        </CleanPanel>
      </div>
    ) : null}
    <Caption
      text={scene.title}
      size={layout.text.hero * 0.9}
      color={theme.fg}
      font={theme.fontDisplay}
      weight={700}
      animation="words"
      stagger={3}
      delay={8}
      lineHeight={1.08}
      letterSpacing="-0.02em"
      maxWidth={layout.content.width}
    />
    {scene.subtitle ? <Caption text={scene.subtitle} size={layout.text.body} color={theme.muted} font={theme.fontBody} weight={500} delay={20} maxWidth={layout.content.width} /> : null}
  </Stage>
);

export const CleanCounter: React.FC<SceneProps<CounterScene>> = ({ scene, theme, layout, durationInFrames }) => {
  const frame = useCurrentFrame();
  const dur = Math.min(45, durationInFrames * 0.55);
  const t = interpolate(frame, [8, 8 + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const w = layout.content.width * (layout.vertical ? 1 : 0.7);
  return (
    <Stage layout={layout}>
      <div style={useRise(2)}>
        <CleanPanel theme={theme} layout={layout} style={{ width: w, alignItems: "flex-start", gap: 26 * layout.u }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 * layout.u, width: "100%" }}>
            <div style={{ background: "rgba(59,108,255,0.10)", borderRadius: 20 * layout.u, padding: 16 * layout.u, display: "flex" }}>
              <Icon name={scene.icon ?? "wallet"} size={52 * layout.u} color={theme.accent} strokeWidth={2} />
            </div>
            <div style={{ fontFamily: theme.fontBody, fontWeight: 600, fontSize: layout.text.body * 0.9, color: theme.muted }}>{scene.label ?? ""}</div>
          </div>
          <Counter
            from={scene.from}
            to={scene.to}
            prefix={scene.prefix}
            suffix={scene.suffix}
            decimals={scene.decimals}
            delay={8}
            duration={dur}
            size={fitNumber(scene, layout) * 0.78}
            color={theme.fg}
            unitColor={theme.muted}
            font={theme.fontDisplay}
            weight={700}
            style={{ justifyContent: "flex-start", letterSpacing: "-0.03em" }}
          />
          <div style={{ width: "100%", height: 16 * layout.u, borderRadius: 99, background: "#EEF1F6", overflow: "hidden" }}>
            <div style={{ width: `${t * 100}%`, height: "100%", borderRadius: 99, background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})` }} />
          </div>
          {scene.sub ? <div style={{ fontFamily: theme.fontBody, fontWeight: 500, fontSize: layout.text.small, color: theme.muted, opacity: t }}>{scene.sub}</div> : null}
        </CleanPanel>
      </div>
    </Stage>
  );
};

export const CleanChart: React.FC<SceneProps<ChartScene>> = ({ scene, theme, layout, durationInFrames }) => {
  const w = layout.content.width * (layout.vertical ? 1 : 0.75);
  const inner = w - 96 * layout.u;
  const h = Math.min(layout.content.height * 0.48, inner * (scene.chart === "donut" ? 1 : 0.78));
  return (
    <Stage layout={layout}>
      <div style={useRise(2)}>
        <CleanPanel theme={theme} layout={layout} style={{ width: w, alignItems: "flex-start", gap: 30 * layout.u }}>
          {scene.title ? <div style={{ fontFamily: theme.fontDisplay, fontWeight: 700, fontSize: layout.text.body, color: theme.fg }}>{scene.title}</div> : null}
          <Chart
            kind={scene.chart}
            data={scene.data}
            width={inner}
            height={h}
            color={theme.accent}
            accent={theme.accent2}
            palette={theme.palette}
            labelColor={theme.muted}
            font={theme.fontBody}
            labelSize={layout.text.small * 0.85}
            unit={scene.unit}
            highlightIndex={scene.highlightIndex}
            delay={10}
            duration={Math.min(45, durationInFrames * 0.55)}
            grid="rgba(17,24,39,0.07)"
            radius={12 * layout.u}
          />
        </CleanPanel>
      </div>
    </Stage>
  );
};

export const CleanList: React.FC<SceneProps<ListScene>> = ({ scene, theme, layout, durationInFrames }) => {
  const frame = useCurrentFrame();
  const step = Math.max(8, Math.min(18, (durationInFrames * 0.5) / scene.items.length));
  const size = layout.text.body * 0.95;
  return (
    <Stage layout={layout} gap={26 * layout.u}>
      {scene.title ? <Caption text={scene.title} size={layout.text.title * 0.75} color={theme.fg} font={theme.fontDisplay} weight={700} maxWidth={layout.content.width} /> : null}
      {scene.items.map((item, i) => {
        const d = 8 + i * step;
        const p = interpolate(frame, [d, d + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        const checked = frame > d + 12;
        return (
          <CleanPanel key={i} theme={theme} layout={layout} style={{ width: layout.content.width, flexDirection: "row", gap: 26 * layout.u, padding: `${26 * layout.u}px ${32 * layout.u}px`, opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
            <div
              style={{
                width: size * 1.2,
                height: size * 1.2,
                borderRadius: "50%",
                background: checked ? theme.accent2 : "#EEF1F6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {checked ? <Icon name={scene.icons?.[i] ?? "check"} size={size * 0.7} color="#fff" strokeWidth={3} /> : null}
            </div>
            <div style={{ fontFamily: theme.fontBody, fontWeight: 600, fontSize: size, color: theme.fg, lineHeight: 1.2, flex: 1 }}>{item}</div>
          </CleanPanel>
        );
      })}
    </Stage>
  );
};

export const CleanCta: React.FC<SceneProps<CtaScene>> = ({ scene, theme, layout }) => {
  const p = useEnter(14, 16);
  return (
    <Stage layout={layout} gap={50 * layout.u}>
      {scene.icon ? <Icon name={scene.icon} size={120 * layout.u} color={theme.accent} strokeWidth={1.8} /> : null}
      <Caption text={scene.text} size={layout.text.hero * 0.85} color={theme.fg} font={theme.fontDisplay} weight={700} animation="words" stagger={3} delay={4} letterSpacing="-0.02em" maxWidth={layout.content.width} />
      {scene.sub ? (
        <div
          style={{
            opacity: p,
            transform: `translateY(${(1 - p) * 24}px)`,
            display: "flex",
            alignItems: "center",
            gap: 18 * layout.u,
            background: theme.accent,
            color: "#fff",
            fontFamily: theme.fontBody,
            fontWeight: 700,
            fontSize: layout.text.body * 0.9,
            padding: `${24 * layout.u}px ${52 * layout.u}px`,
            borderRadius: 999,
            boxShadow: `0 ${18 * layout.u}px ${40 * layout.u}px rgba(59,108,255,0.35)`,
          }}
        >
          {scene.sub}
          <Icon name="arrow-right" size={layout.text.body * 0.9} color="#fff" strokeWidth={2.6} />
        </div>
      ) : null}
    </Stage>
  );
};
