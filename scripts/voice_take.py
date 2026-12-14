#!/usr/bin/env python3
"""Озвучка ролика ОДНИМ дублем ElevenLabs (ровный голос) с точными метками действий.

    .venv/bin/python scripts/voice_take.py scenarios/<id>.json [--regen]

Разметка в voiceover:
  {0} {1} …       метка действия → scene.data.cues[n] (секунды от начала сцены)
  {!}             появление ответа → scene.data.ansAt
  [FMEA|эф эм]    на экране (субтитры) FMEA, вслух «эф эм»
Сцена без voiceover сохраняет свою duration. Пауза после фразы: scene.data.hold (c).
Дубль кэшируется по тексту, голосу и модели в public/voice/<id>/take-*.mp3.
"""
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from transcribe import load_env  # noqa: E402
from voice import ROOT, build_track, dump_scenario, http_post  # noqa: E402

LEAD, HOLD, SR = 0.35, 0.45, 44100
TOKEN = re.compile(r"\{(\d+|!)\}|\[([^|\]]+)\|([^\]]+)\]")
GLUE = {"в", "на", "с", "к", "и", "а", "о", "у", "по", "за", "до", "от", "из", "не", "что", "как", "для", "или", "при", "это", "ли", "но", "то", "со", "во", "под", "без"}


def parse(text):
    """→ (текст вслух, [(позиция, метка)], [(a, b, как показать)])"""
    out, marks, subs, last = "", [], [], 0
    for m in TOKEN.finditer(text):
        out += text[last:m.start()]
        if m.group(1) is not None:
            marks.append((len(out), m.group(1)))
        else:
            subs.append((len(out), len(out) + len(m.group(3)), m.group(2)))
            out += m.group(3)
        last = m.end()
    return out + text[last:], marks, subs


def main():
    load_env()
    path = Path(sys.argv[1]).resolve()
    sc = json.loads(path.read_text(encoding="utf-8"))
    v = dict(sc.get("voice") or {})
    vdir = ROOT / "public/voice" / sc["id"]
    vdir.mkdir(parents=True, exist_ok=True)
    fps = sc.get("fps", 30)

    full, parts = "", []
    for i, s in enumerate(sc["scenes"]):
        if not s.get("voiceover"):
            continue
        spoken, marks, subs = parse(s["voiceover"])
        if full:
            full += "\n\n"
        parts.append((i, len(full), len(full) + len(spoken), marks, subs))
        full += spoken

    body = {
        "text": full,
        "model_id": v.get("model", "eleven_v3"),
        "language_code": v.get("language", "ru"),
        "voice_settings": {"stability": v.get("stability", 1.0), "similarity_boost": 0.8},
        "seed": 7,
    }
    h = hashlib.sha1((v["voiceId"] + json.dumps(body, sort_keys=True)).encode()).hexdigest()[:10]
    mp3, meta = vdir / f"take-{h}.mp3", vdir / f"take-{h}.json"
    if not meta.exists() or "--regen" in sys.argv:
        print(f"  один дубль: {len(full)} знаков")
        r = json.loads(http_post(
            f"https://api.elevenlabs.io/v1/text-to-speech/{v['voiceId']}/with-timestamps?output_format=mp3_44100_128",
            {"xi-api-key": os.environ["ELEVENLABS_API_KEY"]}, body))
        mp3.write_bytes(base64.b64decode(r["audio_base64"]))
        meta.write_text(json.dumps(r["alignment"], ensure_ascii=False))
    al = json.loads(meta.read_text())
    cs, ce = al["character_start_times_seconds"], al["character_end_times_seconds"]
    if "".join(al["characters"]) != full:
        raise SystemExit("Тайминги не совпали с текстом по символам — проверьте спецсимволы в voiceover.")

    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    pcm = np.frombuffer(raw, np.float32)
    win = int(0.02 * SR)
    rms = np.sqrt(np.convolve(pcm ** 2, np.ones(win) / win, "same"))

    def quiet(a, b):
        """Самое тихое место между фразами."""
        i0, i1 = max(0, int(a * SR)), min(len(rms), int(b * SR))
        return (i0 + int(np.argmin(rms[i0:i1]))) / SR if i1 > i0 else a

    cuts = [0.0]
    for p, n in zip(parts, parts[1:]):
        a, b = ce[p[2] - 1], cs[n[1]]
        cuts.append(quiet(min(a, b) - 0.1, max(a, b) + 0.03))
    cuts.append(len(pcm) / SR)

    bounds = {}
    thr = 10 ** (-42 / 20)
    for k, p in enumerate(parts):
        i0, i1 = int(cuts[k] * SR), int(cuts[k + 1] * SR)
        loud = np.where(rms[i0:i1] > thr)[0]
        bounds[p[0]] = (k, max(cuts[k], (i0 + loud[0]) / SR - 0.05), min(cuts[k + 1], (i0 + loud[-1]) / SR + 0.12))

    t, segs, speech, caps = 0.0, [], [], []
    for i, s in enumerate(sc["scenes"]):
        if i in bounds:
            k, a, b = bounds[i]
            _, c0, c1, marks, subs = parts[k]
            seg = vdir / f"seg-{i + 1:02d}.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-af", f"atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse", "-ar", str(SR), str(seg)], check=True)
            d = s.setdefault("data", {})
            s["duration"] = round(round((LEAD + (b - a) + d.get("hold", HOLD)) * fps) / fps, 4)
            rel = lambda c: round(max(0.0, cs[min(c0 + c, c1 - 1)] - a + LEAD), 3)  # noqa: E731
            d["cues"] = [rel(c) for c, m in sorted((x for x in marks if x[1] != "!"), key=lambda x: int(x[1]))]
            for c, m in marks:
                if m == "!":
                    d["ansAt"] = rel(c)
            segs.append((seg, t + LEAD))
            speech.append([round(t + LEAD, 3), round(t + LEAD + b - a, 3)])
            spoken = full[c0:c1]
            words, pos = [], 0
            while pos < len(spoken):
                hit = next((x for x in subs if x[0] == pos), None)
                if hit:
                    e = hit[1]
                    while e < len(spoken) and not spoken[e].isspace():
                        e += 1
                    words.append((pos, e, hit[2] + spoken[hit[1]:e]))
                    pos = e
                elif spoken[pos].isspace():
                    pos += 1
                else:
                    e = pos
                    while e < len(spoken) and not spoken[e].isspace():
                        e += 1
                    words.append((pos, e, spoken[pos:e]))
                    pos = e
            carry = None
            for a0, e0, txt in words:
                if txt == "—" and caps and carry is None:
                    caps[-1]["text"] += " —"
                    continue
                st, en = t + max(0.0, cs[c0 + a0] - a) + LEAD, t + ce[c0 + e0 - 1] - a + LEAD
                if carry:
                    txt, st = carry[0] + " " + txt, carry[1]
                    carry = None
                if txt.split(" ")[-1].lower() in GLUE:
                    carry = (txt, st)
                    continue
                caps.append({"text": txt, "start": round(st, 3), "end": round(en, 3)})
            if carry:
                caps.append({"text": carry[0], "start": round(carry[1], 3), "end": round(carry[1] + 0.2, 3)})
        t += s["duration"]
    build_track(segs, t, vdir / "voice.mp3")
    for f, _ in segs:
        f.unlink()
    v.update({"mode": "tts", "provider": "elevenlabs", "track": f"voice/{sc['id']}/voice.mp3", "speech": speech})
    sc["voice"], sc["captions"] = v, caps

    # верхняя полоса (стиль sticker) и звуки по меткам
    band, sfx, t = [], [], 0.0
    for s in sc["scenes"]:
        d = s.get("data") or {}
        if s.get("shot") == "qa":
            band.append([round(t, 3), round(t + s["duration"], 3), d["q"]])
            if "ansAt" in d:
                sfx.append({"file": "sfx-tap.mp3", "at": round(t + d["ansAt"], 3), "volume": 0.22})
        if s.get("shot") == "blitz":
            sfx.append({"file": "sfx-success.mp3", "at": round(t + d["reveal"], 3), "volume": 0.16})
        t += s["duration"]
    if band:
        sc["theme"] = {**(sc.get("theme") or {}), "band": json.dumps({"title": sc["title"], "part": sc.get("part", ""), "qs": band}, ensure_ascii=False)}
        sc["sfx"] = sfx
    dump_scenario(sc, path)
    print(f"Готово: {sc['id']} — {t:.1f} c")


if __name__ == "__main__":
    main()
