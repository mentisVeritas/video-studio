#!/usr/bin/env node
// Быстрая проверка перед финальным рендером: стоп-кадры самых насыщенных моментов.
//   node scripts/preview.mjs scenarios/<id>.json [--frames 30,90,150] [--n 4]
// Результат: out/<id>/preview/*.png и общий лист out/<id>/preview.jpg
import fs from "node:fs";
import path from "node:path";
import { ROOT, browserExecutable, contactSheet, densestFrames, getBundle, getComposition, parseArgs, readScenario, run, syncMusic } from "./lib.mjs";

const { pos, flags } = parseArgs(process.argv.slice(2));
if (!pos[0]) {
  console.error("Использование: node scripts/preview.mjs scenarios/<id>.json [--frames 30,90] [--n 4]");
  process.exit(1);
}
const { sc } = readScenario(pos[0]);
// быстрые переопределения для проверки: --style flat --format 16:9 --id other
if (flags.style) sc.style = flags.style;
if (flags.format) sc.format = flags.format;
if (flags.id) sc.id = flags.id;
syncMusic();
const { renderStill } = await import("@remotion/renderer");
const serveUrl = await getBundle();
const composition = await getComposition(serveUrl, sc);
const dir = path.join(ROOT, "out", sc.id, "preview");
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const picks = flags.frames
  ? String(flags.frames)
      .split(",")
      .map((f, k) => ({ i: k, type: "frame", frame: Number(f) }))
  : densestFrames(sc, Number(flags.n ?? 4));

const files = [];
for (const p of picks) {
  const frame = Math.min(composition.durationInFrames - 1, p.frame);
  const f = path.join(dir, `f${String(frame).padStart(4, "0")}-scene${p.i + 1}-${p.type}.png`);
  await renderStill({ composition, serveUrl, frame, output: f, inputProps: sc, browserExecutable: browserExecutable(), imageFormat: "png" });
  files.push(f);
  console.log(`кадр ${frame} (${(frame / composition.fps).toFixed(1)} c) → ${path.relative(ROOT, f)}`);
}
const sheet = path.join(ROOT, "out", sc.id, "preview.jpg");
contactSheet(files, sheet, composition.width > composition.height, composition.width / composition.height);
console.log(`Лист превью: ${path.relative(ROOT, sheet)}`);
