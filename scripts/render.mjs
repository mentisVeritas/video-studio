#!/usr/bin/env node
// Рендер ролика из JSON-сценария в MP4.
//   node scripts/render.mjs scenarios/<id>.json [--out out/<id>.mp4] [--no-check] [--crf 18] [--no-loudnorm]
// После рендера: проверка на мигание (scripts/flash_check.py) и 4 кадра из насыщенных моментов.
import fs from "node:fs";
import path from "node:path";
import { ROOT, PY, browserExecutable, contactSheet, densestFrames, getBundle, getComposition, parseArgs, readScenario, run, syncMusic } from "./lib.mjs";

const { pos, flags } = parseArgs(process.argv.slice(2));
if (!pos[0]) {
  console.error("Использование: node scripts/render.mjs scenarios/<id>.json [--out out/<id>.mp4] [--no-check]");
  process.exit(1);
}
const { sc } = readScenario(pos[0]);
// быстрые переопределения для проверки: --style flat --format 16:9 --id other
if (flags.style) sc.style = flags.style;
if (flags.format) sc.format = flags.format;
if (flags.id) sc.id = flags.id;
const out = path.resolve(ROOT, flags.out ?? `out/${sc.id}.mp4`);
const tmp = out.replace(/\.mp4$/, ".raw.mp4");
fs.mkdirSync(path.dirname(out), { recursive: true });
syncMusic();

const { renderMedia } = await import("@remotion/renderer");
const serveUrl = await getBundle();
const composition = await getComposition(serveUrl, sc);
console.log(`Рендер ${sc.id}: ${composition.width}x${composition.height}, ${(composition.durationInFrames / composition.fps).toFixed(1)} c, стиль ${sc.style}`);
let last = -1;
const t0 = Date.now();
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: Number(flags.crf ?? 18),
  pixelFormat: "yuv420p",
  audioCodec: "aac",
  inputProps: sc,
  outputLocation: tmp,
  browserExecutable: browserExecutable(),
  concurrency: Number(flags.concurrency ?? 4),
  onProgress: ({ progress }) => {
    const p = Math.floor(progress * 10);
    if (p !== last) {
      last = p;
      process.stdout.write(`${p * 10}% `);
    }
  },
});
// громкость под соцсети: −14 LUFS, пик −1.5 dBTP (видео копируется без перекодирования)
const hasVoiceOrMusic = Boolean((sc.voice && sc.voice.mode !== "none" && sc.voice.track) || sc.music !== null);
if (hasVoiceOrMusic && !flags["no-loudnorm"]) {
  run("ffmpeg", ["-v", "error", "-y", "-i", tmp, "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]);
  fs.rmSync(tmp, { force: true });
} else {
  fs.renameSync(tmp, out);
}
console.log(`\nГотово за ${((Date.now() - t0) / 1000).toFixed(0)} c → ${path.relative(ROOT, out)}`);

// Журнал сделанных роликов (memory/history.jsonl): агент читает его, чтобы не повторять один и тот же стиль и подачу.
if (!flags.id) {
  try {
    const hist = path.join(ROOT, "memory", "history.jsonl");
    fs.mkdirSync(path.dirname(hist), { recursive: true });
    const kinds = [...new Set((sc.scenes ?? []).map((s) => (s.type === "shot" ? `shot:${s.shot}` : s.type)))];
    const entry = {
      date: new Date().toISOString().slice(0, 10),
      id: sc.id,
      genre: sc.genre ?? null,
      style: sc.style,
      format: sc.format,
      look: sc.look ?? null,
      music: sc.music?.file ?? null,
      voice: sc.voice?.voiceId ?? sc.voice?.speakers?.narrator?.voiceId ?? null,
      scenes: kinds,
      seconds: Math.round((sc.scenes ?? []).reduce((a, s) => a + (s.duration ?? 0), 0)),
    };
    fs.appendFileSync(hist, JSON.stringify(entry) + "\n");
  } catch (e) {
    console.warn("журнал memory/history.jsonl не записан:", e.message);
  }
}

if (!flags["no-check"]) {
  // кадры из готового видео для финальной проверки
  const dir = path.join(path.dirname(out), sc.id, "frames");
  fs.mkdirSync(dir, { recursive: true });
  const fps = composition.fps;
  const picks = densestFrames(sc, 4);
  const files = [];
  for (const p of picks) {
    const f = path.join(dir, `scene${p.i + 1}-${p.type}.png`);
    run("ffmpeg", ["-v", "error", "-y", "-ss", (p.frame / fps).toFixed(3), "-i", out, "-frames:v", "1", f]);
    files.push(f);
  }
  const sheet = path.join(path.dirname(out), sc.id, "frames.jpg");
  contactSheet(files, sheet, composition.width > composition.height, composition.width / composition.height);
  console.log(`Кадры: ${path.relative(ROOT, sheet)}`);
  const code = run(PY, [path.join(ROOT, "scripts/flash_check.py"), out]);
  if (code !== 0) {
    console.error("⚠ Проверка мигания не пройдена — см. вывод выше.");
    process.exit(2);
  }
}
