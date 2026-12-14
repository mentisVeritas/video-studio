// Кадр «call» (9.0–14.0 c, кадры 216–335). Абсолютные секунды:
// 9.0–10.35 — вставка: телефон на кухонном столе. 9.3 — экран просыпается, входящий «Служба безопасности банка»
//             (data.callerId), вибрация пачками. 10.05 — палец-нажатие «Ответить» (кнопка сжимается), 10.15–10.35 телефон
//             поднимают со стола.
// 10.35 — склейка на Дилором у окна: подносит телефон к уху (у уха в 10.9), тревога растёт, «Алло?» 10.95–11.35.
// 11.8 (9 + data.cutAt) — склейка: мошенник в холодной тёмной комнате читает скрипт (data.script) с монитора,
//             спокоен и уверен, говорит в гарнитуру; строка скрипта 2 → 3 в 12.75.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Grade, Vignette } from "../../../shoshilma/components/Cinema";
import { Phone } from "../../../shoshilma/components/Phone";
import { Kitchen } from "../../../shoshilma/components/shots/call";
import { ScammerRoom } from "../../../shoshilma/components/shots/scammer";
import { DiloromFigure } from "../cine/Dilorom";
import { IncomingCall, TableTop } from "../cine/CallScreen";
import { atFrame, cl } from "../cine/common";

const PAXTA = "#1F4FA8";

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = atFrame(start, fps);
  const tAbs = (start + frame) / fps;
  const t0 = start / fps;
  const caller = String(scene.data?.callerId ?? "");
  const script = (scene.data?.script as string[] | undefined) ?? [];
  const cutAt = Number(scene.data?.cutAt ?? 2.8);

  const WAKE = at(9.3);
  const PRESS = at(10.05);
  const LIFT = at(10.15);
  const CUT1 = Math.round(at(10.35));
  const EAR = at(10.9);
  const CUT2 = Math.round(at(t0 + cutAt));

  if (frame < CUT1) {
    // ── вставка: телефон на столе ──
    const wake = interpolate(frame, [WAKE, WAKE + 5], [0, 1], { ...cl, easing: EASE.out });
    const tr = Math.max(0, tAbs - 9.3);
    // вибрация пачками: 0.6 c звонит, 0.4 c пауза (смещение ≤ 3 px, яркость не меняется); после ответа — тишина
    const buzzOn = frame >= WAKE && frame < PRESS && tr % 1.0 < 0.6;
    const jx = buzzOn ? Math.sin(frame * 2.7) * 3 : 0;
    const jr = buzzOn ? Math.sin(frame * 3.3) * 0.5 : 0;
    const press = interpolate(frame, [PRESS, PRESS + 3, PRESS + 7], [0, 1, 0], cl);
    const answered = frame >= PRESS + 3;
    const lift = interpolate(frame, [LIFT, CUT1], [0, 1], { ...cl, easing: EASE.in });
    const push = interpolate(frame, [0, CUT1], [1.0, 1.045], cl);
    return (
      <AbsoluteFill style={{ background: "#1A0F08", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${push}) rotate(${interpolate(frame, [0, CUT1], [-0.8, 0.4])}deg)` }}>
          <TableTop t={tAbs} />
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            {/* тень телефона на столе (остаётся, пока телефон поднимают) */}
            <div style={{ position: "absolute", left: 960 - 260, top: 80, width: 520, height: 960, borderRadius: 80, background: "rgba(20,8,2,0.5)", filter: `blur(${30 + lift * 30}px)`, transform: `translate(${-120 + 30}px, 30px) rotate(-5deg)`, opacity: 1 - lift * 0.6 }} />
            <div style={{ transform: `translate(${-120 + jx + lift * 60}px, ${10 - lift * 140}px) rotate(${-5 + jr + lift * 6}deg) scale(${1 + lift * 0.12})`, filter: lift > 0.02 ? `blur(${lift * 6}px)` : undefined }}>
              <Phone height={1010} glare={0.12}>
                <IncomingCall caller={caller} wake={wake} t={tr} press={press} answered={answered} />
              </Phone>
            </div>
          </AbsoluteFill>
          {/* свет экрана на скатерти */}
          <div style={{ position: "absolute", left: 300, top: 60, width: 880, height: 1000, borderRadius: "50%", background: "radial-gradient(circle, rgba(120,160,220,0.14), rgba(120,160,220,0) 65%)", opacity: wake * (1 - lift), mixBlendMode: "screen" }} />
        </AbsoluteFill>
        <Grade world="warm" strength={0.7} />
        <Vignette strength={0.5} />
      </AbsoluteFill>
    );
  }

  if (frame < CUT2) {
    // ── Дилором у окна: подносит телефон к уху, тревожно отвечает ──
    const f = frame - CUT1;
    const raise = interpolate(frame, [CUT1, EAR], [0.12, 1], { ...cl, easing: EASE.inOut });
    const worry = interpolate(frame, [CUT1, at(11.0), at(11.8)], [0.45, 0.75, 0.95], cl);
    const lookDown = interpolate(frame, [CUT1, EAR + 3], [0.5, 0], { ...cl, easing: EASE.out });
    const talk = interpolate(frame, [at(10.95), at(11.0), at(11.3), at(11.38)], [0, 0.75, 0.75, 0], cl);
    const glow = interpolate(frame, [CUT1, EAR], [0.4, 0], cl);
    const push = interpolate(f, [0, CUT2 - CUT1], [1.0, 1.035], cl);
    const camX = interpolate(f, [0, CUT2 - CUT1], [0, -12], cl);
    return (
      <AbsoluteFill style={{ background: "#2A1A0F", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${1 + (push - 1) * 0.5})` }}>
          <Kitchen blur={11} camX={camX * 0.5} />
        </AbsoluteFill>
        <AbsoluteFill style={{ transform: `scale(${push}) translateX(${camX}px)`, transformOrigin: "40% 40%" }}>
          <div style={{ position: "absolute", left: 300, top: 60 }}>
            <DiloromFigure height={1140} worry={worry} phone raise={raise} lookDown={lookDown} talk={talk} screenGlow={glow} breath={3.2} seed={3} />
          </div>
        </AbsoluteFill>
        {/* передний план: край пиалы вне фокуса */}
        <div style={{ position: "absolute", left: 1380 - camX * 2, top: 820, width: 420, height: 320, borderRadius: "50% 50% 40% 40%", background: `radial-gradient(circle at 40% 30%, #FFFFFF 0 8%, #EDE6DA 9% 45%, ${PAXTA} 46% 50%, #D8CFC0 51% 80%, #8A7E6E 100%)`, filter: "blur(16px)", opacity: 0.9 }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(20,10,4,0.5) 100%)" }} />
        <Grade world="warm" />
        <Vignette strength={0.55} />
      </AbsoluteFill>
    );
  }

  // ── мошенник: читает скрипт с монитора, говорит в гарнитуру ──
  const f = frame - CUT2;
  const active = Math.min(script.length - 1, tAbs < 12.75 ? 1 : 2);
  const push = interpolate(f, [0, 60], [1.0, 1.04], cl);
  const smile = interpolate(tAbs, [12.9, 13.6], [0.18, 0.32], { ...cl, easing: EASE.inOut });
  const lookDown = 0.22 + 0.1 * Math.sin(tAbs * 1.1);
  return (
    <AbsoluteFill style={{ background: "#020607" }}>
      <ScammerRoom script={script} active={active} t={tAbs - 10.9} push={push} pose={{ talk: 1, smile, lookDown, seed: 5 }} />
      <Grade world="cold" strength={0.7} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 75%, rgba(0,0,0,0.45) 100%)" }} />
      <Vignette strength={0.62} />
    </AbsoluteFill>
  );
};
export default Shot;
