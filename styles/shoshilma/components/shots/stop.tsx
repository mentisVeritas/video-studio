// Кадр «stop» (33–42 c): продолжение чата — красный тег схемы (33.6), карточка фактов (34.4),
// предупреждение AI «караоке» под голос (33.9–41.9), статус «Перевод остановлен» (40.6): красный → спокойный.
import React from "react";
import { AbsoluteFill } from "remotion";
import type { SceneProps } from "../../../../src/engine/style";
import type { ShotScene } from "../../../../src/engine/types";
import { LightLeak } from "../Cinema";
import { ChatStage } from "../phone-shots/ChatStage";
import { kf, otherShotData, useTime } from "../phone-shots/common";

const Shot: React.FC<SceneProps<ShotScene>> = ({ scene, start }) => {
  const t = useTime(start);
  const d = (scene.data ?? {}) as Record<string, string>;
  const rw = otherShotData("rewind", { greeting: "давайте убедимся, что всё в порядке" });
  const ch = otherShotData("chat", { question: "Расскажите, пожалуйста, для чего этот перевод?", answer: "Мне звонят из банка, говорят, карту взломали. Надо перевести на безопасный счёт." });
  const tr = otherShotData("transfer", { amount: "15 000 000 сум" });
  return (
    <AbsoluteFill>
      <ChatStage
        t={t}
        bgBlur={kf(t, [33, 42], [16, 19])}
        data={{
          greeting: rw.greeting,
          question: ch.question,
          answer: ch.answer,
          tag: d.tag,
          fact: d.fact,
          warning: d.warning,
          status: d.status,
          amount: tr.amount,
        }}
      />
      {/* к финалу кадра — чуть больше тёплого света (медленно) */}
      <LightLeak x={0.15} y={0.1} size={0.9} color="#FFE2B8" opacity={kf(t, [40.6, 42], [0.0, 0.18])} />
    </AbsoluteFill>
  );
};
export default Shot;
