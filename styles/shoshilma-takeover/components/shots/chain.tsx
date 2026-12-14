// Кадр 4 «chain» (20–31 c, локально 0–11):
// 0–2.2 iPhone 14 мошенника: перевод 15 000 000 незнакомцу, 0.8 «Перевести» → 1.15 жёлтая плашка карантина 1 час;
// 2.2–3.6 экран «Устройства», 2.9 «Отключить iPhone 16 Pro»;
// 3.6–7.6 split screen: слева его телефон, справа сервер банка — шаги цепочки 3.8/4.15/4.5/4.85, метка 5.3,
//          сессии гаснут с 5.9, 6.6 экран мошенника чернеет «Сессия завершена банком»;
// 7.6–8.8 мошенник у монитора: досада, снимает гарнитуру; 8.8–10.2 телефон Дилором: SMS «Деньги на месте»;
// 10.2–11 Дилором выдыхает с облегчением.
import React from "react";
import { AbsoluteFill } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { EASE } from "../../../../src/components/Motion";
import { Grade, Vignette } from "../../../shoshilma/components/Cinema";
import { ScammerRoom } from "../../../shoshilma/components/shots/scammer";
import { thumbAt } from "../../../shoshilma-pitch/components/phone/HeldPhone";
import { ColdPhone, dataOf, kf, seg, useLocalTime, useShotData, WarmPhone } from "../kit";
import { DevicesScreen, EndedOverlay, SmsThread, TransferScreen } from "../screens";
import { ServerPanel } from "../server";
import { DiloromReads } from "./sms";

type D = {
  transfer: string;
  amount: string;
  cur: string;
  to: string;
  banner: string;
  disable: string;
  devices: string;
  server: string;
  steps: string[];
  label: string;
  sessionsTitle: string;
  sessions: string[];
  cut: string;
  ended: string;
  smsOk: string;
  sender: string;
};
export const CHAIN = { tap: 0.8, banner: 1.15, dev: 2.2, off: 2.9, split: 3.6, steps: [3.8, 4.15, 4.5, 4.85], label: 5.3, cutAt: 5.9, ended: 6.6, room: 7.6, sms: 8.8, smsAt: 8.95, relief: 10.2 };

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const t = useLocalTime();
  const d = dataOf<D>(scene);
  const prev = useShotData<{ sms: string; sender: string; today: string }>("sms");
  const ring = useShotData<{ script: string[] }>("ring");
  const breach = useShotData<{ send: string }>("breach");
  const E = CHAIN;

  // экран телефона мошенника (общий для 0–7.6)
  const phoneScreen =
    t < E.dev ? (
      <TransferScreen t={t} title={d.transfer} amount={d.amount} cur={d.cur} to={d.to} send={breach.send ?? ""} tapAt={E.tap} banner={{ text: d.banner, at: E.banner }} />
    ) : (
      <DevicesScreen t={t} title={d.devices} rows={d.sessions} disable={d.disable} tapAt={E.off} at={E.dev} />
    );
  const endedP = seg(t, E.ended, 0.5, EASE.inOut);

  if (t < E.split) {
    const thumb = thumbAt(t, [
      { t: 0, x: 430, y: 820 },
      { t: 0.65, x: 215, y: 772 },
      { t: E.tap, x: 212, y: 770, tap: true },
      { t: 1.2, x: 430, y: 820 },
      { t: 2.6, x: 420, y: 700 },
      { t: 2.82, x: 210, y: 552 },
      { t: E.off, x: 206, y: 549, tap: true },
      { t: 3.6, x: 430, y: 760 },
    ]);
    return (
      <ColdPhone
        t={t}
        thumb={thumb}
        px={1000}
        cam={[
          { t: 0, fx: 198, fy: 420, k: 1.3, r: 2.5 },
          { t: 1.0, fx: 198, fy: 440, k: 1.38, r: 2.2 },
          { t: 1.8, fx: 198, fy: 520, k: 1.75, r: 1.6 },
          { t: 2.3, fx: 198, fy: 420, k: 1.45, r: 2 },
          { t: 3.6, fx: 198, fy: 400, k: 1.55, r: 1.8 },
        ]}
      >
        {phoneScreen}
      </ColdPhone>
    );
  }

  if (t < E.room) {
    // split screen
    const inP = seg(t, E.split, 0.45);
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 960, height: 1080, overflow: "hidden" }}>
          <ColdPhone
            t={t}
            px={480}
            red={seg(t, E.ended - 0.2, 0.6) * 0.8}
            cam={[
              { t: E.split, fx: 198, fy: 430, k: 1.12, r: 2 },
              { t: E.room, fx: 198, fy: 428, k: 1.2, r: 1.5 },
            ]}
          >
            {phoneScreen}
            <EndedOverlay text={d.ended} p={endedP} />
          </ColdPhone>
        </div>
        <div style={{ position: "absolute", left: 960, top: 0, width: 960, height: 1080, overflow: "hidden", transform: `translateX(${(1 - inP) * 120}px)`, opacity: inP }}>
          <ServerPanel t={t} title={d.server} steps={d.steps} stepAt={E.steps} label={d.label} labelAt={E.label} sessionsTitle={d.sessionsTitle} sessions={d.sessions} cut={d.cut} cutAt={E.cutAt} />
        </div>
        <div style={{ position: "absolute", left: 958, top: 0, width: 4, height: 1080, background: "#000" }} />
      </AbsoluteFill>
    );
  }

  if (t < E.sms) {
    const a = E.room;
    const frustration = kf(t, [a + 0.1, a + 0.5], [0, 1], EASE.out);
    return (
      <AbsoluteFill style={{ background: "#020607" }}>
        <ScammerRoom
          script={ring.script ?? []}
          active={1}
          t={t + 40}
          push={1 + 0.04 * ((t - a) / (E.sms - a))}
          declined={{ text: d.ended, p: kf(t, [a, a + 0.3], [0.6, 1], EASE.out) }}
          pose={{ frustration, hand: kf(t, [a + 0.3, a + 0.6], [0, 1], EASE.out), headset: kf(t, [a + 0.6, E.sms], [1, 0], EASE.in), redGlow: 0.4, lookDown: 0.05, smile: 0, seed: 5 }}
        />
        <Grade world="cold" strength={0.7} />
        <Vignette strength={0.65} />
      </AbsoluteFill>
    );
  }

  if (t < E.relief) {
    return (
      <WarmPhone
        t={t}
        mood={kf(t, [E.sms, E.relief], [0.6, 1])}
        cam={[
          { t: E.sms, fx: 180, fy: 470, k: 2.0, r: -2.4 },
          { t: E.relief, fx: 180, fy: 500, k: 2.2, r: -2 },
        ]}
      >
        <SmsThread
          t={t}
          sender={prev.sender ?? "MyBank"}
          today={prev.today ?? ""}
          msgs={[
            { text: prev.sms ?? "", at: -5, time: "14:33" },
            { text: d.smsOk, at: E.smsAt, time: "14:34" },
          ]}
        />
      </WarmPhone>
    );
  }
  return <DiloromReads t={t} a={E.relief} b={11} worry={[0.4, 0]} smile={[0.1, 0.6]} exhale={[0.2, 1]} />;
};
export default Shot;
