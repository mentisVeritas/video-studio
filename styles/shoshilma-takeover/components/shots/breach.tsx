// Кадр 1 «breach» (0–5 c): крупно телефон (новое устройство) в холодной комнате. 0.2 — уведомление MyBank
// «Вход с нового устройства · iPhone 14»; 1.6 — нажатие «Перевести»; 2.6 — «Перевод выполнен».
// Слева крупная подпись брифа (по словам с 0.45 c).
import React from "react";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { thumbAt } from "../../../shoshilma-pitch/components/phone/HeldPhone";
import { BigCaption, ColdPhone, dataOf, seg, useLocalTime } from "../kit";
import { NotifBanner, TransferScreen } from "../screens";

type D = { caption: string; login: string; device: string; now: string; transfer: string; sending: string; done: string; amount: string; cur: string; to: string; send: string };
export const BREACH = { notif: 0.2, tap: 1.6, done: 2.6 };

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene }) => {
  const t = useLocalTime();
  const d = dataOf<D>(scene);
  const E = BREACH;
  const np = seg(t, E.notif, 0.5) * (1 - seg(t, E.done - 0.3, 0.4));
  const thumb = thumbAt(t, [
    { t: 0, x: 440, y: 820 },
    { t: 1.2, x: 430, y: 800 },
    { t: 1.52, x: 215, y: 772 },
    { t: E.tap, x: 212, y: 770, tap: true },
    { t: 2.0, x: 440, y: 820 },
  ]);
  return (
    <>
      <ColdPhone
        t={t}
        thumb={thumb}
        px={1390}
        py={545}
        cam={[
          { t: 0, fx: 198, fy: 440, k: 1.06, r: -3 },
          { t: 5, fx: 198, fy: 420, k: 1.14, r: -2 },
        ]}
      >
        <TransferScreen t={t} title="" amount={d.amount} cur={d.cur} to={d.to} send={d.send} sending={d.sending} done={d.done} tapAt={E.tap} doneAt={E.done} />
        <NotifBanner app="MyBank" title={d.login} body={d.device} now={d.now} p={np} />
      </ColdPhone>
      <BigCaption text={d.caption} t={t} t0={0.45} left={100} top={300} width={860} size={68} />
    </>
  );
};
export default Shot;
