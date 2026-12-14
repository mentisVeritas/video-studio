// Общие функции для скриптов рендера/превью.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PY = fs.existsSync(path.join(ROOT, ".venv/bin/python")) ? path.join(ROOT, ".venv/bin/python") : "python3";

export const readScenario = (file) => {
  const abs = path.resolve(ROOT, file);
  const sc = JSON.parse(fs.readFileSync(abs, "utf8"));
  validate(sc, abs);
  return { sc, abs };
};

const SCENE_TYPES = ["title", "statement", "counter", "chart", "people", "list", "icons", "compare", "quote", "cta", "shot", "screen", "photo", "story", "lottie"];

export const validate = (sc, where = "") => {
  const err = (m) => {
    throw new Error(`Сценарий ${where}: ${m}`);
  };
  if (!sc.id) err("нет id");
  if (!sc.style) err("нет style");
  if (!fs.existsSync(path.join(ROOT, "styles", sc.style, "index.tsx"))) err(`нет стиля styles/${sc.style}/index.tsx`);
  if (!["9:16", "16:9", "1:1"].includes(sc.format)) err(`format должен быть 9:16 | 16:9 | 1:1, а не ${sc.format}`);
  if (!Array.isArray(sc.scenes) || !sc.scenes.length) err("нет сцен");
  sc.scenes.forEach((s, i) => {
    if (!SCENE_TYPES.includes(s.type)) err(`сцена ${i + 1}: неизвестный type "${s.type}"`);
    if (!(s.duration > 0)) err(`сцена ${i + 1}: duration должен быть > 0`);
  });
  if (sc.music?.file && !fs.existsSync(path.join(ROOT, "music", sc.music.file))) err(`нет файла music/${sc.music.file}`);
};

/** Копирует music/ → public/music/ (Remotion читает только из public/). */
export const syncMusic = () => {
  const src = path.join(ROOT, "music");
  const dst = path.join(ROOT, "public/music");
  fs.mkdirSync(dst, { recursive: true });
  if (!fs.existsSync(src)) return;
  for (const f of fs.readdirSync(src)) {
    if (!/\.(mp3|wav|m4a|aac|ogg)$/i.test(f)) continue;
    const a = path.join(src, f);
    const b = path.join(dst, f);
    if (!fs.existsSync(b) || fs.statSync(b).mtimeMs < fs.statSync(a).mtimeMs) fs.copyFileSync(a, b);
  }
};

/** Браузер: свой (REMOTION_BROWSER) → предустановленный headless shell → загрузка Remotion. */
export const browserExecutable = () => {
  if (process.env.REMOTION_BROWSER) return process.env.REMOTION_BROWSER;
  const base = "/opt/pw-browsers";
  if (fs.existsSync(base)) {
    for (const d of fs.readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell-"))) {
      for (const sub of fs.readdirSync(path.join(base, d))) {
        const p = path.join(base, d, sub, "chrome-headless-shell");
        if (fs.existsSync(p)) return p;
      }
    }
  }
  return null;
};

let bundled = null;
export const getBundle = async () => {
  if (bundled) return bundled;
  const { bundle } = await import("@remotion/bundler");
  process.stdout.write("Сборка проекта… ");
  bundled = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });
  console.log("готово");
  return bundled;
};

export const getComposition = async (serveUrl, inputProps) => {
  const { selectComposition } = await import("@remotion/renderer");
  return selectComposition({ serveUrl, id: "Scenario", inputProps, browserExecutable: browserExecutable() });
};

/** Кадры начала/длины сцен (как в src/engine/ScenarioVideo.tsx). */
export const sceneFrames = (sc) => {
  const fps = sc.fps ?? 30;
  let from = 0;
  return sc.scenes.map((s) => {
    const dur = Math.max(15, Math.round(s.duration * fps));
    const r = { from, dur };
    from += dur;
    return r;
  });
};

/** «Насыщенность» сцены: сколько на экране текста и элементов. */
const density = (s) => {
  const text = [s.title, s.subtitle, s.kicker, s.text, s.sub, s.label, s.voiceover ? "" : ""].filter(Boolean).join(" ").length;
  const items = (s.items?.length ?? 0) * 18 + (s.data?.length ?? 0) * 10 + Math.min(s.count ?? 0, 40) * 2 + (s.left ? 30 : 0);
  return text + items + (s.type === "chart" || s.type === "people" ? 30 : 0);
};

/** Самые насыщенные моменты: кадр после того, как всё появилось (≈75% сцены). */
export const densestFrames = (sc, n = 4) => {
  const frames = sceneFrames(sc);
  return sc.scenes
    .map((s, i) => ({ i, type: s.type, score: density(s), frame: frames[i].from + Math.round(frames[i].dur * 0.75) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .sort((a, b) => a.frame - b.frame);
};

export const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", cwd: ROOT, ...opts });
  return r.status ?? 1;
};

export const parseArgs = (argv) => {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) flags[k] = argv[++i];
      else flags[k] = true;
    } else pos.push(a);
  }
  return { pos, flags };
};

/** Лист из кадров: ряды по 4 (hstack) друг под другом (vstack). */
export const contactSheet = (files, out, landscape, aspect) => {
  if (!files.length) return;
  const per = Math.min(4, files.length);
  const ar = aspect ?? (landscape ? 16 / 9 : 9 / 16);
  const h = files.length > 4 ? (ar > 1 ? 360 : ar === 1 ? 480 : 640) : ar > 1 ? 540 : ar === 1 ? 720 : 960;
  const w = Math.round((h * ar) / 2) * 2;
  const parts = files.map((_, i) => `[${i}]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2[v${i}]`);
  const rows = [];
  for (let i = 0; i < files.length; i += per) rows.push(files.map((_, k) => k).slice(i, i + per));
  rows.forEach((row, r) => {
    const ins = row.map((k) => `[v${k}]`).join("");
    const stack = row.length > 1 ? `${ins}hstack=inputs=${row.length}` : `${ins}null`;
    const pad = row.length < per ? `,pad=${w * per}:${h}:0:0:color=0x333333` : "";
    parts.push(`${stack}${pad}[r${r}]`);
  });
  let filter = parts.join(";");
  if (rows.length > 1) filter += `;${rows.map((_, r) => `[r${r}]`).join("")}vstack=inputs=${rows.length}[out]`;
  else filter = filter.replace(/\[r0\]$/, "[out]");
  run("ffmpeg", ["-v", "error", "-y", ...files.flatMap((f) => ["-i", f]), "-filter_complex", filter, "-map", "[out]", "-q:v", "3", out]);
};
