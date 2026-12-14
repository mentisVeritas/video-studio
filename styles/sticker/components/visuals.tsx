import React from "react";
import { Character, Icon } from "../../../src/components";
import { Burst } from "../../../src/components/Motion";
import { At, B, BLUE, Box, Bug, Dot, GREEN, INK, Panel, Phone, Pizza, RED, SKY, Slot, Svg, T, VP, YELLOW, lerp, pop, ramp, tw, wob } from "./kit";

const Rain: React.FC<{ f: number; w: number; h: number; n?: number }> = ({ f, w, h, n = 22 }) => (
  <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0 }}>
    {Array.from({ length: n }).map((_, i) => {
      const y = ((i * 137 + f * 9) % (h + 80)) - 40;
      const x = (i * 211) % w;
      return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 34} stroke="#2F6BFF" strokeWidth="5" strokeLinecap="round" opacity=".55" />;
    })}
  </svg>
);

const Block: React.FC<{ x: number; y: number; s: number; icon: string; bg: string; o?: number; r?: number; at?: number; label?: string }> = ({ x, y, s, icon, bg, o, r, at, label }) => (
  <Box x={x} y={y} w={s} h={s} bg={bg} o={o} r={r} at={at} rad={s * 0.14}>
    <Icon name={icon} size={s * (label ? 0.42 : 0.5)} color={INK} strokeWidth={2.4} />
    {label ? <T size={s * 0.17} style={{ marginTop: s * 0.05 }}>{label}</T> : null}
  </Box>
);

// ───────── 1. Риски: поиск ─────────
const Boat: React.FC<VP> = ({ f, c }) => {
  const go = tw(f, c[3], 50);
  const bx = lerp(40, 330, go);
  const by = lerp(300, 345, go) + wob(f, 75, 7 * go);
  const holes = [[120, 130], [260, 150], [400, 130]];
  const names = ["Problems", "Weak points", "Surprises"];
  const wave = (y: number, ph: number) => `M-40 ${y} ` + Array.from({ length: 13 }).map((_, i) => `q 40 ${wob(f, 90, 18, ph + i * 3.14)} 80 0`).join(" ") + " V 740 H -40 Z";
  return (
    <Panel bg={SKY}>
      <Svg>
        <circle cx="800" cy="220" r="56" fill={YELLOW} stroke={INK} strokeWidth={B} />
        <path d={wave(520, 0)} fill="#5AA9F5" stroke={INK} strokeWidth={B} />
        <path d="M-20 500 Q 250 490 420 560 Q 560 620 640 740 H -20 Z" fill="#F4CF8A" stroke={INK} strokeWidth={B} opacity={1} />
        <g transform={`translate(${bx} ${by}) rotate(${wob(f, 100, 2.5 * go)})`}>
          <path d="M255 60 V -190" stroke={INK} strokeWidth="12" />
          <path d={`M268 -180 Q ${lerp(330, 440, go)} -90 268 10 Z`} fill="#fff" stroke={INK} strokeWidth={B} />
          <path d="M0 60 H 520 L 440 215 H 90 Z" fill="#C9743A" stroke={INK} strokeWidth={B} />
          <path d="M30 112 H 490" stroke={INK} strokeWidth="4" opacity=".4" />
          {holes.map(([x, y], i) => {
            const p = pop(f, c[i]);
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <path d="M-26 -8 L-8 -24 L14 -20 L28 2 L10 24 L-16 20 Z" fill={INK} />
                <g transform={`scale(${p}) rotate(${-8 + i * 8})`}>
                  <rect x="-44" y="-36" width="88" height="72" rx="12" fill={YELLOW} stroke={INK} strokeWidth={B} />
                  <path d="M-18 0 L-4 14 L20 -14" stroke={GREEN} strokeWidth="11" fill="none" />
                </g>
              </g>
            );
          })}
        </g>
        <path d={wave(610, 2)} fill="#3E8FE6" stroke={INK} strokeWidth={B} opacity={go} />
      </Svg>
      {names.map((n, i) => <Box key={n} x={[30, 296, 612][i]} y={26} w={[244, 294, 264][i]} h={80} at={c[i]} sh={6} rad={42} r={[-2, 1, 2][i]}><T size={42}>{n}</T></Box>)}
    </Panel>
  );
};

const Types: React.FC<VP> = ({ f, c }) => {
  const it = [["server-crash", "Tech", RED, "server is down"], ["motorbike", "Daily work", YELLOW, "no couriers"], ["calendar-clock", "Delays", "#8FB8FF", "launch is late"], ["wallet", "Money", "#7ADBA8", "budget is gone"]];
  return (
    <>
      {it.map(([ic, n, bg, sub], i) => {
        const x = (i % 2) * 470, y = Math.floor(i / 2) * 368;
        const a = f - c[i];
        return (
          <React.Fragment key={n}>
            <Slot x={x} y={y} w={446} h={344} />
            <Box x={x} y={y} w={440} h={340} at={c[i]} bg={bg}>
              <div style={{ transform: i === 1 ? `translateX(${ramp(a, [0, 40], [-120, 0])}px)` : i === 2 ? `rotate(${wob(a, 70, 7)}deg)` : `translateY(${wob(a, 70, 6)}px)` }}><Icon name={ic} size={140} color={INK} strokeWidth={2.2} /></div>
              <T size={56} style={{ marginTop: 12 }}>{n}</T>
              <T size={38} w={500}>{sub}</T>
            </Box>
          </React.Fragment>
        );
      })}
    </>
  );
};

const Iceberg: React.FC<VP> = ({ f, c }) => {
  const it = [["lock-open", "Security weak spots"], ["rotate-ccw-clock", "Past mistakes"], ["message-circle", "Ask the people"]];
  const bob = wob(f, 110, 6);
  return (
    <Panel bg={SKY}>
      <Svg>
        <path d={`M-20 190 ${Array.from({ length: 13 }).map((_, i) => `q 40 ${wob(f, 90, 14, i * 3.14)} 80 0`).join(" ")} V 740 H -20 Z`} fill="#2459B8" stroke={INK} strokeWidth={B} />
        <g transform={`translate(0 ${bob})`}>
          <path d="M350 190 L410 80 L470 110 L520 46 L600 190 Z" fill="#fff" stroke={INK} strokeWidth={B} />
          <path d="M330 196 H 620 L 810 300 L 850 480 L 700 690 H 240 L 70 500 L 110 300 Z" fill="#8DBBF2" stroke={INK} strokeWidth={B} />
        </g>
      </Svg>
      <At x={40} y={50}><T size={42}>what you see</T></At>
      {it.map(([ic, n], i) => {
        const y = 232 + i * 152 + bob;
        const p = pop(f, c[i]);
        return (
          <React.Fragment key={n}>
            {p < 0.5 ? <At x={430} y={y + 22} o={1 - p * 2}><T size={84} color="#2459B8">?</T></At> : null}
            <Box x={125} y={y} w={670} h={128} at={c[i]} rad={64} sh={7} style={{ flexDirection: "row", gap: 24, justifyContent: "flex-start", paddingLeft: 22 }}>
              <div style={{ width: 84, height: 84, borderRadius: 50, background: [RED, YELLOW, "#7ADBA8"][i], border: `5px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name={ic} size={46} color={INK} strokeWidth={2.6} /></div>
              <T size={46} style={{ whiteSpace: "nowrap" }}>{n}</T>
            </Box>
          </React.Fragment>
        );
      })}
    </Panel>
  );
};

// ───────── 2. Риски: размер ─────────
const Matrix: React.FC<VP> = ({ f, c }) => {
  const col = ["#7ADBA8", "#FFE07A", "#FFAF5C", "#FF6F61"];
  const gx = 120, gy = 10, s = 250, hh = 196;
  const ya = tw(f, c[0], 24), xa = tw(f, c[1], 24);
  return (
    <>
      {[0, 1, 2].map((r) => [0, 1, 2].map((k) => {
        const lvl = [0, 1, 2, 2, 3][k + (2 - r)];
        return <div key={`${r}${k}`} style={{ position: "absolute", left: gx + k * (s + 12), top: gy + r * (hh + 12), width: s, height: hh, borderRadius: 22, background: col[lvl], border: `5px solid ${INK}`, boxSizing: "border-box", transform: `scale(${pop(f, 8 + (k + 2 - r) * 4, true)})` }} />;
      }))}
      <Svg>
        <path d={`M86 620 V ${lerp(620, 24, ya)}`} stroke={INK} strokeWidth="12" opacity={ya > 0 ? 1 : 0} /><path d="M62 52 L86 20 L110 52" stroke={INK} strokeWidth="12" fill="none" opacity={ya > 0.95 ? 1 : 0} />
        <path d={`M116 654 H ${lerp(116, 880, xa)}`} stroke={INK} strokeWidth="12" opacity={xa > 0 ? 1 : 0} /><path d="M854 630 L886 654 L854 678" stroke={INK} strokeWidth="12" fill="none" opacity={xa > 0.95 ? 1 : 0} />
      </Svg>
      <At x={-246} y={290} w={560} r={-90} s={pop(f, c[0])} style={{ textAlign: "center" }}><T size={48}>How likely?</T></At>
      <At x={250} y={672} w={520} s={pop(f, c[1])} style={{ textAlign: "center" }}><T size={48}>How bad?</T></At>
      <Box x={128} y={30} w={330} h={170} at={c[2]} r={-3}><Icon name="motorbike" size={74} color={INK} strokeWidth={2.4} /><T size={42}>Late courier</T></Box>
      <Box x={560} y={428} w={340} h={176} at={c[3]} r={3} bg={RED}><Icon name="credit-card" size={74} color="#fff" strokeWidth={2.4} /><T size={42} color="#fff">Card data leak</T></Box>
    </>
  );
};

const Fmea: React.FC<VP> = ({ f, c }) => {
  const rows: [string, string, number, number, number][] = [["image-off", "Wrong photo", 1, 2, 2], ["motorbike", "Late courier", 2, 5, 1], ["credit-card", "Payment fails", 5, 4, 0]];
  const srt = tw(f, c[2] + 6, 34);
  const n = tw(f, c[1], 26);
  return (
    <>
      <Box x={0} y={0} w={912} h={712} at={4}>{null}</Box>
      <div style={{ position: "absolute", left: B, top: B, width: 900, height: 92, background: INK, borderRadius: "24px 24px 0 0", display: "flex", alignItems: "center", justifyContent: "center", opacity: tw(f, 10, 10) }}><T size={40} color="#fff">Failure Mode and Effects Analysis</T></div>
      {[0, 1, 2].map((i) => <Slot key={i} x={30} y={178 + i * 172} w={850} h={152} o={0.3 * (1 - tw(f, c[0] + i * 12, 10))} />)}
      <At x={44} y={116} w={400} o={tw(f, 20, 12)}><T size={38} w={700}>What can break</T></At>
      {["Damage", "Chance", "Score"].map((t, i) => <At key={t} x={428 + i * 154} y={116} w={150} o={n} style={{ textAlign: "center" }}><T size={36} w={700}>{t}</T></At>)}
      {rows.map(([ic, t, a, b, to], i) => {
        const y = 178 + lerp(i, to, srt) * 172;
        const top = to === 0 ? srt : 0;
        const score = a * b;
        return (
          <Box key={t} x={30} y={y} w={850} h={152} at={c[0] + i * 12} sh={to === 0 ? 8 * srt : 0} bg={to === 0 ? `rgb(255,${Math.round(lerp(244, 111, top))},${Math.round(lerp(236, 97, top))})` : "#FFF4EC"} style={{ zIndex: to === 0 ? 3 : 1 }}>
            <At x={22} y={37}><Icon name={ic} size={66} color={INK} strokeWidth={2.4} /></At>
            <At x={104} y={24} w={290} style={{ textAlign: "left", height: 100, display: "flex", alignItems: "center" }}><T size={44}>{t}</T></At>
            {[a, b, score].map((v, k) => (
              <At key={k} x={398 + k * 154} y={k === 2 ? 30 : 42} w={138} s={pop(f, c[1] + i * 6 + k * 14)} style={{ textAlign: "center" }}><T size={k === 2 ? 76 : 54}>{v}</T></At>
            ))}
            {[0].map(() => <At key="x" x={506} y={46} o={n}><T size={46}>×</T></At>)}
            {[0].map(() => <At key="e" x={662} y={46} o={n}><T size={46}>=</T></At>)}
          </Box>
        );
      })}
      <Box x={26} y={100} w={290} h={80} at={c[2] + 44} bg={YELLOW} r={-3} rad={40} sh={6} style={{ zIndex: 5 }}><T size={46}>Fix first!</T></Box>
    </>
  );
};

const Budget: React.FC<VP> = ({ f, c }) => {
  const N = 10;
  const tgt = (i: number) => (i < 6 ? { x: 170, y: 470, at: c[1] + i * 5 } : { x: 545, y: 505, at: c[2] + (i - 6) * 5 });
  const done1 = c[1] + 48, done2 = c[2] + 36;
  return (
    <>
      <Box x={0} y={0} w={912} h={200} at={6}>
        <At x={34} y={18}><T size={44}>Time + money</T></At>
        <At x={600} y={18} w={270} o={tw(f, c[0], 10)} style={{ textAlign: "right" }}><T size={44} color={RED}>only 10!</T></At>
      </Box>
      {Array.from({ length: N }).map((_, i) => <div key={`s${i}`} style={{ position: "absolute", left: 38 + i * 84, top: 92, width: 72, height: 72, borderRadius: 50, border: `4px dashed ${INK}`, opacity: 0.3, boxSizing: "border-box" }} />)}
      <Box x={0} y={290} w={360} h={400} at={14} bg={f > done1 ? "#7ADBA8" : RED} r={-1}>
        <Icon name={f > done1 ? "circle-check" : "flame"} size={190} color={f > done1 ? INK : "#fff"} strokeWidth={2} style={{ transform: `scale(${1 + wob(f, 66, 0.04)})` }} /><T size={44} color={f > done1 ? INK : "#fff"}>Payment fails</T><T size={40} w={500} color={f > done1 ? INK : "#fff"}>costs 6</T>
      </Box>
      <Box x={400} y={360} w={280} h={330} at={20} bg={f > done2 ? "#7ADBA8" : "#FFAF5C"}>
        <Icon name={f > done2 ? "circle-check" : "flame"} size={130} color={INK} strokeWidth={2.2} /><T size={40}>Late courier</T><T size={38} w={500}>costs 4</T>
      </Box>
      <Box x={718} y={450} w={196} h={240} at={26} bg="#FFE07A">
        <Icon name="flame" size={74} color={INK} strokeWidth={2.4} /><T size={36}>Wrong photo</T>
      </Box>
      <Box x={730} y={376} w={176} h={76} at={c[3]} rad={38} r={5} sh={6}><T size={42}>later</T></Box>
      {Array.from({ length: N }).map((_, i) => {
        const g = tgt(i), p = tw(f, g.at, 18);
        if (p >= 1) return null;
        return <Dot key={i} x={lerp(74 + i * 84, g.x, p)} y={lerp(128, g.y, p) - Math.sin(p * 3.14) * 60} d={72} icon="dollar-sign" at={12 + i * 2} s={1 - p * 0.4} />;
      })}
    </>
  );
};

// ───────── 3. Риски: действия ─────────
const RainV: React.FC<VP> = ({ f, c }) => {
  const out = tw(f, c[0] - 12, 14);
  const names = ["Avoid", "Pass it on", "Accept", "Reduce"];
  const bgs = ["#FFE07A", "#D9E6F5", "#D9E6F5", "#D9E6F5"];
  const notes = ["stay home", "pay a courier", "just get wet", "take an umbrella"];
  return (
    <>
      {names.map((n, i) => {
        const x = (i % 2) * 470, y = Math.floor(i / 2) * 368;
        const a = f - c[i];
        return (
          <React.Fragment key={n}>
            <Slot x={x} y={y} w={446} h={344} o={out * 0.35} />
            <Box x={x} y={y} w={440} h={340} at={c[i]} bg={bgs[i]} style={{ overflow: "hidden" }}>
              {i ? <Rain f={f} w={440} h={230} n={14} /> : null}
              {i === 0 ? <><At x={120} y={16}><Icon name="house" size={196} color={INK} strokeWidth={1.8} style={{ fill: "#fff" }} /></At><At x={186} y={92}><Character look="student" height={130} mood="happy" /></At></> : null}
              {i === 1 ? <><At x={ramp(a, [0, 45], [-140, 108])} y={44}><Icon name="motorbike" size={170} color={INK} strokeWidth={2.2} /></At><At x={ramp(a, [0, 45], [-60, 250])} y={36}><Icon name="package" size={70} color={INK} strokeWidth={2.4} style={{ fill: YELLOW }} /></At></> : null}
              {i === 2 ? <At x={176} y={10}><Character look="student" height={214} mood="sad" pose="shrug" /></At> : null}
              {i === 3 ? <><At x={176} y={44}><Character look="student" height={182} mood="happy" /></At><At x={134} y={-18} r={wob(a, 80, 3)}><Icon name="umbrella" size={170} color={INK} strokeWidth={2} style={{ fill: RED }} /></At></> : null}
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 112, background: INK, color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}><T size={48} color={YELLOW}>{n}</T><T size={36} w={500} color="#fff">{notes[i]}</T></div>
            </Box>
          </React.Fragment>
        );
      })}
      {out < 1 ? (
        <div style={{ position: "absolute", inset: 0, transform: `scale(${1 - out})`, opacity: 1 - out }}>
          <Panel bg="#D9E6F5">
            <Rain f={f} w={920} h={620} n={46} />
            <At x={-10} y={600} w={940} h={130} style={{ background: "#9DB4CF", borderTop: `${B}px solid ${INK}` }} />
            <At x={210} y={196}><Character look="student" height={450} mood="thinking" pose="think" /></At>
            <Box x={530} y={130} w={280} h={240} at={58} r={3}><Icon name="package" size={120} color={INK} strokeWidth={2.2} style={{ fill: YELLOW }} /><T size={42}>Go or not?</T></Box>
          </Panel>
        </div>
      ) : null}
    </>
  );
};

const Remove: React.FC<VP> = ({ f, c }) => {
  const out = tw(f, c[1], 26);
  const th = tw(f, c[0] + 20, 30);
  return (
    <Panel bg="#DDF6E8">
      <Phone x={70} y={36} w={420} h={650}>
        <div style={{ height: 120, background: RED, display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}><Pizza d={76} /><T size={46} color="#fff">Pizza</T></div>
        {[["shopping-cart", "Order"], ["map-pin", "Track"]].map(([ic, t], i) => (
          <div key={t} style={{ position: "absolute", left: 22, right: 22, top: 148 + i * 122, height: 104, border: `5px solid ${INK}`, borderRadius: 24, display: "flex", alignItems: "center", gap: 20, paddingLeft: 24 }}><Icon name={ic} size={52} color={INK} strokeWidth={2.4} /><T size={44}>{t}</T></div>
        ))}
        <div style={{ position: "absolute", left: 22, right: 22, top: 392, height: 104, border: `5px dashed ${INK}`, borderRadius: 24, opacity: 0.3 }} />
      </Phone>
      <Box x={lerp(94, 520, out)} y={lerp(446, 1150, out * out)} w={372} h={112} bg="#FFB3AB" r={out * 50 + (f < c[1] ? wob(f, 70, 1.5) : 0)} rad={24} sh={6} style={{ flexDirection: "row", gap: 18 }}><Icon name="credit-card" size={54} color={INK} strokeWidth={2.4} /><T size={44}>Save card</T></Box>
      {f < c[1] ? <Dot x={462} y={446} d={78} icon="triangle-exclamation-point" at={34} /> : null}
      <At x={lerp(940, 600, th)} y={216}><Character look={{ preset: "man", top: "#2B2B36", bottom: "#16161D", hair: "#16161D", beard: true }} height={440} mood={f > c[2] ? "sad" : "angry"} pose={f > c[2] ? "shrug" : "point"} facing="left" /></At>
      <Box x={510} y={46} w={380} h={130} at={c[2]} r={2}><T size={46}>Nothing to steal</T></Box>
      {f > c[0] && f < c[1] ? <Box x={550} y={60} w={320} h={110} at={c[0] + 44} bg={RED}><T size={44} color="#fff">I want cards!</T></Box> : null}
    </Panel>
  );
};

const Transfer: React.FC<VP> = ({ f, c }) => {
  const fall = tw(f, c[1], 26), arc = tw(f, c[2] - 6, 30);
  const bx = lerp(200, 710, arc), by = lerp(lerp(-120, 190, fall), 250, arc) - Math.sin(arc * 3.14) * 130;
  const hit = c[2] + 24;
  return (
    <>
      <Box x={0} y={290} w={370} h={410} at={6} bg="#fff"><Character look="student" height={250} mood={f > hit ? "happy" : f > c[1] ? "surprised" : "calm"} pose={f > hit ? "celebrate" : "stand"} /><T size={50} style={{ marginTop: 8 }}>You</T></Box>
      <Box x={540} y={290} w={370} h={410} at={14} bg={BLUE}><Icon name="shield" size={230} color="#fff" strokeWidth={1.8} style={{ transform: `scale(${1 + 0.12 * Math.max(0, pop(f, hit) - tw(f, hit + 10, 20))})` }} /><T size={46} color="#fff">Insurance</T></Box>
      <Svg><path d={`M386 500 H ${lerp(386, 516, tw(f, c[0], 16))}`} stroke={INK} strokeWidth="10" strokeDasharray="2 22" /></Svg>
      {[0, 1, 2, 3, 4].map((i) => {
        const p = tw(f, c[0] + i * 16, 26);
        return p > 0 && p < 1 ? <Dot key={i} x={lerp(300, 600, p)} y={500 - Math.sin(p * 3.14) * 70} d={84} icon="dollar-sign" /> : null;
      })}
      {f < c[1] ? <Box x={330} y={150} w={260} h={90} at={c[0]} rad={45} sh={6}><T size={44}>you pay</T></Box> : null}
      {f >= c[1] && f < hit ? <At x={bx - 75} y={by - 75} r={f * 4}><Icon name="bomb" size={150} color={INK} strokeWidth={2.2} style={{ fill: RED }} /></At> : null}
      <At x={725} y={400}><Burst size={520} colors={[RED, YELLOW, INK]} delay={hit} count={16} thickness={16} /></At>
      <Box x={420} y={60} w={490} h={140} at={hit + 4} bg={YELLOW} r={2}><T size={48}>They take the damage</T></Box>
    </>
  );
};

const Grow: React.FC<VP> = ({ f, c }) => {
  const g = tw(f, c[1], 50);
  const n = Math.round(lerp(100, 10000, g * g));
  const rows = 4, cols = 5;
  return (
    <Panel bg="#E9FBF2">
      <At x={-10} y={640} w={940} h={90} style={{ background: "#7ADBA8", borderTop: `${B}px solid ${INK}` }} />
      {Array.from({ length: rows * cols }).map((_, i) => {
        const k = i % cols, r = Math.floor(i / cols);
        const first = r === 0 && k === 2;
        const d = Math.abs(k - 2) * 5 + r * 8;
        return <Box key={i} x={150 + k * 126} y={526 - r * 118} w={118} h={110} at={first ? 8 : c[1] + d} sh={0} rad={14} bg={["#fff", "#FFE07A", "#BFE3FF", "#FFCFC9"][(i * 7) % 4]}><Icon name={first ? "pizza" : ["shopping-cart", "users", "map-pin", "server", "credit-card", "bell", "store"][i % 7]} size={56} color={INK} strokeWidth={2.2} /></Box>;
      })}
      <Box x={40} y={30} w={430} h={120} at={c[0]} style={{ flexDirection: "row", gap: 14 }}><T size={60}>{n.toLocaleString("en-US")}</T><T size={36} w={500}>orders<br />a day</T></Box>
      <Dot x={lerp(460, 830, tw(f, c[0] - 10, 22))} y={lerp(240, 94, tw(f, c[0] - 10, 22))} d={lerp(290, 120, tw(f, c[0] - 10, 22))} icon="eye" bg="#fff" at={20} r={wob(f, 90, 6)} />
      <Bug f={f} x={lerp(530, 560, tw(f, c[2], 20))} y={lerp(500, 440, tw(f, c[2], 20))} d={lerp(90, 250, pop(f, c[2], true))} at={30} />
      <Bug f={f} x={190} y={270} d={130} at={c[3]} color={YELLOW} seed={1} />
      <Bug f={f} x={790} y={300} d={120} at={c[3] + 10} color="#B58CFF" seed={2} />
      <Bug f={f} x={170} y={560} d={120} at={c[3] + 20} color="#5AA9F5" seed={3} />
      <Box x={600} y={530} w={150} h={70} at={c[2] + 8} rad={35} sh={5}><T size={40}>old</T></Box>
      <Box x={244} y={186} w={150} h={70} at={c[3] + 6} rad={35} sh={5}><T size={40}>new</T></Box>
    </Panel>
  );
};

const Gauge: React.FC<VP> = ({ f, c }) => {
  const up = tw(f, c[2], 40);
  const ang = -150 + 14 * tw(f, 10, 20) + wob(f, 70, 5) + up * 112;
  const arc = (a0: number, a1: number, col: string) => {
    const R = 330, pt = (a: number) => `${460 + R * Math.cos((a * Math.PI) / 180)} ${410 + R * Math.sin((a * Math.PI) / 180)}`;
    return <><path d={`M${pt(a0)} A${R} ${R} 0 0 1 ${pt(a1)}`} stroke={INK} strokeWidth="104" fill="none" strokeLinecap="butt" /><path d={`M${pt(a0 + 1)} A${R} ${R} 0 0 1 ${pt(a1 - 1)}`} stroke={col} strokeWidth="90" fill="none" strokeLinecap="butt" /></>;
  };
  const it = [["circle-x", "Errors"], ["face-slightly-frowning", "Complaints"], ["timer", "Slow pages"]];
  return (
    <>
      <Svg>
        {arc(-180, -120, "#3CC985")}{arc(-120, -60, YELLOW)}{arc(-60, 0, RED)}
        <g transform={`translate(460 410) rotate(${ang})`}><path d="M0 -18 L 290 0 L 0 18 Z" fill={INK} stroke={INK} strokeWidth="8" /></g>
        <circle cx="460" cy="410" r="40" fill="#fff" stroke={INK} strokeWidth="10" />
      </Svg>
      {it.map(([ic, t], i) => <React.Fragment key={t}><Slot x={i * 310} y={500} w={290} h={190} /><Box x={i * 310} y={500} w={286} h={186} at={c[0] + i * 14} bg={up > 0.5 ? "#FFB3AB" : "#fff"}><Icon name={ic} size={76} color={INK} strokeWidth={2.4} /><T size={42} style={{ marginTop: 8 }}>{t}</T></Box></React.Fragment>)}
      {f < c[2] + 10 ? <Box x={462} y={236} w={256} h={92} at={c[1]} bg="#7ADBA8" rad={46} sh={6}><T size={42}>Plan works</T></Box> : <Box x={212} y={236} w={236} h={92} at={c[2] + 20} bg={RED} rad={46} sh={6}><T size={42} color="#fff">Act now!</T></Box>}
    </>
  );
};

// ───────── 4. Юнит и интеграция ─────────
const ICONS = ["shopping-cart", "user", "map-pin", "credit-card", "percent", "bell", "store", "star", "search"];
const COLS = ["#FFE07A", "#BFE3FF", "#fff", "#7ADBA8", YELLOW, "#FFCFC9", "#BFE3FF", "#fff", "#FFE07A"];
const Unit: React.FC<VP> = ({ f, c }) => {
  const o = pop(f, c[1], true), hi = pop(f, c[0]);
  const s = 176;
  return (
    <>
      {ICONS.map((ic, i) => {
        const x = lerp(174, 0, o) + (i % 3) * (s + 14), y = 70 + Math.floor(i / 3) * (s + 18);
        if (i === 4) return <Slot key={i} x={x} y={y} w={s} h={s} rad={24} o={o} />;
        return <Block key={i} x={x} y={y} s={s} icon={ic} bg={COLS[i]} o={1 - 0.55 * hi} at={4 + i * 2} />;
      })}
      <Box x={lerp(364, 620, o)} y={lerp(264, 200, o)} w={lerp(s, 290, o)} h={lerp(s, 290, o)} bg={YELLOW} at={12} s={1 + hi * 0.06} r={wob(f, 90, 2)}>
        <Icon name="percent" size={lerp(88, 140, o)} color={INK} strokeWidth={2.4} />
      </Box>
      <Box x={600} y={530} w={320} h={110} at={c[2]}><T size={44} style={{ fontFamily: "JetBrains Mono", letterSpacing: "-0.04em" }}>discount()</T></Box>
      <Dot x={900} y={196} d={110} icon="Check" bg={GREEN} color="#fff" at={c[2] + 36} />
      <At x={650 + wob(f, 80, 60)} y={280 + wob(f, 60, 40, 1)} o={tw(f, c[1] + 16, 10) * (1 - tw(f, c[2] + 30, 12))}><Icon name="search" size={210} color={INK} strokeWidth={2.2} /></At>
    </>
  );
};

const MathV: React.FC<VP> = ({ f, c }) => {
  const fix = tw(f, c[3] + 26, 14);
  const mono: React.CSSProperties = { fontFamily: "JetBrains Mono", fontWeight: 700, letterSpacing: "-0.03em" };
  const line = (y: number, ch: React.ReactNode, on = false) => <div style={{ position: "absolute", left: 24, right: 24, top: y, height: 84, borderRadius: 16, background: on ? "rgba(255,201,40,.28)" : "transparent", display: "flex", alignItems: "center", paddingLeft: 20, color: "#fff", fontSize: 50, ...mono }}>{ch}</div>;
  const scan = 110 + ((f * 2.2) % 270);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: 912, height: 420, background: "#22222E", border: `${B}px solid ${INK}`, borderRadius: 30, boxShadow: `9px 9px 0 rgba(22,22,29,.35)`, boxSizing: "border-box", overflow: "hidden" }}>
        <div style={{ height: 78, background: INK, display: "flex", alignItems: "center", gap: 14, paddingLeft: 28 }}>{[RED, YELLOW, GREEN].map((x) => <div key={x} style={{ width: 24, height: 24, borderRadius: 20, background: x }} />)}<span style={{ color: "#fff", fontSize: 38, marginLeft: 16, ...mono }}>discount()</span></div>
        {line(98, <>price = <span style={{ color: YELLOW }}>&nbsp;10</span></>, f > c[0] && f < c[1])}
        {line(194, <>sale &nbsp;= <span style={{ color: YELLOW }}>&nbsp;2</span></>, f > c[0] + 34 && f < c[1])}
        {line(290, <>return price&nbsp;<span style={{ display: "inline-flex", width: 70, height: 70, borderRadius: 14, alignItems: "center", justifyContent: "center", background: fix > 0.5 ? GREEN : f > c[3] ? RED : "transparent", transform: `scale(${1 + 0.25 * Math.sin(fix * 3.14)})` }}>{fix > 0.5 ? "−" : "+"}</span>&nbsp;sale</>, f > c[3])}
        {f < c[0] ? <div style={{ position: "absolute", left: 0, right: 0, top: scan, height: 8, background: YELLOW, opacity: 0.8 }} /> : null}
      </div>
      <Slot x={0} y={470} w={440} h={230} /><Slot x={470} y={470} w={440} h={230} />
      <Box x={0} y={470} w={436} h={226} at={c[1]}><T size={44} w={500}>Expected</T><T size={120}>$8</T></Box>
      <Box x={470} y={470} w={436} h={226} at={c[2]} bg={fix > 0.5 ? "#7ADBA8" : RED}><T size={44} w={500} color={fix > 0.5 ? INK : "#fff"}>Got</T><T size={120} color={fix > 0.5 ? INK : "#fff"}>{fix > 0.5 ? "$8" : "$12"}</T></Box>
      {fix < 1 ? <At x={fix * 260} y={-fix * 200} o={1 - fix}><Bug f={f} x={880} y={460} d={130} at={c[2] + 10} color={YELLOW} /></At> : null}
    </>
  );
};

const Link: React.FC<{ p: number; broken?: number; f: number }> = ({ p, broken = 0, f }) => p <= 0 ? null : (
  <Svg>
    <path d={`M330 350 H ${lerp(330, 460 - broken * 46, p)}`} stroke={INK} strokeWidth="34" /><path d={`M330 350 H ${lerp(330, 460 - broken * 46, p)}`} stroke={broken > 0.3 ? RED : GREEN} strokeWidth="20" />
    <path d={`M590 350 H ${lerp(590, 460 + broken * 46, p)}`} stroke={INK} strokeWidth="34" /><path d={`M590 350 H ${lerp(590, 460 + broken * 46, p)}`} stroke={broken > 0.3 ? RED : GREEN} strokeWidth="20" />
    {broken > 0.5 ? <path d={`M444 ${300 + wob(f, 70, 4)} L476 400 M476 ${300 - wob(f, 70, 4)} L444 400`} stroke={RED} strokeWidth="14" /> : null}
  </Svg>
);

const Integration: React.FC<VP> = ({ f, c }) => {
  const a = pop(f, c[0], true);
  const m = tw(f, c[2] + 8, Math.max(30, c[3] - c[2] - 10));
  return (
    <>
      <Link p={tw(f, c[1], 24)} f={f} />
      <Block x={lerp(-40, 0, a)} y={190} s={320} icon="shopping-cart" bg="#FFE07A" label="Cart" r={lerp(-8, 0, a)} at={6} />
      <Block x={lerp(640, 596, a)} y={190} s={320} icon="chef-hat" bg="#BFE3FF" label="Kitchen" r={lerp(8, 0, a)} at={12} />
      {f > c[2] && m < 1 ? <Box x={lerp(130, 560, m)} y={lerp(60, 60, m) + 230 - Math.sin(m * 3.14) * 210} w={240} h={130} bg="#fff" sh={6}><T size={42}>1 pizza</T></Box> : null}
      <Box x={10} y={40} w={300} h={110} at={c[2]} rad={55}><T size={44}>order sent</T></Box>
      <Box x={600} y={40} w={310} h={110} at={c[3]} rad={55} bg="#7ADBA8"><T size={44}>1 pizza ✓</T></Box>
      <Box x={180} y={570} w={560} h={110} at={c[1] + 10} rad={55}><T size={44}>Do they talk correctly?</T></Box>
    </>
  );
};

const FormatV: React.FC<VP> = ({ f, c }) => {
  const br = pop(f, c[2], true);
  return (
    <>
      <Link p={tw(f, 40, 24)} broken={br} f={f} />
      <Block x={0 - br * 14} y={210} s={310} icon="shopping-cart" bg="#FFE07A" label="Cart" r={-br * 4} at={6} />
      <Block x={600 + br * 10} y={210} s={310} icon="chef-hat" bg="#BFE3FF" label="Kitchen" r={br * 4} at={12} />
      {f < c[0] ? <><Dot x={300} y={210} d={96} icon="Check" bg={GREEN} color="#fff" at={24} /><Dot x={900} y={210} d={96} icon="Check" bg={GREEN} color="#fff" at={32} /></> : null}
      <Box x={0} y={0} w={420} h={170} at={c[0]}><T size={40} w={500}>sends</T><T size={74}>05/03</T></Box>
      <Box x={490} y={0} w={420} h={170} at={c[1]}><T size={40} w={500}>reads</T><T size={74}>05/03</T></Box>
      <Box x={0} y={560} w={400} h={130} at={c[0] + 24} bg="#7ADBA8"><T size={56}>5 March</T></Box>
      <Box x={510} y={560} w={400} h={130} at={c[1] + 24} bg={RED}><T size={56} color="#fff">3 May</T></Box>
      <At x={432} y={580} s={pop(f, c[2])}><T size={84}>≠</T></At>
    </>
  );
};

// ───────── 5. Система и приёмка ─────────
const System: React.FC<VP> = ({ f, c }) => {
  const P = [["pizza", "Choose", "#FFE07A"], ["credit-card", "Pay", "#BFE3FF"], ["package-check", "Receive", "#7ADBA8"]];
  const pr = (tw(f, c[0], 20) + tw(f, c[1], 16) + tw(f, c[2], 18)) / 3;
  return (
    <>
      <Box x={0} y={0} w={912} h={712} at={4} bg="#fff">{null}</Box>
      <div style={{ position: "absolute", left: B, top: B, width: 900, height: 104, background: RED, borderRadius: "24px 24px 0 0", display: "flex", alignItems: "center", gap: 20, paddingLeft: 30, boxSizing: "border-box" }}><Pizza d={76} r={f * 0.6} /><T size={50} color="#fff">The whole app</T></div>
      <Svg><path d="M150 280 H 760" stroke="#D8D8E0" strokeWidth="26" /><path d={`M150 280 H ${lerp(150, 760, pr)}`} stroke={GREEN} strokeWidth="26" opacity={f > c[0] ? 1 : 0} /></Svg>
      {P.map(([ic, t, bg], i) => {
        const on = f >= c[i], x = 150 + i * 305;
        return (
          <React.Fragment key={t}>
            <Dot x={x} y={280} d={180} icon={ic} bg={on ? bg : "#ECECF2"} at={14 + i * 8} s={on ? 1 + 0.1 * Math.max(0, 1 - Math.abs(f - c[i] - 8) / 8) : 0.9} />
            <At x={x - 140} y={386} w={280} style={{ textAlign: "center" }}><T size={48}>{t}</T></At>
          </React.Fragment>
        );
      })}
      {["Works", "Fast", "Secure"].map((t, i) => {
        const x = 34 + i * 288, on = f > c[3] + 14 + i * 14;
        return <Box key={t} x={x} y={510} w={268} h={146} bg={on ? "#7ADBA8" : "#fff"} sh={5} at={30 + i * 6} style={{ flexDirection: "row", gap: 14 }}><Icon name={on ? "square-check-big" : "square"} size={60} color={INK} strokeWidth={2.6} /><T size={44}>{t}</T></Box>;
      })}
    </>
  );
};

const Wheel: React.FC<{ x: number; y: number; R: number; a: number }> = ({ x, y, R, a }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${R / 100})`}>
    <circle r="96" fill={INK} /><circle r="60" fill="#E4E4EC" stroke={INK} strokeWidth="6" />
    {[0, 72, 144, 216, 288].map((d) => <path key={d} d="M0 0 V -54" stroke={INK} strokeWidth="12" transform={`rotate(${d})`} />)}
    <circle r="16" fill={YELLOW} stroke={INK} strokeWidth="6" />
  </g>
);
const Car: React.FC<VP> = ({ f, c }) => {
  const j = tw(f, c[1], 30);
  const a = f * lerp(3, 7, j);
  const b = wob(f, 60, 4 * j);
  const car = lerp(-900, 0, tw(f, c[1], 30));
  return (
    <Panel bg="#EDE5FF">
      <At x={-10} y={590} w={940} h={140} style={{ background: "#8A8A9B", borderTop: `${B}px solid ${INK}` }} />
      <Svg>
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={((i * 240 - f * 9 * j) % 1200 + 1200) % 1200 - 160} y="650" width="130" height="16" rx="8" fill="#fff" />)}
        <g transform={`translate(${car} ${b})`}>
          <path d="M90 500 V 400 Q 92 366 130 360 L 250 344 L 340 230 Q 352 214 376 214 H 590 Q 612 214 626 232 L 706 344 L 800 366 Q 836 376 836 410 V 500 Z" fill={RED} stroke={INK} strokeWidth="8" />
          <path d="M300 344 L 376 250 H 470 V 344 Z M 500 250 H 584 L 650 344 H 500 Z" fill={SKY} stroke={INK} strokeWidth="7" />
          <circle cx="806" cy="424" r="20" fill={YELLOW} stroke={INK} strokeWidth="6" />
          <path d="M484 400 H 530" stroke={INK} strokeWidth="9" />
          <Wheel x={250} y={510} R={86} a={a} />
        </g>
        <g opacity={tw(f, c[0] - 50, 14)}><Wheel x={lerp(460, 680, j)} y={lerp(370, 510, j)} R={lerp(210, 86, j)} a={a} /></g>
      </Svg>
      {f < c[1] ? <><Box x={40} y={40} w={420} h={104} at={c[0]} rad={52}><T size={46}>Unit: 1 piece</T></Box><Dot x={690} y={200} d={150} icon="search" bg="#fff" at={c[0] + 24} r={wob(f, 70, 8)} /></> : <Box x={170} y={46} w={580} h={110} at={c[1] + 20} rad={55} bg={YELLOW}><T size={48}>System: the whole car</T></Box>}
    </Panel>
  );
};

const Accept: React.FC<VP> = ({ f, c }) => {
  const it = [["users", "Works for real users"], ["briefcase-business", "Fits the business"], ["shield-check", "Safe to run"]];
  const st = pop(f, c[2] + 46);
  return (
    <>
      <Box x={20} y={0} w={880} h={712} at={4} r={-0.6}>{null}</Box>
      <At x={70} y={38} o={tw(f, 12, 12)}><T size={58}>Launch checklist</T></At>
      <At x={70} y={116} w={780} h={6} style={{ background: INK }} />
      {it.map(([ic, t], i) => {
        const on = f >= c[i];
        return (
          <Box key={t} x={60} y={150 + i * 178} w={800} h={154} sh={on ? 7 : 0} at={18 + i * 8} bg={on ? ["#FFE07A", "#BFE3FF", "#7ADBA8"][i] : "#F4F4F8"}>
            <At x={26} y={30}><Icon name={ic} size={82} color={INK} strokeWidth={2.2} /></At>
            <At x={136} y={0} h={142} w={510} style={{ display: "flex", alignItems: "center", textAlign: "left" }}><T size={48}>{t}</T></At>
            <At x={668} y={22} w={94} h={94} style={{ border: `${B}px solid ${INK}`, borderRadius: 24, background: "#fff", boxSizing: "border-box" }} />
            <At x={662} y={8} s={pop(f, c[i] + 8)}><Icon name="Check" size={120} color={GREEN} strokeWidth={4} /></At>
          </Box>
        );
      })}
      {st > 0.001 ? <At x={590} y={16} s={lerp(2, 1, Math.min(1, st))} o={Math.min(1, st * 2)} r={7} style={{ border: `9px solid ${GREEN}`, borderRadius: 20, padding: "8px 22px", background: "#fff" }}><T size={60} color={GREEN}>READY</T></At> : null}
    </>
  );
};

const Uat: React.FC<VP> = ({ f, c }) => {
  const o = tw(f, c[0] - 10, 22), k = pop(f, c[0], true);
  return (
    <Panel bg="#FFEFD2">
      <At x={-10} y={620} w={940} h={110} style={{ background: "#E3B778", borderTop: `${B}px solid ${INK}` }} />
      {o < 1 ? (
        <At x={-o * 900} y={0} w={920} h={720}>
          <At x={350} y={170}><Character look="office" height={470} mood="calm" holding="laptop" pose="hold" /></At>
          <Box x={60} y={60} w={360} h={110} at={18}><T size={46}>Developer?</T></Box>
          <Dot x={650} y={230} d={150} icon="x" bg={RED} color="#fff" at={Math.max(20, c[0] - 46)} />
        </At>
      ) : null}
      {k > 0 ? (
        <>
          <At x={lerp(960, 90, k)} y={216}><Character look="grandma" height={430} mood="happy" holding="smartphone" pose="hold" seed={1} /></At>
          <At x={lerp(1200, 380, k)} y={196}><Character look="man" height={440} mood="happy" holding="smartphone" pose="hold" seed={2} /></At>
          <At x={lerp(1440, 670, k)} y={206}><Character look="woman" height={430} mood={f > c[1] + 50 ? "happy" : "calm"} holding="smartphone" pose="hold" seed={3} /></At>
        </>
      ) : null}
      {f < c[1] ? <Box x={230} y={40} w={460} h={110} at={c[0] + 14} bg={YELLOW} rad={55}><T size={48}>Real users!</T></Box> : null}
      {[["Find pizza", "search"], ["Pay", "credit-card"], ["Dinner!", "pizza"]].map(([t, ic], i) => <Box key={t} x={30 + i * 296} y={30} w={270} h={146} at={c[1] + i * 22} bg={["#fff", "#BFE3FF", "#7ADBA8"][i]}><Icon name={ic} size={58} color={INK} strokeWidth={2.4} /><T size={44}>{t}</T></Box>)}
    </Panel>
  );
};

const Ops: React.FC<VP> = ({ f, c }) => {
  const it = [["database-backup", "Backups"], ["headphones", "Support"], ["activity", "Monitoring"]];
  const go = ramp(f, [c[3] + 12, c[3] + 70], [0, 1]);
  const ry = 250 - go * go * 900;
  return (
    <Panel bg="#2B2358">
      <Svg>
        {Array.from({ length: 26 }).map((_, i) => <circle key={i} cx={(i * 173) % 900} cy={(i * 97) % 600} r={3 + (i % 3)} fill="#fff" opacity=".6" />)}
        <path d="M560 650 H 920 V 740 H 560 Z" fill="#8A8A9B" stroke={INK} strokeWidth={B} />
        <g transform={`translate(740 ${ry}) rotate(${wob(f, 60, 1)})`}>
          <path d={`M-40 330 Q 0 ${430 + (go > 0 ? 140 + wob(f, 60, 20) : 0)} 40 330 Z`} fill={YELLOW} stroke={INK} strokeWidth={B} opacity={f > c[3] ? 1 : 0} />
          <path d="M-70 230 L -130 340 L -60 320 Z M 70 230 L 130 340 L 60 320 Z" fill={RED} stroke={INK} strokeWidth={B} />
          <path d="M0 -60 Q 90 40 74 330 H -74 Q -90 40 0 -60 Z" fill="#fff" stroke={INK} strokeWidth={B} />
          <circle cx="0" cy="110" r="40" fill={SKY} stroke={INK} strokeWidth={B} />
        </g>
      </Svg>
      {it.map(([ic, t], i) => {
        const p = tw(f, c[i] + 4, 10);
        return (
          <Box key={t} x={36} y={50 + i * 214} w={500} h={184} at={10 + i * 8} bg={p > 0.5 ? "#7ADBA8" : "#fff"}>
            <At x={26} y={30}><Icon name={ic} size={62} color={INK} strokeWidth={2.4} /></At>
            <At x={26} y={104}><T size={46}>{t}</T></At>
            <At x={318} y={42} w={144} h={80} style={{ borderRadius: 44, border: `${B}px solid ${INK}`, background: p > 0.5 ? GREEN : "#C9C9D4", boxSizing: "border-box" }}><div style={{ position: "absolute", left: lerp(4, 70, p), top: 4, width: 58, height: 58, borderRadius: 40, background: "#fff", border: `4px solid ${INK}`, boxSizing: "border-box" }} /></At>
          </Box>
        );
      })}
    </Panel>
  );
};

// ───────── Крючки (920×900) ─────────
const Alarm: React.FC<VP> = ({ f, c }) => {
  const p = pop(f, c[0]);
  return (
    <>
      <Phone x={240} y={20 + wob(f, 90, 8)} w={440} h={820} r={lerp(0, 9, p)}>
        <div style={{ height: 130, background: RED, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={56} color="#fff">Pizza</T></div>
        <At x={60} y={170}><Pizza d={280} r={f * 0.8} /></At>
        <At x={30} y={500} w={340} h={110} style={{ background: GREEN, borderRadius: 30, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={50} color="#fff">Order</T></At>
        <div style={{ position: "absolute", inset: 0, background: "#22222E", transform: `translateY(${(1 - tw(f, c[0], 16)) * 100}%)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24 }}><Icon name="server-crash" size={190} color={RED} strokeWidth={2} /><T size={64} color="#fff">Error 500</T></div>
      </Phone>
      <Bug f={f} x={150} y={240} d={190} at={c[0] + 10} color={BLUE} /><Bug f={f} x={800} y={420} d={210} at={c[0] + 18} seed={1} /><Bug f={f} x={170} y={680} d={160} at={c[0] + 26} color="#B58CFF" seed={2} />
    </>
  );
};
const Versus: React.FC<VP> = ({ f, c }) => (
  <>
    <Box x={20} y={40} w={560} h={360} at={4} bg="#FFE07A" r={-3 + wob(f, 90, 1)}><Icon name="motorbike" size={190} color={INK} strokeWidth={2} /><T size={60}>Late courier</T></Box>
    <Box x={330} y={470} w={560} h={360} at={c[0]} bg={RED} r={3 + wob(f, 90, 1, 1)}><Icon name="credit-card" size={190} color="#fff" strokeWidth={2} /><T size={60} color="#fff">Card data leak</T></Box>
    <Dot x={460} y={436} d={170} icon="scale" bg="#fff" at={c[0] + 12} />
  </>
);
const Doors: React.FC<VP> = ({ f, c }) => (
  <>
    <Bug f={f} x={460} y={150} d={290} at={4} />
    {["ban", "arrow-right-left", "thumbs-up", "shrink"].map((ic, i) => {
      const o = tw(f, c[0] + 50 + i * 8, 22), bg = [RED, "#8FB8FF", YELLOW, "#B58CFF"][i];
      return (
        <Box key={ic} x={10 + i * 232} y={380} w={206} h={440} at={c[0] + i * 6} bg="#fff" rad={22}>
          <Icon name={ic} size={110} color={INK} strokeWidth={2.4} />
          <div style={{ position: "absolute", inset: 0, background: bg, borderRadius: 14, transformOrigin: "left", transform: `scaleX(${1 - o * 0.88})`, borderRight: `4px solid ${INK}` }}><div style={{ position: "absolute", right: 20, top: 200, width: 26, height: 26, borderRadius: 20, background: INK }} /></div>
        </Box>
      );
    })}
  </>
);
const Puzzle: React.FC<VP> = ({ f, c }) => {
  const j = tw(f, c[0], 16), b = pop(f, c[0] + 30, true);
  const X = (l: number) => lerp(l * 70, l * 10, j) + l * b * 60;
  return (
    <>
      <Block x={40 + X(-1) + 40} y={230} s={380} icon="shopping-cart" bg="#FFE07A" label="Cart" r={-b * 14} at={4} />
      <Block x={480 + X(1) - 20} y={230} s={380} icon="chef-hat" bg="#BFE3FF" label="Kitchen" r={b * 14} at={12} />
      {f < c[0] ? <><Dot x={230} y={180} d={120} icon="Check" bg={GREEN} color="#fff" at={24} /><Dot x={720} y={180} d={120} icon="Check" bg={GREEN} color="#fff" at={32} /></> : null}
      <At x={460} y={420}><Burst size={800} colors={[RED, INK, YELLOW]} delay={c[0] + 28} count={18} thickness={18} dur={28} /></At>
      <Dot x={460} y={420} d={190} icon="x" bg={RED} color="#fff" at={c[0] + 34} />
    </>
  );
};
const Launch: React.FC<VP> = ({ f, c }) => {
  const stop = c[0] + 40;
  return (
    <>
      <Box x={210} y={180} w={500} h={500} rad={260} at={4} bg="#fff" sh={14}>{null}</Box>
      <Box x={265} y={235 + wob(f, 70, 5)} w={390} h={390} rad={200} at={10} bg={f > stop ? "#B9B9C6" : GREEN}><T size={74} color="#fff">LAUNCH</T></Box>
      <At x={lerp(820, 520, tw(f, c[0] - 10, 24)) + tw(f, stop, 14) * 180} y={lerp(800, 470, tw(f, c[0] - 10, 24)) + tw(f, stop, 14) * 130}><Icon name="pointer" size={220} color={INK} strokeWidth={1.8} style={{ fill: "#fff" }} /></At>
      <Box x={50} y={20} w={820} h={130} at={stop} bg={RED} r={-2}><T size={62} color="#fff">Not yet: 2 checks left</T></Box>
    </>
  );
};

export const VISUALS: Record<string, React.FC<VP>> = {
  boat: Boat, types: Types, iceberg: Iceberg, matrix: Matrix, fmea: Fmea, budget: Budget, rain: RainV, remove: Remove, transfer: Transfer, grow: Grow, gauge: Gauge,
  unit: Unit, math: MathV, integration: Integration, format: FormatV, system: System, car: Car, accept: Accept, uat: Uat, ops: Ops,
  alarm: Alarm, versus: Versus, doors: Doors, puzzle: Puzzle, launch: Launch,
};
