// Огонь и атмосфера для кадров агента «a»: большой костёр (угли, поленья, языки, искры, дымка).
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { rand } from "../../../../src/engine/anim";
import { Flame, PAL } from "../World";

/** Костёр. x,y — центр основания пламени в px кадра, s — px на метр (ширина костра ≈ 1.3 м).
 *  heat 0..1 — сила пламени (для плавного разгорания). */
export const Bonfire: React.FC<{ x: number; y: number; s: number; seed?: number; heat?: number; sparks?: number; blur?: number; stones?: boolean }> = ({ x, y, s, seed = 5, heat = 1, sparks = 26, blur = 0, stones = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const u = s / 100; // 1 единица = 1 см
  const tongues = [
    { dx: -38, h: 70, sd: 1 },
    { dx: 34, h: 82, sd: 2 },
    { dx: -10, h: 128, sd: 3 },
    { dx: 14, h: 112, sd: 4 },
    { dx: -58, h: 44, sd: 5 },
    { dx: 56, h: 50, sd: 6 },
    { dx: 0, h: 150, sd: 7 },
    { dx: -24, h: 96, sd: 8 },
    { dx: 26, h: 92, sd: 9 },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, filter: blur ? `blur(${blur}px)` : undefined, pointerEvents: "none" }}>
      {/* жар на полу */}
      <div style={{ position: "absolute", left: x - 140 * u, top: y - 30 * u, width: 280 * u, height: 70 * u, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,150,60,0.55) 0%, rgba(255,90,20,0.25) 45%, rgba(0,0,0,0) 72%)" }} />
      {/* камни очага и поленья (SVG, единицы = см) */}
      <svg style={{ position: "absolute", left: x - 130 * u, top: y - 60 * u, width: 260 * u, height: 110 * u, overflow: "visible" }} viewBox="-130 -60 260 110">
        <defs>
          <radialGradient id={`bfst${seed}`} cx="50%" cy="15%" r="80%">
            <stop offset="0" stopColor="#9a5028" />
            <stop offset="0.45" stopColor="#3a1d0e" />
            <stop offset="1" stopColor="#0e0603" />
          </radialGradient>
          <linearGradient id={`bflg${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d9712c" />
            <stop offset="0.22" stopColor="#5a2610" />
            <stop offset="0.6" stopColor="#1e0d05" />
            <stop offset="1" stopColor="#080302" />
          </linearGradient>
        </defs>
        {/* угли */}
        <ellipse cx={0} cy={6} rx={78} ry={15} fill="#5a1a06" />
        <ellipse cx={0} cy={4} rx={64} ry={11} fill="#c2420e" opacity={0.85} />
        <ellipse cx={0} cy={2} rx={42} ry={7} fill="#ffb04a" opacity={0.8} />
        {Array.from({ length: 14 }).map((_, i) => {
          const a = rand(seed * 3 + i) * Math.PI * 2;
          const rr = rand(seed + i * 11) * 0.9;
          const glow = 0.5 + 0.5 * noise2D(`ember${seed}`, i, t * 0.6);
          return <circle key={`e${i}`} cx={Math.cos(a) * 62 * rr} cy={4 + Math.sin(a) * 10 * rr} r={2.5 + rand(i) * 3} fill={glow > 0.6 ? "#ffd27a" : "#ff7a22"} opacity={0.5 + glow * 0.5} />;
        })}
        {/* поленья: обугленные, с горящими трещинами */}
        {[
          { a: -12, x0: -66, x1: 50, y: 0, r: 8 },
          { a: 10, x0: -48, x1: 68, y: 3, r: 8.5 },
          { a: -3, x0: -44, x1: 44, y: -8, r: 6.5 },
          { a: 38, x0: -30, x1: 16, y: -12, r: 5.5 },
          { a: -40, x0: -14, x1: 30, y: -14, r: 5 },
        ].map((l, i) => (
          <g key={`l${i}`} transform={`rotate(${l.a})`}>
            <path d={`M ${l.x0} ${l.y - l.r} Q ${(l.x0 + l.x1) / 2} ${l.y - l.r * 1.25} ${l.x1} ${l.y - l.r * 0.8} Q ${l.x1 + l.r * 0.9} ${l.y} ${l.x1} ${l.y + l.r * 0.85} Q ${(l.x0 + l.x1) / 2} ${l.y + l.r * 1.15} ${l.x0} ${l.y + l.r} Q ${l.x0 - l.r * 0.7} ${l.y} ${l.x0} ${l.y - l.r} Z`} fill={`url(#bflg${seed})`} />
            <ellipse cx={l.x1} cy={l.y} rx={l.r * 0.45} ry={l.r * 0.85} fill="#2a1006" opacity={0.9} />
          </g>
        ))}
        {/* камни очага (передний полукруг) */}
        {stones && Array.from({ length: 9 }).map((_, i) => {
          const a = (i / 8) * Math.PI;
          const w = 22 + rand(seed + i) * 12;
          return <ellipse key={`s${i}`} cx={Math.cos(a) * 100} cy={14 + Math.sin(a) * 20} rx={w / 2} ry={w * 0.34} fill={`url(#bfst${seed})`} />;
        })}
      </svg>
      {/* языки пламени (экранное сложение) */}
      <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
        {tongues.map((f) => (
          <Flame key={f.sd} x={x + f.dx * u + noise2D(`bfx${seed}${f.sd}`, t * 0.8, 0) * 4 * u} y={y + 2 * u} h={f.h * u * (0.35 + 0.65 * heat) * (1 + 0.18 * noise2D(`bfh${seed}${f.sd}`, t * 1.4, 2))} seed={seed * 10 + f.sd} glow={0.35} speed={1.15} />
        ))}
      </div>
      {/* искры */}
      {Array.from({ length: sparks }).map((_, i) => {
        const life = 1.4 + rand(seed + i * 7) * 1.6;
        const tt = ((t + rand(seed + i) * life) % life) / life;
        const sx = x + (rand(seed + i * 3) - 0.5) * 120 * u + noise2D(`bsp${seed}`, i, t * 0.9) * 50 * u * tt;
        const sy = y - 40 * u - tt * (240 + rand(i + 3) * 160) * u;
        const r = (0.6 + rand(i + 9) * 0.9) * u * 2.2;
        return (
          <div
            key={`sp${i}`}
            style={{ position: "absolute", left: sx - r, top: sy - r, width: r * 2, height: r * 2, borderRadius: "50%", background: PAL.cave.fireHot, opacity: (1 - tt) * 0.95 * heat, boxShadow: `0 0 ${3 * u}px ${PAL.cave.fire}` }}
          />
        );
      })}
    </div>
  );
};

/** Дым/жар над огнём: медленные тёплые клубы (малая контрастность). */
export const Smoke: React.FC<{ x: number; y: number; s: number; seed?: number; opacity?: number }> = ({ x, y, s, seed = 3, opacity = 0.14 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const u = s / 100;
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => {
        const life = 5 + rand(seed + i) * 3;
        const tt = ((t + rand(seed + i * 5) * life) % life) / life;
        const r = (60 + tt * 140) * u;
        const px = x + noise2D(`smk${seed}`, i, t * 0.2) * 60 * u + tt * 30 * u;
        const py = y - 120 * u - tt * 380 * u;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px - r,
              top: py - r,
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(120,70,40,1) 0%, rgba(120,70,40,0) 70%)",
              opacity: opacity * Math.sin(Math.PI * tt),
            }}
          />
        );
      })}
    </>
  );
};
