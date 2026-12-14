// Кадр «stop» (14.0–24.0 c). Крупно — телефон в руке, реальный UI MyBank + Shoshilma.
// 14.0 — перевод 15 000 000 сум на SHERZOD M., 14.12 — нажатие «Перевести»; 14.3 — вместо SMS-кода экран проверки,
// 14.38 — пузырь Shoshilma с вопросом; 17.45 — нажатие микрофона, 17.5–20.9 — запись, расшифровка ответа по словам;
// 20.95 — итог: тег схемы и факты (второй в 21.4); 21.9 — красный стоп «Перевод остановлен».
// Вставки: 22.4–23.2 Дилором сбрасывает звонок и выдыхает; 23.2–24.0 мошенник видит «Перевод отклонён» и стягивает гарнитуру.
import React from "react";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { Grow, spokenWords, useTime } from "../../../shoshilma/components/phone-shots/common";
import { thumbAt } from "../phone/HeldPhone";
import { DeclinedInsert, ReliefInsert } from "../phone/inserts";
import { PhoneStage } from "../phone/stage";
import {
  AgentMsg,
  BigCircle,
  C,
  Composer,
  Divider,
  FactRow,
  fmt,
  Header,
  IcStopBig,
  pressScale,
  recipientOf,
  ResultCard,
  rise,
  Risk,
  SchemeChip,
  Screen,
  SendBar,
  TabBar,
  TransferForm,
  UserVoiceMsg,
  Watch,
} from "../phone/ui";

export const STOP = { tap: 14.12, verify: 14.3, question: 14.38, mic: 17.45, recA: 17.5, ansA: 17.6, ansB: 20.8, recB: 20.9, result: 20.95, fact2: 21.4, status: 21.9, relief: 22.4, declined: 23.2 };

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const t = useTime(start);
  const d = (scene.data ?? {}) as Record<string, unknown>;
  const str = (k: string, f: string) => String(d[k] ?? f);
  const E = STOP;
  const rc = recipientOf(str("recipient", "SHERZOD M."), str("card", "Uzcard •• 4417"));
  const amount = str("amount", "15 000 000");
  const facts = (d.facts as string[] | undefined) ?? [];
  const sub = `${fmt(amount)} сум → •• ${rc.last4}`;

  if (t >= E.declined) return <DeclinedInsert t={t} a={E.declined} b={24.0} text={str("declined", "Перевод отклонён")} />;
  if (t >= E.relief) return <ReliefInsert t={t} a={E.relief} b={E.declined} />;

  // вопрос: «Shoshilma: …» — подпись агента + текст
  const q = str("question", "");
  const qm = q.match(/^(Shoshilma:)\s*(.*)$/);
  const who = qm ? qm[1] : "SHOSHILMA";
  const qText = qm ? qm[2] : q;
  const answer = str("answer", "");

  let screen: React.ReactNode;
  if (t < E.verify) {
    screen = (
      <Screen header={<Header mode="transfer" />} footer={<TabBar />} scroll={95} overlay={<SendBar press={pressScale(t, E.tap)} sending={t > E.tap + 0.05} />}>
        <TransferForm rc={rc} amount={amount} balance="11 200 000" watch={<Watch pill={{ text: "будет короткая проверка", kind: "ask" }} />} />
      </Screen>
    );
  } else if (t < E.result) {
    const words = answer.split(" ");
    const n = spokenWords(answer, t, E.ansA + 0.05, E.ansB);
    const shown = Math.min(words.length, Math.ceil(n - 0.15));
    const recording = t >= E.recA && t < E.result;
    const live = t < E.recB;
    screen = (
      <Screen
        header={<Header mode="verify" sub={sub} />}
        bottom
        footer={<Composer t={t} rec={recording ? { t0: E.recA, state: live ? "запись" : "распознаём…" } : null} micPress={pressScale(t, E.mic, 0.06)} />}
      >
        <div style={rise(t, E.verify)}>
          <Risk t={t} t0={E.verify} signals={["Крупная сумма новому получателю", "Звонок с незнакомого номера перед переводом", "Карта получателя под наблюдением"]} />
          <Divider>перед SMS-кодом</Divider>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {t >= E.question ? (
              <AgentMsg who={who} style={rise(t, E.question, 0.3)}>
                {qText}
              </AgentMsg>
            ) : null}
            <Grow p={(t - E.ansA) / 0.3} est={130}>
              <div style={{ display: "flex", flexDirection: "column", ...rise(t, E.ansA, 0.25) }}>
                <UserVoiceMsg t={t} sec={Math.max(0, Math.min(9, Math.floor(t - E.recA)))} live={live}>
                  {words.slice(0, Math.max(0, shown)).join(" ")}
                  {live ? <span style={{ display: "inline-block", width: 2, height: 17, background: "rgba(255,255,255,0.8)", marginLeft: 2, verticalAlign: "-3px", opacity: Math.floor(t / 0.5) % 2 === 0 ? 1 : 0.2 }} /> : null}
                </UserVoiceMsg>
              </div>
            </Grow>
          </div>
        </div>
      </Screen>
    );
  } else {
    const stopped = t >= E.status;
    const g = Math.min(1, Math.max(0, (t - E.status) / 0.35));
    screen = (
      <Screen header={<Header mode={stopped ? "stop" : "verify"} sub={sub} title={stopped ? str("status", "Перевод остановлен") : undefined} />} footer={<TabBar />}>
        <div style={rise(t, E.result)}>
          <ResultCard style={{ paddingTop: stopped ? 14 : 12 }}>
            {stopped ? (
              <div style={{ maxHeight: 222 * Math.pow(g, 0.6), overflow: g < 1 ? "hidden" : "visible", paddingTop: 12 }}>
                <BigCircle t={t} t0={E.status} color={C.bad}>
                  <IcStopBig />
                </BigCircle>
                <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: -0.3, ...rise(t, E.status + 0.05, 0.3) }}>{str("status", "Перевод остановлен")}</div>
                <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: -0.8, marginTop: 4, fontVariantNumeric: "tabular-nums", color: C.muted, textDecoration: "line-through", textDecorationThickness: 2, ...rise(t, E.status + 0.1, 0.3) }}>{fmt(amount)} сум</div>
                <div style={{ color: C.muted, marginTop: 2, fontSize: 14, ...rise(t, E.status + 0.15, 0.3) }}>Деньги остались на вашем счёте</div>
              </div>
            ) : null}
            <div style={rise(t, E.result, 0.3)}>
              <SchemeChip>{str("tag", "")}</SchemeChip>
            </div>
            <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
              {facts.map((f, i) => {
                const at = i === 0 ? E.result + 0.05 : E.fact2 + (i - 1) * 0.4;
                return t >= at ? (
                  <FactRow key={i} style={rise(t, at, 0.3)}>
                    {f}
                  </FactRow>
                ) : (
                  <div key={i} style={{ height: 44 }} />
                );
              })}
            </div>
          </ResultCard>
        </div>
      </Screen>
    );
  }

  const thumb = thumbAt(t, [
    { t: 14.0, x: 330, y: 760 },
    { t: 14.09, x: 292, y: 729 },
    { t: E.tap, x: 290, y: 727, tap: true },
    { t: 14.6, x: 450, y: 830 },
    { t: 17.1, x: 445, y: 860 },
    { t: 17.39, x: 309, y: 824 },
    { t: E.mic, x: 307, y: 822, tap: true },
    { t: 17.85, x: 455, y: 880 },
  ]);

  return (
    <PhoneStage
      t={t}
      thumb={thumb}
      mood={0.55}
      cam={[
        { t: 14.0, fx: 200, fy: 505, k: 2.22, r: -2.8 },
        { t: 14.25, fx: 200, fy: 515, k: 2.25, r: -2.8 },
        { t: 14.7, fx: 200, fy: 540, k: 2.62, r: -2.4 },
        { t: 17.15, fx: 200, fy: 560, k: 2.7, r: -2.2 },
        { t: 17.7, fx: 200, fy: 650, k: 2.55, r: -2.4 },
        { t: 20.82, fx: 200, fy: 640, k: 2.62, r: -2.2 },
        { t: 21.05, fx: 200, fy: 335, k: 2.5, r: -2.0 },
        { t: 21.25, fx: 200, fy: 330, k: 2.5, r: -2.0 },
        { t: 21.85, fx: 200, fy: 335, k: 2.52, r: -2.0 },
        { t: 22.3, fx: 200, fy: 395, k: 2.35, r: -1.8 },
        { t: 22.4, fx: 200, fy: 398, k: 2.36, r: -1.8 },
      ]}
    >
      {screen}
    </PhoneStage>
  );
};
export default Shot;
