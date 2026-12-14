#!/usr/bin/env python3
"""Проверка на мигание (WCAG 2.3.1: не чаще 3 вспышек в секунду).

    .venv/bin/python scripts/flash_check.py out/<id>.mp4

Анализируем относительную яркость кадра целиком и по 4 четвертям (каждая ≥ 25% кадра).
«Вспышка» = пара противоположных перепадов яркости ≥ 10% (и тёмная фаза < 0.8).
Ошибка, если в любом окне 1 c больше 3 вспышек. Код выхода 1 при нарушении.
"""
import subprocess
import sys

import numpy as np

W, H = 72, 128  # достаточно для оценки средних яркостей


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True,
    ).stdout.strip().split(",")
    w, h = int(out[0]), int(out[1])
    num, den = out[2].split("/")
    return w, h, float(num) / float(den)


def frames(path, w, h):
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        capture_output=True, check=True,
    )
    arr = np.frombuffer(proc.stdout, dtype=np.uint8)
    return arr.reshape(-1, h, w, 3).astype(np.float32) / 255.0


def rel_luminance(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]


def count_flashes(signal, fps, thr=0.1):
    """Перепады яркости ≥ thr с гистерезисом; вспышка = 2 противоположных перепада."""
    events = []
    hi = lo = float(signal[0])
    direction = 0
    for i, v in enumerate(signal[1:], 1):
        v = float(v)
        hi, lo = max(hi, v), min(lo, v)
        if direction != 1 and v - lo >= thr and lo < 0.8:
            events.append(i)
            direction, hi, lo = 1, v, v
        elif direction != -1 and hi - v >= thr and v < 0.8:
            events.append(i)
            direction, hi, lo = -1, v, v
    worst, worst_t, j = 0, 0.0, 0
    win = int(round(fps))
    for i in range(len(events)):
        while events[i] - events[j] >= win:
            j += 1
        if i - j + 1 > worst:
            worst, worst_t = i - j + 1, events[j] / fps
    return worst / 2.0, worst_t


def main(path):
    w, h, fps = probe(path)
    sw, sh = (W, H) if h >= w else (H, W)
    fr = frames(path, sw, sh)
    lum = rel_luminance(fr)
    regions = {"кадр": lum.mean(axis=(1, 2))}
    hh, hw = sh // 2, sw // 2
    for name, (ys, xs) in {
        "верх-лево": (slice(0, hh), slice(0, hw)),
        "верх-право": (slice(0, hh), slice(hw, None)),
        "низ-лево": (slice(hh, None), slice(0, hw)),
        "низ-право": (slice(hh, None), slice(hw, None)),
    }.items():
        regions[name] = lum[:, ys, xs].mean(axis=(1, 2))
    bad = []
    report = []
    for name, sig in regions.items():
        flashes, t = count_flashes(sig, fps)
        report.append(f"{name}: {flashes:.1f}/с (t≈{t:.1f}c)")
        if flashes > 3:
            bad.append((name, flashes, t))
    print("Мигание (макс. вспышек за 1 с): " + "; ".join(report))
    if bad:
        for name, f, t in bad:
            print(f"✗ {name}: {f:.1f} вспышек/с около {t:.1f} c — больше 3, исправьте анимацию/переходы")
        return 1
    print("✓ Мигание в норме (≤ 3 в секунду)")
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    sys.exit(main(sys.argv[1]))
