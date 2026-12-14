#!/usr/bin/env node
// Добавить шрифт с кириллицей из fontsource в public/fonts.
//   node scripts/add_font.mjs <fontsource-id> <веса через запятую>
//   node scripts/add_font.mjs montserrat 400,700,900
// Затем в styles/<стиль>/index.tsx: fonts: [{ family: "Montserrat", file: "montserrat", weights: [400, 700, 900] }]
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { ROOT } from "./lib.mjs";

const [id, weightsArg = "400,700"] = process.argv.slice(2);
if (!id) {
  console.error("Использование: node scripts/add_font.mjs <fontsource-id> 400,700");
  process.exit(1);
}
const pkg = `@fontsource/${id}`;
const dir = path.join(ROOT, "node_modules", pkg, "files");
if (!fs.existsSync(dir)) {
  console.log(`Ставлю ${pkg}…`);
  execSync(`npm i ${pkg}`, { cwd: ROOT, stdio: "inherit" });
}
const out = path.join(ROOT, "public/fonts");
fs.mkdirSync(out, { recursive: true });
let n = 0;
const missingCyr = [];
for (const w of weightsArg.split(",").map((x) => x.trim())) {
  for (const subset of ["latin", "latin-ext", "cyrillic"]) {
    const src = path.join(dir, `${id}-${subset}-${w}-normal.woff2`);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(out, `${id}-${subset}-${w}.woff2`));
      n++;
    } else if (subset === "cyrillic") missingCyr.push(w);
  }
}
console.log(`Скопировано файлов: ${n} → public/fonts/`);
if (missingCyr.length) console.warn(`⚠ Нет кириллицы для весов ${missingCyr.join(", ")} — этот шрифт не подходит для русского текста.`);
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "node_modules", pkg, "package.json"), "utf8"));
const family = meta.description?.match(/^Self-host the (.+?) font/)?.[1] ?? id;
console.log(`В стиле: fonts: [{ family: "${family}", file: "${id}", weights: [${weightsArg}] }]`);
