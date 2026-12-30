#!/usr/bin/env python3
"""Музыка к ролику house-of-character (синтез, без чужих прав) → music/house-score.mp3, 50 c.
Мотив фортепиано растёт с домом → обрыв у двери → гул и расстроенное пианино в мыслях → мотив возвращается тихо и светло."""
import subprocess
import tempfile
import wave

import numpy as np
from make_music import ROOT, SR, add, long_reverb, lowpass, reverb

N = int(50 * SR)
rng = np.random.default_rng(5)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def piano(m, dur=3.0, vel=0.6, det=0.0):
    f = hz(m) * 2 ** (det / 1200)
    t = np.arange(int(dur * SR)) / SR
    s = np.zeros(len(t))
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 9000:
            break
        a = vel ** (0.35 * (k - 1)) / k**1.35
        d = (0.9 + 0.35 * k) * (f / 260) ** 0.45
        for c in (-0.6, 0.7):  # две струны
            s += a * np.sin(2 * np.pi * fk * 2 ** (c / 1200) * t + k) * (0.7 * np.exp(-t * d) + 0.3 * np.exp(-t * d * 0.3)) / 2
    ham = lowpass(rng.standard_normal(len(t)), 1800) * np.exp(-t * 90) * 0.25
    return (s + ham) * np.minimum(1, t / 0.004) * np.clip((dur - t) / 0.25, 0, 1) * vel


def pad(ms, dur, g, a=1.0, r=1.2):
    t = np.arange(int(dur * SR)) / SR
    s = sum(np.sin(2 * np.pi * hz(m) * (1 + c) * t + m + c * 900) * (1 / k) for m in ms for c in (-0.0025, 0.002) for k in (1,)) / len(ms)
    s += 0.25 * sum(np.sin(2 * np.pi * 2 * hz(m) * t + m) for m in ms) / len(ms)
    return s * g * np.clip(t / a, 0, 1) * np.clip((dur - t) / r, 0, 1)


light, dark = np.zeros(N), np.zeros(N)


def seq(buf, t0, step, notes, vel, dur=2.6, det=None):
    for i, m in enumerate(notes):
        if m is not None:
            add(buf, piano(m, dur, vel * (1.1 if i % 4 == 0 else 0.9), det(i) if det else 0), t0 + i * step)


# D-мажор; мотив: ля-ре-ми-фа# (69 74 76 78)
seq(light, 0.2, 0.65, [62, None, 65, 64], 0.4)  # дом разрушен: ре — фа — ми
seq(light, 2.8, 0.4, [50, 57, 62, 65, 57, 62, 64, 57], 0.42)
seq(light, 6.0, 0.3, [50, 57, 62, 69, 74, 69, 62, 57], 0.5)  # дом 1
seq(light, 8.4, 0.35, [55, 62, 66, 71, 74, 71, 66, 62], 0.5)
seq(light, 11.2, 0.275, [57, 64, 69, 73, 76, 73, 69, 64], 0.58)  # дом 2
seq(light, 13.4, 0.35, [59, 66, 71, 74, 78, 74, 71, 66], 0.52)
seq(light, 16.2, 0.275, [55, 62, 67, 71, 74, 78, 79, 81], 0.64)  # дом 3
seq(light, 18.4, 0.28, [50, 57, 62, 66, 69, 74, 76, 78, 81, 78, 76], 0.68)
for t0, m in ((7.2, 69), (7.5, 74), (12.3, 76), (12.6, 81), (17.3, 83), (18.4, 86), (19.52, 90)):
    add(light, piano(m, 2.6, 0.42), t0)
for t0, ms, d, g in ((6.0, (50, 57, 62), 3, 0.10), (8.4, (55, 59, 62), 3.2, 0.12), (11.2, (57, 61, 64), 2.8, 0.15), (13.4, (59, 62, 66), 3.2, 0.15), (16.2, (55, 59, 62, 67), 2.8, 0.19), (18.4, (50, 57, 62, 66), 3.4, 0.24)):
    add(light, pad(ms, d, g, 0.7, 0.8), t0)
# обрыв музыки у порога
tt_ = np.arange(N) / SR
light *= np.clip((21.75 - tt_) / 0.18, 0, 1)

# внутри: гул и одинокие ноты
add(dark, pad((38, 45), 16.6, 0.30, 1.2, 1.0), 21.8)
add(dark, pad((38, 39), 13.0, 0.13, 3.0, 1.0), 25.2)
seq(dark, 22.6, 1.1, [62, 61], 0.4, 3.5)
wob = lambda i: -28 + 19 * np.sin(i * 2.3)  # расстроенное пианино
for t0, notes in ((25.4, [57, 62, 64, 65, 64, 62, 61]), (29.6, [58, 62, 65, 67, 65, 62, 61]), (33.8, [59, 62, 65, 68, 65, 62, 61])):
    seq(dark, t0, 0.36, notes, 0.44, 2.2, wob)
    for i in range(3):  # сердцебиение
        t = np.arange(int(0.3 * SR)) / SR
        for o, g in ((0, 0.5), (0.2, 0.32)):
            add(dark, np.sin(2 * np.pi * (62 * t + 1.2 * (1 - np.exp(-t * 20)))) * np.exp(-t * 14) * g, t0 + i * 0.85 + o)
# осознание: мотив в миноре, медленно
seq(dark, 38.0, 0.8, [57, 62, 64, 65], 0.42, 3.6)
# искренний поступок и финал
end = np.zeros(N)
seq(end, 41.5, 0.55, [62, 66, 69, 74, 69, 66, 69, 74], 0.42, 3.4)
add(end, pad((50, 57, 62), 5.4, 0.12, 2.0, 1.2), 41.6)
for m in (43, 55, 59, 62):
    add(end, piano(m, 3.2, 0.42), 45.9)
seq(end, 47.25, 0.13, [50, 57, 62, 66, 69, 74], 0.52, 3.6)
add(end, piano(78, 2.6, 0.42), 48.05)
add(end, pad((50, 57, 62, 66), 3.0, 0.2, 0.6, 0.8), 47.0)

main = reverb(light, 0.3) + 0.9 * reverb(end, 0.4)
main *= np.where(tt_ < 30, np.clip((22.3 - tt_) / 0.5, 0, 1), 1)
mono = main + long_reverb(dark, 0.6)
d = int(0.011 * SR)
wide = lowpass(mono, 5000)
L = mono + 0.22 * np.concatenate([np.zeros(d), wide[:-d]])
R = mono - 0.22 * np.concatenate([np.zeros(d), wide[:-d]])
st = np.stack([L, R], 1)
st = np.tanh(st / np.abs(st).max() * 1.3) * 0.75
with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
    with wave.open(tmp.name, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp.name, "-b:a", "192k", str(ROOT / "music/house-score.mp3")], check=True)
print("music/house-score.mp3")
