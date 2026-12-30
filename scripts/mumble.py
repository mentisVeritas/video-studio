#!/usr/bin/env python3
"""Мультяшная «бла-бла» озвучка: персонажи говорят выдуманными словами, смысл — в пузырях с текстом.

    .venv/bin/python scripts/mumble.py scenarios/<id>.json

Реплики — в scene.data.lines: [{who, at, text (на экране), say (абракадабра), thought?}], at — секунды от начала сцены.
Голоса — voice.mumble: {who: {voiceId, pitch}}. Пишет public/voice/<id>/mumble.mp3, voice.track, voice.speech и dur реплик.
Кэш по тексту и голосу: правка одной реплики переозвучивает только её.
"""
import hashlib
import json
import os
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 44100
path = Path(sys.argv[1])
sc = json.loads(path.read_text())
out = ROOT / "public/voice" / sc["id"]
out.mkdir(parents=True, exist_ok=True)
key = os.environ.get("ELEVENLABS_API_KEY") or next((l.split("=", 1)[1].strip() for l in (ROOT / ".env").read_text().splitlines() if l.startswith("ELEVENLABS_API_KEY=")), "proxy-injected")


def tts(line):
    v = sc["voice"]["mumble"][line["who"]]
    body = {"text": line["say"], "model_id": "eleven_multilingual_v2", "voice_settings": {"stability": 0.3, "similarity_boost": 0.7, "style": 0.55, "speed": 1.0}}
    f = out / f"m-{hashlib.sha1((v['voiceId'] + json.dumps(body, ensure_ascii=False)).encode()).hexdigest()[:12]}.mp3"
    if not f.exists():
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v['voiceId']}?output_format=mp3_44100_128", json.dumps(body).encode(), {"xi-api-key": key, "content-type": "application/json"})
        f.write_bytes(urllib.request.urlopen(rq, timeout=60).read())
    # тон выше (как в мультике), темп слегка быстрее; тишина по краям срезана
    trim = "silenceremove=start_periods=1:start_threshold=-42dB"
    af = f"{trim},areverse,{trim},areverse,asetrate={int(SR * v['pitch'])},aresample={SR},atempo={line.get('tempo', 1 / v['pitch'] ** 0.55):.3f},highpass=f=110,loudnorm=I=-16:TP=-2"
    if line.get("thought"):
        af += ",aecho=0.8:0.6:70|130:0.35|0.2"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-af", af, "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


t, jobs = 0.0, []
for s in sc["scenes"]:
    for l in (s.get("data") or {}).get("lines", []):
        jobs.append((t + l["at"], l, t + s["duration"]))
    t += s["duration"]
with ThreadPoolExecutor(3) as ex:
    clips = list(ex.map(lambda j: tts(j[1]), jobs))
mix, speech = np.zeros(int(t * SR) + SR), []
for (at, l, end), a in zip(jobs, clips):
    i = int(at * SR)
    a = a[: len(mix) - i]
    mix[i : i + len(a)] += a
    l["dur"] = round(len(a) / SR, 2)
    if speech and at < speech[-1][1]:
        print(f"⚠ наложение на {at:.2f} c: {l['text']}")
    if at + l["dur"] > end + 0.1:
        print(f"⚠ выходит за сцену: {l['text']}")
    speech.append([round(at, 2), round(at + l["dur"], 2)])
    print(f"{at:6.2f}  {l['dur']:.2f} c  {l['who']:8} {l['text']}")
mix = mix[: int(t * SR)] * 0.9 / max(1, np.abs(mix).max())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "160k", str(out / "mumble.mp3")], input=mix.astype(np.float32).tobytes(), check=True)
sc["voice"].update(track=f"voice/{sc['id']}/mumble.mp3", speech=speech)
path.write_text(json.dumps(sc, ensure_ascii=False, indent=1))
