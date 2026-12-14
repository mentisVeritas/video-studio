// Кадр 3 «sms» (12–20 c, локально 0–8):
// 0–4.3 телефон Дилором крупно (тёплая кухня): вместо кода — SMS от MyBank (0.5), наезд на текст;
// 4.3–5.9 Дилором читает, замирает и хмурится; 5.9–8.0 iPhone 14 мошенника: «Ждём подтверждения владельца».
import React from "react";
import { AbsoluteFill } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { Grade, LightLeak, Vignette } from "../../../shoshilma/components/Cinema";
import { Kitchen } from "../../../shoshilma/components/shots/call";
import { DiloromFigure } from "../../../shoshilma-pitch/components/cine/Dilorom";
import { ColdPhone, dataOf, kf, useLocalTime, useShotData, WarmPhone } from "../kit";
import { LoginScreen, SmsThread } from "../screens";

type D = { sender: string; sms: string; today: string; waiting: string; loginTitle: string; noCode: string };
type R = { loginTitle: string; phoneLabel: string; phone: string; getCode: string };
export const SMS = { msg: 0.5, cut1: 4.3, cut2: 5.9, wait: 6.15 };


export const DiloromReads: React.FC<{ t: number; a: number; b: number; worry: [number, number]; smile?: [number, number]; exhale?: [number, number] }> = ({ t, a, b, worry, smile = [0, 0], exhale = [0, 0] }) => {
  const f = (t - a) / (b - a);
  const push = 1.03 + 0.04 * f;
  return (
    <AbsoluteFill style={{ background: "#2A1A0F", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + (push - 1) * 0.5})` }}>
        <Kitchen blur={13} camX={-20} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "45% 38%" }}>
        <div style={{ position: "absolute", left: 360, top: 40 }}>
          <DiloromFigure
            height={1180}
            phone
            raise={0.12}
            lookDown={kf(t, [a, a + 0.4], [0.35, 0.6])}
            screenGlow={0.45}
            worry={kf(t, [a, b], worry)}
            smile={kf(t, [a, b], smile)}
            exhale={kf(t, [a, b], exhale)}
            breath={3.6}
            seed={3}
          />
        </div>
      </AbsoluteFill>
      <LightLeak x={0.25} y={0.25} size={1.2} opacity={0.14} color="#FFD9A8" />
      <Grade world="warm" />
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const t = useLocalTime();
  const d = dataOf<D>(scene);
  const r = useShotData<R>("ring");
  const E = SMS;
  if (t < E.cut1) {
    return (
      <WarmPhone
        t={t}
        mood={0.55}
        cam={[
          { t: 0, fx: 198, fy: 300, k: 1.35, r: -3 },
          { t: 0.6, fx: 198, fy: 300, k: 1.4, r: -3 },
          { t: 1.5, fx: 175, fy: 315, k: 2.3, r: -2.2 },
          { t: 4.3, fx: 178, fy: 322, k: 2.45, r: -1.8 },
        ]}
      >
        <SmsThread t={t} sender={d.sender} today={d.today} msgs={[{ text: d.sms, at: E.msg, time: "14:33" }]} />
      </WarmPhone>
    );
  }
  if (t < E.cut2) return <DiloromReads t={t} a={E.cut1} b={E.cut2} worry={[0.35, 0.95]} />;
  return <WaitingPhone t={t} r={r} d={d} />;
};

const WaitingPhone: React.FC<{ t: number; r: R; d: D }> = ({ t, r, d }) => (
  <ColdPhone
    t={t}
    px={1000}
    cam={[
      { t: SMS.cut2, fx: 198, fy: 430, k: 1.3, r: 2.5 },
      { t: 8, fx: 198, fy: 420, k: 1.42, r: 2 },
    ]}
  >
    <LoginScreen t={t} title={d.loginTitle} label={r.phoneLabel ?? ""} phone={r.phone ?? ""} btn={r.getCode ?? ""} typeFrom={-2} typeTo={-1} tapAt={-5} waiting={{ text: d.waiting, sub: d.noCode, at: SMS.wait }} />
  </ColdPhone>
);
export default Shot;
