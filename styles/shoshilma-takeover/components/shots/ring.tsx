// Кадр 2 «ring» (5–12 c, локально 0–7):
// 0–2.1 телефон Дилором на кухонном столе звонит («Служба безопасности»), 1.75 — «Ответить», 1.85–2.1 поднимают;
// 2.1–3.7 Дилором у окна подносит телефон к уху, тревога; 3.7–5.0 мошенник в холодной комнате читает скрипт;
// 5.0–7.0 его iPhone 14 крупно: экран входа MyBank, печатает её номер 5.15–6.3, «Получить код» 6.6.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Grade, Vignette } from "../../../shoshilma/components/Cinema";
import { Phone } from "../../../shoshilma/components/Phone";
import { Kitchen } from "../../../shoshilma/components/shots/call";
import { ScammerRoom } from "../../../shoshilma/components/shots/scammer";
import { thumbAt } from "../../../shoshilma-pitch/components/phone/HeldPhone";
import { DiloromFigure } from "../../../shoshilma-pitch/components/cine/Dilorom";
import { TableTop } from "../../../shoshilma-pitch/components/cine/CallScreen";
import { cl, ColdPhone, dataOf, kf, useLocalTime } from "../kit";
import { IncomingCall, keyTimes, keyXY, LoginScreen } from "../screens";

type D = { callerId: string; incoming: string; answer: string; decline: string; script: string[]; loginTitle: string; phoneLabel: string; phone: string; getCode: string };
export const RING = { wake: 0.25, press: 1.75, lift: 1.85, cut1: 2.1, ear: 2.65, cut2: 3.7, cut3: 5.0, type0: 5.15, type1: 6.3, tap: 6.6 };

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const t = useLocalTime();
  const d = dataOf<D>(scene);
  const E = RING;

  if (t < E.cut1) {
    const wake = kf(t, [E.wake, E.wake + 0.25], [0, 1], EASE.out);
    const tr = Math.max(0, t - E.wake);
    const buzz = t >= E.wake && t < E.press && tr % 1.0 < 0.6;
    const jx = buzz ? Math.sin(t * 24 * 2.7) * 3 : 0;
    const jr = buzz ? Math.sin(t * 24 * 3.3) * 0.5 : 0;
    const press = interpolate(t, [E.press, E.press + 0.12, E.press + 0.3], [0, 1, 0], cl);
    const answered = t >= E.press + 0.12;
    const lift = kf(t, [E.lift, E.cut1], [0, 1], EASE.in);
    const push = kf(t, [0, E.cut1], [1.0, 1.045], (x) => x);
    return (
      <AbsoluteFill style={{ background: "#1A0F08", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${push}) rotate(${interpolate(t, [0, E.cut1], [-0.8, 0.4])}deg)` }}>
          <TableTop t={t} />
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <div style={{ position: "absolute", left: 700, top: 80, width: 520, height: 960, borderRadius: 80, background: "rgba(20,8,2,0.5)", filter: `blur(${30 + lift * 30}px)`, transform: "translate(-90px, 30px) rotate(-5deg)", opacity: 1 - lift * 0.6 }} />
            <div style={{ transform: `translate(${-90 + jx + lift * 60}px, ${10 - lift * 140}px) rotate(${-5 + jr + lift * 6}deg) scale(${1 + lift * 0.12})`, filter: lift > 0.02 ? `blur(${lift * 6}px)` : undefined }}>
              <Phone height={1010} glare={0.12}>
                <div style={{ position: "absolute", left: 0, top: 0, transform: `scale(${390 / 396})`, transformOrigin: "0 0" }}>
                  <IncomingCall caller={d.callerId} incoming={d.incoming} answer={d.answer} decline={d.decline} wake={wake} t={tr} press={press} answered={answered} />
                </div>
              </Phone>
            </div>
          </AbsoluteFill>
          <div style={{ position: "absolute", left: 330, top: 60, width: 880, height: 1000, borderRadius: "50%", background: "radial-gradient(circle, rgba(120,160,220,0.14), rgba(120,160,220,0) 65%)", opacity: wake * (1 - lift), mixBlendMode: "screen" }} />
        </AbsoluteFill>
        <Grade world="warm" strength={0.7} />
        <Vignette strength={0.5} />
      </AbsoluteFill>
    );
  }

  if (t < E.cut2) {
    const f = (t - E.cut1) / (E.cut2 - E.cut1);
    const raise = kf(t, [E.cut1, E.ear], [0.12, 1]);
    const worry = kf(t, [E.cut1, E.ear, E.cut2], [0.45, 0.75, 0.95], (x) => x);
    const lookDown = kf(t, [E.cut1, E.ear + 0.1], [0.5, 0], EASE.out);
    const talk = interpolate(t, [E.ear + 0.05, E.ear + 0.1, E.ear + 0.4, E.ear + 0.48], [0, 0.75, 0.75, 0], cl);
    const push = 1 + 0.035 * f;
    const camX = -12 * f;
    return (
      <AbsoluteFill style={{ background: "#2A1A0F", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${1 + (push - 1) * 0.5})` }}>
          <Kitchen blur={11} camX={camX * 0.5} />
        </AbsoluteFill>
        <AbsoluteFill style={{ transform: `scale(${push}) translateX(${camX}px)`, transformOrigin: "40% 40%" }}>
          <div style={{ position: "absolute", left: 300, top: 60 }}>
            <DiloromFigure height={1140} worry={worry} phone raise={raise} lookDown={lookDown} talk={talk} screenGlow={kf(t, [E.cut1, E.ear], [0.4, 0])} breath={3.2} seed={3} />
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(20,10,4,0.5) 100%)" }} />
        <Grade world="warm" />
        <Vignette strength={0.55} />
      </AbsoluteFill>
    );
  }

  if (t < E.cut3) {
    const f = (t - E.cut2) / (E.cut3 - E.cut2);
    const active = t < E.cut2 + 0.6 ? 0 : 1;
    return (
      <AbsoluteFill style={{ background: "#020607" }}>
        <ScammerRoom script={d.script} active={active} t={t + 40} push={1 + 0.04 * f} pose={{ talk: 1, smile: kf(t, [E.cut2 + 0.6, E.cut3], [0.15, 0.3]), lookDown: 0.25 + 0.08 * Math.sin(t * 1.1), seed: 5 }} />
        <Grade world="cold" strength={0.7} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 75%, rgba(0,0,0,0.45) 100%)" }} />
        <Vignette strength={0.62} />
      </AbsoluteFill>
    );
  }

  const thumb = thumbAt(t, [
    { t: E.cut3, x: 420, y: 700 },
    ...keyTimes(d.phone.slice(5), E.type0, E.type1)
            .map((k) => ({ t: k.at, ...keyXY(k.c), tap: true })),
    { t: E.tap - 0.15, x: 210, y: 512 },
    { t: E.tap, x: 205, y: 509, tap: true },
    { t: 7, x: 330, y: 820 },
  ]);
  return (
    <ColdPhone
      t={t}
      thumb={thumb}
      px={1000}
      cam={[
        { t: E.cut3, fx: 198, fy: 420, k: 1.25, r: 3 },
        { t: 7, fx: 198, fy: 440, k: 1.35, r: 2 },
      ]}
    >
      <LoginScreen t={t} title={d.loginTitle} label={d.phoneLabel} phone={d.phone} btn={d.getCode} typeFrom={E.type0} typeTo={E.type1} tapAt={E.tap} />
    </ColdPhone>
  );
};
export default Shot;
