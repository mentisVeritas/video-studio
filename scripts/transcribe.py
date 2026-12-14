#!/usr/bin/env python3
"""Расшифровка речи локальным whisper (faster-whisper) с таймингами слов.

    .venv/bin/python scripts/transcribe.py <audio|video> [out.json] [--lang ru] [--model small] [--text "известный текст"]

Выход JSON: {"text", "language", "duration", "segments": [{start,end,text}], "words": [{text,start,end}]}
Если передан --text (текст сценария), слова выравниваются по нему: орфография и пунктуация
берутся из сценария, тайминги — из whisper. Так субтитры не содержат ошибок распознавания.
Модель кешируется в models/ (первый запуск скачивает её с huggingface.co).
"""
import argparse
import difflib
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
os.environ.setdefault("HF_HOME", str(ROOT / "models" / "hf"))
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")


def load_env():
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            m = re.match(r"^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$", line)
            if m and m.group(1) not in os.environ:
                os.environ[m.group(1)] = m.group(2).strip().strip('"').strip("'")


def norm(w: str) -> str:
    return re.sub(r"[^\wё]", "", w.lower().replace("ё", "е"))


def decode_audio(path, sr=16000):
    """Декодируем через ffmpeg (без PyAV) в моно float32 16 кГц."""
    import subprocess

    import numpy as np

    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def transcribe(path, lang="ru", model_name=None, prompt=None):
    from faster_whisper import WhisperModel

    load_env()
    model_name = model_name or os.environ.get("WHISPER_MODEL", "small")
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        decode_audio(path),
        language=lang,
        word_timestamps=True,
        vad_filter=True,
        initial_prompt=prompt,
        beam_size=5,
    )
    segs, words = [], []
    for s in segments:
        segs.append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip()})
        for w in s.words or []:
            t = w.word.strip()
            if t:
                words.append({"text": t, "start": round(w.start, 3), "end": round(w.end, 3)})
    return {
        "text": " ".join(s["text"] for s in segs),
        "language": info.language,
        "duration": round(info.duration, 3),
        "segments": segs,
        "words": words,
    }


def align_to_text(words, text):
    """Слова сценария + тайминги whisper. Несовпавшие слова получают интерполированное время."""
    script = [w for w in re.split(r"\s+", text.strip()) if w]
    if not script or not words:
        return words
    a = [norm(w["text"]) for w in words]
    b = [norm(w) for w in script]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    times = [None] * len(script)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                times[j1 + k] = (words[i1 + k]["start"], words[i1 + k]["end"])
        elif op == "replace":
            # распределяем интервал распознанных слов по словам сценария
            s, e = words[i1]["start"], words[i2 - 1]["end"]
            n = j2 - j1
            for k in range(n):
                times[j1 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
    # заполняем дыры интерполяцией между соседями
    for j in range(len(script)):
        if times[j] is None:
            prev = next((times[k][1] for k in range(j - 1, -1, -1) if times[k]), words[0]["start"])
            nxt_j = next((k for k in range(j + 1, len(script)) if times[k]), None)
            nxt = times[nxt_j][0] if nxt_j is not None else words[-1]["end"]
            gap = j - next((k for k in range(j - 1, -1, -1) if times[k]), -1)
            span = (nxt_j if nxt_j is not None else len(script)) - next((k for k in range(j - 1, -1, -1) if times[k]), -1)
            s = prev + (nxt - prev) * (gap - 1) / max(1, span - 1)
            e = prev + (nxt - prev) * gap / max(1, span - 1)
            times[j] = (s, max(s + 0.05, e))
    return [{"text": w, "start": round(t[0], 3), "end": round(t[1], 3)} for w, t in zip(script, times)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("out", nargs="?")
    ap.add_argument("--lang", default="ru")
    ap.add_argument("--model", default=None)
    ap.add_argument("--text", default=None, help="известный текст для выравнивания")
    args = ap.parse_args()
    res = transcribe(args.input, args.lang, args.model, prompt=args.text)
    if args.text:
        res["words"] = align_to_text(res["words"], args.text)
        res["aligned_to_text"] = True
    out = json.dumps(res, ensure_ascii=False, indent=1)
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(out, encoding="utf-8")
        print(f"{args.out}: {len(res['words'])} слов, {res['duration']} c")
        print(res["text"][:500])
    else:
        sys.stdout.write(out)


if __name__ == "__main__":
    main()
