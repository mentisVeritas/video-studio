// Сцена `photo`: фото пользователя ВСТРАИВАЕТСЯ в композицию, а не «плывёт с текстом сверху».
// Подготовка: scripts/photo_prep.py (photo.jpg, cutout.png, bg.jpg, meta.json → public/photos/<id>/<имя>/).
// Раскладки (scene.layout):
//   depth   — объект вырезан, крупный заголовок ЗА объектом, три слоя параллакса (фон · текст · объект)
//   split   — фото в карточке, открывается шторкой, за ней цветной блок; текст сбоку (в 9:16 — снизу)
//   frame   — 3D-карточка-полароид с наклоном и тенью, парит; текст рядом
//   mask    — фото раскрывается в круге, обводка прорисовывается; текст рядом
//   collage — 2–4 фото-карточки прилетают и раскладываются веером (scene.items: ["photos/…", …])
// Движение — только кадровые функции (детерминизм), без мигания: никаких резких смен яркости.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { Theme } from "../engine/style";
import type { Layout } from "../engine/layout";
import type { PhotoScene } from "../engine/types";
import { Caption } from "./Caption";
import { EASE, Float, tween } from "./Motion";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const file = (src: string, name: string) => staticFile(`${src.replace(/\/$/, "")}/${name}`);

interface P {
  scene: PhotoScene;
  theme: Theme;
  layout: Layout;
  index: number;
  durationInFrames: number;
}

/** Текстовый блок: kicker · заголовок · подпись. */
const TextBlock: React.FC<P & { align: "left" | "center" | "right"; maxWidth: number; delay?: number; big?: boolean }> = ({ scene, theme, layout, align, maxWidth, delay = 8, big }) => {
  const frame = useCurrentFrame();
  const kp = tween(frame, delay - 4, 12, EASE.out);
  const ac = scene.accent ?? theme.accent;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start", gap: 18 * layout.u, maxWidth }}>
      {scene.kicker ? (
        <div style={{ fontFamily: theme.fontBody, fontWeight: 700, fontSize: layout.text.small * 0.8, letterSpacing: "0.18em", textTransform: "uppercase", color: ac, opacity: kp, transform: `translateY(${(1 - kp) * 12 * layout.u}px)` }}>{scene.kicker}</div>
      ) : null}
      {scene.title ? (
        <Caption text={scene.title} size={big ? layout.text.hero : layout.text.title} color={theme.fg} font={theme.fontDisplay} weight={theme.weightDisplay} animation="mask" stagger={3} delay={delay} align={align} maxWidth={maxWidth} highlight={scene.highlight} accent={ac} />
      ) : null}
      {scene.sub ? (
        <Caption text={scene.sub} size={layout.text.small} color={theme.muted} font={theme.fontBody} weight={theme.weightBody} animation="up" delay={delay + 10} align={align} maxWidth={maxWidth} />
      ) : null}
    </div>
  );
};

/* ───────────── depth: фон · заголовок · вырезанный объект ───────────── */
const Depth: React.FC<P> = (p) => {
  const { scene, theme, layout, durationInFrames } = p;
  const frame = useCurrentFrame();
  const { width: W, height: H, u } = layout;
  const m = scene.meta;
  const t = frame / durationInFrames;
  const dir = p.index % 2 ? -1 : 1;
  // объект: занимает ~72% высоты (9:16 — 62%), низ у нижнего края безопасной зоны
  const [x0, y0, x1, y1] = m.bbox;
  const bw = x1 - x0;
  const bh = y1 - y0;
  const s = Math.min((H * (layout.vertical ? 0.62 : 0.78)) / bh, (W * 0.8) / bw);
  const left = W / 2 - ((x0 + x1) / 2) * s;
  const top = H - (layout.vertical ? layout.safe.bottom * 0.55 : 30 * u) - y1 * s;
  const enter = tween(frame, 4, 22, EASE.out);
  const bgShift = interpolate(t, [0, 1], [-18, 18]) * u * dir;
  const txtShift = interpolate(t, [0, 1], [-34, 34]) * u * dir;
  const subjShift = interpolate(t, [0, 1], [26, -26]) * u * dir;
  const titleSize = Math.min(layout.text.hero * 1.55, (W * 0.92) / Math.max(4, (scene.title ?? "").length * 0.52));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateX(${bgShift}px) scale(1.12)` }}>
        <Img src={file(scene.src, "bg.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.05) 45%, rgba(0,0,0,0.55) 100%)` }} />
      {/* заголовок за объектом */}
      <AbsoluteFill style={{ alignItems: "center", paddingTop: layout.vertical ? layout.safe.top : H * 0.12, transform: `translateX(${txtShift}px)` }}>
        {scene.title ? (
          <Caption text={scene.title} size={titleSize} color="#fff" font={theme.fontDisplay} weight={Math.max(800, theme.weightDisplay)} animation="mask" stagger={3} delay={2} align="center" maxWidth={W * 0.94} uppercase lineHeight={0.95} />
        ) : null}
      </AbsoluteFill>
      {m.cutout ? (
        <div style={{ position: "absolute", left, top, width: m.w * s, height: m.h * s, transform: `translateX(${subjShift}px) translateY(${(1 - enter) * 70 * u}px) scale(${0.94 + 0.06 * enter})`, transformOrigin: "50% 100%", opacity: Math.min(1, enter * 1.6), filter: `drop-shadow(0 ${30 * u}px ${50 * u}px rgba(0,0,0,0.45))` }}>
          <Img src={file(scene.src, "cutout.png")} style={{ width: "100%", height: "100%" }} />
        </div>
      ) : null}
      {scene.sub ? (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: layout.safe.bottom * (layout.vertical ? 0.62 : 0.35) }}>
          <div style={{ background: "rgba(0,0,0,0.55)", padding: `${12 * u}px ${26 * u}px`, borderRadius: 16 * u, opacity: tween(frame, 22, 12) }}>
            <Caption text={scene.sub} size={layout.text.small} color="#fff" font={theme.fontBody} weight={theme.weightBody} animation="up" delay={22} align="center" maxWidth={W * 0.8} />
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/* ───────────── split: карточка со шторкой + текст ───────────── */
const Split: React.FC<P> = (p) => {
  const { scene, theme, layout, durationInFrames, index } = p;
  const frame = useCurrentFrame();
  const { width: W, height: H, u, safe } = layout;
  const side = scene.side ?? (index % 2 ? "right" : "left");
  const vert = layout.vertical;
  const cw = vert ? W - safe.left - safe.right : W * 0.46;
  const ch = vert ? H * 0.42 : H - safe.top - safe.bottom + 40 * u;
  const cx = vert ? safe.left : side === "left" ? safe.left - 40 * u : W - safe.right - cw + 40 * u;
  const cy = vert ? safe.top : safe.top - 20 * u;
  const wipe = tween(frame, 3, 18, EASE.inOut);
  const block = tween(frame, 0, 16, EASE.out);
  const t = frame / durationInFrames;
  const pan = interpolate(t, [0, 1], [-3, 3]);
  const ac = scene.accent ?? scene.meta?.palette?.[1] ?? theme.accent;
  const clip = vert ? `inset(0 0 ${(1 - wipe) * 100}% 0 round ${28 * u}px)` : side === "left" ? `inset(0 ${(1 - wipe) * 100}% 0 0 round ${28 * u}px)` : `inset(0 0 0 ${(1 - wipe) * 100}% round ${28 * u}px)`;
  const tx = vert ? safe.left : side === "left" ? cx + cw + 90 * u : safe.left;
  const ty = vert ? cy + ch + 70 * u : 0;
  const tw = vert ? W - safe.left - safe.right : W - cw - safe.left - safe.right - 50 * u;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: cx + 28 * u * (side === "left" ? 1 : -1), top: cy + 28 * u, width: cw, height: ch, borderRadius: 28 * u, background: ac, opacity: 0.9 * block, transform: `rotate(${(side === "left" ? -2 : 2) * block}deg) scale(${0.9 + 0.1 * block})` }} />
      <div style={{ position: "absolute", left: cx, top: cy, width: cw, height: ch, borderRadius: 28 * u, overflow: "hidden", clipPath: clip, boxShadow: `0 ${30 * u}px ${70 * u}px rgba(0,0,0,0.35)` }}>
        <Img src={file(scene.src, "photo.jpg")} style={{ width: "110%", height: "110%", objectFit: "cover", transform: `translate(${pan - 5}%, -4%)` }} />
      </div>
      <div style={{ position: "absolute", left: tx, top: ty, width: tw, height: vert ? H - ty - safe.bottom : H, display: "flex", alignItems: vert ? "flex-start" : "center" }}>
        <TextBlock {...p} align="left" maxWidth={tw} delay={14} />
      </div>
    </AbsoluteFill>
  );
};

/* ───────────── frame: 3D-полароид ───────────── */
const Frame: React.FC<P> = (p) => {
  const { scene, theme, layout, index } = p;
  const frame = useCurrentFrame();
  const { width: W, height: H, u, safe } = layout;
  const m = scene.meta;
  const vert = layout.vertical;
  const maxW = vert ? W * 0.78 : W * 0.42;
  const maxH = vert ? H * 0.45 : H * 0.62;
  const k = Math.min(maxW / m.w, maxH / m.h);
  const pw = m.w * k;
  const ph = m.h * k;
  const e = tween(frame, 2, 26, EASE.out);
  const dir = index % 2 ? -1 : 1;
  const pal = m.palette ?? [theme.accent];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${dir > 0 ? 30 : 70}% 40%, ${pal[0]}55, transparent 60%)` }}>
      <AbsoluteFill style={{ flexDirection: vert ? "column" : dir > 0 ? "row" : "row-reverse", alignItems: "center", justifyContent: "center", gap: 90 * u, padding: `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px` }}>
        <div style={{ perspective: 1600 * u }}>
          <Float seed={`ph${index}`} amp={10 * u} rotate={1.2}>
            <div style={{ padding: 16 * u, paddingBottom: 56 * u, background: "#fbfaf7", borderRadius: 10 * u, boxShadow: `0 ${40 * u}px ${80 * u}px rgba(0,0,0,0.45)`, transform: `rotateY(${dir * (22 - 16 * e)}deg) rotateX(${6 - 3 * e}deg) rotateZ(${dir * (-6 + 3 * e)}deg) translateY(${(1 - e) * 120 * u}px)`, opacity: Math.min(1, e * 1.8) }}>
              <Img src={file(scene.src, "photo.jpg")} style={{ width: pw, height: ph, objectFit: "cover", display: "block" }} />
            </div>
          </Float>
        </div>
        <TextBlock {...p} align={vert ? "center" : "left"} maxWidth={vert ? W - safe.left - safe.right : W * 0.4} delay={12} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────────── mask: фото в круге ───────────── */
const Mask: React.FC<P> = (p) => {
  const { scene, theme, layout, index, durationInFrames } = p;
  const frame = useCurrentFrame();
  const { width: W, height: H, u, safe } = layout;
  const vert = layout.vertical;
  const r = Math.min(W, H) * (vert ? 0.36 : 0.34);
  const cx = vert ? W / 2 : index % 2 ? W - safe.right - r : safe.left + r;
  const cy = vert ? safe.top + r + 20 * u : H / 2;
  const g = tween(frame, 2, 22, EASE.out);
  const ring = tween(frame, 8, 26, EASE.inOut);
  const t = frame / durationInFrames;
  const ac = scene.accent ?? theme.accent;
  const C = 2 * Math.PI * (r + 18 * u);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: "50%", overflow: "hidden", clipPath: `circle(${g * 50}% at 50% 50%)` }}>
        <Img src={file(scene.src, "photo.jpg")} style={{ width: "112%", height: "112%", objectFit: "cover", transform: `translate(${interpolate(t, [0, 1], [-6, 0])}%, -6%)` }} />
      </div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <circle cx={cx} cy={cy} r={r + 18 * u} fill="none" stroke={ac} strokeWidth={5 * u} strokeDasharray={`${C * ring} ${C}`} transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", left: vert ? safe.left : index % 2 ? safe.left : cx + r + 90 * u, top: vert ? cy + r + 80 * u : 0, width: vert ? W - safe.left - safe.right : W - 2 * r - safe.left - safe.right - 90 * u, height: vert ? undefined : H, display: "flex", alignItems: "center" }}>
        <TextBlock {...p} align="left" maxWidth={vert ? W - safe.left - safe.right : W - 2 * r - safe.left - safe.right - 90 * u} delay={12} />
      </div>
    </AbsoluteFill>
  );
};

/* ───────────── collage: веер карточек ───────────── */
const Collage: React.FC<P> = (p) => {
  const { scene, theme, layout } = p;
  const frame = useCurrentFrame();
  const { width: W, height: H, u, safe } = layout;
  const items = (scene.items?.length ? scene.items : [scene.src]).slice(0, 4);
  const n = items.length;
  const cw = (layout.vertical ? W * 0.6 : W * 0.26) * (n > 2 ? 0.9 : 1);
  const chh = cw * 1.2;
  return (
    <AbsoluteFill>
      {items.map((src, i) => {
        const e = tween(frame, 2 + i * 5, 20, EASE.back);
        const off = (i - (n - 1) / 2) * (layout.vertical ? 0 : cw * 0.78);
        const offY = layout.vertical ? (i - (n - 1) / 2) * chh * 0.42 : 0;
        const rot = (i - (n - 1) / 2) * 7;
        return (
          <div key={i} style={{ position: "absolute", left: W / 2 - cw / 2 + off, top: (layout.vertical ? H * 0.42 : H * 0.44) - chh / 2 + offY, width: cw, height: chh, borderRadius: 22 * u, overflow: "hidden", border: `${8 * u}px solid #fff`, boxShadow: `0 ${30 * u}px ${60 * u}px rgba(0,0,0,0.4)`, transform: `translateY(${(1 - e) * H * 0.6}px) rotate(${rot * e + (1 - e) * 25}deg)`, opacity: interpolate(e, [0, 0.2], [0, 1], cl) }}>
            <Img src={file(src, "photo.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        );
      })}
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: safe.bottom * (layout.vertical ? 0.6 : 0.4) }}>
        <TextBlock {...p} align="center" maxWidth={W - safe.left - safe.right} delay={18} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Photo: React.FC<P> = (p) => {
  const l = p.scene.layout ?? (p.scene.meta?.cutout ? "depth" : "split");
  if (l === "depth" && p.scene.meta?.cutout) return <Depth {...p} />;
  if (l === "frame") return <Frame {...p} />;
  if (l === "mask") return <Mask {...p} />;
  if (l === "collage") return <Collage {...p} />;
  return <Split {...p} />;
};
