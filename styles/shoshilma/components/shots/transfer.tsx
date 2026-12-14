// Кадр «transfer» (15–21 c): крупный план — Дилором переписывает номер карты с листка в приложение,
// вводит сумму, жмёт «Перевести», приходит SMS-код, вводит его — «Перевод выполнен». Вставка: мошенник улыбается.
import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { OnScreenText, Vignette } from "../Cinema";
import { handheld, HeldPhone, Kitchen, kf, PaperNote, seg, useTime } from "../phone-shots/common";
import { TransferData, TransferScreen, transferCam, transferThumb } from "../phone-shots/transferUI";
import { ScammerSmile } from "./scammer";

/** Телефон в «мире» кадра (центр, высота). */
export const PHONE_A = { x: 1180, y: 560, h: 1000 };

/** Сцена с телефоном в руке над столом (общая для transfer и rewind). tv — время экрана перевода. */
export const TransferStage: React.FC<{
  t: number;
  tv: number;
  data: TransferData;
  mood?: number;
  /** Подмена экрана (rewind: чат Shoshilma). */
  screen?: React.ReactNode;
  thumb?: ReturnType<typeof transferThumb>;
  cam?: ReturnType<typeof transferCam>;
  bgBlur?: number;
}> = ({ t, tv, data, mood = 0, screen, thumb, cam, bgBlur }) => {
  const c = cam ?? transferCam(tv);
  const hh = handheld("tr", t, 1);
  const qx = c.qx + hh.x;
  const qy = c.qy + hh.y;
  const tx = qx - c.s * PHONE_A.x;
  const ty = qy - c.s * PHONE_A.y;
  // фокус-перевод: сначала резкий листок, затем телефон
  const noteBlur = kf(t, [15.0, 15.55], [0, 5.5]);
  const phoneFocus = kf(t, [15.0, 15.55], [2.4, 0]);
  const noteDX = kf(tv, [16.85, 17.4], [0, -820], (x) => x * x);
  const noteDY = kf(tv, [16.85, 17.4], [0, 160], (x) => x * x);
  return (
    <AbsoluteFill>
      <Kitchen blur={bgBlur ?? kf(t, [15, 21], [13, 18])} dx={(qx - 1200) * 0.3} dy={(qy - 560) * 0.25} scale={1 + (c.s - 1) * 0.35} mood={mood} />
      <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${c.s})`, transformOrigin: "0 0" }}>
        {noteDX > -800 ? <PaperNote card={data.card} x={150 + noteDX} y={610 + noteDY} rot={-9} blur={noteBlur} /> : null}
        <HeldPhone cx={PHONE_A.x} cy={PHONE_A.y} height={PHONE_A.h} rot={c.r + hh.r} thumb={thumb ?? transferThumb(tv, data)} focus={phoneFocus}>
          {screen ?? <TransferScreen tv={tv} data={data} />}
        </HeldPhone>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Затемнение слева под подписью (статичное, мягкое). */
export const CaptionShade: React.FC<{ p: number }> = ({ p }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: p, background: "linear-gradient(90deg, rgba(12,7,4,0.62) 0%, rgba(12,7,4,0.4) 30%, rgba(12,7,4,0) 50%)" }} />
);

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const { fps } = useVideoConfig();
  const t = useTime(start);
  const d = (scene.data ?? {}) as Record<string, string>;
  const data: TransferData = { card: d.card, amount: d.amount, code: d.code, done: d.done };
  const s0 = start / fps;
  const capP = seg(t, 18.6, 19.0);
  const insFrom = Math.round((19.8 - s0) * fps);
  const insDur = Math.round((20.6 - s0) * fps) - insFrom;
  return (
    <AbsoluteFill style={{ background: "#1A1009" }}>
      <TransferStage t={t} tv={t} data={data} mood={0.15} />
      <Vignette strength={0.62} />
      <CaptionShade p={seg(t, 18.4, 19.0)} />
      <Sequence from={insFrom} durationInFrames={insDur} layout="none">
        <AbsoluteFill>
          <ScammerSmile durationInFrames={insDur} />
        </AbsoluteFill>
      </Sequence>
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <OnScreenText text={d.caption} p={capP} size={56} style={{ position: "absolute", left: 110, bottom: 150, maxWidth: 680 }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
export default Shot;
