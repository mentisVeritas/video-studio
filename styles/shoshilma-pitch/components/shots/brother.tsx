// Кадр «brother» (4.0–9.0 c): крупно — телефон в руке, реальный экран MyBank «Перевод на карту» BOBUR K.
// 5.2 — карточка Shoshilma (родственник — без вопросов); 6.0 — нажатие «Перевести»; 6.25 — экран SMS-кода,
// 6.6 — код заполняется по цифре; 7.55 — «Подтвердить перевод»; 7.78 — зелёная галочка «Перевод выполнен».
import React from "react";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { useTime } from "../../../shoshilma/components/phone-shots/common";
import { thumbAt } from "../phone/HeldPhone";
import { PhoneStage } from "../phone/stage";
import { BigCircle, Btn, C, fmt, Header, IcCheckBig, OtpCard, pressScale, Receipt, recipientOf, ResultCard, rise, Screen, SendBar, TabBar, TransferForm, Watch } from "../phone/ui";

export const BROTHER = { watch: 5.2, tap: 6.0, otp: 6.25, sms: 6.45, code: 6.6, confirm: 7.55, done: 7.78 };

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const t = useTime(start);
  const d = (scene.data ?? {}) as Record<string, string>;
  const rc = recipientOf(d.recipient ?? "BOBUR K.", d.card ?? "Humo •• 0912");
  const amount = d.amount ?? "5 000 000";
  const code = d.code ?? "4821";
  const E = BROTHER;
  const codeStep = 0.17;
  const codeEnd = E.code + codeStep * (code.length - 1);
  const sub = `${fmt(amount)} сум → •• ${rc.last4}`;

  let screen: React.ReactNode;
  if (t < E.otp) {
    const scroll = 95 * Math.min(1, Math.max(0, (t - 5.0) / 0.45)) ** 0.8;
    screen = (
      <Screen header={<Header mode="transfer" />} footer={<TabBar />} scroll={scroll} overlay={<SendBar press={pressScale(t, E.tap)} sending={t > E.tap + 0.05} />}>
        <TransferForm
          rc={rc}
          amount={amount}
          balance="16 200 000"
          watch={t >= E.watch ? <Watch style={rise(t, E.watch)} rtype={<span style={{ color: C.sh2, fontWeight: 600 }}>{d.shoshilma}</span>} /> : null}
        />
      </Screen>
    );
  } else if (t < E.done) {
    const enabled = Math.min(1, Math.max(0, (t - codeEnd - 0.05) / 0.15));
    screen = (
      <Screen header={<Header mode="otp" sub={sub} />} footer={<TabBar />}>
        <div style={rise(t, E.otp)}>
          <OtpCard t={t} passed={`✓ ${d.shoshilma}`} code={code} codeT0={E.code} smsT0={E.sms} step={codeStep} amount={amount} last4={rc.last4} />
          <Btn press={pressScale(t, E.confirm)} disabled={1 - enabled}>
            Подтвердить перевод
          </Btn>
        </div>
      </Screen>
    );
  } else {
    screen = (
      <Screen header={<Header mode="ok" sub={sub} title={d.done} />} footer={<TabBar />}>
        <div style={rise(t, E.done)}>
          <ResultCard>
            <BigCircle t={t} t0={E.done} color={C.ok}>
              <IcCheckBig draw={Math.min(1, Math.max(0, (t - E.done - 0.12) / 0.3))} />
            </BigCircle>
            <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: -0.3 }}>{d.done}</div>
            <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: -0.8, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{fmt(amount)} сум</div>
            <div style={{ marginTop: 14, display: "inline-flex", gap: 6, alignItems: "center", fontSize: 13, color: C.sh2, background: C.shSoft, padding: "6px 12px", borderRadius: 20, fontWeight: 600 }}>Без вопросов: Получатель — ваш брат (по ПИНФЛ)</div>
            <Receipt
              rows={[
                ["Получатель", rc.name],
                ["Карта", `${rc.bank} •• ${rc.last4}`],
                ["Комиссия", "0 сум"],
                ["Списано с", "Uzcard •• 2048"],
              ]}
            />
          </ResultCard>
        </div>
      </Screen>
    );
  }

  const thumb = thumbAt(t, [
    { t: 4.0, x: 445, y: 790 },
    { t: 5.55, x: 440, y: 780 },
    { t: 5.93, x: 292, y: 728 },
    { t: E.tap, x: 290, y: 726, tap: true },
    { t: 6.35, x: 330, y: 760 },
    { t: 7.3, x: 300, y: 600 },
    { t: 7.49, x: 300, y: 536 },
    { t: E.confirm, x: 298, y: 534, tap: true },
    { t: 8.1, x: 455, y: 800 },
  ]);

  return (
    <PhoneStage
      t={t}
      thumb={thumb}
      mood={0.85}
      cam={[
        { t: 4.0, fx: 205, fy: 400, k: 2.42, r: -3.2 },
        { t: 4.9, fx: 205, fy: 425, k: 2.5, r: -3.0 },
        { t: 5.55, fx: 200, fy: 560, k: 2.5, r: -2.6 },
        { t: 6.05, fx: 200, fy: 575, k: 2.5, r: -2.6 },
        { t: 6.5, fx: 200, fy: 360, k: 2.55, r: -2.2 },
        { t: 7.35, fx: 200, fy: 380, k: 2.6, r: -2.2 },
        { t: 7.95, fx: 200, fy: 330, k: 2.62, r: -2.0 },
        { t: 9.0, fx: 200, fy: 320, k: 2.78, r: -1.6 },
      ]}
    >
      {screen}
    </PhoneStage>
  );
};
export default Shot;
