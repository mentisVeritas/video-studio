// Экран продукта: скриншот или запись экрана в рамке телефона/браузера.
// Наезд на области (focus), прокрутка длинной страницы (scroll), метки-указатели (callouts), курсор с кликами.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Theme } from "../engine/style";
import type { Layout } from "../engine/layout";
import type { ScreenScene } from "../engine/types";
import { EASE, tween, usePop, drift } from "./Motion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const isVideo = (s: string) => /\.(mp4|webm|mov)$/i.test(s);

export type DeviceKind = "phone" | "browser" | "tablet" | "none";

/** Размер «стекла» устройства в px кадра и толщина рамки. */
const deviceBox = (device: DeviceKind, layout: Layout, size: [number, number], titleH: number, capH: number) => {
  const u = layout.u;
  const availW = layout.content.width;
  const availH = layout.content.height - titleH - capH;
  const viewportAspect = device === "phone" ? 390 / 844 : device === "tablet" ? 820 / 1180 : device === "browser" ? 16 / 10 : size[0] / Math.min(size[1], size[0] * 1.8);
  const bar = device === "browser" ? 64 * u : 0;
  const bezel = device === "phone" ? 18 * u : device === "tablet" ? 22 * u : device === "browser" ? 0 : 0;
  let w = availW - bezel * 2;
  let h = w / viewportAspect;
  const maxH = availH - bar - bezel * 2;
  if (h > maxH) {
    h = maxH;
    w = h * viewportAspect;
  }
  return { w, h, bar, bezel };
};

export const Screen: React.FC<{ scene: ScreenScene; theme: Theme; layout: Layout; durationInFrames: number; index: number }> = ({ scene, theme, layout, durationInFrames, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = layout.u;
  const size: [number, number] = scene.size ?? (scene.device === "browser" ? [1440, 900] : [390, 844]);
  const device: DeviceKind = scene.device ?? (size[1] > size[0] ? "phone" : "browser");
  // место под заголовок (до 2 строк) и подпись
  const titleH = scene.title ? layout.text.title * 0.82 * 1.08 * 2 + 44 * layout.u : 0;
  const capH = scene.caption ? layout.text.body * 0.85 * 1.2 * 2 + 30 * layout.u : 0;
  const box = deviceBox(device, layout, size, titleH, capH);
  const centerY = layout.safe.top + titleH + (layout.content.height - titleH - capH) / 2;
  const accent = scene.accent ?? theme.accent;

  // изображение вписано по ширине стекла; scale картинки → px кадра
  const k = box.w / size[0];
  const imgH = size[1] * k;
  const maxScroll = Math.max(0, imgH - box.h);
  const sc = scene.scroll;
  const scrollY = sc ? interpolate(frame, [(sc.at ?? 0.6) * fps, ((sc.at ?? 0.6) + (sc.dur ?? 2.2)) * fps], [sc.from * maxScroll, sc.to * maxScroll], { ...clamp, easing: EASE.inOut }) : 0;

  // ── камера: наезды по очереди на области focus ──
  const focus = scene.focus ?? [];
  const cam = (() => {
    let s = 1;
    let cx = 0;
    let cy = 0;
    focus.forEach((f, i) => {
      const at = (f.at ?? 0.8 + i * 1.6) * fps;
      const p = interpolate(frame, [at, at + 0.7 * fps], [0, 1], { ...clamp, easing: EASE.inOut });
      // центр области относительно центра стекла (px кадра), с учётом прокрутки
      const fx = (f.x + f.w / 2) * size[0] * k - box.w / 2;
      const fy = (f.y + (f.h ?? f.w * (box.w / box.h) * 0.6) / 2) * size[1] * k - scrollY - box.h / 2;
      const target = Math.min(f.zoom ?? 2.4, (layout.content.width * 0.92) / Math.max(1, f.w * size[0] * k));
      s = s + (target - s) * p;
      cx = cx + (fx - cx) * p;
      cy = cy + (fy - cy) * p;
    });
    // отъезд в конце, если просили
    if (scene.zoomOut && focus.length) {
      const p = interpolate(frame, [durationInFrames - 0.9 * fps, durationInFrames - 0.2 * fps], [0, 1], { ...clamp, easing: EASE.inOut });
      s = s + (1 - s) * p;
      cx *= 1 - p;
      cy *= 1 - p;
    }
    return { s, cx, cy };
  })();

  // ── вход: подъём + лёгкий 3D-наклон, затем плавание ──
  const pop = usePop(2, "soft");
  const enter = tween(frame, 0, 18, EASE.out);
  const tilt = (1 - enter) * (index % 2 ? -10 : 10);
  const floatY = drift(index * 7 + 1, frame, fps, 0.25).y * 6 * u;

  const titleP = tween(frame, 4, 14, EASE.out);
  const capP = tween(frame, 12, 14, EASE.out);

  const radius = device === "phone" ? 54 * u : device === "tablet" ? 36 * u : 18 * u;
  const innerR = device === "phone" ? 40 * u : device === "tablet" ? 24 * u : 0;

  const media = isVideo(scene.src) ? (
    <OffthreadVideo src={staticFile(scene.src)} muted startFrom={Math.round((scene.videoFrom ?? 0) * fps)} style={{ width: box.w, display: "block" }} />
  ) : (
    <Img src={staticFile(scene.src)} style={{ width: box.w, display: "block" }} />
  );

  // метки и курсор — в координатах стекла
  const toGlass = (x: number, y: number) => ({ x: x * size[0] * k, y: y * size[1] * k - scrollY });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: layout.safe.top, paddingBottom: layout.safe.bottom }}>
      {scene.title && (
        <div style={{ position: "absolute", top: layout.safe.top, left: layout.safe.left, right: layout.safe.right, textAlign: "center", fontFamily: theme.fontDisplay, fontWeight: theme.weightDisplay, fontSize: layout.text.title * 0.82, lineHeight: 1.08, color: theme.fg, textTransform: theme.uppercase ? "uppercase" : undefined, letterSpacing: theme.letterSpacing, opacity: titleP, transform: `translateY(${(1 - titleP) * 30 * u}px)`, zIndex: 3 }}>
          {scene.title}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: centerY,
          transform: `translate(-50%, -50%) translateY(${(1 - pop) * 80 * u + floatY}px) perspective(${2400 * u}px) rotateX(${tilt}deg) scale(${cam.s}) translate(${-cam.cx}px, ${-cam.cy}px)`,
          opacity: enter,
          zIndex: 2,
        }}
      >
        <div
          style={{
            padding: box.bezel,
            borderRadius: radius,
            background: device === "none" ? "transparent" : device === "browser" ? "#f4f5f7" : "linear-gradient(145deg,#2a2d34,#0b0c10 40%,#1b1d22)",
            boxShadow: device === "none" ? theme.shadow : `0 ${40 * u}px ${90 * u}px rgba(0,0,0,0.45), inset 0 0 0 ${2 * u}px rgba(255,255,255,0.08)`,
            overflow: "hidden",
          }}
        >
          {device === "browser" && (
            <div style={{ height: box.bar, display: "flex", alignItems: "center", gap: 10 * u, padding: `0 ${22 * u}px`, background: "#e9ebef", borderBottom: `${1 * u}px solid #d6d9de` }}>
              {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
                <div key={c} style={{ width: 16 * u, height: 16 * u, borderRadius: "50%", background: c }} />
              ))}
              <div style={{ flex: 1, marginLeft: 18 * u, height: 36 * u, borderRadius: 18 * u, background: "#fff", display: "flex", alignItems: "center", padding: `0 ${18 * u}px`, fontFamily: theme.fontBody, fontSize: 22 * u, color: "#5b6270", overflow: "hidden", whiteSpace: "nowrap" }}>
                {scene.url ?? ""}
              </div>
            </div>
          )}
          <div style={{ position: "relative", width: box.w, height: box.h, borderRadius: innerR, overflow: "hidden", background: "#fff" }}>
            <div style={{ transform: `translateY(${-scrollY}px)` }}>{media}</div>
            {device === "phone" && <div style={{ position: "absolute", top: 12 * u, left: "50%", transform: "translateX(-50%)", width: 120 * u, height: 34 * u, borderRadius: 17 * u, background: "#000" }} />}

            {/* подсветка области фокуса */}
            {focus.map((f, i) => {
              const at = (f.at ?? 0.8 + i * 1.6) * fps;
              const next = focus[i + 1] ? (focus[i + 1].at ?? 0.8 + (i + 1) * 1.6) * fps : (scene.zoomOut ? durationInFrames - 0.9 * fps : durationInFrames + 30);
              const p = interpolate(frame, [at + 0.5 * fps, at + 0.8 * fps, next, next + 0.3 * fps], [0, 1, 1, 0], clamp);
              if (p <= 0 || f.ring === false) return null;
              const a = toGlass(f.x, f.y);
              const fh = (f.h ?? f.w * (box.w / box.h) * 0.6) * size[1] * k;
              return <div key={i} style={{ position: "absolute", left: a.x - 6 * u, top: a.y - 6 * u, width: f.w * size[0] * k + 12 * u, height: fh + 12 * u, borderRadius: 14 * u, border: `${3 / cam.s * 1.6}px solid ${accent}`, boxShadow: `0 0 ${18 * u}px ${accent}88`, opacity: p }} />;
            })}

            {/* курсор */}
            {scene.cursor?.length ? <Cursor points={scene.cursor} toGlass={toGlass} u={u / Math.max(1, cam.s * 0.7)} accent={accent} /> : null}
          </div>
        </div>

      </div>
      {/* метки-указатели: в координатах кадра, подпись не выходит за поля */}
      {scene.callouts?.map((c, i) => {
        const at = (c.at ?? 1 + i * 0.9) * fps;
        const p = tween(frame, at, 12, EASE.back);
        if (p <= 0) return null;
        const g = toGlass(c.x, c.y);
        const rx = g.x - box.w / 2;
        const ry = g.y + box.bar - (box.h + box.bar) / 2;
        const X = layout.width / 2 + cam.s * (rx - cam.cx);
        const Y = centerY + (1 - pop) * 80 * u + floatY + cam.s * (ry - cam.cy);
        const fs = layout.text.small;
        const estW = Math.min(layout.content.width, c.text.length * fs * 0.56 + 48 * u);
        const left = Math.max(layout.safe.left, Math.min(layout.width - layout.safe.right - estW, X - estW / 2));
        const above = Y - layout.safe.top > fs * 2.6;
        const q = Math.min(1, p);
        const light = theme.fg.toLowerCase() === "#ffffff" || theme.fg.toLowerCase() === "#fff";
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: X - 13 * u, top: Y - 13 * u, width: 26 * u, height: 26 * u, borderRadius: "50%", background: accent, border: `${4 * u}px solid #fff`, boxShadow: `0 0 0 ${10 * u * q}px ${accent}44, 0 6px 16px rgba(0,0,0,0.3)`, transform: `scale(${p})`, zIndex: 4 }} />
            <div style={{ position: "absolute", left: X - 1.5 * u, top: above ? Y - fs * 1.3 : Y + 13 * u, width: 3 * u, height: fs * 1.3 - 13 * u, background: accent, opacity: q, zIndex: 4 }} />
            <div
              style={{
                position: "absolute",
                left,
                width: estW,
                top: above ? Y - fs * 1.3 - fs * 1.55 : Y + fs * 1.3,
                textAlign: "center",
                padding: `${10 * u}px ${20 * u}px`,
                boxSizing: "border-box",
                borderRadius: 18 * u,
                background: light ? "#ffffff" : theme.fg,
                color: light ? "#111" : theme.bg.startsWith("#") ? theme.bg : "#fff",
                fontFamily: theme.fontBody,
                fontWeight: 700,
                fontSize: fs,
                lineHeight: 1.15,
                whiteSpace: "nowrap",
                boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
                opacity: q,
                transform: `translateY(${(1 - q) * (above ? 16 : -16) * u}px) scale(${0.9 + 0.1 * q})`,
                zIndex: 4,
              }}
            >
              {c.text}
            </div>
          </React.Fragment>
        );
      })}
      {scene.caption && (
        <div style={{ position: "absolute", bottom: layout.safe.bottom, left: layout.safe.left, right: layout.safe.right, textAlign: "center", fontFamily: theme.fontBody, fontWeight: theme.weightBody, fontSize: layout.text.body * 0.85, lineHeight: 1.2, color: theme.muted, opacity: capP, transform: `translateY(${(1 - capP) * 20 * u}px)`, zIndex: 3 }}>
          {scene.caption}
        </div>
      )}
    </AbsoluteFill>
  );
};

const Cursor: React.FC<{ points: NonNullable<ScreenScene["cursor"]>; toGlass: (x: number, y: number) => { x: number; y: number }; u: number; accent: string }> = ({ points, toGlass, u, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let pos = toGlass(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const startMove = Math.max(a.at, b.at - 0.6);
    const p = interpolate(t, [startMove, b.at], [0, 1], { ...clamp, easing: EASE.inOut });
    const A = toGlass(a.x, a.y);
    const B = toGlass(b.x, b.y);
    if (t >= startMove) pos = { x: A.x + (B.x - A.x) * p, y: A.y + (B.y - A.y) * p };
  }
  const appear = interpolate(t, [points[0].at - 0.3, points[0].at], [0, 1], clamp);
  const ripples = points.filter((p) => p.click).map((p, i) => {
    const q = interpolate(t, [p.at, p.at + 0.45], [0, 1], clamp);
    if (q <= 0 || q >= 1) return null;
    const g = toGlass(p.x, p.y);
    return <div key={i} style={{ position: "absolute", left: g.x - 40 * u * q, top: g.y - 40 * u * q, width: 80 * u * q, height: 80 * u * q, borderRadius: "50%", border: `${4 * u}px solid ${accent}`, opacity: 1 - q }} />;
  });
  const pressed = points.some((p) => p.click && t >= p.at && t < p.at + 0.15);
  return (
    <>
      {ripples}
      <svg style={{ position: "absolute", left: pos.x - 6 * u, top: pos.y - 4 * u, width: 44 * u, height: 54 * u, opacity: appear, transform: `scale(${pressed ? 0.88 : 1})`, transformOrigin: "6px 4px", filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.35))" }} viewBox="0 0 22 27">
        <path d="M2 1 L2 21 L7 16.5 L10.5 25 L14 23.5 L10.5 15 L17.5 15 Z" fill="#111" stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </>
  );
};
