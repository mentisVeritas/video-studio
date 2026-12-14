#!/usr/bin/env node
// Снимает кадры платформы через браузер (Playwright): скриншоты и запись экрана для сцен type "screen".
//   node scripts/capture.mjs <url> --id <ролик> [--name home] [--device phone|desktop|tablet] [--full] [--wait 1500]
//   node scripts/capture.mjs <url> --id <ролик> --steps steps.json [--video]
// Результат: public/captures/<id>/<name>.png (или .mp4) + manifest.json { name: { src, size, device, url } }.
// steps.json — массив шагов:
//   {"goto": "/login"} {"click": "text=Войти"} {"fill": ["#email", "demo@example.com"]} {"type": ["#q", "текст", 60]}
//   {"press": "Enter"} {"hover": ".card"} {"wait": 800} {"scroll": 600} {"shot": "dashboard", "full": true}
// --video: записывает весь проход по шагам в <name>.mp4 (кадры шагов "shot" тоже сохраняются).
// Локальное приложение: сначала запусти его (npm run dev и т. п.) и передай http://localhost:<порт>.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { ROOT } from "./lib.mjs";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith("--") && !args[args.indexOf(a) - 1]?.startsWith("--"));
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  if (i < 0) return d;
  const v = args[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
};
if (!url) {
  console.error("Использование: node scripts/capture.mjs <url> --id <ролик> [--name home] [--device phone|desktop|tablet] [--full] [--steps steps.json] [--video]");
  process.exit(1);
}
const id = opt("id", "captures");
const name = opt("name", "screen");
const deviceName = opt("device", "phone");
const full = !!opt("full", false);
const wait = Number(opt("wait", 1200));
const video = !!opt("video", false);
const stepsFile = opt("steps", null);

const DEVICES = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
};
const dev = DEVICES[deviceName] ?? DEVICES.phone;
const kind = deviceName === "desktop" ? "browser" : deviceName;

const outDir = path.join(ROOT, "public/captures", id);
fs.mkdirSync(outDir, { recursive: true });
const manifestPath = path.join(outDir, "manifest.json");
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};

const { chromium } = require("playwright");
const local = /^(https?:\/\/)?(localhost|127\.|0\.0\.0\.0)|^file:/.test(url);
const proxyServer = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ ...(proxyServer && !local ? { proxy: { server: proxyServer, bypass: "localhost,127.0.0.1" } } : {}) });
const context = await browser.newContext({
  ...dev,
  locale: "ru-RU",
  colorScheme: opt("dark", false) ? "dark" : "light",
  ...(video ? { recordVideo: { dir: outDir, size: dev.viewport } } : {}),
});
const page = await context.newPage();
const base = new URL(url);
const shoot = async (n, fullPage) => {
  const file = path.join(outDir, `${n}.png`);
  await page.screenshot({ path: file, fullPage: !!fullPage, animations: "disabled" });
  const vp = page.viewportSize();
  const h = fullPage ? await page.evaluate(() => document.documentElement.scrollHeight) : vp.height;
  manifest[n] = { src: `captures/${id}/${n}.png`, size: [Math.round(vp.width * dev.deviceScaleFactor), Math.round(h * dev.deviceScaleFactor)], device: kind, url: page.url() };
  console.log(`  кадр ${n} → public/captures/${id}/${n}.png (${manifest[n].size.join("×")})`);
};

await page.goto(url, { waitUntil: "networkidle", timeout: 60000 }).catch(async (e) => {
  const msg = e.message.split("\n")[0];
  if (/net::ERR_(TUNNEL|PROXY|NAME_NOT_RESOLVED|CONNECTION_REFUSED|CERT)/.test(msg)) {
    console.error(`  ✗ страница не открылась: ${msg}`);
    if (/TUNNEL|PROXY/.test(msg)) console.error("    Домен закрыт сетевой политикой облачного окружения: добавь хост в разрешённые (allowed hosts) или запусти приложение локально и снимай http://localhost:<порт>.");
    if (/REFUSED/.test(msg)) console.error("    Локальный сервер не запущен: запусти приложение (npm run dev и т. п.) и повтори.");
    await browser.close();
    process.exit(2);
  }
  console.warn("  ⚠ networkidle не дождался, продолжаю:", msg);
});
await page.waitForTimeout(wait);

if (stepsFile) {
  const steps = JSON.parse(fs.readFileSync(path.resolve(stepsFile), "utf8"));
  for (const s of steps) {
    if (s.goto) await page.goto(new URL(s.goto, base).toString(), { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
    if (s.click) await page.click(s.click, { timeout: 15000 });
    if (s.hover) await page.hover(s.hover, { timeout: 15000 });
    if (s.fill) await page.fill(s.fill[0], s.fill[1], { timeout: 15000 });
    if (s.type) await page.locator(s.type[0]).pressSequentially(s.type[1], { delay: s.type[2] ?? 60 });
    if (s.press) await page.keyboard.press(s.press);
    if (s.scroll) await page.mouse.wheel(0, s.scroll);
    if (s.wait) await page.waitForTimeout(s.wait);
    else if (s.click || s.goto || s.press) await page.waitForTimeout(700);
    if (s.shot) await shoot(s.shot, s.full);
  }
} else {
  await shoot(name, full);
}

const vid = video ? page.video() : null;
await context.close();
await browser.close();

if (vid) {
  const webm = await vid.path();
  const mp4 = path.join(outDir, `${name}.mp4`);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", webm, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-r", "30", "-an", mp4]);
  if (r.status === 0) {
    fs.rmSync(webm, { force: true });
    manifest[name] = { src: `captures/${id}/${name}.mp4`, size: [dev.viewport.width, dev.viewport.height], device: kind, url };
    console.log(`  видео ${name} → public/captures/${id}/${name}.mp4`);
  } else console.error("  ✗ ffmpeg:", r.stderr?.toString());
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`Готово: public/captures/${id}/manifest.json`);
