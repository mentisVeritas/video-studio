#!/usr/bin/env python3
"""Тихое «пианино» под ролик rewind-ugu: длина и пауза (на «угу») берутся из out/rewind-ugu.tl.json."""
import json, subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
tl = json.loads((ROOT / "out/rewind-ugu.tl.json").read_text())
SR = 44100
n = int(tl["total"] * SR)
buf = np.zeros(n + SR * 4)


def note(midi, start, vel):
    f = 440 * 2 ** ((midi - 69) / 12)
    t = np.arange(int(SR * 2.6)) / SR
    s = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.6 + k)) for k, a in ((1, 1), (2, 0.4), (3, 0.15), (4, 0.06)))
    s *= np.minimum(1, t / 0.008) * np.minimum(1, (t[-1] - t) / 0.1)
    i = int(start * SR)
    if i < n:
        buf[i : i + len(s)] += s * vel


# ля минор → фа → до → соль; в финале (после паузы) на октаву светлее
chords = [(45, 60, 64, 69), (41, 60, 65, 69), (48, 60, 64, 67), (43, 59, 62, 67)]
beat, bar = 0.6, 0
while bar * beat * 4 < tl["total"]:
    t0 = bar * beat * 4
    bass, a, b, c = chords[bar % 4]
    up = 12 if t0 > tl["mute"][1] else 0
    note(bass, t0, 0.5)
    for j, m in enumerate((a, b, c, b)):
        note(m + up, t0 + j * beat, 0.28 if j else 0.34)
    bar += 1

buf = buf[:n]
t = np.arange(n) / SR
m0, m1 = tl["mute"]
gain = np.clip(np.maximum((m0 - t) / 0.08, (t - m1) / 0.6), 0, 1)
buf *= gain
buf *= 0.7 / np.max(np.abs(buf))
wav = ROOT / "out/rewind-piano.wav"
with wave.open(str(wav), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-b:a", "160k", str(ROOT / "music/rewind-piano.mp3")], check=True)
wav.unlink()
