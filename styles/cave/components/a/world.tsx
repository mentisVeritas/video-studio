// Общая геометрия пещеры (метры) и сцена-сборка для кадров prisoners / fire / wall (агент «a»).
// Порядок от камеры: костёр (z 3) → носильщики (z 5.4) → ширма (z 6, высота 1.9) → узники (z 8.4–9.3) → стена (z 12).
// Огонь ниже верха ширмы → тень ширмы на стене до высоты LINE_Y; тела носильщиков прячутся в ней,
// над ней видны только кисти, шесты и статуэтки. Всё считается проекцией из точки огня.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { flicker } from "../World";
import { type Cam, type V3, v3, project, shadowOnZ, shadowScale, ZPlane, FloorPlane, RockSurface, Grit, fireJitter } from "./stage";
import { BearerG, PrisonerSprite, Sprite, walkPose } from "./people";
import { Bonfire, Smoke } from "./fx";

export const WALL_Z = 12;
export const FIRE: V3 = v3(0, 1.55, 3.0); // центр света (огонь на каменном возвышении, «вверху», как у Платона)
export const FIRE_BASE: V3 = v3(0, 0.8, 3.0); // основание пламени на очаге
export const ALTAR = { z0: 2.55, z1: 3.45, x0: -0.85, x1: 0.85, h: 0.8 };
export const PARAPET = { z: 6.0, h: 1.9, x0: -9, x1: 9 };
export const PATH_Z = 5.4;
export const BEARER_H = 1.72;
export const POLE_TOP = 2.02; // верх шеста (м)
export const PROP_M = 0.72; // размер статуэтки (м)
/** Высота линии тени ширмы на стене. */
export const LINE_Y = FIRE.y + (PARAPET.h - FIRE.y) * shadowScale(FIRE, PARAPET.z, WALL_Z);

export const CARRY_ARMS = { armNear: [72, 58] as [number, number], armFar: [58, 74] as [number, number] };

export interface Bearer {
  prop: string;
  /** время (с, локальное) прохода X = x0 */
  t0: number;
  x0?: number;
  speed?: number;
  seed?: number;
}

/** Состояние носильщика в момент t: позиция X (м), фаза шага, наклон ноши, отставание ткани. */
export const bearerState = (b: Bearer, t: number) => {
  const v = b.speed ?? 0.55;
  const X = (b.x0 ?? -3.4) + (t - b.t0) * v;
  const stride = 0.72; // м за полшага
  const phase = ((X - (b.x0 ?? -3.4)) / stride) * Math.PI + (b.seed ?? 0);
  const bob = Math.abs(Math.cos(phase)) * 0.025; // м вверх
  const tilt = Math.sin(phase) * 2.2 + noise2D(`tilt${b.seed ?? 0}`, t * 0.5, 0) * 2;
  return { X, phase, bob, tilt, cloth: -0.6 - Math.cos(phase) * 0.3 };
};

const unitsPerM = 170 / BEARER_H; // единицы фигуры в метре

/** Носильщик со статуэткой в единицах фигуры (BearerG) для состояния st. */
const BearerFig: React.FC<{ b: Bearer; st: ReturnType<typeof bearerState>; color: string }> = ({ b, st, color }) => (
  <BearerG
    pose={walkPose(st.phase, CARRY_ARMS as never)}
    color={color}
    prop={b.prop}
    propSize={PROP_M * unitsPerM}
    poleTop={(POLE_TOP + st.bob) * unitsPerM}
    propTilt={st.tilt}
    cloth={st.cloth}
  />
);
const BEARER_BOX = { l: -160, t: -420, r: 160, b: 30 };

export interface Prisoner {
  x: number;
  z: number;
  slump?: number;
  tilt?: number;
  lean?: number;
  seed?: number;
  reach?: { x: number; y: number } | null;
  stake?: { x: number; y: number };
  flip?: boolean;
}
export const PRISONERS: Prisoner[] = [
  ...[-3.15, -2.25, -1.35, -0.45, 0.45, 1.35, 2.25, 3.15].map((x, i) => ({ x: x + ((i * 37) % 5) * 0.03, z: 9.4, slump: 0.2 + ((i * 3) % 4) * 0.15, tilt: ((i * 5) % 7) - 3, seed: i, stake: { x: 26 + (i % 3) * 6, y: 16 } })),
  ...[-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6].map((x, i) => ({ x: x + ((i * 29) % 5) * 0.03, z: 10.3, slump: 0.1 + ((i * 7) % 4) * 0.15, tilt: ((i * 3) % 7) - 3, seed: i + 10, stake: { x: 28, y: 16 } })),
];

export interface StageProps {
  cam: Cam;
  /** Размер стены (м) и разрешение (px на метр плоскости). */
  wall?: { x0: number; x1: number; y0: number; y1: number; k: number };
  bearers?: Bearer[];
  /** время для носильщиков (с) */
  bt?: number;
  /** яркость огня на стене 0..1 (плавно!) */
  wallLight?: number;
  showFire?: boolean;
  showParapet?: boolean;
  showBearers?: boolean;
  prisoners?: Prisoner[];
  /** доп. слой поверх (в координатах кадра) */
  children?: React.ReactNode;
  heat?: number;
  /** id для фильтров (уникальный на кадр) */
  id: string;
  /** размытие дальних слоёв (стены) */
  wallBlur?: number;
  prisonerRim?: string;
  extraWall?: React.ReactNode;
  wallLz?: number;
  bandDark?: number;
}

/** Сборка пещеры. Рисует полный непрозрачный кадр. */
export const CaveStage: React.FC<StageProps> = ({
  cam,
  wall = { x0: -9, x1: 9, y0: 0, y1: 9.5, k: 100 },
  bearers = [],
  bt = 0,
  wallLight = 1,
  showFire = true,
  showParapet = true,
  showBearers = true,
  prisoners = PRISONERS,
  children,
  heat = 1,
  id,
  wallBlur = 0,
  prisonerRim = "rgba(255,170,90,0.4)",
  extraWall,
  wallLz = 1.7,
  bandDark = 0.88,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fl = flicker(frame, fps, 11, 0.04);
  const L = (() => {
    const j = fireJitter(frame, fps, 3, 0.07);
    return v3(FIRE.x + j.x, FIRE.y + j.y, FIRE.z);
  })();
  const W = wall;
  const k = W.k;
  const wu = (X: number) => (X - W.x0) * k;
  const wv = (Y: number) => (W.y1 - Y) * k;
  const lineY = L.y + (PARAPET.h - L.y) * shadowScale(L, PARAPET.z, WALL_Z);
  const states = bearers.map((b) => ({ b, st: bearerState(b, bt) }));
  const shK = shadowScale(L, PATH_Z, WALL_Z);
  const lightAmt = wallLight * fl;

  // ── стена с тенями (в координатах плоскости) ──
  const wallLayer = (
    <ZPlane cam={cam} z={WALL_Z} x0={W.x0} x1={W.x1} y0={W.y0} y1={W.y1} k={k} style={{ background: "#070403", filter: wallBlur ? `blur(${wallBlur}px)` : undefined }}>
      <RockSurface
        id={`${id}-wall`}
        w={(W.x1 - W.x0) * k}
        h={(W.y1 - W.y0) * k}
        lx={wu(L.x)}
        ly={wv(lineY + 1.2)}
        lz={wallLz * k}
        falloff={7.5 * k}
        intensity={0.55 + 0.6 * lightAmt}
        freq={100 / k}
        seed={7}
        ambient={0.05 + 0.1 * lightAmt}
      />
      {/* тёплый объёмный отсвет над линией ширмы */}
      <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: Math.max(0, wv(lineY)), overflow: "hidden", mixBlendMode: "screen", opacity: lightAmt }}>
        <div style={{ position: "absolute", left: wu(L.x) - 6.5 * k, top: wv(lineY) - 5 * k, width: 13 * k, height: 10 * k, borderRadius: "50%", background: "radial-gradient(ellipse at 50% 50%, rgba(255,140,60,0.4) 0%, rgba(255,110,40,0.15) 38%, rgba(0,0,0,0) 70%)" }} />
      </div>
      {/* тени носильщиков: только выше линии ширмы */}
      {showBearers && (
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: Math.max(0, wv(lineY)), overflow: "hidden", mixBlendMode: "multiply" }}>
          {states.map(({ b, st }, i) => {
            const foot = shadowOnZ(L, v3(st.X, 0, PATH_Z), WALL_Z);
            const hpx = BEARER_H * shK * k;
            return (
              <Sprite key={i} x={wu(foot.x)} y={wv(foot.y)} h={hpx} box={BEARER_BOX} filter={`blur(${0.055 * k}px)`} opacity={0.88}>
                <BearerFig b={b} st={st} color="#000" />
              </Sprite>
            );
          })}
        </div>
      )}
      {extraWall}
      {/* тень ширмы: мягкий край (полутень от большого огня) */}
      <div style={{ position: "absolute", left: 0, right: 0, top: wv(lineY) - 0.18 * k, height: (lineY - W.y0) * k + 0.18 * k, background: `linear-gradient(180deg, rgba(4,2,1,0) 0%, rgba(6,3,2,${bandDark * 0.91}) ${(0.36 / (lineY - W.y0 + 0.18)) * 100}%, rgba(6,3,2,${bandDark}) 100%)` }} />
    </ZPlane>
  );

  // ── пол ──
  const pr = (cam.pitch * Math.PI) / 180;
  const fz0 = Math.max(cam.z + Math.max(0.6, (0.45 - cam.y * Math.sin(pr)) / Math.cos(pr)), 0.5);
  const floorLayer = (
    <FloorPlane cam={cam} x0={-9} x1={9} z0={fz0} z1={WALL_Z} k={60}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse ${7 * 60}px ${4 * 60}px at ${9 * 60}px ${(WALL_Z - FIRE.z) * 60}px, rgba(150,72,30,${0.9 * heat}) 0%, rgba(70,32,14,0.9) 40%, rgba(16,8,4,1) 100%)`,
        }}
      />
      {/* за ширмой — её тень на полу */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: (WALL_Z - PARAPET.z - 0.1) * 60, background: "linear-gradient(180deg, rgba(10,5,3,0.92) 0%, rgba(10,5,3,0.9) 85%, rgba(10,5,3,0) 100%)" }} />
      <Grit id={`${id}-floor`} w={18 * 60} h={(WALL_Z - fz0) * 60} opacity={0.55} freq={0.035} />
    </FloorPlane>
  );

  // ── узники (дальние первыми) ──
  const pris = [...prisoners]
    .filter((p) => project(cam, v3(p.x, 0.5, p.z)).z > 0.45)
    .sort((a, b) => b.z - a.z)
    .map((p, i) => {
      const base = project(cam, v3(p.x, 0, p.z));
      const top = project(cam, v3(p.x, 0.95, p.z));
      const h = base.y - top.y;
      const mx = project(cam, v3(p.x, 0.75, p.z)).x; // при крутом ракурсе якорим по плечам, не по полу
      if (h <= 4 || mx < -h || mx > 1080 + h) return null;
      const near = base.s;
      const blur = near > 700 ? Math.min(10, (near - 700) / 90) : 0;
      return <PrisonerSprite key={i} x={mx} y={base.y} h={h * 1.04} color="#0a0604" rim={prisonerRim} rimK={1} blur={blur} slump={p.slump} tilt={p.tilt} lean={p.lean} seed={p.seed} reach={p.reach} stake={p.stake} flip={p.flip} />;
    });

  // ── ширма с тенями носильщиков ──
  const pk = 100;
  const pu = (X: number) => (X - PARAPET.x0) * pk;
  const pv = (Y: number) => (PARAPET.h - Y) * pk;
  const pK = shadowScale(L, PATH_Z, PARAPET.z);
  const parapetLayer = showParapet && PARAPET.z - cam.z > 0.4 && (
    <ZPlane cam={cam} z={PARAPET.z} x0={PARAPET.x0} x1={PARAPET.x1} y0={0} y1={PARAPET.h} k={pk} style={{ background: "#1a0e07" }}>
      <RockSurface id={`${id}-par`} w={(PARAPET.x1 - PARAPET.x0) * pk} h={PARAPET.h * pk} lx={pu(L.x)} ly={pv(L.y)} lz={1.6 * pk} falloff={5.5 * pk} intensity={0.75 + 0.35 * heat * fl} base="#5a3a24" freq={1.0} seed={21} ambient={0.12} />
      {/* кладка: горизонтальные швы */}
      <svg width={(PARAPET.x1 - PARAPET.x0) * pk} height={PARAPET.h * pk} style={{ position: "absolute", left: 0, top: 0 }}>
        {[0, 0.42, 0.88, 1.36, 1.9].slice(0, -1).map((y0, r, arr) => {
          const y1 = [0.42, 0.88, 1.36, 1.9][r];
          const out: React.ReactNode[] = [<rect key={`h${r}`} x={0} y={pv(y1) - 1.5} width={(PARAPET.x1 - PARAPET.x0) * pk} height={3} fill="rgba(0,0,0,0.32)" />];
          for (let X = PARAPET.x0 + (r % 2) * 0.33; X < PARAPET.x1; X += 0.62 + ((r * 7 + Math.round(X * 10)) % 5) * 0.04) {
            out.push(<rect key={`v${r}-${X.toFixed(2)}`} x={pu(X)} y={pv(y1)} width={2.5} height={(y1 - y0) * pk} fill="rgba(0,0,0,0.28)" />);
          }
          void arr;
          return <g key={r}>{out}</g>;
        })}
      </svg>
      {/* верхняя кромка ловит свет */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 6, background: "linear-gradient(90deg, rgba(255,150,70,0) 0%, rgba(255,170,90,0.75) 50%, rgba(255,150,70,0) 100%)" }} />
      {showBearers && (
        <div style={{ position: "absolute", inset: 0, mixBlendMode: "multiply" }}>
          {states.map(({ b, st }, i) => {
            const foot = shadowOnZ(L, v3(st.X, 0, PATH_Z), PARAPET.z);
            return (
              <Sprite key={i} x={pu(foot.x)} y={pv(foot.y)} h={BEARER_H * pK * pk} box={BEARER_BOX} filter="blur(5px)" opacity={0.78}>
                <BearerFig b={b} st={st} color="#000" />
              </Sprite>
            );
          })}
        </div>
      )}
    </ZPlane>
  );

  // ── носильщики ──
  const bearerLayer =
    showBearers &&
    states.map(({ b, st }, i) => {
      const foot = project(cam, v3(st.X, 0, PATH_Z));
      if (foot.z < 0.4) return null;
      const h = BEARER_H * foot.s;
      // подсветка спины огнём: чем ближе к огню по X, тем теплее
      const warm = Math.max(0, 1 - Math.abs(st.X - L.x) / 3);
      return (
        <React.Fragment key={i}>
          <div style={{ position: "absolute", left: foot.x - 0.45 * foot.s, top: foot.y - 0.06 * foot.s, width: 0.9 * foot.s, height: 0.14 * foot.s, borderRadius: "50%", background: "rgba(0,0,0,0.7)", filter: "blur(6px)" }} />
          <Sprite x={foot.x} y={foot.y} h={h} box={BEARER_BOX} filter={`drop-shadow(0 ${-0.012 * foot.s}px ${0.004 * foot.s}px rgba(255,160,80,${0.45 + 0.4 * warm}))`}>
            <BearerFig b={b} st={st} color={`rgb(${16 + 14 * warm},${9 + 6 * warm},${5 + 2 * warm})`} />
          </Sprite>
        </React.Fragment>
      );
    });

  // ── костёр ──
  const fb = project(cam, FIRE_BASE);
  const fireLayer = showFire && fb.z > 0.5 && (
    <>
      {ALTAR.z0 - cam.z > 0.5 && (
        <>
          <FloorPlane cam={cam} y={ALTAR.h} x0={ALTAR.x0} x1={ALTAR.x1} z0={ALTAR.z0} z1={ALTAR.z1} k={100}>
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 50%, #ff9a40 0%, #8a3410 45%, #2a1208 80%)" }} />
          </FloorPlane>
          <ZPlane cam={cam} z={ALTAR.z0} x0={ALTAR.x0} x1={ALTAR.x1} y0={0} y1={ALTAR.h} k={100} style={{ background: "linear-gradient(180deg, #3a1e10 0%, #1a0d06 30%, #0c0604 100%)" }}>
            <Grit id={`${id}-alt`} w={(ALTAR.x1 - ALTAR.x0) * 100} h={ALTAR.h * 100} opacity={0.7} freq={0.06} seed={4} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: "rgba(255,150,70,0.5)" }} />
            {[0.28, 0.55].map((y, i) => (
              <div key={i} style={{ position: "absolute", left: 0, right: 0, top: (ALTAR.h - y) * 100, height: 2, background: "rgba(0,0,0,0.5)" }} />
            ))}
          </ZPlane>
        </>
      )}
      <Smoke x={fb.x} y={fb.y} s={fb.s} opacity={0.1} />
      <Bonfire x={fb.x} y={fb.y} s={fb.s} heat={heat} stones={false} />
    </>
  );

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#050302" }}>
      {wallLayer}
      {floorLayer}
      {pris}
      {parapetLayer}
      {bearerLayer}
      {fireLayer}
      {children}
    </div>
  );
};
