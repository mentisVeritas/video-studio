#!/usr/bin/env python3
"""Короткие звуковые эффекты без авторских прав (синтез с нуля, numpy) → music/sfx-*.mp3.

    .venv/bin/python scripts/make_sfx.py            # все эффекты
    .venv/bin/python scripts/make_sfx.py ring sms   # выборочно

44.1 кГц, стерео, пик −3 dBFS (без loudnorm: для коротких звуков LUFS не имеет смысла).
Детерминированно: у каждого эффекта свой фиксированный seed.
В сценарии: "sfx": [{"file": "sfx-ring.mp3", "at": 5.2, "volume": 0.8}]  (at — абсолютные секунды).

  low-hit  ≈3 c   низкий кино-удар с длинным хвостом (саб + плотное тело + рокот)
  ring     4.5 c  нейтральный рингтон смартфона: «маримба», мотив 2 такта ×2
  sms      0.6 c  уведомление: два мягких колокольчика вверх
  tap      0.08 c мягкий щелчок клавиши (для набора повторять)
  success  0.8 c  «оплата прошла»: светлое мажорное арпеджио
  rewind   3.5 c  VHS-перемотка: визг с растущим тоном, «каша» голосов, шипение плёнки, мотор, щелчок в конце
  alert    0.7 c  мягкое предупреждение: два нисходящих тона
  stop     0.6 c  твёрдый низкий «отказ/заблокировано»
  hangup   1.2 c  конец звонка: три коротких гудка 425 Гц
  whoosh   0.8 c  мягкий проход воздуха слева направо
  chat     0.25 c «пузырёк» сообщения в чате
  fire     8 c    костёр, бесшовная петля: мягкий гул + шипение + треск (стыковать подряд, обрезать "dur")
  chain    1.9 c  кандалы раскрылись, цепь звеньями падает на камень
  wind     6 c    улица: тёплый воздух, шелест, птицы; появление/затухание по 1.5 c (стыковать внахлёст 1.5 c)
  wind-end 3.6 c  то же коротко: появление 0.6 c, затухание 1.6 c (финал ролика)
  ignite   2.2 c  чирк спички, вспышка, тихое пламя свечи
  wood-build 1.9 c доски встают на место, стук с ускорением · knock 0.8 c один удар по доске
  boxes    0.9 c  коробки упали · creak 1.5 c скрип двери · crack 1.3 c дерево треснуло
  rain     3.4 c  дождь · claps 2 c четыре хлопка (шаг 0.5 c) · tear 0.5 c рвётся бумага
  swell    3.4 c  нарастание к ослепляющему свету (пик на 1.7 c, без удара), мягкий спад
"""
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, istft, lfilter, sosfilt, stft

SR = 44100
ROOT = Path(__file__).resolve().parent.parent
PEAK = 10 ** (-3.5 / 20)  # −3 dBFS с запасом 0.5 дБ на перерегулирование mp3

NOTE = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def hz(name, octave):
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octave + 1) - 69) / 12)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def sine(f, n, phase=0.0):
    return np.sin(2 * np.pi * f * np.arange(n) / SR + phase)


def sweep(f, phase=0.0):
    """Синус с переменной частотой f[t] (массив)."""
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)


def fade(n, a=0.003, r=0.01):
    """Короткие края, чтобы не было щелчков."""
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lp(x, cutoff, order=2):
    return sosfilt(butter(order, cutoff, "low", fs=SR, output="sos"), x)


def hp(x, cutoff, order=2):
    return sosfilt(butter(order, cutoff, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def lp1(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    return lfilter([1 - a], [1, -a], x)


def tv_band(x, center, width=0.5):
    """Полосовой фильтр с меняющейся во времени центральной частотой (STFT-маска).

    center — массив той же длины, что x (Гц); width — ширина гауссовой полосы в октавах.
    """
    nper = 1024
    f, t, Z = stft(x, SR, nperseg=nper, noverlap=nper * 3 // 4)
    c = np.interp(t * SR, np.arange(len(center)), center)
    lf = np.log2(np.maximum(f, 20))[:, None]
    mask = np.exp(-0.5 * ((lf - np.log2(c)[None, :]) / width) ** 2)
    _, y = istft(Z * mask, SR, nperseg=nper, noverlap=nper * 3 // 4)
    y = y[: len(x)]
    return np.pad(y, (0, len(x) - len(y)))


def reverb(x, mix=0.25, decay=0.5):
    out = x.copy()
    for delay, g in ((0.029, 0.5), (0.043, 0.45), (0.067, 0.4), (0.101, 0.33), (0.149, 0.27)):
        d = int(delay * SR)
        y = np.zeros_like(x)
        y[d:] = x[:-d] * g
        for _ in range(3):
            y[d:] += y[:-d] * g * decay
        out += y * mix
    return out


def bell(f, dur, decay=6.0, partials=((1, 1.0), (2.0, 0.3), (3.01, 0.12), (4.2, 0.05))):
    t = tt(dur)
    s = sum(g * np.sin(2 * np.pi * f * k * t) * np.exp(-t * decay * (1 + 0.6 * (k - 1))) for k, g in partials)
    return s * fade(len(t), 0.002, 0.02)


def marimba(f, dur=0.6):
    """Деревянный брусок: основной тон + 4-й и ~10-й обертоны (как у маримбы), мягкий удар колотушкой."""
    t = tt(dur)
    s = (
        np.sin(2 * np.pi * f * t) * np.exp(-t * 7)
        + 0.25 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22)
        + 0.06 * np.sin(2 * np.pi * f * 9.9 * t) * np.exp(-t * 45)
    )
    att = np.minimum(1, t / 0.002)
    return s * att * fade(len(t), 0.001, 0.03)


def place(buf, sig, at):
    s = int(at * SR)
    e = min(len(buf), s + len(sig))
    if s < len(buf):
        buf[s:e] += sig[: e - s]


# ── эффекты: каждая функция → (L, R) ──


def low_hit():
    r = np.random.default_rng(101)
    dur = 3.2
    t = tt(dur)
    n = len(t)
    f = 34 + 46 * np.exp(-t * 6)  # саб падает 80 → 34 Гц
    sub = sweep(f) * np.exp(-t * 1.0) * 0.6
    body = np.tanh(3 * sweep(2.5 * f + 40) * np.exp(-t * 3.5)) * 0.8  # тело ~125–240 Гц + гармоники, слышно на телефоне
    hit = lp(r.standard_normal(n), 2200) * np.exp(-t * 30) * 1.0  # атака
    rumble = [bp(r.standard_normal(n), 60, 450) * np.exp(-t * 1.1) * 1.2 for _ in range(2)]
    env = np.minimum(1, t / 0.004) * fade(n, 0.001, 0.3)
    L = (sub + body + hit + rumble[0]) * env
    R = (sub + body + hit * 0.9 + rumble[1]) * env
    return reverb(L, 0.3, 0.6), reverb(R, 0.3, 0.6)


def ring():
    # свой мотив в ми мажоре: «вопрос» и «ответ», 2 такта по ~1 c, повтор ×2
    beat = 0.125
    motif = [(0, "E", 5), (1, "G#", 5), (2, "B", 5), (4, "C#", 6), (6, "B", 5),
             (8, "E", 5), (9, "F#", 5), (10, "G#", 5), (12, "B", 4), (14, "E", 5)]
    L = np.zeros(int(4.5 * SR))
    R = np.zeros_like(L)
    for rep in range(2):
        t0 = rep * 2.0
        for k, (pos, nm, octv) in enumerate(motif):
            s = marimba(hz(nm, octv), 0.7) * (0.9 if pos % 4 == 0 else 0.7)
            pan = 0.5 + 0.2 * np.sin(k * 1.7)
            place(L, s * (1.2 - pan), t0 + pos * beat)
            place(R, s * (0.2 + pan), t0 + pos * beat + 0.004)
    return reverb(L, 0.18), reverb(R, 0.18)


def sms():
    L = np.zeros(int(0.6 * SR))
    for at, f, g in ((0.0, hz("A", 5), 0.8), (0.11, hz("E", 6), 1.0)):
        place(L, bell(f, 0.45, 9) * g, at)
    L = reverb(L, 0.15)
    return L, L * 0.95


def tap():
    r = np.random.default_rng(303)
    t = tt(0.08)
    n = len(t)
    click = bp(r.standard_normal(n), 1800, 5500) * np.exp(-t * 180)
    thock = np.sin(2 * np.pi * (170 + 120 * np.exp(-t * 200)) * t) * np.exp(-t * 90) * 0.6
    s = (click + thock) * fade(n, 0.0005, 0.01)
    return s, s


def success():
    L = np.zeros(int(0.8 * SR))
    R = np.zeros_like(L)
    for k, (at, f) in enumerate(((0.0, hz("G", 5)), (0.07, hz("C", 6)), (0.14, hz("E", 6)), (0.21, hz("G", 6)))):
        s = bell(f, 0.58, 6.5) * (0.6 + 0.12 * k)
        place(L, s * (1.0 - 0.1 * k), at)
        place(R, s * (0.7 + 0.1 * k), at + 0.003)
    return reverb(L, 0.2), reverb(R, 0.2)


def rewind():
    r = np.random.default_rng(404)
    dur, stop = 3.5, 3.08
    t = tt(dur)
    n = len(t)
    u = np.clip(t / stop, 0, 1)
    run = (t < stop).astype(float)
    # огибающая: быстрый разгон, обрыв в момент щелчка
    e = np.minimum(1, t / 0.18) * run
    ns = int(0.012 * SR)
    k = int(stop * SR)
    e[k - ns : k] *= np.linspace(1, 0, ns)

    # 1) визг: тон растёт 260 → 2600 Гц, «плывёт» (вибрато всё чаще) и дрожит
    jitter = lp1(r.standard_normal(n), 8) * 40
    rate = 5 + 17 * u
    wob = 1 + 0.035 * np.sin(2 * np.pi * np.cumsum(rate) / SR) + 0.006 * jitter
    f = 260 * 10 ** (u ** 1.4) * wob
    squeal = sweep(f) + 0.4 * sweep(2 * f) + 0.2 * sweep(3 * f)
    squeal = lp(squeal, 4500) * 0.22

    # 2) «каша» ускоренных голосов: шум через полосу, прыгающую по «формантам»
    steps = np.repeat(r.uniform(0, 1, n // 1300 + 2), 1300)[:n]
    center = (500 + 1500 * steps) * (1 + 2.2 * u)
    garble = tv_band(r.standard_normal(n), np.minimum(center, 9000), 0.35)
    am = 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(9 + 25 * u) / SR)
    garble = garble / (np.abs(garble).max() + 1e-9) * am * 0.35

    # 3) шипение плёнки и 4) мотор (пила с гармониками, тон тоже растёт)
    hiss = [hp(r.standard_normal(n), 3500) * 0.05 for _ in range(2)]
    mf = 70 + 60 * u
    ph = np.cumsum(mf) / SR
    motor = lp((2 * (ph % 1.0) - 1) + 0.5 * np.sin(2 * np.pi * 3 * ph), 900) * 0.18
    motor *= 1 + 0.15 * np.sin(2 * np.pi * 11 * t)

    base = (squeal + garble + motor) * e
    L = base + hiss[0] * e
    R = np.roll(base, 25) + hiss[1] * e

    # 5) щелчок-«клац» механизма + короткий дребезг
    tc = tt(dur - stop)
    m = len(tc)
    thump = np.sin(2 * np.pi * (75 + 90 * np.exp(-tc * 60)) * tc) * np.exp(-tc * 28) * 0.9
    click = bp(r.standard_normal(m), 1200, 6000) * np.exp(-tc * 220) * 0.9
    rattle = bp(r.standard_normal(m), 600, 3000) * np.exp(-((tc - 0.045) ** 2) / 0.00004) * 0.3
    clunk = (thump + click + rattle) * fade(m, 0.0005, 0.05)
    place(L, clunk, stop)
    place(R, clunk * 0.95, stop + 0.001)
    return reverb(L, 0.08), reverb(R, 0.08)


def alert():
    L = np.zeros(int(0.7 * SR))
    for at, f in ((0.0, hz("A", 5)), (0.22, hz("E", 5))):
        tn = tt(0.42)
        s = (np.sin(2 * np.pi * f * tn) + 0.18 * np.sin(4 * np.pi * f * tn)) * np.exp(-tn * 5.5)
        s *= np.minimum(1, tn / 0.012) * fade(len(tn), 0.001, 0.05)
        place(L, s, at)
    L = reverb(L, 0.15)
    return L, L * 0.95


def stop():
    r = np.random.default_rng(606)
    t = tt(0.6)
    n = len(t)
    tone = np.zeros(n)
    for f in (hz("D", 3), hz("A", 3)):  # квинта: твёрдо, но не резко
        ph = 2 * np.pi * f * t
        tone += np.tanh(2.2 * np.sin(ph))
    tone = lp(tone, 1400)
    e = np.minimum(1, t / 0.006) * np.where(t < 0.32, 1.0, np.exp(-(t - 0.32) * 14))
    thump = np.sin(2 * np.pi * (60 + 80 * np.exp(-t * 50)) * t) * np.exp(-t * 18) * 0.8
    knock = lp(r.standard_normal(n), 900) * np.exp(-t * 60) * 0.3
    s = (tone * 0.45 * e + thump + knock) * fade(n, 0.001, 0.04)
    s = reverb(s, 0.12)
    return s, s


def hangup():
    L = np.zeros(int(1.2 * SR))
    for k in range(3):
        tn = tt(0.2)
        s = np.sin(2 * np.pi * 425 * tn) * fade(len(tn), 0.006, 0.012)
        place(L, s, k * 0.4)
    L = bp(L, 300, 3400)  # «телефонная» полоса
    return L, L


def whoosh():
    r = np.random.default_rng(808)
    t = tt(0.8)
    n = len(t)
    u = t / t[-1]
    center = 280 * 2 ** (2.7 * np.sin(np.pi * u ** 0.8))  # вверх до ~1.8 кГц и обратно
    e = np.sin(np.pi * u ** 0.75) ** 2
    L = tv_band(r.standard_normal(n), center, 0.6) * e
    R = tv_band(r.standard_normal(n), center * 1.05, 0.6) * e
    pan = u  # слева направо
    return L * (1.1 - pan * 0.7), R * (0.4 + pan * 0.7)


def chat():
    t = tt(0.25)
    n = len(t)
    f = 380 + 900 * (1 - np.exp(-t * 60))  # «пузырёк»: быстрый подъём тона
    s = sweep(f) * np.exp(-t * 32) * np.minimum(1, t / 0.002)
    s += 0.25 * sweep(2 * f) * np.exp(-t * 50)
    s = reverb(s * fade(n, 0.0005, 0.03), 0.1)
    return s, s


def _circ(fn, x):
    """Фильтр «по кругу»: x трижды подряд, берём середину — петля без шва."""
    n = len(x)
    return fn(np.concatenate([x, x, x]))[n : 2 * n]


def fire():
    """Костёр, 8 c бесшовная петля: мягкий гул пламени + шипение + редкие треск и щелчки поленьев."""
    r = np.random.default_rng(909)
    dur = 8.0
    n = int(dur * SR)
    t = tt(dur)
    out = []
    for ch in range(2):
        # гул: шум 80–700 Гц, «дышит» медленно (целое число периодов на петлю)
        roar = _circ(lambda x: bp(x, 80, 700), r.standard_normal(n))
        breath = 1 + 0.25 * np.sin(2 * np.pi * t * 3 / dur + ch) + 0.15 * np.sin(2 * np.pi * t * 7 / dur + 2 * ch)
        roar *= breath * 0.5
        # шипение газа/смолы: верх, едва слышно
        hiss = _circ(lambda x: bp(x, 2500, 7000), r.standard_normal(n)) * 0.06 * (1 + 0.3 * np.sin(2 * np.pi * t * 5 / dur + ch))
        sig = roar + hiss
        # треск: короткие щелчки 1–6 кГц, частота ~9/c, амплитуды «с хвостом» (редкие громкие)
        for _ in range(int(9 * dur)):
            at = r.uniform(0, dur)
            m = int(r.uniform(0.002, 0.008) * SR)
            tc = np.arange(m) / SR
            lo = r.uniform(900, 2500)
            c = bp(r.standard_normal(m), lo, min(lo * 3, 9000)) * np.exp(-tc * r.uniform(500, 1400))
            amp = min(1.2, 0.12 * r.pareto(2.2) + 0.08)
            s0 = int(at * SR)
            idx = (np.arange(m) + s0) % n
            sig[idx] += c * amp
        # щелчки-«выстрелы» поленьев: ниже и плотнее, ~1 за 1.5 c
        for _ in range(5):
            at = r.uniform(0, dur)
            m = int(0.03 * SR)
            tc = np.arange(m) / SR
            c = bp(r.standard_normal(m), 400, 2400) * np.exp(-tc * 160) * r.uniform(0.5, 0.9)
            idx = (np.arange(m) + int(at * SR)) % n
            sig[idx] += c
        out.append(sig)
    return out[0], out[1]


def _metal(f0, dur, r, decay=18.0):
    """Удар металлического звена: негармонические обертоны + щелчок."""
    t = tt(dur)
    n = len(t)
    s = np.zeros(n)
    for k, g in ((1.0, 1.0), (2.76, 0.6), (5.40, 0.35), (8.93, 0.18)):
        s += g * np.sin(2 * np.pi * f0 * k * t + r.uniform(0, 6.28)) * np.exp(-t * decay * (0.7 + 0.25 * k))
    s += bp(r.standard_normal(n), 2000, 9000) * np.exp(-t * 400) * 0.6
    return s * fade(n, 0.0005, 0.01)


def chain():
    """Кандалы: щелчок раскрывшегося кольца, звенья скользят и падают на камень (затухающий отскок), глухой стук."""
    r = np.random.default_rng(1111)
    dur = 1.9
    L = np.zeros(int(dur * SR))
    R = np.zeros_like(L)
    # раскрытие кольца: двойной «клац»
    for at, f0, g in ((0.0, 1900, 0.9), (0.035, 2600, 0.6)):
        s = _metal(f0, 0.4, r, 14)
        place(L, s * g, at)
        place(R, s * g * 0.9, at + 0.002)
    # звенья: ускоряющаяся череда ударов, тише к концу
    at = 0.16
    for k in range(14):
        f0 = r.uniform(1400, 3400)
        g = 0.75 * np.exp(-k * 0.16) * r.uniform(0.6, 1.0)
        s = _metal(f0, 0.25, r, 26)
        pan = r.uniform(0.3, 0.7)
        place(L, s * g * (1.2 - pan), at)
        place(R, s * g * (0.2 + pan), at + 0.001)
        at += 0.085 * np.exp(-k * 0.09) + r.uniform(0, 0.02)
    # глухой удар цепи о каменный пол
    tc = tt(0.5)
    thud = np.sin(2 * np.pi * (70 + 70 * np.exp(-tc * 40)) * tc) * np.exp(-tc * 14) * 0.8
    thud += lp(r.standard_normal(len(tc)), 700) * np.exp(-tc * 35) * 0.5
    place(L, thud, 0.2)
    place(R, thud, 0.2)
    return reverb(L, 0.35, 0.6), reverb(R, 0.35, 0.6)


def _chirp(r, dur=None):
    """Птичий щебет: короткая нота со свистом и быстрым изгибом тона."""
    d = dur or r.uniform(0.05, 0.11)
    t = tt(d)
    u = t / d
    f0 = r.uniform(2800, 4800)
    shape = r.integers(0, 3)
    if shape == 0:
        f = f0 * (1 + 0.35 * u)  # вверх
    elif shape == 1:
        f = f0 * (1.3 - 0.4 * u)  # вниз
    else:
        f = f0 * (1 + 0.25 * np.sin(np.pi * u))  # дуга
    f = f * (1 + 0.03 * np.sin(2 * np.pi * 45 * t))
    s = sweep(f) + 0.15 * sweep(2 * f)
    return s * np.sin(np.pi * u) ** 1.5


def _wind(dur, fin, fout, seed, birds):
    """Воздух с порывами + шелест + птицы. birds: [(панорама, (времена фраз...)), ...]."""
    r = np.random.default_rng(seed)
    t = tt(dur)
    n = len(t)
    out = []
    for ch in range(2):
        gust = 0.7 + 0.3 * np.sin(2 * np.pi * t / 4.5 + ch * 0.7) + 0.15 * np.sin(2 * np.pi * t / 1.9 + ch)
        center = 350 + 250 * (gust - 0.4)
        air = tv_band(r.standard_normal(n), center, 0.9) * gust * 0.6
        leaves = bp(r.standard_normal(n), 2500, 8000) * (0.04 + 0.05 * np.clip(gust - 0.8, 0, 1)) * (1 + 0.5 * lp1(r.standard_normal(n), 6) * 8)
        out.append(air + leaves)
    L, R = out
    # птицы в разных местах панорамы, фразы по 2–5 нот
    for bird, (pan, t0s) in enumerate(birds):
        for t0 in t0s:
            at = t0
            for _ in range(r.integers(2, 6)):
                c = _chirp(r) * (0.22 if bird != 2 else 0.14)
                place(L, c * (1.2 - pan), at)
                place(R, c * (0.2 + pan), at + 0.0015)
                at += r.uniform(0.07, 0.16)
    e = np.minimum(1, t / fin) * np.minimum(1, (dur - t) / fout)
    return reverb(L * e, 0.2), reverb(R * e, 0.2)


def wind():
    """Улица, ~6 c: тёплый воздух, шелест, три птицы. Появление и затухание по 1.5 c — клипы стыкуются внахлёст 1.5 c."""
    return _wind(6.0, 1.5, 1.5, 1212, ((0.25, (0.6, 2.9, 4.6)), (0.75, (1.5, 3.8)), (0.5, (2.2, 5.0))))


def wind_end():
    """Короткий финальный вариант, 3.6 c: появление 0.6 c, затухание 1.6 c (под последний кадр ролика)."""
    return _wind(3.6, 0.6, 1.6, 1215, ((0.3, (0.5, 2.2)), (0.72, (1.2,)), (0.5, (2.8,))))


def ignite():
    """Спичка/свеча: чирк о коробок, вспышка «фф» и тихое ровное пламя, гаснущее к 2 c."""
    r = np.random.default_rng(1313)
    dur = 2.2
    t = tt(dur)
    n = len(t)
    # чирк: шершавый шум 1.5–7 кГц с зернистой АМ, 0.13 c
    strike = bp(r.standard_normal(n), 1500, 7000) * (np.abs(lp1(r.standard_normal(n), 90)) * 12)
    strike *= np.clip(t / 0.01, 0, 1) * np.clip((0.13 - t) / 0.03, 0, 1)
    # вспышка: шум, частота среза растёт 300 → 2500 Гц и спадает, 0.12–0.7 c
    u = np.clip((t - 0.1) / 0.6, 0, 1)
    whf = tv_band(r.standard_normal(n), 300 + 2200 * np.sin(np.pi * u) ** 0.7 + 1, 1.0)
    whf *= np.sin(np.pi * u) ** 1.2 * (t > 0.1) * 1.2
    # ровное пламя свечи: тихий гул, затухает
    flame = bp(r.standard_normal(n), 120, 900) * 0.25 * np.clip((t - 0.25) / 0.3, 0, 1) * np.exp(-np.maximum(t - 0.6, 0) * 1.6)
    s = strike * 0.5 + whf + flame
    s2 = strike * 0.45 + np.roll(whf, 37) + flame
    return reverb(s, 0.15), reverb(s2, 0.15)


def swell():
    """Нарастание к ослепляющему свету: шум и мерцающий мажорный кластер плавно растут 1.7 c, затем мягко
    спадают с хвостом. Без удара в пике (свет нарастает, а не вспыхивает)."""
    r = np.random.default_rng(1414)
    dur = 3.4
    t = tt(dur)
    n = len(t)
    peak = 1.7
    rise = np.clip(t / peak, 0, 1) ** 2.2
    fall = np.exp(-np.maximum(t - peak, 0) * 2.2)
    e = rise * fall
    center = 250 * 2 ** (4.2 * np.clip(t / peak, 0, 1)) * (1 - 0.3 * np.clip((t - peak) / 1.5, 0, 1))
    out = []
    for ch in range(2):
        noise = tv_band(r.standard_normal(n), center, 0.7) * 0.8
        tone = np.zeros(n)
        for k, f in enumerate((hz("A", 4), hz("C#", 5), hz("E", 5), hz("A", 5), hz("B", 5))):
            tone += np.sin(2 * np.pi * f * (1 + 0.002 * ch) * t + k) * (1 + 0.3 * np.sin(2 * np.pi * (5 + k) * t))
        tone = tone / 5 * (0.25 + 0.75 * np.clip(t / peak, 0, 1))
        out.append((noise + tone * 0.5) * e)
    return reverb(out[0], 0.35, 0.6), reverb(out[1], 0.35, 0.6)


def _knock(f, seed, dur=0.28):
    """Удар по доске: глухие моды дерева + щелчок."""
    r = np.random.default_rng(seed)
    t = tt(dur)
    s = sum(g * np.sin(2 * np.pi * f * k * t + k) * np.exp(-t * d) for k, g, d in ((1, 1, 24), (2.27, 0.55, 34), (4.1, 0.3, 55), (6.3, 0.16, 80)))
    return (s + bp(r.standard_normal(len(t)), 700, 3800) * np.exp(-t * 90) * 0.9) * fade(len(t), 0.001, 0.04)


def wood_build():
    """Доски встают на место: стук с ускорением, последний удар — точка."""
    L, R = np.zeros(int(1.9 * SR)), np.zeros(int(1.9 * SR))
    at, gap, i = 0.0, 0.2, 0
    while at < 1.25:
        k = _knock(190 + (i * 53) % 170, 100 + i) * (0.55 + 0.2 * (i % 3))
        pan = 0.5 + 0.35 * np.sin(i * 2.1)
        place(L, k * (1 - pan) * 1.4, at)
        place(R, k * pan * 1.4, at)
        at, gap, i = at + gap, max(0.085, gap * 0.9), i + 1
    for b in (L, R):
        place(b, _knock(150, 7, 0.4) * 1.3, 1.36)
    return reverb(L, 0.2), reverb(R, 0.2)


def knock():
    x = np.zeros(int(0.8 * SR))
    place(x, _knock(165, 5, 0.4), 0)
    return reverb(x, 0.25), reverb(x, 0.22)


def boxes():
    """Коробки падают: три глухих картонных удара."""
    r = np.random.default_rng(12)
    x = np.zeros(int(0.9 * SR))
    for at, f, g in ((0, 95, 1), (0.09, 120, 0.7), (0.21, 105, 0.5)):
        t = tt(0.3)
        place(x, g * (np.sin(2 * np.pi * f * t) * np.exp(-t * 20) + lp(r.standard_normal(len(t)), 900) * np.exp(-t * 28) * 1.6), at)
    return reverb(x, 0.15), reverb(x, 0.18)


def creak():
    """Скрип двери: прерывистое трение, тон ползёт."""
    r = np.random.default_rng(21)
    n = int(1.5 * SR)
    t = np.arange(n) / SR
    rate = 38 + 30 * np.sin(np.pi * t / 1.5) + 14 * np.sin(2 * np.pi * 1.3 * t)
    ph = np.cumsum(rate) / SR
    pulses = np.diff(np.floor(ph), prepend=0) * (0.7 + 0.3 * r.random(n))
    x = sum(g * bp(pulses, f * 0.93, f * 1.07) for f, g in ((430, 1), (910, 0.9), (1480, 0.7), (2350, 0.4)))
    x *= np.sin(np.pi * np.clip(t / 1.5, 0, 1)) ** 0.6
    return reverb(x, 0.4), reverb(np.roll(x, 200), 0.4)


def crack():
    """Дерево трескается: россыпь щелчков + низкий удар."""
    r = np.random.default_rng(31)
    n = int(1.3 * SR)
    out = []
    for ch in range(2):
        x = np.zeros(n)
        for i in range(26):
            at = 0.42 * r.random() ** 1.6
            t = tt(0.05)
            place(x, bp(r.standard_normal(len(t)), 500, 5200) * np.exp(-t * (90 + 150 * r.random())) * (1 - at) * (0.4 + r.random()), at)
        t = tt(0.8)
        place(x, np.sin(2 * np.pi * (58 * t + 3 * np.exp(-t * 12))) * np.exp(-t * 6) * 1.1, 0)
        out.append(reverb(x, 0.3))
    return out[0], out[1]


def rain():
    """Дождь 3.4 c: ровный шум + капли, мягкие края."""
    r = np.random.default_rng(41)
    n = int(3.4 * SR)
    out = []
    for ch in range(2):
        x = bp(r.standard_normal(n), 900, 7000) * 0.35
        for i in range(120):
            t = tt(0.03)
            place(x, np.sin(2 * np.pi * (1400 + 2600 * r.random()) * t) * np.exp(-t * 160) * 0.35 * r.random(), 3.3 * r.random())
        out.append(x * fade(n, 0.35, 0.6))
    return out[0], out[1]


def claps():
    """Четыре хлопка в ладоши, шаг 0.5 c."""
    r = np.random.default_rng(51)
    x = np.zeros(int(2.0 * SR))
    for i in range(4):
        t = tt(0.16)
        place(x, bp(r.standard_normal(len(t)), 800, 3200) * np.exp(-t * 42) * (0.85 + 0.15 * r.random()), i * 0.5)
    return reverb(x, 0.2), reverb(x, 0.24)


def tear():
    """Рвётся бумага."""
    r = np.random.default_rng(61)
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    g = np.abs(lp1(r.standard_normal(n), 90))
    x = hp(r.standard_normal(n), 1800) * (0.25 + g / g.max()) * np.sin(np.pi * t / 0.5) ** 0.5
    return x, np.roll(x, 60)


SFX = {
    "wood-build": wood_build,
    "knock": knock,
    "boxes": boxes,
    "creak": creak,
    "crack": crack,
    "rain": rain,
    "claps": claps,
    "tear": tear,
    "low-hit": low_hit,
    "ring": ring,
    "sms": sms,
    "tap": tap,
    "success": success,
    "rewind": rewind,
    "alert": alert,
    "stop": stop,
    "hangup": hangup,
    "whoosh": whoosh,
    "chat": chat,
    "fire": fire,
    "chain": chain,
    "wind": wind,
    "wind-end": wind_end,
    "ignite": ignite,
    "swell": swell,
}

# Бесшовные петли: без краевых фейдов (иначе на стыке провал)
LOOPS = {"fire"}


def write(name):
    L, R = SFX[name]()
    st = np.stack([L, R], axis=1)
    st = hp(st.T, 18).T  # без постоянной составляющей и инфразвука
    if name not in LOOPS:
        st *= fade(len(st), 0.0005, 0.008)[:, None]  # края без щелчков
    st *= PEAK / max(1e-9, np.abs(st).max())
    pcm = (np.clip(st, -1, 1) * 32767).astype("<i2")
    out = ROOT / "music" / f"sfx-{name}.mp3"
    out.parent.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp.name, "-ar", "44100", "-ac", "2", "-b:a", "192k", str(out)], check=True)
    print(f"{out.relative_to(ROOT)}  {len(L) / SR:.2f} c")


if __name__ == "__main__":
    for nm in sys.argv[1:] or list(SFX):
        write(nm)
