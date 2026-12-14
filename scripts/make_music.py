#!/usr/bin/env python3
"""Генератор фоновой музыки без авторских прав (синтез с нуля, numpy).

    .venv/bin/python scripts/make_music.py            # все треки в music/
    .venv/bin/python scripts/make_music.py drive 90   # один трек, 90 секунд

Треки зацикливаются (целое число тактов; кроме film-hopeful с финалом), громкость нормализуется (loudnorm -16 LUFS).
  calm-pulse    80 bpm, тёмные пэды + мягкий пульс      → glow, clean
  drive        118 bpm, бочка/хэт/бас, энергично         → kinetic
  bright-pluck 104 bpm, светлые «маримба»-арпеджио       → flat, clean
  genre-pop / genre-hiphop / genre-rock / genre-edm / genre-rnb — короткие жанровые лупы
  film-tense    90 bpm, ре минор, 24 c петля: низкий дрон, тикающие «часы», редкое
                сердцебиение, диссонансные высокие струнные. Сдержанный кино-андерскор под диалог
  film-hopeful  80 bpm, ре мажор I–V–vi–IV, ~40 c, НЕ петля: тёплый пэд, э-пиано арпеджио,
                мягкий саб и перебор; каденция → I на 33 c, финальный аккорд звенит до конца
  cave-drone    32 c петля: тёмный эмбиент пещеры — низкий дрон ре, глухой пульс раз в 2 c, далёкие
                стеклянные тоны с длинным реверберирующим хвостом, редкие капли воды
  sunrise       ~16.7 c, НЕ петля: восход, соль мажор, воздушный пэд → щипки → полное арпеджио с басом
                (с ~5.5 c), последний аккорд звенит
Кино-треки оставляют середину (речь) разреженной и держат энергию выше 150 Гц (слышно на телефоне).
"""
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 44100
ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)

NOTE = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def hz(name: str, octave: int) -> float:
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octave + 1) - 69) / 12)


def chord(root: str, minor: bool, octave: int = 3):
    r = NOTE[root] + 12 * (octave + 1)
    ints = [0, 3, 7, 12] if minor else [0, 4, 7, 12]
    return [440.0 * 2 ** ((r + i - 69) / 12) for i in ints]


def env(n, a=0.01, d=0.1, s=0.7, r=0.2):
    t = np.arange(n) / SR
    dur = n / SR
    e = np.ones(n) * s
    e[t < a] = t[t < a] / max(a, 1e-4)
    m = (t >= a) & (t < a + d)
    e[m] = 1 - (1 - s) * (t[m] - a) / max(d, 1e-4)
    rel = t > dur - r
    e[rel] *= np.clip((dur - t[rel]) / max(r, 1e-4), 0, 1)
    return e


def lowpass(x, cutoff):
    """Одно-полюсный ФНЧ."""
    from scipy.signal import lfilter

    a = np.exp(-2 * np.pi * cutoff / SR)
    return lfilter([1 - a], [1, -a], x)


def saw(f, n, detune=0.0):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for d in (-detune, 0, detune):
        ph = (t * f * (1 + d)) % 1.0
        out += 2 * ph - 1
    return out / 3


def sine(f, n, phase=0.0):
    return np.sin(2 * np.pi * f * np.arange(n) / SR + phase)


def add(buf, sig, start):
    s = int(start * SR)
    e = min(len(buf), s + len(sig))
    if s < len(buf):
        buf[s:e] += sig[: e - s]


def reverb(x, mix=0.25):
    out = x.copy()
    for delay, g in ((0.031, 0.5), (0.047, 0.45), (0.071, 0.4), (0.113, 0.33), (0.157, 0.27)):
        d = int(delay * SR)
        y = np.zeros_like(x)
        y[d:] = x[:-d] * g
        for _ in range(3):  # несколько отражений
            y[d:] += y[:-d] * g * 0.5
        out += y * mix
    return out


def kick(n=int(0.35 * SR)):
    t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9)


def hat(n=int(0.06 * SR)):
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    hp = noise - np.concatenate([[0], noise[:-1]])
    return hp * np.exp(-t * 70) * 0.35


def clap(n=int(0.2 * SR)):
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    return noise * np.exp(-t * 22) * 0.4


def pluck(f, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sine(f, n) + 0.35 * sine(2 * f, n) * np.exp(-t * 8) + 0.15 * sine(4 * f, n) * np.exp(-t * 14)
    return s * np.exp(-t * 5.5) * env(n, 0.003, 0.05, 1, 0.05)


def bars_len(bpm, bars):
    return bars * 4 * 60 / bpm


def calm_pulse(seconds):
    bpm = 80
    beat = 60 / bpm
    prog = [("A", True), ("F", False), ("C", False), ("G", False)]
    bars = max(4, round(seconds / (4 * beat) / 4) * 4)
    total = bars_len(bpm, bars)
    L = np.zeros(int(total * SR) + SR)
    R = np.zeros_like(L)
    for b in range(bars):
        root, minor = prog[b % 4]
        t0 = b * 4 * beat
        n = int(4 * beat * SR)
        pad = np.zeros(n)
        for f in chord(root, minor, 3):
            pad += saw(f, n, 0.004)
        pad = lowpass(pad, 1400) * env(n, 0.6, 0.5, 0.8, 0.8) * 0.18
        add(L, pad, t0)
        add(R, pad, t0 + 0.012)
        # мягкий пульс на каждую долю
        bass_f = chord(root, minor, 1)[0]
        for k in range(4):
            m = int(beat * 0.9 * SR)
            p = sine(bass_f, m) * np.exp(-np.arange(m) / SR * 5) * 0.18
            add(L, p, t0 + k * beat)
            add(R, p, t0 + k * beat)
        # редкие «колокольчики»
        notes = chord(root, minor, 5)
        for k in (0, 1.5, 3):
            f = notes[int((b + k * 2) % 3)]
            s = pluck(f, beat * 1.4) * 0.12
            add(L, s, t0 + k * beat)
            add(R, s * 0.7, t0 + k * beat + 0.02)
    return reverb(L, 0.35), reverb(R, 0.35), total


def drive(seconds):
    bpm = 118
    beat = 60 / bpm
    prog = [("E", True), ("C", False), ("G", False), ("D", False)]
    bars = max(4, round(seconds / (4 * beat) / 4) * 4)
    total = bars_len(bpm, bars)
    L = np.zeros(int(total * SR) + SR)
    R = np.zeros_like(L)
    k, h, c = kick(), hat(), clap()
    for b in range(bars):
        root, minor = prog[b % 4]
        t0 = b * 4 * beat
        for q in range(4):
            add(L, k * 0.55, t0 + q * beat)
            add(R, k * 0.55, t0 + q * beat)
            if q in (1, 3):
                add(L, c * 0.5, t0 + q * beat)
                add(R, c * 0.5, t0 + q * beat + 0.004)
        for e in range(8):
            hh = h * (0.9 if e % 2 else 0.5)
            add(L, hh * 0.8, t0 + e * beat / 2)
            add(R, hh, t0 + e * beat / 2 + 0.003)
        # бас восьмыми
        bf = chord(root, minor, 1)[0]
        for e in range(8):
            n = int(beat / 2 * 0.9 * SR)
            s = lowpass(saw(bf * (2 if e % 4 == 3 else 1), n, 0.002), 1000) * env(n, 0.005, 0.08, 0.6, 0.05) * 0.5
            add(L, s, t0 + e * beat / 2)
            add(R, s, t0 + e * beat / 2)
        # аккордовые «стабы» на слабые доли
        for q in (0.5, 1.5, 2.5, 3.5):
            n = int(beat * 0.3 * SR)
            st = np.zeros(n)
            for f in chord(root, minor, 4):
                st += saw(f, n, 0.006)
            st = lowpass(st, 3000) * env(n, 0.003, 0.08, 0.3, 0.05) * 0.24
            add(L, st, t0 + q * beat)
            add(R, st, t0 + q * beat + 0.01)
    return reverb(L, 0.12), reverb(R, 0.12), total


def bright_pluck(seconds):
    bpm = 104
    beat = 60 / bpm
    prog = [("C", False), ("G", False), ("A", True), ("F", False)]
    bars = max(4, round(seconds / (4 * beat) / 4) * 4)
    total = bars_len(bpm, bars)
    L = np.zeros(int(total * SR) + SR)
    R = np.zeros_like(L)
    k = kick()
    for b in range(bars):
        root, minor = prog[b % 4]
        t0 = b * 4 * beat
        notes = chord(root, minor, 4) + [chord(root, minor, 5)[1]]
        pattern = [0, 2, 1, 3, 2, 4, 3, 1]
        for e, idx in enumerate(pattern):
            s = pluck(notes[idx], beat * 0.9) * 0.24
            pan = 0.5 + 0.3 * np.sin(e)
            add(L, s * (1 - pan + 0.5), t0 + e * beat / 2)
            add(R, s * (pan + 0.5), t0 + e * beat / 2 + 0.008)
        for q in (0, 2):
            add(L, k * 0.3, t0 + q * beat)
            add(R, k * 0.3, t0 + q * beat)
        sh = hat(int(0.09 * SR)) * 0.6
        for e in range(8):
            add(L, sh * (0.5 if e % 2 == 0 else 0.9), t0 + e * beat / 2)
            add(R, sh * (0.9 if e % 2 == 0 else 0.5), t0 + e * beat / 2)
        bf = chord(root, minor, 2)[0]
        n = int(4 * beat * SR)
        bass = sine(bf, n) * env(n, 0.02, 0.4, 0.6, 0.3) * 0.22
        add(L, bass, t0)
        add(R, bass, t0)
    return reverb(L, 0.22), reverb(R, 0.22), total



# ── Жанровые лупы (для роликов про музыку): короткие, узнаваемые по характеру ──

def snare(n=int(0.25 * SR), tone=190):
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * tone * t) * np.exp(-t * 25) * 0.6
    noise = rng.standard_normal(n) * np.exp(-t * 18) * 0.5
    return body + noise


def epiano(f, dur, bright=0.3):
    n = int(dur * SR)
    t = np.arange(n) / SR
    trem = 1 + 0.15 * np.sin(2 * np.pi * 4.5 * t)
    s = sine(f, n) + bright * sine(2 * f, n) * np.exp(-t * 3) + 0.08 * sine(3 * f, n) * np.exp(-t * 6)
    return s * np.exp(-t * 1.6) * env(n, 0.005, 0.1, 1, 0.15) * trem


def chord_notes(root, kind, octave=3):
    ints = {"maj": [0, 4, 7], "min": [0, 3, 7], "maj7": [0, 4, 7, 11], "min7": [0, 3, 7, 10], "min9": [0, 3, 7, 10, 14], "5": [0, 7, 12]}[kind]
    r = NOTE[root] + 12 * (octave + 1)
    return [440.0 * 2 ** ((r + i - 69) / 12) for i in ints]


def loop(bpm, seconds):
    beat = 60 / bpm
    bars = max(4, round(seconds / (4 * beat) / 4) * 4)
    total = bars_len(bpm, bars)
    L = np.zeros(int(total * SR) + 2 * SR)
    return beat, bars, total, L, L.copy()


def genre_pop(seconds):
    beat, bars, total, L, R = loop(118, seconds)
    prog = [("C", "maj"), ("G", "maj"), ("A", "min"), ("F", "maj")]
    k, c, h = kick(), clap(), hat()
    for b in range(bars):
        t0 = b * 4 * beat
        root, kind = prog[b % 4]
        for q in range(4):
            for X in (L, R):
                add(X, k * 0.38, t0 + q * beat)
            if q in (1, 3):
                add(L, c * 0.45, t0 + q * beat)
                add(R, c * 0.45, t0 + q * beat + 0.005)
            add(L, h * 0.6, t0 + q * beat + beat / 2)
            add(R, h * 0.7, t0 + q * beat + beat / 2)
        # яркие аккорды-«стабы» ритмом 3-3-2
        for pos in (0, 1.5, 3):
            n = int(beat * 0.45 * SR)
            st = sum(saw(f, n, 0.005) for f in chord_notes(root, kind, 4))
            st = lowpass(st, 3500) * env(n, 0.003, 0.1, 0.4, 0.08) * 0.36
            add(L, st, t0 + pos * beat)
            add(R, st, t0 + pos * beat + 0.008)
        bf = chord_notes(root, kind, 2)[0]
        for e in range(8):
            n = int(beat / 2 * 0.85 * SR)
            add(L, sine(bf, n) * env(n, 0.005, 0.05, 0.8, 0.05) * 0.22, t0 + e * beat / 2)
            add(R, sine(bf, n) * env(n, 0.005, 0.05, 0.8, 0.05) * 0.22, t0 + e * beat / 2)
        # хук: простая мелодия
        notes = chord_notes(root, kind, 5)
        for e, idx in enumerate([0, 1, 2, 1]):
            pl = pluck(notes[idx], beat * 0.8) * 0.32
            add(L, pl, t0 + e * beat + beat * 0.25)
            add(R, pl * 0.8, t0 + e * beat + beat * 0.25 + 0.01)
    return reverb(L, 0.18), reverb(R, 0.18), total


def genre_hiphop(seconds):
    beat, bars, total, L, R = loop(88, seconds)
    prog = [("A", "min7"), ("D", "min7"), ("F", "maj7"), ("E", "min7")]
    k, sn, h = kick(), snare(), hat()
    swing = 0.06
    for b in range(bars):
        t0 = b * 4 * beat
        root, kind = prog[b % 4]
        for pos in (0, 1.75, 2.5):  # бум-бэп
            for X in (L, R):
                add(X, k * 0.5, t0 + pos * beat)
        for pos in (1, 3):
            add(L, sn * 0.45, t0 + pos * beat)
            add(R, sn * 0.45, t0 + pos * beat + 0.004)
        for e in range(8):
            off = swing if e % 2 else 0
            add(L, h * (0.35 if e % 2 else 0.5), t0 + e * beat / 2 + off)
            add(R, h * (0.45 if e % 2 else 0.4), t0 + e * beat / 2 + off)
        for f in chord_notes(root, kind, 3):
            ep = lowpass(epiano(f, beat * 3.8, 0.25), 2600) * 0.3
            add(L, ep, t0 + 0.01)
            add(R, ep, t0 + 0.025)
        bf = chord_notes(root, kind, 1)[0]
        for pos, ln in ((0, 1.6), (2.5, 1.2)):
            n = int(ln * beat * SR)
            add(L, sine(bf, n) * env(n, 0.01, 0.2, 0.7, 0.1) * 0.3, t0 + pos * beat)
            add(R, sine(bf, n) * env(n, 0.01, 0.2, 0.7, 0.1) * 0.3, t0 + pos * beat)
    # лёгкий «винил»
    crackle = rng.standard_normal(len(L)) * (rng.random(len(L)) > 0.9995) * 0.25
    return reverb(L, 0.12) + crackle, reverb(R, 0.12) + crackle, total


def genre_rock(seconds):
    beat, bars, total, L, R = loop(140, seconds)
    prog = ["E", "C", "D", "A"]
    k, sn, h = kick(), snare(tone=210), hat()
    for b in range(bars):
        t0 = b * 4 * beat
        root = prog[b % 4]
        for pos in (0, 2, 2.5):
            for X in (L, R):
                add(X, k * 0.7, t0 + pos * beat)
        for pos in (1, 3):
            add(L, sn * 0.55, t0 + pos * beat)
            add(R, sn * 0.55, t0 + pos * beat)
        for e in range(8):
            add(L, h * 0.45, t0 + e * beat / 2)
            add(R, h * 0.5, t0 + e * beat / 2 + 0.003)
        if b % 4 == 0:  # тарелка в начале фразы (одна, без повторов)
            n = int(1.2 * SR)
            cr = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 3) * 0.12
            add(L, cr, t0)
            add(R, cr, t0 + 0.01)
        # гитара: пауэр-аккорды с перегрузом, восьмые с приглушением
        notes = chord_notes(root, "5", 2)
        for e in range(8):
            ln = beat / 2 * (0.95 if e in (0, 3, 6) else 0.5)
            n = int(ln * SR)
            g = sum(saw(f, n, 0.004) for f in notes)
            g = np.tanh(g * 6) * env(n, 0.003, 0.05, 0.8, 0.03)
            g = lowpass(g, 3200) * 0.34
            add(L, g, t0 + e * beat / 2)
            add(R, g, t0 + e * beat / 2 + 0.012)
        bf = notes[0] / 2
        n = int(4 * beat * SR)
        bass = np.tanh(saw(bf, n) * 2) * 0.18
        add(L, lowpass(bass, 400), t0)
        add(R, lowpass(bass, 400), t0)
    return reverb(L, 0.1), reverb(R, 0.1), total


def genre_edm(seconds):
    beat, bars, total, L, R = loop(126, seconds)
    prog = [("A", "min"), ("F", "maj"), ("C", "maj"), ("G", "maj")]
    k, c, h = kick(), clap(), hat(int(0.12 * SR))
    tt = np.arange(len(L)) / SR
    # сайдчейн: громкость пэда «качается» от бочки
    phase = (tt % beat) / beat
    side = np.clip(phase * 3, 0.25, 1.0)
    pad_L = np.zeros_like(L)
    pad_R = np.zeros_like(R)
    for b in range(bars):
        t0 = b * 4 * beat
        root, kind = prog[b % 4]
        for q in range(4):
            for X in (L, R):
                add(X, k * 0.55, t0 + q * beat)
            if q in (1, 3):
                add(L, c * 0.4, t0 + q * beat)
                add(R, c * 0.4, t0 + q * beat)
            add(L, h * 0.5, t0 + q * beat + beat / 2)
            add(R, h * 0.6, t0 + q * beat + beat / 2)
        n = int(4 * beat * SR)
        pad = sum(saw(f, n, 0.012) for f in chord_notes(root, kind, 3) + chord_notes(root, kind, 4))
        pad = lowpass(pad, 2600) * env(n, 0.05, 0.2, 0.9, 0.1) * 0.18
        add(pad_L, pad, t0)
        add(pad_R, pad, t0 + 0.015)
        notes = chord_notes(root, kind, 5)
        for e in range(16):  # арпеджио шестнадцатыми
            pl = pluck(notes[[0, 1, 2, 1][e % 4]], beat * 0.3) * 0.17
            add(L if e % 2 else R, pl, t0 + e * beat / 4)
        bf = chord_notes(root, kind, 1)[0]
        for q in range(4):
            m = int(beat / 2 * SR)
            add(L, saw(bf, m) * env(m, 0.005, 0.1, 0.5, 0.05) * 0.18, t0 + q * beat + beat / 2)
            add(R, saw(bf, m) * env(m, 0.005, 0.1, 0.5, 0.05) * 0.18, t0 + q * beat + beat / 2)
    L += pad_L * side
    R += pad_R * side
    return reverb(L, 0.2), reverb(R, 0.2), total


def genre_rnb(seconds):
    beat, bars, total, L, R = loop(72, seconds)
    prog = [("F", "maj7"), ("E", "min7"), ("D", "min9"), ("C", "maj7")]
    k, sn, h = kick(), clap(int(0.12 * SR)), hat()
    for b in range(bars):
        t0 = b * 4 * beat
        root, kind = prog[b % 4]
        for pos in (0, 2.25, 2.75):
            for X in (L, R):
                add(X, k * 0.4, t0 + pos * beat)
        for pos in (1, 3):
            add(L, sn * 0.3, t0 + pos * beat)
            add(R, sn * 0.3, t0 + pos * beat + 0.01)
        for e in range(16):
            add(L if e % 2 else R, h * (0.25 if e % 4 else 0.4), t0 + e * beat / 4)
        for f in chord_notes(root, kind, 3):
            ep = lowpass(epiano(f, beat * 3.9, 0.35), 3000) * 0.28
            add(L, ep, t0)
            add(R, ep, t0 + 0.02)
        bf = chord_notes(root, kind, 1)[0]
        n = int(3.5 * beat * SR)
        add(L, sine(bf, n) * env(n, 0.02, 0.3, 0.7, 0.3) * 0.25, t0)
        add(R, sine(bf, n) * env(n, 0.02, 0.3, 0.7, 0.3) * 0.25, t0)
        # мягкая «вокальная» линия с вибрато, через такт
        if b % 2 == 1:
            top = chord_notes(root, kind, 5)
            for e, idx in enumerate([2, 1, 0]):
                n = int(beat * 1.1 * SR)
                tt = np.arange(n) / SR
                f = top[idx]
                ph = 2 * np.pi * np.cumsum(f * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * tt))) / SR
                v = np.sin(ph) * env(n, 0.08, 0.2, 0.7, 0.3) * 0.18
                add(L, v, t0 + e * beat * 1.2 + 0.3)
                add(R, v, t0 + e * beat * 1.2 + 0.32)
    return reverb(L, 0.3), reverb(R, 0.3), total


# ── Кино-андерскор (для сюжетных роликов с диалогом): середина оставлена под речь ──

def _periodic(f, total):
    """Частота с целым числом периодов на длину петли — непрерывный осциллятор без щелчка на стыке."""
    return max(1, round(f * total)) / total


def _runs(seq):
    """[(a), (a), (b)] → [(a, start_idx, len)] — склейка одинаковых аккордов подряд."""
    out = []
    for i, x in enumerate(seq):
        if out and out[-1][0] == x:
            out[-1][2] += 1
        else:
            out.append([x, i, 1])
    return out


def film_tense(seconds):
    """Ре минор, 90 bpm, цикл 9 тактов = 24 c: дрон, «часы», редкое сердцебиение, диссонансные струнные."""
    bpm = 90
    beat = 60 / bpm
    bar = 4 * beat
    cyc = [("D", "min"), ("D", "min"), ("A#", "maj"), ("D", "min"), ("D", "min"), ("G", "min"), ("D", "min"), ("D#", "maj"), ("A", "maj")]
    cycles = max(1, round(seconds / (len(cyc) * bar)))
    bars = cycles * len(cyc)
    total = bars * bar
    n = int(total * SR)
    L = np.zeros(n + 3 * SR)
    R = np.zeros_like(L)
    r = np.random.default_rng(11)

    # дрон: пила D2/A2/D3 + синус D1, считаем на 2 петли и берём вторую (фильтр в установившемся режиме)
    t2 = np.arange(2 * n) / SR
    drone = np.zeros(2 * n)
    for f, g in ((hz("D", 2), 0.2), (hz("A", 2), 0.25), (hz("D", 3), 0.3), (hz("A", 3), 0.12)):
        for d in (-0.003, 0.0, 0.003):
            drone += g * (2 * ((t2 * _periodic(f * (1 + d), total)) % 1.0) - 1)
    lfo = 0.5 - 0.5 * np.cos(2 * np.pi * t2 * (2 * cycles) / total)  # фильтр «дышит», период 12 c
    dark = lowpass(lowpass(drone, 260), 260)
    bright = lowpass(lowpass(drone, 800), 800)
    sub = 0.1 * np.sin(2 * np.pi * _periodic(hz("D", 1), total) * t2)
    dr = (dark * (1 - lfo) + bright * lfo + sub)[n:] * 0.2
    L[:n] += dr
    R[:n] += dr

    # тёмный пэд по аккордам (одинаковые подряд — одной нотой)
    seq = [cyc[b % len(cyc)] for b in range(bars)]
    for (root, kind), b0, ln in _runs(seq):
        m = int((ln * bar + 1.4) * SR)
        pad = sum(saw(f, m, 0.004) for f in chord_notes(root, kind, 3))
        pad = lowpass(lowpass(pad, 900), 1300) * env(m, 1.2, 0.4, 0.85, 1.4) * 0.14
        add(L, pad, b0 * bar)
        add(R, pad, b0 * bar + 0.017)

    # «часы»: приглушённые тик-так на каждую долю
    def tick(f):
        m = int(0.05 * SR)
        t = np.arange(m) / SR
        click = r.standard_normal(m) * np.exp(-t * 500)
        click = lowpass(click - lowpass(click, 1800), 5000)
        return np.sin(2 * np.pi * f * t) * np.exp(-t * 110) * 0.6 + click * 0.5

    tk, tc = tick(1750), tick(1320)
    for b in range(bars):
        for q in range(4):
            s = (tk if q % 2 == 0 else tc) * (0.22 if q % 2 == 0 else 0.17)
            add(L, s * 1.1, b * bar + q * beat)
            add(R, s * 0.8, b * bar + q * beat + 0.002)

    # сердцебиение «тук-тук»: раз в такт, в двух последних тактах цикла — чаще
    def thump(f0, g):
        m = int(0.4 * SR)
        t = np.arange(m) / SR
        f = f0 * (1 + 0.9 * np.exp(-t * 28))
        ph = 2 * np.pi * np.cumsum(f) / SR
        body = np.tanh(3 * np.sin(ph) * np.exp(-t * 12)) * 0.8  # сатурация → гармоники, слышно на телефоне
        knock = lowpass(r.standard_normal(m), 420) * np.exp(-t * 45) * 2.5
        return (body + knock) * g

    lub, dub = thump(58, 0.16), thump(54, 0.11)
    for b in range(bars):
        k = b % len(cyc)
        hits = (0, 2) if k in (7, 8) else (0,)
        for q in hits:
            add(L, lub, b * bar + q * beat)
            add(R, lub, b * bar + q * beat)
            add(L, dub, b * bar + q * beat + 0.26)
            add(R, dub, b * bar + q * beat + 0.26)

    # редкие диссонансные «струнные» в верхнем регистре (малая секунда), нарастают и обрываются мягко
    def strings(freqs, dur, g):
        m = int(dur * SR)
        t = np.arange(m) / SR
        s = np.zeros(m)
        for i, f in enumerate(freqs):
            vib = 1 + 0.004 * np.sin(2 * np.pi * 5.1 * t + i * 1.7)
            for d in (-0.0025, 0.002):
                ph = np.cumsum(f * (1 + d) * vib) / SR
                s += 2 * (ph % 1.0) - 1
        s = lowpass(lowpass(s, 3800), 3800)
        s = s - lowpass(lowpass(s, 600), 600)
        e = (t / dur) ** 2.2
        rel = t > dur - 0.6
        e[rel] *= (dur - t[rel]) / 0.6
        return s * e * g

    for c in range(cycles):
        base = c * len(cyc) * bar
        sw1 = strings([hz("A", 5), hz("A#", 5)], 2 * bar, 0.075)
        add(L, sw1, base + 3 * bar)
        add(R, sw1 * 0.7, base + 3 * bar + 0.011)
        sw2 = strings([hz("D", 6), hz("D#", 6), hz("A", 5)], 1.8 * bar, 0.065)
        add(L, sw2 * 0.7, base + 7 * bar)
        add(R, sw2, base + 7 * bar + 0.013)

    return reverb(L, 0.4), reverb(R, 0.4), total


def film_hopeful(seconds):
    """Ре мажор, 80 bpm, I–V–vi–IV: пэд, э-пиано арпеджио, мягкий саб, перебор; финал — аккорд звенит ~7 c.

    Не петля: каденция vi–IV–V → I приходится на 33 c, дальше аккорд затухает (≈40.5 c при seconds=40).
    """
    bpm = 80
    beat = 60 / bpm
    bar = 4 * beat
    cyc = [[("D", "maj")], [("A", "maj")], [("B", "min")], [("G", "maj")]]
    extra = max(0, round((seconds - 40) / (4 * bar)))
    plan = cyc * (2 + extra) + [[("D", "maj")], [("B", "min")], [("G", "maj"), ("A", "maj")]]
    end_t = len(plan) * bar
    ring = 7.5
    total = end_t + ring
    n = int(total * SR)
    L = np.zeros(n + 2 * SR)
    R = np.zeros_like(L)
    r = np.random.default_rng(23)
    k = lowpass(kick(), 400)
    sh = None

    for b, chords in enumerate(plan):
        seg = 4 / len(chords)  # долей на аккорд
        lvl = min(1.0, 0.55 + 0.06 * b)
        for ci, (root, kind) in enumerate(chords):
            t0 = b * bar + ci * seg * beat
            sl = seg * beat
            # тёплый пэд: фильтрованная пила + синусы октавой выше
            m = int((sl + 1.0) * SR)
            notes = chord_notes(root, kind, 3)
            pad = lowpass(lowpass(sum(saw(f, m, 0.005) for f in notes), 1100), 1600) * 0.7
            pad += sum(sine(2 * f, m) for f in notes) * 0.18
            att = 2.5 if b == 0 else 0.5
            pad = pad * env(m, att, 0.3, 0.85, 1.0) * 0.085 * lvl
            add(L, pad, t0)
            add(R, pad, t0 + 0.014)
            # арпеджио э-пиано: первые 2 такта четвертями, дальше восьмыми
            arp = chord_notes(root, kind, 4) + [chord_notes(root, kind, 5)[0]]
            step = 1.0 if b < 2 else 0.5
            pat = [0, 2, 3, 1] if b < 2 else [0, 1, 2, 3, 2, 1, 2, 1]
            cnt = int(seg / step)
            for e in range(cnt):
                f = arp[pat[e % len(pat)]]
                ep = lowpass(epiano(f, beat * 1.8, 0.22), 2600) * 0.10 * (1.0 if e % 2 == 0 else 0.8)
                pan = 0.5 + 0.25 * np.sin(e * 1.3 + b)
                add(L, ep * (1.2 - pan), t0 + e * step * beat)
                add(R, ep * (0.2 + pan), t0 + e * step * beat + 0.006)
            # мягкий саб (с 2-й гармоникой, чтобы был слышен на телефоне)
            if b >= 4:
                bf = chord_notes(root, kind, 2)[0]
                bs = (sine(bf, m) + 0.5 * sine(2 * bf, m)) * env(m, 0.05, 0.4, 0.7, 0.8) * 0.05
                add(L, bs, t0)
                add(R, bs, t0)
        # пульс: тихая бочка на 1 и 3 и шейкер — с середины
        if 4 <= b:
            for q in (0, 2):
                add(L, k * 0.06, b * bar + q * beat)
                add(R, k * 0.06, b * bar + q * beat)
        if 6 <= b:
            for e in range(8):
                m = int(0.08 * SR)
                t = np.arange(m) / SR
                x = r.standard_normal(m)
                x = (x - lowpass(x, 4000)) * np.exp(-t * 50) * (0.07 if e % 2 else 0.035)
                add(L if e % 2 else R, x, b * bar + e * beat / 2)
        # перебор-мелодия в верхнем регистре
        if 4 <= b:
            top = chord_notes(chords[0][0], chords[0][1], 5) + [chord_notes(chords[0][0], chords[0][1], 6)[0]]
            figure = [(0, 2), (1.5, 1), (2.5, 3), (3, 2)] if b % 2 == 0 else [(0, 1), (1, 2), (2, 0), (3.5, 1)]
            if len(chords) > 1:
                figure = [(0, 2), (1, 1)]
            for pos, idx in figure:
                pl = pluck(top[idx], beat * 1.6) * 0.07
                add(L, pl * 0.8, b * bar + pos * beat)
                add(R, pl, b * bar + pos * beat + 0.012)
        if len(chords) > 1:  # каденция: вторая половина такта — V, верх на V
            topv = chord_notes("A", "maj", 5)
            for pos, idx in ((2, 1), (3, 2)):
                pl = pluck(topv[idx], beat * 1.6) * 0.07
                add(L, pl * 0.8, b * bar + pos * beat)
                add(R, pl, b * bar + pos * beat + 0.012)

    # финал: D(add9), раскатанный аккорд + саб + «искры» сверху, долго звенит
    m = int(ring * SR)
    notes = [hz("D", 3), hz("A", 3), hz("F#", 4), hz("A", 4), hz("E", 5)]
    pad = lowpass(lowpass(sum(saw(f, m, 0.005) for f in notes), 1200), 1600) * 0.6 + sum(sine(f, m) for f in notes) * 0.25
    pad = pad * env(m, 0.4, 0.8, 0.75, 4.5) * 0.09
    add(L, pad, end_t)
    add(R, pad, end_t + 0.014)
    for i, f in enumerate([hz("D", 3), hz("A", 3), hz("D", 4), hz("F#", 4), hz("A", 4), hz("D", 5)]):
        ep = lowpass(epiano(f, ring - 0.5, 0.25), 3000) * 0.11
        add(L, ep * (1.1 - i * 0.08), end_t + i * 0.07)
        add(R, ep * (0.7 + i * 0.08), end_t + i * 0.07 + 0.006)
    bs = (sine(hz("D", 2), m) + 0.5 * sine(hz("D", 3), m)) * env(m, 0.05, 1.0, 0.6, 4.0) * 0.06
    add(L, bs, end_t)
    add(R, bs, end_t)
    add(L, k * 0.07, end_t)
    add(R, k * 0.07, end_t)
    for dt, f in ((0.6, hz("A", 5)), (1.0, hz("D", 6)), (1.5, hz("F#", 6)), (2.3, hz("E", 6))):
        pl = pluck(f, 2.5) * 0.06
        add(L, pl, end_t + dt)
        add(R, pl * 0.8, end_t + dt + 0.015)

    L, R = reverb(L, 0.32), reverb(R, 0.32)
    fade = int(1.5 * SR)
    for X in (L, R):
        X[n - fade : n] *= np.linspace(1, 0, fade) ** 2
        X[n:] = 0
    return L, R, total


def _comb(x, d, g):
    """Гребенчатый фильтр y[n] = x[n-d] + g·y[n-d], поблочно (блок = d отсчётов) — быстро."""
    n = len(x)
    nb = -(-n // d) + 1
    xb = np.zeros(nb * d)
    xb[d : d + n] = x
    xb = xb.reshape(nb, d)
    yb = np.zeros_like(xb)
    for k in range(1, nb):
        yb[k] = xb[k] + g * yb[k - 1]
    return yb.reshape(-1)[:n]


def long_reverb(x, mix=0.5, decay=0.72, damp=2200, seed=3):
    """Далёкий «пещерный» реверб: 6 гребенчатых фильтров с длинными задержками (0.2–0.7 c) и затуханием ВЧ.
    Хвост тянется 3–5 c; сухой сигнал сохраняется."""
    r = np.random.default_rng(seed)
    src = lowpass(x, damp)
    wet = np.zeros_like(x)
    for dl in (0.211, 0.297, 0.383, 0.467, 0.571, 0.683):
        d = int(dl * SR * (1 + r.uniform(-0.02, 0.02)))
        wet += _comb(src, d, decay ** (dl / 0.3))
    wet = lowpass(wet, damp) / 6
    return x + wet * mix


def cave_drone(seconds):
    """Тёмный эмбиент пещеры, ~32 c петля: низкий дрон D (саб + фильтрованная пила, фильтр дышит, период 16 c),
    медленный глухой пульс раз в 2 c, далёкие стеклянные тоны ре минора с длинным реверберирующим хвостом,
    редкие капли воды. Середина (речь) почти пустая, энергия дрона выше 150 Гц — слышно на телефоне."""
    period = 2.0
    pulses = max(8, round(seconds / period / 4) * 4)
    total = pulses * period
    n = int(total * SR)
    L = np.zeros(n + 6 * SR)
    R = np.zeros_like(L)
    r = np.random.default_rng(31)

    # дрон: считаем 2 петли, берём вторую (фильтр в установившемся режиме)
    t2 = np.arange(2 * n) / SR
    for ch, X in enumerate((L, R)):
        drone = np.zeros(2 * n)
        for f, g in ((hz("D", 2), 0.18), (hz("A", 2), 0.18), (hz("D", 3), 0.22), (hz("A", 3), 0.10), (hz("F", 3), 0.06)):
            for d in (-0.004, 0.0, 0.004):
                ff = _periodic(f * (1 + d + 0.001 * ch), total)
                drone += g * (2 * ((t2 * ff) % 1.0) - 1)
        lfo = 0.5 - 0.5 * np.cos(2 * np.pi * t2 * 2 / total + ch * 0.8)  # период = половина петли (16 c)
        dark = lowpass(lowpass(drone, 300), 360)
        bright = lowpass(lowpass(drone, 850), 1000)
        sub = 0.08 * np.sin(2 * np.pi * _periodic(hz("D", 1), total) * t2) + 0.05 * np.sin(2 * np.pi * _periodic(hz("D", 2), total) * t2)
        X[:n] += (dark * (1 - lfo) + bright * lfo + sub)[n:] * 0.32

    # медленный пульс: глухой низкий «удар» (как сердце камня), раз в 2 c, каждый 4-й — чуть сильнее
    m = int(1.6 * SR)
    t = np.arange(m) / SR
    f = 46 + 30 * np.exp(-t * 14)
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
    thump += 0.6 * np.sin(2 * np.pi * np.cumsum(2 * f + 30) / SR) * np.exp(-t * 7)  # 2-я гармоника для телефона
    thump = lowpass(thump * env(m, 0.012, 0.1, 1, 0.3), 500)
    for k in range(pulses):
        g = 0.24 if k % 4 == 0 else 0.15
        add(L, thump * g, k * period)
        add(R, thump * g, k * period + 0.004)

    # далёкие стеклянные тоны (медленная атака, ре минор, иногда секунда — тревожно)
    glass = [(1.0, "A", 4), (5.0, "F", 4), (9.0, "E", 5), (13.0, "D", 5), (17.0, "A", 4), (21.0, "C", 5), (25.0, "D#", 5), (29.0, "D", 5)]
    for at, nm, octv in glass:
        if at >= total:
            continue
        fr = hz(nm, octv)
        m = int(3.8 * SR)
        tt_ = np.arange(m) / SR
        tone = (np.sin(2 * np.pi * fr * tt_) + 0.3 * np.sin(2 * np.pi * 2.005 * fr * tt_) + 0.1 * np.sin(2 * np.pi * 3.01 * fr * tt_))
        tone *= env(m, 1.4, 0.6, 0.6, 1.6) * (1 + 0.08 * np.sin(2 * np.pi * 3.2 * tt_)) * 0.08
        pan = 0.5 + 0.35 * np.sin(at * 1.3)
        add(L, tone * (1.2 - pan), at)
        add(R, tone * (0.2 + pan), at + 0.011)

    # капли воды: короткий «бульк» с подъёмом тона
    for at in (3.4, 11.7, 19.2, 26.6):
        if at >= total:
            continue
        m = int(0.08 * SR)
        tt_ = np.arange(m) / SR
        f0 = r.uniform(900, 1500)
        drip = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.2 * tt_ / 0.08)) / SR) * np.exp(-tt_ * 60) * env(m, 0.001, 0.01, 1, 0.01)
        pan = r.uniform(0.15, 0.85)
        add(L, drip * 0.08 * (1.2 - pan), at)
        add(R, drip * 0.08 * (0.2 + pan), at)

    # далёкий реверб (хвост из-за конца петли write() переносит в начало)
    L = long_reverb(L, 0.55, seed=3)
    R = long_reverb(R, 0.55, seed=4)
    return L, R, total


def sunrise(seconds):
    """Восход: соль мажор, 72 bpm, G(add9) – D/F# – Em7 – Cmaj7 – G, ~16.7 c, НЕ петля.
    Нарастает: 0–1 c воздушный пэд, с ~1 c редкие высокие щипки, с ~5.5 c полное арпеджио, бас и колокольчики
    (под «Потом солнце»), последний аккорд звенит. Тёплый, светлый, без ударных."""
    bpm = 72
    beat = 60 / bpm
    bar = 4 * beat
    plan = [("G", [0, 4, 7, 14]), ("D", [0, 4, 7, 12]), ("E", [0, 3, 7, 10]), ("C", [0, 4, 7, 11]), ("G", [0, 4, 7, 14])]
    end_t = 4 * bar
    total = end_t + bar + 0.6
    n = int(total * SR)
    L = np.zeros(n + 6 * SR)
    R = np.zeros_like(L)
    r = np.random.default_rng(41)

    def notes(root, ints, octave):
        base = NOTE[root] + 12 * (octave + 1)
        return [440.0 * 2 ** ((base + i - 69) / 12) for i in ints]

    for b, (root, ints) in enumerate(plan):
        t0 = b * bar
        last = b == len(plan) - 1
        sl = (bar + 0.6) if last else bar
        m = int((sl + 1.2) * SR)
        lvl = [0.55, 0.75, 0.95, 1.0, 1.0][b]
        # воздушный пэд: мягкая пила + синусы октавой выше + «дыхание» (фильтрованный шум по тонам аккорда)
        ns = notes(root, ints, 3)
        if root == "D":
            ns = [hz("F#", 2)] + ns  # D/F#: бас на терции
        pad = lowpass(lowpass(sum(saw(f, m, 0.006) for f in ns), 1500), 2200) * 0.6
        pad += sum(sine(2 * f, m) for f in ns) * 0.22
        air = r.standard_normal(m)
        air = lowpass(air - lowpass(air, 2500), 7000) * 0.05
        att = 2.2 if b == 0 else 0.6
        e = env(m, att, 0.4, 0.85, 1.2 if not last else 3.5)
        pad = pad * e * 0.09 * lvl
        add(L, pad + air * e * lvl, t0)
        add(R, pad + np.roll(air, 517) * e * lvl, t0 + 0.013)
        # щипки: такт 0 — редкие высокие четверти (с 1-й доли второй половины), дальше восьмые арпеджио
        top = notes(root, ints, 5)
        if b == 0:
            pat = [(1.2, 2), (2.0, 3), (3.0, 1), (3.5, 2)]
        elif b == 1:
            pat = [(q * 0.5, [0, 2, 3, 1][q % 4]) for q in range(0, 8, 1) if q % 2 == 0] + [(3.5, 3)]
        elif not last:
            pat = [(q * 0.5, [0, 1, 2, 3, 2, 1, 2, 3][q]) for q in range(8)]
        else:
            pat = [(0, 0), (0.08, 1), (0.16, 2), (0.24, 3)]  # раскатанный финальный аккорд
        for k, (pos, idx) in enumerate(pat):
            f = top[idx % len(top)]
            pl = pluck(f, beat * 1.8) * (0.10 if b else 0.08) * (1.0 if k % 2 == 0 else 0.8)
            pan = 0.5 + 0.3 * np.sin(k * 1.7 + b)
            add(L, pl * (1.2 - pan), t0 + pos * beat)
            add(R, pl * (0.2 + pan), t0 + pos * beat + 0.007)
        # бас и колокольчики — с 2-го такта (≈ 5.5 c и дальше)
        if b >= 1:
            bf = hz("F#", 2) if root == "D" else notes(root, [0], 2)[0]
            bs = (sine(bf, m) + 0.45 * sine(2 * bf, m)) * env(m, 0.08, 0.5, 0.7, 1.2 if not last else 3.5) * 0.035 * lvl
            add(L, bs, t0)
            add(R, bs, t0)
        if b >= 2:
            hi = notes(root, ints, 6)
            for k, pos in enumerate((0.0, 1.5, 2.5) if not last else (0.4, 1.0)):
                bl = pluck(hi[(k + b) % len(hi)], 2.2) * 0.035
                add(L, bl * 0.7, t0 + pos * beat + 0.02)
                add(R, bl, t0 + pos * beat)

    L, R = reverb(L, 0.38), reverb(R, 0.38)
    L, R = long_reverb(L, 0.25, decay=0.6, damp=4000, seed=5), long_reverb(R, 0.25, decay=0.6, damp=4000, seed=6)
    fade_n = int(1.6 * SR)
    for X in (L, R):
        X[n - fade_n : n] *= np.linspace(1, 0, fade_n) ** 2
        X[n:] = 0
    return L, R, total


TRACKS = {
    "calm-pulse": calm_pulse,
    "drive": drive,
    "bright-pluck": bright_pluck,
    "genre-pop": genre_pop,
    "genre-hiphop": genre_hiphop,
    "genre-rock": genre_rock,
    "genre-edm": genre_edm,
    "genre-rnb": genre_rnb,
    "film-tense": film_tense,
    "film-hopeful": film_hopeful,
    "cave-drone": cave_drone,
    "sunrise": sunrise,
}

# Длина по умолчанию, если не задана в командной строке
DEFAULT_SECONDS = {"film-tense": 24, "film-hopeful": 40, "cave-drone": 32, "sunrise": 16}


def write(name, seconds):
    L, R, total = TRACKS[name](seconds)
    n = int(total * SR)
    # хвост реверба переносим в начало — петля без щелчка
    tail = len(L) - n
    L[:tail] += L[n:]
    R[:tail] += R[n:]
    L, R = L[:n], R[:n]
    st = np.stack([L, R], axis=1)
    st /= max(1e-9, np.abs(st).max()) / 0.9
    pcm = (st * 32767).astype("<i2")
    out = ROOT / "music" / f"{name}.mp3"
    out.parent.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", tmp.name, "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "192k", str(out)],
            check=True,
        )
    print(f"{out.relative_to(ROOT)}  {total:.1f} c")


if __name__ == "__main__":
    names = [sys.argv[1]] if len(sys.argv) > 1 else list(TRACKS)
    for nm in names:
        secs = float(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_SECONDS.get(nm, 64)
        write(nm, secs)
