// Мини-3D сцена пещеры для кадров hook/prisoners/fire/wall (агент «a»).
// Одна геометрия мира на все кадры: огонь, ширма, носильщики, узники, дальняя стена.
// Камера-обскура с наклоном; плоскости (стена, ширма, пол) кладутся в кадр точной гомографией (matrix3d),
// тени — центральная проекция из точки огня на плоскость. Поэтому тени движутся строго синхронно с предметами.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";

export type V3 = { x: number; y: number; z: number };
export const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });

/** Камера: позиция, наклон вниз (градусы, + вниз), фокус f (px), главная точка (cx, cy). */
export interface Cam {
  x: number;
  y: number;
  z: number;
  pitch: number;
  f: number;
  cx?: number;
  cy?: number;
}

export const lerpCam = (a: Cam, b: Cam, t: number): Cam => {
  const L = (p: number, q: number) => p + (q - p) * t;
  return { x: L(a.x, b.x), y: L(a.y, b.y), z: L(a.z, b.z), pitch: L(a.pitch, b.pitch), f: L(a.f, b.f), cx: L(a.cx ?? 540, b.cx ?? 540), cy: L(a.cy ?? 960, b.cy ?? 960) };
};

/** Однородные экранные координаты точки (без деления): [x·w, y·w, w]. lin=true — для вектора (без переноса). */
const homo = (c: Cam, p: V3, lin = false): [number, number, number] => {
  const t = (c.pitch * Math.PI) / 180;
  const rx = p.x - (lin ? 0 : c.x);
  const ry = p.y - (lin ? 0 : c.y);
  const rz = p.z - (lin ? 0 : c.z);
  const zc = rz * Math.cos(t) - ry * Math.sin(t);
  const yc = ry * Math.cos(t) + rz * Math.sin(t);
  const cx = c.cx ?? 540;
  const cy = c.cy ?? 960;
  return [cx * zc + c.f * rx, cy * zc - c.f * yc, zc];
};

/** Проекция точки: экранные x,y, масштаб (px на метр на этой глубине) и глубина zc. */
export const project = (c: Cam, p: V3) => {
  const [X, Y, W] = homo(c, p);
  return { x: X / W, y: Y / W, s: c.f / W, z: W };
};

/** Тень точки p от источника L на плоскость z = const. */
export const shadowOnZ = (L: V3, p: V3, z: number): V3 => {
  const t = (z - L.z) / (p.z - L.z);
  return { x: L.x + (p.x - L.x) * t, y: L.y + (p.y - L.y) * t, z };
};
/** Коэффициент увеличения тени плоского предмета на глубине pz на плоскости z. */
export const shadowScale = (L: V3, pz: number, z: number) => (z - L.z) / (pz - L.z);

/** CSS matrix3d, который кладёт div (u,v в px div'а) на плоскость O + u·U + v·V мира. transform-origin: 0 0. */
export const planeMatrix = (c: Cam, O: V3, U: V3, V: V3) => {
  const [a, d, g] = homo(c, U, true);
  const [b, e, h] = homo(c, V, true);
  const [cc, f, i] = homo(c, O);
  const n = (x: number) => +x.toFixed(6);
  return `matrix3d(${n(a)},${n(d)},0,${n(g)},${n(b)},${n(e)},0,${n(h)},0,0,1,0,${n(cc)},${n(f)},0,${n(i)})`;
};

/** Вертикальная плоскость z = Z (стена/ширма), прямоугольник X∈[x0,x1], Y∈[y0,y1], k px на метр.
 *  Дети рисуются в координатах плоскости: u = (X − x0)·k, v = (y1 − Y)·k. */
export const ZPlane: React.FC<{ cam: Cam; z: number; x0: number; x1: number; y0: number; y1: number; k: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  cam,
  z,
  x0,
  x1,
  y0,
  y1,
  k,
  children,
  style,
}) => {
  const m = planeMatrix(cam, v3(x0, y1, z), v3(1 / k, 0, 0), v3(0, -1 / k, 0));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: (x1 - x0) * k, height: (y1 - y0) * k, transformOrigin: "0 0", transform: m, overflow: "hidden", ...style }}>
      {children}
    </div>
  );
};

/** Горизонтальная плоскость пола y = Y: X∈[x0,x1], Z∈[z0,z1] (v растёт к камере: v = (z1 − Z)·k). */
export const FloorPlane: React.FC<{ cam: Cam; y?: number; x0: number; x1: number; z0: number; z1: number; k: number; children: React.ReactNode }> = ({ cam, y = 0, x0, x1, z0, z1, k, children }) => {
  const m = planeMatrix(cam, v3(x0, y, z1), v3(1 / k, 0, 0), v3(0, 0, -1 / k));
  return <div style={{ position: "absolute", left: 0, top: 0, width: (x1 - x0) * k, height: (z1 - z0) * k, transformOrigin: "0 0", transform: m, overflow: "hidden" }}>{children}</div>;
};

/** Каменная поверхность в координатах плоскости: рельеф feTurbulence + feDiffuseLighting от точечного огня.
 *  lx, ly — позиция огня в px плоскости, lz — расстояние до плоскости (px). */
export const RockSurface: React.FC<{
  id: string;
  w: number;
  h: number;
  lx: number;
  ly: number;
  lz: number;
  falloff: number;
  intensity?: number;
  color?: string;
  base?: string;
  seed?: number;
  freq?: number;
  ambient?: number;
}> = ({ id, w, h, lx, ly, lz, falloff, intensity = 1, color = "#FFB060", base = "#3a2a1e", seed = 4, freq = 1, ambient = 0.06 }) => (
  <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0 }}>
    <defs>
      <filter id={`rs-${id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency={`${0.006 * freq} ${0.0095 * freq}`} numOctaves={5} seed={seed} result="n" />
        <feDiffuseLighting in="n" surfaceScale={14} diffuseConstant={1.2 * intensity} lightingColor={color} result="lit">
          <fePointLight x={lx} y={ly} z={lz} />
        </feDiffuseLighting>
        <feFlood floodColor={base} result="b" />
        <feBlend in="lit" in2="b" mode="multiply" />
      </filter>
      <radialGradient id={`rf-${id}`} cx={lx} cy={ly} r={falloff} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#000" stopOpacity={0} />
        <stop offset="0.45" stopColor="#000" stopOpacity={0.35} />
        <stop offset="1" stopColor="#000" stopOpacity={1 - ambient} />
      </radialGradient>
    </defs>
    <rect width={w} height={h} filter={`url(#rs-${id})`} />
    <rect width={w} height={h} fill={`url(#rf-${id})`} />
  </svg>
);

/** Дешёвая шероховатость (без освещения) — для пола и мелких поверхностей. */
export const Grit: React.FC<{ id: string; w: number; h: number; opacity?: number; freq?: number; seed?: number }> = ({ id, w, h, opacity = 0.5, freq = 0.02, seed = 9 }) => (
  <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "multiply", opacity }}>
    <filter id={`gr-${id}`} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={3} seed={seed} />
      <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.17  0 0 0 0 0.1  0 0 0 -2.2 1.6" />
    </filter>
    <rect width={w} height={h} filter={`url(#gr-${id})`} />
  </svg>
);

/** Дрожь огня как источника: смещение центра света (м) — тени «пляшут» синхронно с пламенем. Медленно и мало. */
export const fireJitter = (frame: number, fps: number, seed = 1, amp = 0.05): V3 => {
  const t = frame / fps;
  return {
    x: amp * (0.7 * noise2D(`fjx${seed}`, t * 1.3, 0) + 0.3 * noise2D(`fjx2${seed}`, t * 3.1, 0)),
    y: amp * 0.6 * (0.7 * noise2D(`fjy${seed}`, t * 1.1, 4) + 0.3 * noise2D(`fjy2${seed}`, t * 2.7, 4)),
    z: 0,
  };
};

/** Объёмная дымка: мягкое тёплое свечение воздуха вокруг огня. */
export const Haze: React.FC<{ x: number; y: number; rx: number; ry: number; color?: string; opacity?: number }> = ({ x, y, rx, ry, color = "#FF8A2A", opacity = 0.25 }) => (
  <div style={{ position: "absolute", left: x - rx, top: y - ry, width: rx * 2, height: ry * 2, borderRadius: "50%", background: `radial-gradient(ellipse, ${color} 0%, ${color}00 70%)`, opacity, mixBlendMode: "screen", pointerEvents: "none" }} />
);

export const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, fps, t: frame / fps };
};

export const Fill: React.FC<{ children?: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => <AbsoluteFill style={{ overflow: "hidden", ...style }}>{children}</AbsoluteFill>;
