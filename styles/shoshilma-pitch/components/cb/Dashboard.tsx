// Рабочее место аналитика ЦБ — React-копия https://shoshilma-demo-0512.web.app/cb.html (окно 1440×810 CSS px).
// Цвета, отступы, радиусы, тексты и раскладка перенесены из исходника; состояние — функция абсолютной секунды t.
import React from "react";
import { DS, FEED } from "./data";
import { Graph } from "./Graph";
import { BTN_FREEZE, BTN_WARN, CANVAS, DECIDE, T, VH, VW, countAt } from "./timeline";

const V = {
  bg: "#070b16", panel: "rgba(17,24,43,.85)", line: "rgba(120,150,220,.15)", ink: "#e8eefc", muted: "#8592b3",
  cyan: "#3fd0ff", red: "#ff4d5e", amber: "#ffb020", vio: "#a78bfa", green: "#2fd39a",
};
export const UI_FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const fmt = (x: number) => x.toLocaleString("ru-RU").replace(/[\s\u202f]/g, "\u00a0");
const fmtT = (m: number) => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const TAG: Record<string, [string, string]> = {
  red: ["rgba(255,77,94,.15)", V.red], amber: ["rgba(255,176,32,.15)", V.amber], vio: ["rgba(167,139,250,.15)", V.vio],
  green: ["rgba(47,211,154,.15)", V.green], cyan: ["rgba(63,208,255,.15)", V.cyan],
};
const Tag: React.FC<{ c: string; children: React.ReactNode }> = ({ c, children }) => (
  <span style={{ display: "inline-block", fontSize: 10.5, fontWeight: 700, padding: "1px 7px", borderRadius: 8, whiteSpace: "nowrap", background: TAG[c][0], color: TAG[c][1], lineHeight: 1.45 }}>{children}</span>
);
const Chip: React.FC<{ on?: boolean; disabled?: boolean; primary?: boolean; icon?: boolean; children: React.ReactNode; style?: React.CSSProperties }> = ({ on, disabled, primary, icon, children, style }) => (
  <div
    style={{
      border: primary ? "0" : `1px solid ${on ? V.cyan : V.line}`,
      background: primary ? "linear-gradient(135deg, #3fd0ff, #2f8bea)" : "rgba(255,255,255,.05)",
      color: primary ? "#04121f" : on ? V.cyan : V.ink,
      borderRadius: 10, padding: icon ? "7px 0" : "7px 10px", width: icon ? 32 : undefined, textAlign: "center",
      fontSize: 12, fontWeight: 600, opacity: disabled ? 0.4 : 1, lineHeight: "17px", boxSizing: "border-box", ...style,
    }}
  >
    {children}
  </div>
);
const Tabs: React.FC<{ items: React.ReactNode[]; on: number }> = ({ items, on }) => (
  <div style={{ display: "flex", gap: 3, background: "rgba(255,255,255,.05)", padding: 3, borderRadius: 11, marginBottom: 10 }}>
    {items.map((it, i) => (
      <div key={i} style={{ flex: 1, textAlign: "center", borderRadius: 8, padding: "7px 6px", fontSize: 12.5, fontWeight: 700, lineHeight: "17px", color: i === on ? V.ink : V.muted, background: i === on ? "rgba(63,208,255,.14)" : "none" }}>{it}</div>
    ))}
  </div>
);
const Panel: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ position: "absolute", background: V.panel, border: `1px solid ${V.line}`, borderRadius: 16, padding: 14, boxSizing: "border-box", overflow: "hidden", ...style }}>{children}</div>
);
const Shield: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="M9 12l2 2 4-4" /></svg>
);

const INBOX = [
  { src: "обращение в ЦБ", t: 1025, name: "SANJAR R.", card: "Humo ••9306", sch: "Предоплата на OLX · 1 800 000 сум" },
  { src: "Cardblock", t: 871, name: "SHERZOD M.", card: "Uzcard ••4417", sch: "«Безопасный счёт» · 15 000 000 сум" },
];
const ROWS: { at: number; name: string; l4: string; c: string; role: string; why: string; watch?: boolean }[] = [
  { at: T.s1, name: "SHERZOD M.", l4: "4417", c: "red", role: "жалоба", why: "Деньги уходят дальше за 6 мин; Уходит дальше 96% поступлений" },
  { at: T.s2, name: "ULUGBEK S.", l4: "3391", c: "red", role: "сборщик", why: "получает деньги от SHERZOD M." },
  { at: T.s4, name: "MALIKA S.", l4: "8831", c: "amber", role: "", watch: true, why: "Деньги уходят дальше за 11 мин; Уходит дальше 97% поступлений" },
  { at: T.s4, name: "AZIZ T.", l4: "2210", c: "amber", role: "", watch: true, why: "Деньги уходят дальше за 11 мин; Уходит дальше 97% поступлений" },
  { at: T.s4, name: "RUSTAM N.", l4: "0457", c: "amber", role: "", watch: true, why: "Деньги уходят дальше за 8 мин; Уходит дальше 97% поступлений" },
  { at: T.s4, name: "DILSHOD R.", l4: "9999", c: "amber", role: "", watch: true, why: "Деньги уходят дальше за 8 мин; Уходит дальше 94% поступлений" },
  { at: T.s5, name: "P2P-трейдер", l4: "7002", c: "vio", role: "посредник", why: "возможно честный — запрос в его банк, без блокировки" },
  { at: T.s5, name: "Банкомат", l4: "—", c: "vio", role: "наличные", why: "10 330 000 сум сняты — их не вернуть" },
];
const PHASES: [number, string, string][] = [
  [T.s1, "1 · Жалоба.", "«Безопасный счёт» — 15 000 000 сум → SHERZOD M."],
  [T.s2, "2 · След денег.", "SHERZOD M. → ULUGBEK S. за 6 мин — это сборщик кольца"],
  [T.s3, "3 · Кольцо.", "Кто ещё отправляет деньги → ULUGBEK S.?"],
  [T.s4, "4 · Кольцо раскрыто.", "Ещё 4 карт отправляют деньги → тому же сборщику. Жалоб на них нет"],
  [T.s5, "5 · Без ложных блокировок.", "Посредники — не блокируем, ИП — норма"],
  [T.s6, "Готово.", "Кольцо из 6 карт. Решение — за аналитиком (справа)."],
];

export interface DashText { complaint: string; watch: string; banner: string; button: string; result: string }

/** Стрелка курсора macOS (в координатах окна). */
const Cursor: React.FC<{ x: number; y: number; click: number; visible: number }> = ({ x, y, click, visible }) =>
  visible <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, opacity: visible, transform: `scale(${1 - click * 0.12})`, transformOrigin: "0 0", zIndex: 20 }}>
      {click > 0 ? <div style={{ position: "absolute", left: -14, top: -14, width: 28, height: 28, borderRadius: "50%", border: `2px solid rgba(63,208,255,${(0.6 * click).toFixed(2)})` }} /> : null}
      <svg width={22} height={30} viewBox="0 0 22 30" style={{ position: "absolute", left: -2, top: -2, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.5))" }}>
        <path d="M2 2 L2 24 L7.5 18.8 L11.4 27.6 L15.2 26 L11.4 17.4 L19 17.2 Z" fill="#fff" stroke="#000" strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </div>
  );

export const Dashboard: React.FC<{ t: number; text: DashText; cursor?: { x: number; y: number; click: number; visible: number } }> = ({ t, text, cursor }) => {
  const clicked = t >= T.click;
  const freezeDone = t >= T.freeze + 0.05;
  const warnDone = t >= T.warn + 0.05;
  const phase = [...PHASES].reverse().find(([at]) => t >= at);
  const s1 = countAt(t, [[T.s1, 1]]);
  const s2 = countAt(t, [[T.s1, 1], [T.s2, 2], [T.s4, 6]]);
  const s3 = countAt(t, [[T.s2, 1], [T.s4, 5]]);
  const decideP = cl((t - T.s6) / 0.4);
  const bannerP = t >= T.s6 ? 1 - Math.pow(1 - cl((t - T.s6) / 0.6), 3) : 0;
  const toastP = t >= T.result ? cl((t - T.result) / 0.3) : 0;
  const ringOn = t >= T.s3;
  // ленточка переводов: новая строка каждые 0.8 c (feedTick)
  const fk = 4 + Math.floor(Math.max(0, t - 23) / 0.8);
  const feed = [0, 1, 2, 3].map((i) => FEED[(fk - 1 - i + FEED.length * 4) % FEED.length]);
  const hoverFreeze = !freezeDone && t >= 35.6 && t >= T.screen2;
  const pressF = t >= T.freeze - 0.06 && t <= T.freeze + 0.12 ? 0.04 : 0;
  const pressW = t >= T.warn - 0.06 && t <= T.warn + 0.12 ? 0.04 : 0;
  const hoverWarn = !warnDone && t >= 38.75;

  return (
    <div style={{ position: "relative", width: VW, height: VH, overflow: "hidden", color: V.ink, fontFamily: UI_FONT, fontSize: 14, lineHeight: 1.45, background: `radial-gradient(1200px 700px at 30% 0%, #12204a 0%, transparent 60%), radial-gradient(900px 600px at 100% 100%, #1b0f2e 0%, transparent 60%), ${V.bg}` }}>
      {/* шапка */}
      <div style={{ position: "absolute", left: 0, top: 0, width: VW, height: 59, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 14, padding: "12px 20px", borderBottom: `1px solid ${V.line}` }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg, #18c48f, #0b7d5d)", display: "grid", placeItems: "center", boxShadow: "0 0 20px rgba(47,211,154,.45)" }}><Shield /></div>
        <div>
          <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.3 }}>Shoshilma · аналитик ЦБ</div>
          <div style={{ color: V.muted, fontSize: 12.5 }}>{`Демо-датасет · сутки переводов · ${DS.cards} карт · ${DS.transfers} переводов · ${DS.mln} млн сум`}</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 18, fontSize: 11.5, color: V.muted }}>
          <div>высокий риск<b style={{ display: "block", color: V.red, fontSize: 16 }}>{DS.high}</b></div>
          <div>во входящих<b style={{ display: "block", color: V.ink, fontSize: 16 }}>2</b></div>
        </div>
        <div style={{ color: V.cyan, fontWeight: 600, fontSize: 13 }}>Приложение ↗</div>
      </div>

      {/* слева: входящие */}
      <Panel style={{ left: 18, top: 73, width: 280 }}>
        <Tabs on={0} items={[<span key="i">Входящие <span style={{ fontSize: 11, color: V.cyan }}>2</span></span>, "Риск карт"]} />
        <div style={{ display: "grid", gap: 8 }}>
          {INBOX.map((k, i) => {
            const active = i === 1 && clicked;
            const hover = i === 1 && !clicked && t >= 25.95;
            return (
              <div key={i} style={{ border: `1px solid ${active ? V.cyan : hover ? "rgba(63,208,255,.5)" : V.line}`, borderRadius: 12, padding: "9px 10px", background: active ? "rgba(63,208,255,.07)" : "rgba(255,255,255,.03)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: V.muted }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, padding: "1px 6px", borderRadius: 6, background: "rgba(255,77,94,.15)", color: V.red }}>{k.src}</span>
                  <span style={{ marginLeft: "auto" }}>{fmtT(k.t)}</span>
                </div>
                <div style={{ fontSize: 13.5, marginTop: 3, fontWeight: 700 }}>{k.name} <span style={{ color: V.muted, fontWeight: 500, fontSize: 12 }}>{k.card}</span></div>
                <div style={{ fontSize: 12, color: V.muted }}>{k.sch}</div>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* центр: сеть */}
      <div style={{ position: "absolute", left: 312, top: 73, width: 756, height: 706, boxSizing: "border-box", borderRadius: 16, overflow: "hidden", border: `1px solid ${V.line}`, background: "radial-gradient(circle at 50% 50%, rgba(63,208,255,.06), transparent 70%), rgba(8,13,28,.92)" }}>
        <div style={{ height: 52, boxSizing: "border-box", display: "flex", gap: 8, alignItems: "center", padding: "10px 12px", borderBottom: `1px solid ${V.line}` }}>
          <Chip>По шагам</Chip>
          <div style={{ flex: 1, background: "rgba(0,0,0,.4)", border: `1px solid ${V.line}`, color: "#6d7896", borderRadius: 10, padding: "7px 10px", fontSize: 12.5, lineHeight: "17px" }}>Найти карту: имя или 4 цифры</div>
          <Chip>Вся сеть</Chip>
          <Chip disabled={!ringOn}>Кольцо</Chip>
          <Chip icon>↺</Chip>
          <Chip icon>⬆</Chip>
          <Chip icon>?</Chip>
        </div>
        <div style={{ height: 35, boxSizing: "border-box", padding: "7px 12px", fontSize: 12.5, color: V.muted, borderBottom: `1px solid ${V.line}`, whiteSpace: "nowrap", lineHeight: "20px" }}>
          {phase ? <><b style={{ color: V.ink }}>{phase[1]}</b> {phase[2]}</> : <><b style={{ color: V.ink }}>Сеть наблюдает в фоне.</b> Выберите жалобу слева или нажмите на любую карту.</>}
        </div>
        <div style={{ position: "relative", width: CANVAS.w, height: CANVAS.h }}>
          <Graph t={t} watch={text.watch} complaint={text.complaint} />
          {/* тост */}
          {toastP > 0 ? (
            <div style={{ position: "absolute", left: "50%", top: 12, transform: `translate(-50%, ${(-8 * (1 - toastP)).toFixed(1)}px)`, opacity: toastP, background: "rgba(10,16,34,.96)", border: `1px solid ${V.line}`, borderRadius: 12, padding: "8px 14px", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", zIndex: 5, boxShadow: "0 0 30px rgba(160,220,255,.18)" }}>
              ❄ {text.result}
            </div>
          ) : null}
          {/* баннер */}
          {bannerP > 0 ? (
            <div style={{ position: "absolute", left: "50%", bottom: 16, transform: `translate(-50%, ${(16 * (1 - bannerP)).toFixed(1)}px)`, opacity: bannerP, background: "rgba(10,16,34,.94)", border: "1px solid rgba(255,77,94,.5)", borderRadius: 14, padding: "10px 18px", textAlign: "center", boxShadow: "0 0 40px rgba(255,77,94,.25)", maxWidth: "60%", whiteSpace: "nowrap" }}>
              <b style={{ fontSize: 18 }}>{text.banner}</b>
              <span style={{ display: "block", fontSize: 12, color: V.muted }}>5 из них найдены до жалоб · можно заморозить ≈ 56,3 млн сум</span>
            </div>
          ) : null}
        </div>
        <div style={{ borderTop: `1px solid ${V.line}`, padding: "8px 12px 4px" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 12.5, fontWeight: 700, marginBottom: 2 }}>Поток переводов<span style={{ marginLeft: "auto", color: V.cyan, fontWeight: 600, fontSize: 12 }}>CSV</span></div>
          {feed.map((x, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", fontSize: 12, padding: "5px 4px", borderBottom: `1px solid ${V.line}`, whiteSpace: "nowrap", background: i === 0 ? "rgba(63,208,255,.04)" : x.tag[0] === "red" ? "rgba(255,77,94,.08)" : undefined }}>
              <span style={{ width: 96 }}>{fmtT(x.t)}</span>
              <span style={{ flex: 1, overflow: "hidden" }}>{x.from} <b style={{ color: V.cyan }}>→</b> <b>{x.to}</b></span>
              <span style={{ width: 130, textAlign: "right", paddingRight: 8 }}>{fmt(x.amount)} сум</span>
              <span style={{ width: 110 }}>{x.tag[0] ? <Tag c={x.tag[0]}>{x.tag[1]}</Tag> : <span style={{ color: V.muted }}>{x.tag[1]}</span>}</span>
            </div>
          ))}
        </div>
      </div>

      {/* справа: карточка / разбор */}
      <Panel style={{ left: 1082, top: 73, width: 340, maxHeight: VH - 73 - 4 }}>
        <Tabs on={clicked ? 1 : 0} items={["Карточка", "Разбор", "Журнал"]} />
        {!clicked ? (
          <div style={{ color: V.muted, fontSize: 12.5 }}>Нажмите на карту в сети, в ленте или во вкладке «Риск карт».</div>
        ) : (
          <>
            <div style={{ color: V.muted, fontSize: 12, marginBottom: 8, height: 17 }}>Cardblock · «Безопасный счёт» · 15 000 000 сум</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, margin: "8px 0", height: 62 }}>
              {[[s1, "жалоба", V.red], [s2, "в кольце", V.amber], [s3, "без жалоб", V.cyan]].map(([v, l, c], i) => (
                <div key={i} style={{ background: "rgba(255,255,255,.04)", border: `1px solid ${V.line}`, borderRadius: 12, padding: "8px 10px" }}>
                  <b style={{ display: "block", fontSize: 24, lineHeight: "30px", color: c as string }}>{v}</b>
                  <span style={{ fontSize: 10.5, color: V.muted }}>{l}</span>
                </div>
              ))}
            </div>
            {decideP > 0 ? (
              <div style={{ position: "absolute", left: 14, right: 14, top: DECIDE.y - 73, padding: 10, boxSizing: "border-box", borderRadius: 12, border: "1px solid rgba(63,208,255,.35)", background: "rgba(63,208,255,.06)", opacity: decideP, transform: `translateX(${(8 * (1 - decideP)).toFixed(1)}px)` }}>
                <div style={{ margin: "0 0 8px", fontSize: 11.5, color: V.muted, lineHeight: "17px" }}>Сеть подсказывает — решает аналитик.</div>
                <div style={{ display: "flex", gap: 6 }}>
                  <div style={{ flex: 1, height: DECIDE.h, borderRadius: 10, display: "grid", placeItems: "center", textAlign: "center", fontWeight: 700, fontSize: 12, lineHeight: "17px", padding: "0 9px", background: V.cyan, color: "#04121f", opacity: warnDone ? 0.55 : 1, transform: `scale(${1 - pressW})`, boxShadow: hoverWarn ? "0 0 0 2px rgba(255,255,255,.55)" : undefined }}>
                    {warnDone ? "✓ Банки предупреждены (6)" : "📣 Предупредить банки (6 карт)"}
                  </div>
                  <div style={{ flex: 1, height: DECIDE.h, borderRadius: 10, display: "grid", placeItems: "center", textAlign: "center", fontWeight: 700, fontSize: 12, lineHeight: "17px", padding: "0 9px", boxSizing: "border-box", transform: `scale(${1 - pressF})`, ...(hoverFreeze ? { background: V.cyan, color: "#04121f", border: "1px solid transparent", boxShadow: "0 0 24px rgba(63,208,255,.45)" } : { background: "rgba(255,255,255,.08)", border: `1px solid ${V.line}`, opacity: freezeDone ? 0.55 : 1 }) }}>
                    {freezeDone ? `✓ Заморожено ${fmt(56316000)} сум` : `❄ ${text.button} ≈ 56,3 млн`}
                  </div>
                </div>
              </div>
            ) : null}
            <div style={{ marginTop: decideP > 0 ? DECIDE.h + 63 : 0 }}>
              {ROWS.filter((r) => t >= r.at).map((r, i) => (
                <div key={i} style={{ display: "flex", gap: 8, fontSize: 12, padding: "5px 4px", borderBottom: `1px solid ${V.line}` }}>
                  <div style={{ width: 78 }}><b>{r.name}</b><br /><span style={{ color: V.muted }}>••{r.l4}</span></div>
                  <div style={{ width: 118 }}><Tag c={r.c}>{r.watch ? text.watch : r.role}</Tag></div>
                  <div style={{ flex: 1 }}>{r.why}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>
      {cursor ? <Cursor {...cursor} /> : null}
    </div>
  );
};

// координаты кнопок (для отладки и курсора)
export const BUTTONS = { warn: BTN_WARN, freeze: BTN_FREEZE };
