// Чат Shoshilma на экране телефона как функция абсолютного времени t (23.6–42 c).
// Один компонент на кадры rewind → chat → stop: переписка непрерывна между склейками.
import React from "react";
import { interpolateColors } from "remotion";
import { Icon } from "../../../../src/components";
import { EASE, Rings } from "../../../../src/components/Motion";
import { Bubble, ChatHeader, SCREEN_H, ShoshilmaMark, StatusBar, StopCircle, Tag, Typing, UI, VoiceWave, Wordmark } from "../Phone";
import { bump, Grow, seg, spokenWords, Zoom } from "./common";

export interface ChatData {
  greeting: string;
  question?: string;
  answer?: string;
  tag?: string;
  fact?: string;
  warning?: string;
  status?: string;
  amount?: string;
}

// ключевые моменты (с)
export const GREETING_T = 24.0;
export const QUESTION_T = 25.4;
export const AI_Q: [number, number] = [25.5, 28.243];
export const MIC_TAP_T = 28.45;
export const REC: [number, number] = [28.6, 33.198];
export const TAG_T = 33.6;
export const AI_W: [number, number] = [33.9, 41.893];
export const FACT_T = 34.4;
export const STATUS_T = 40.6;

const Z = 1.4;
const HEADER_H = 70;
const BAR_H = 80;
const SHEET_H = 150;
const TAG_H = 74;
/** Центр кнопки микрофона в точках экрана (для большого пальца). */
export const MIC_PT = { x: 195, y: SCREEN_H - (BAR_H / 2) * Z };

const GREY = "#9AA5B1";

/** Строка факта: иконка + предложение, число с единицей — жирным. */
const FactRow: React.FC<{ icon: string; text: string; p: number }> = ({ icon, text, p }) => {
  const parts = text.split(/(\d+\s[А-Яа-яЁё]+)/);
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - EASE.out(Math.min(1, p))) * 10}px)` }}>
      <div style={{ width: 34, height: 34, borderRadius: 10, background: UI.redSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon name={icon} size={20} color={UI.red} strokeWidth={2.3} />
      </div>
      <div style={{ fontSize: 17, lineHeight: 1.3, paddingTop: 5 }}>
        {parts.map((x, i) => (/^\d/.test(x) ? <b key={i}>{x}</b> : <React.Fragment key={i}>{x}</React.Fragment>))}
      </div>
    </div>
  );
};

export const ChatScreen: React.FC<{ t: number; data: ChatData }> = ({ t, data }) => {
  const aiSpeaking = (t >= AI_Q[0] && t <= AI_Q[1]) || (t >= AI_W[0] && t <= AI_W[1]);
  const speakOp = Math.max(seg(t, AI_Q[0] - 0.1, AI_Q[0] + 0.15) * (1 - seg(t, AI_Q[1], AI_Q[1] + 0.25)), seg(t, AI_W[0] - 0.1, AI_W[0] + 0.15) * (1 - seg(t, AI_W[1], AI_W[1] + 0.25)));
  const recording = t >= REC[0] && t <= REC[1] + 0.1;
  const recOn = seg(t, REC[0] - 0.08, REC[0] + 0.1) * (1 - seg(t, REC[1], REC[1] + 0.2));
  const sheet = seg(t, STATUS_T, STATUS_T + 0.38, EASE.out);
  const calm = seg(t, STATUS_T + 0.7, STATUS_T + 1.3, EASE.inOut);
  const padBottom = BAR_H + 10 + (SHEET_H - BAR_H + 6) * sheet;

  // ответ Дилором — расшифровка по словам, чуть позже голоса
  const ansWords = (data.answer ?? "").split(" ");
  const ansN = spokenWords(data.answer ?? "", t, REC[0] + 0.25, REC[1] - 0.1);
  // предупреждение — «караоке»: произнесённые слова темнеют
  const warnWords = (data.warning ?? "").split(" ");
  const warnN = spokenWords(data.warning ?? "", t, AI_W[0] + 0.05, AI_W[1] - 0.15);

  const tagP = data.tag ? seg(t, TAG_T, TAG_T + 0.35, EASE.out) : 0;
  const factSentences = (data.fact ?? "").match(/[^.]+\./g)?.map((x) => x.trim()) ?? [data.fact ?? ""];

  return (
    <div style={{ position: "absolute", inset: 0, background: UI.bg }}>
      <StatusBar />
      {/* шапка чата (крупный шрифт) */}
      <Zoom z={Z} top={54} style={{ zIndex: 5 }}>
        <div style={{ position: "absolute", left: 0, top: -54, width: "100%", height: HEADER_H + 54 }}>
          <ChatHeader />
        </div>
        {/* закреплённая плашка: распознана схема */}
        {data.tag ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: HEADER_H, height: TAG_H * tagP, overflow: "hidden", background: UI.redSoft, borderBottom: tagP > 0 ? `1px solid #F6C9CB` : undefined }}>
            <div style={{ position: "absolute", left: 12, top: 9, width: `${100 / 1.18}%`, transform: "scale(1.18)", transformOrigin: "left top" }}>
              <Tag text={data.tag} icon="shield-exclamation-point" p={seg(t, TAG_T + 0.05, TAG_T + 0.45, (x) => x)} />
            </div>
          </div>
        ) : null}
        {/* индикатор «говорит» */}
        <div style={{ position: "absolute", right: 14, top: 21, opacity: speakOp, zIndex: 40 }}>
          <VoiceWave active={aiSpeaking} bars={6} color={UI.teal} seed={3} />
        </div>
      </Zoom>

      {/* лента сообщений: прижата к низу, новые сообщения подталкивают старые вверх;
          когда приходит карточка фактов, лента чуть уменьшается, чтобы предупреждение влезло целиком */}
      <Zoom z={Z - 0.24 * (data.fact ? seg(t, FACT_T - 0.2, FACT_T + 0.5, EASE.inOut) : 0)} top={54 + HEADER_H * Z}>
        <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: TAG_H * tagP, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 12, padding: `0 12px ${padBottom}px 10px`, boxSizing: "border-box" }}>
            {/* начало переписки: знак Shoshilma, заполняет пустой верх и уезжает вверх с лентой */}
            <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, paddingTop: 12, opacity: seg(t, 23.7, 24.1) }}>
              <ShoshilmaMark size={66} draw={seg(t, 23.7, 24.3, EASE.inOut)} />
              <Wordmark size={22} />
            </div>
            <Grow p={seg(t, GREETING_T, GREETING_T + 0.45, (x) => x)} est={100}>
              <Bubble from="ai" p={seg(t, GREETING_T, GREETING_T + 0.45, (x) => x)}>
                <b>Shoshilma:</b> {data.greeting}
              </Bubble>
            </Grow>
            {t >= GREETING_T - 0.25 && t < GREETING_T ? <Typing /> : null}
            {data.question ? (
              <>
                <Grow p={seg(t, QUESTION_T, QUESTION_T + 0.45, (x) => x)} est={100}>
                  <Bubble from="ai" p={seg(t, QUESTION_T, QUESTION_T + 0.45, (x) => x)}>
                    {data.question}
                  </Bubble>
                </Grow>
                {t >= 24.9 && t < QUESTION_T ? <Typing /> : null}
              </>
            ) : null}
            {data.answer ? (
              <Grow p={seg(t, REC[0], REC[0] + 0.4, (x) => x)} est={64}>
                <Bubble from="user" p={seg(t, REC[0], REC[0] + 0.4, (x) => x)}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: ansN > 0.05 ? 6 : 0 }}>
                    <Icon name="mic" size={18} color="#fff" strokeWidth={2.4} />
                    <VoiceWave active={recording} bars={20} color="#fff" seed={5} />
                  </div>
                  {ansN > 0.05 ? (
                    <div>
                      {ansWords.map((w, i) => {
                        const o = Math.min(1, Math.max(0, (ansN - i) * 2));
                        return o > 0 ? (
                          <span key={i} style={{ opacity: o }}>
                            {w}{" "}
                          </span>
                        ) : null;
                      })}
                    </div>
                  ) : null}
                </Bubble>
              </Grow>
            ) : null}
            {data.warning ? (
              <Grow p={seg(t, AI_W[0], AI_W[0] + 0.45, (x) => x)} est={150}>
                <Bubble from="ai" p={seg(t, AI_W[0], AI_W[0] + 0.45, (x) => x)} maxWidth={300}>
                  {warnWords.map((w, i) => (
                    <span key={i} style={{ color: interpolateColors(Math.min(1, Math.max(0, (warnN - i) * 1.5)), [0, 1], [GREY, UI.ink]) }}>
                      {w}{" "}
                    </span>
                  ))}
                </Bubble>
              </Grow>
            ) : null}
            {data.fact ? (
              <Grow p={seg(t, FACT_T, FACT_T + 0.45, (x) => x)} est={150}>
                <div style={{ marginLeft: 38, background: "#fff", border: `1.5px solid ${UI.line}`, borderRadius: 18, padding: "12px 12px", display: "flex", flexDirection: "column", gap: 10, boxShadow: "0 6px 18px rgba(15,27,45,0.08)" }}>
                  <FactRow icon="calendar-clock" text={factSentences[0] ?? ""} p={seg(t, FACT_T + 0.05, FACT_T + 0.45)} />
                  {factSentences[1] ? <FactRow icon="users" text={factSentences[1]} p={seg(t, FACT_T + 0.3, FACT_T + 0.7)} /> : null}
                </div>
              </Grow>
            ) : null}
          </div>
        </div>
      </Zoom>

      {/* нижняя панель: голосовой ответ */}
      <Zoom z={Z} top={SCREEN_H - BAR_H * Z}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: BAR_H, background: UI.bg, borderTop: `1px solid ${UI.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", left: 16, top: 0, height: BAR_H - 14, display: "flex", alignItems: "center", gap: 8, opacity: recOn, fontSize: 17, fontWeight: 600, color: UI.red, fontVariantNumeric: "tabular-nums" }}>
            <span style={{ width: 10, height: 10, borderRadius: 5, background: UI.red }} />
            {`0:0${Math.max(0, Math.min(9, Math.floor(t - REC[0])))}`}
          </div>
          <div style={{ position: "relative", marginBottom: 14, transform: `scale(${1 - 0.06 * bump(t, MIC_TAP_T, 0.08)})` }}>
            {recOn > 0.5 ? <Rings size={92} color={UI.red} period={48} count={2} thickness={2.5} opacity={0.4} /> : null}
            <div style={{ width: 54, height: 54, borderRadius: 27, background: interpolateColors(recOn, [0, 1], [UI.teal, UI.red]), display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
              <Icon name="mic" size={26} color="#fff" strokeWidth={2.3} />
            </div>
          </div>
        </div>
      </Zoom>

      {/* статус перевода */}
      {sheet > 0 ? (
        <Zoom z={Z} top={SCREEN_H - SHEET_H * Z}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              height: SHEET_H + 20,
              transform: `translateY(${(1 - sheet) * (SHEET_H + 30)}px)`,
              background: "#fff",
              borderRadius: "24px 24px 0 0",
              boxShadow: "0 -10px 30px rgba(15,27,45,0.16)",
              padding: "14px 16px",
              boxSizing: "border-box",
            }}
          >
            <div style={{ width: 40, height: 4, borderRadius: 2, background: UI.line, margin: "0 auto 14px" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 14, background: interpolateColors(calm, [0, 1], [UI.redSoft, UI.tealSoft]), borderRadius: 18, padding: "12px 14px" }}>
              <StopCircle size={52} p={seg(t, STATUS_T + 0.05, STATUS_T + 0.55, (x) => x)} color={interpolateColors(calm, [0, 1], [UI.red, UI.tealDark])} />
              <div>
                <div style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.15 }}>{data.status}</div>
                {data.amount ? (
                  <div style={{ fontSize: 16, color: UI.ink, marginTop: 4, display: "flex", alignItems: "center", gap: 6, opacity: seg(t, STATUS_T + 0.35, STATUS_T + 0.7) }}>
                    <Icon name="shield-check" size={18} color={interpolateColors(calm, [0, 1], [UI.muted, UI.tealDark])} strokeWidth={2.3} />
                    {data.amount}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </Zoom>
      ) : null}
    </div>
  );
};
