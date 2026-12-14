#!/usr/bin/env python3
"""Разбор видео-примера для копирования стиля.

    .venv/bin/python scripts/analyze_ref.py refs/<файл> [--frames 16] [--no-whisper]

Результат в out/refs/<имя>/:
  meta.json        длительность, размер, fps, монтажные склейки, средняя длина плана, палитра
  frames/*.jpg     кадр из середины каждого плана (до --frames штук) + равномерные кадры
  contact.jpg      лист всех кадров с таймкодами (смотреть его первым)
  palette.png      доминирующие цвета
  transcript.json  расшифровка речи whisper (слова и фразы с таймингами)
  transcript.txt   текст по фразам с таймкодами — структура сценария
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate", "-of", "json", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout
    j = json.loads(out)
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None)
    has_audio = any(s["codec_type"] == "audio" for s in j["streams"])
    num, den = (v["r_frame_rate"].split("/") if v else ("30", "1"))
    return {
        "duration": float(j["format"]["duration"]),
        "width": v["width"] if v else None,
        "height": v["height"] if v else None,
        "fps": round(float(num) / float(den), 2),
        "has_audio": has_audio,
    }


def scene_cuts(path, thr=0.3):
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-vf", f"select='gt(scene,{thr})',showinfo", "-an", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    return [round(float(m), 2) for m in re.findall(r"pts_time:([\d.]+)", r.stderr)]


def soft_cuts(path, fps=10):
    """Склейки и мягкие переходы (затемнения, вытеснения): пики изменения кадра за 0.3 с."""
    import numpy as np

    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={fps},scale=48:48,format=gray", "-f", "rawvideo", "-"],
        capture_output=True, check=True,
    ).stdout
    fr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 48 * 48).astype(np.float32)
    if len(fr) < 6:
        return []
    lag = 3
    d = np.abs(fr[lag:] - fr[:-lag]).mean(1)
    thr = max(d.mean() + 1.2 * d.std(), 6.0)
    cuts, last = [], -1e9
    for i in range(1, len(d) - 1):
        if d[i] >= thr and d[i] >= d[i - 1] and d[i] >= d[i + 1] and (i - last) / fps >= 0.8:
            cuts.append(round((i + lag / 2) / fps, 2))
            last = i
    return cuts


def grab(path, t, out, width=540):
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", str(path), "-frames:v", "1", "-vf", f"scale={width}:-2", "-q:v", "3", str(out)],
        check=True,
    )


def palette(frames, out_png, n=8):
    from PIL import Image

    imgs = [Image.open(f).convert("RGB").resize((96, 96)) for f in frames]
    W = 96 * len(imgs)
    sheet = Image.new("RGB", (W, 96))
    for i, im in enumerate(imgs):
        sheet.paste(im, (i * 96, 0))
    q = sheet.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: n * 3]
    counts = sorted(q.getcolors(), reverse=True)
    colors = []
    for cnt, idx in counts:
        r, g, b = pal[idx * 3: idx * 3 + 3]
        colors.append({"hex": f"#{r:02x}{g:02x}{b:02x}", "share": round(cnt / (W * 96), 3)})
    # акценты: кластеризуем только насыщенные пиксели (фон обычно забирает всю «долю»)
    import numpy as np

    big = np.concatenate([np.asarray(Image.open(f).convert("RGB").resize((240, 240))).reshape(-1, 3) for f in frames])
    rgb = big.astype(np.float32) / 255
    mx, mn = rgb.max(1), rgb.min(1)
    light = (mx + mn) / 2
    sat = np.where(mx == mn, 0, (mx - mn) / (1 - np.abs(2 * light - 1) + 1e-6))
    sel = big[(sat > 0.45) & (light > 0.2) & (light < 0.85)]
    accents = []
    if len(sel) > 200:
        side = int(np.sqrt(len(sel)))
        img = Image.fromarray(sel[: side * side].reshape(side, side, 3).astype("uint8"))
        qa = img.quantize(colors=8, method=Image.Quantize.MEDIANCUT)
        apal = qa.getpalette()[:24]
        for cnt, idx in sorted(qa.getcolors(), reverse=True):
            r, g, b = apal[idx * 3: idx * 3 + 3]
            hx = f"#{r:02x}{g:02x}{b:02x}"
            if all(sum(abs(int(hx[k:k + 2], 16) - int(a["hex"][k:k + 2], 16)) for k in (1, 3, 5)) > 70 for a in accents):
                accents.append({"hex": hx, "share": round(cnt / len(big), 3), "accent": True})
    colors += accents[:6]
    strip = Image.new("RGB", (80 * len(colors), 80))
    for i, c in enumerate(colors):
        strip.paste(Image.new("RGB", (80, 80), c["hex"]), (i * 80, 0))
    strip.save(out_png)
    return colors


def contact_sheet(frames, times, out, cols=4):
    from PIL import Image, ImageDraw

    imgs = [Image.open(f).convert("RGB") for f in frames]
    w, h = imgs[0].size
    scale = 300 / w
    tw, th = int(w * scale), int(h * scale)
    rows = (len(imgs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 28)), (30, 30, 30))
    d = ImageDraw.Draw(sheet)
    for i, (im, t) in enumerate(zip(imgs, times)):
        x, y = (i % cols) * tw, (i // cols) * (th + 28)
        sheet.paste(im.resize((tw, th)), (x, y + 28))
        d.text((x + 8, y + 6), f"#{i + 1}  {t:.1f}s", fill=(255, 255, 255))
    sheet.save(out, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--frames", type=int, default=16)
    ap.add_argument("--no-whisper", action="store_true")
    args = ap.parse_args()
    src = Path(args.video)
    name = re.sub(r"[^\w-]+", "-", src.stem.lower()).strip("-") or "ref"
    out = ROOT / "out" / "refs" / name
    (out / "frames").mkdir(parents=True, exist_ok=True)
    for old in (out / "frames").glob("*.jpg"):
        old.unlink()

    meta = probe(src)
    dur = meta["duration"]
    cuts = scene_cuts(src)
    if len(cuts) < dur / 10:  # жёстких склеек мало — ищем мягкие переходы
        cuts = sorted(set(cuts) | set(soft_cuts(src)))
    bounds = [0.0] + cuts + [dur]
    shots = [(a, b) for a, b in zip(bounds, bounds[1:]) if b - a > 0.15]
    meta["cuts"] = cuts
    meta["shots"] = len(shots)
    meta["avg_shot_sec"] = round(dur / max(1, len(shots)), 2)

    # кадры: середина каждого плана, при нехватке — равномерно
    times = [round((a + b) / 2, 2) for a, b in shots]
    if len(times) > args.frames:
        step = len(times) / args.frames
        times = [times[int(i * step)] for i in range(args.frames)]
    target = min(args.frames, max(6, int(dur / 1.5)))
    if len(times) < target:
        uni = [round(dur * (i + 0.5) / target, 2) for i in range(target)]
        times = sorted(set(times) | {u for u in uni if all(abs(u - t) > 0.6 for t in times)})[: args.frames]
    files = []
    for i, t in enumerate(times):
        f = out / "frames" / f"{i + 1:02d}_{t:06.2f}s.jpg"
        grab(src, t, f)
        files.append(f)
    contact_sheet(files, times, out / "contact.jpg")
    meta["palette"] = palette(files, out / "palette.png")
    meta["frames"] = [str(f.relative_to(ROOT)) for f in files]

    if meta["has_audio"] and not args.no_whisper:
        from transcribe import transcribe

        print("whisper: расшифровка речи…")
        tr = transcribe(src)
        (out / "transcript.json").write_text(json.dumps(tr, ensure_ascii=False, indent=1), encoding="utf-8")
        lines = [f"[{s['start']:6.2f}–{s['end']:6.2f}] {s['text']}" for s in tr["segments"]]
        (out / "transcript.txt").write_text("\n".join(lines), encoding="utf-8")
        words = len(tr["words"])
        meta["speech"] = {"words": words, "words_per_sec": round(words / max(1, dur), 2), "segments": len(tr["segments"])}
    (out / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: v for k, v in meta.items() if k not in ("frames",)}, ensure_ascii=False, indent=1))
    print(f"\nСмотреть: {(out / 'contact.jpg').relative_to(ROOT)}, кадры в {(out / 'frames').relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
