#!/usr/bin/env python3
"""Озвучка ролика + подгонка таймингов сцен + слова для субтитров.

    .venv/bin/python scripts/voice.py scenarios/<id>.json [опции]

Источник голоса (по порядку):
  --source файл.mp3          — ваш файл (или voice.source в сценарии, или voice.mp3 в корне проекта)
  ELEVENLABS_API_KEY в .env  — ElevenLabs (eleven_multilingual_v2, русский)
  OPENAI_API_KEY в .env      — OpenAI TTS (gpt-4o-mini-tts)
Опции:
  --provider elevenlabs|openai   принудительно выбрать TTS
  --voice <id>                   голос (ElevenLabs voice_id или имя голоса OpenAI)
  --regen                        перегенерировать уже озвученные сцены
  --scene N[,M]                  перегенерировать только эти сцены (нумерация с 1)
  --subtitles on|off             включить/выключить показ субтитров
  --target 15                    подогнать общую длину ролика (темп речи ±12% через atempo)
  --no-fit                       не менять длительности сцен
  --none                         убрать озвучку из ролика

Что делает:
  TTS:  каждая сцена озвучивается отдельно (с контекстом соседних фраз) → длительность сцены
        = длина фразы + паузы → дорожка собирается в public/voice/<id>/voice.mp3.
  Файл: whisper расшифровывает запись, границы сцен ставятся по словам из voiceover сцен.
  Затем whisper по готовой дорожке → captions (слова с таймингами) в сценарии.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from transcribe import align_to_text, load_env, norm, transcribe  # noqa: E402

LEAD = 0.25  # пауза перед фразой в сцене, c
TAIL = 0.35  # пауза после фразы, c
MIN_SCENE = 1.4


def ffprobe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return float(out)


def http_post(url, headers, body):
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers={"Content-Type": "application/json", **headers}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        raise SystemExit(f"TTS ошибка {e.code}: {e.read().decode('utf-8', 'replace')[:400]}")


def tts_elevenlabs(text, out, voice=None, prev_text=None, next_text=None, settings=None):
    key = os.environ["ELEVENLABS_API_KEY"]
    voice = voice or os.environ.get("ELEVENLABS_VOICE_ID") or "JBFqnCBsd6RMkjVDRZzb"
    model = os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2")
    body = {
        "text": text,
        "model_id": model,
        "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.15, "use_speaker_boost": True, **(settings or {})},
    }
    v3 = "v3" in model
    if prev_text and not v3:
        body["previous_text"] = prev_text
    if next_text and not v3:
        body["next_text"] = next_text
    if v3:
        # v3: stability только 0 / 0.5 / 1, speed не поддерживается
        vs = body["voice_settings"]
        vs["stability"] = min((0.0, 0.5, 1.0), key=lambda x: abs(x - vs.get("stability", 0.5)))
        vs.pop("speed", None)
    lang = os.environ.get("TTS_LANG", "ru")
    # language_code только для языков, которые модель принимает явно; иначе (узбекский и т. п.) — автоопределение по тексту
    if any(k in model for k in ("v2_5", "flash", "turbo", "v3")) and lang in ("ru", "en", "kk", "tr", "uk"):
        body["language_code"] = lang
    data = http_post(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
        {"xi-api-key": key, "Accept": "audio/mpeg"},
        body,
    )
    Path(out).write_bytes(data)


def tts_openai(text, out, voice=None, **_):
    key = os.environ["OPENAI_API_KEY"]
    body = {
        "model": os.environ.get("OPENAI_TTS_MODEL", "gpt-4o-mini-tts"),
        "voice": voice or os.environ.get("OPENAI_TTS_VOICE", "onyx"),
        "input": text,
        "response_format": "mp3",
        "instructions": "Говори по-русски, естественно и уверенно, как диктор короткого объясняющего ролика. Без пауз в начале.",
    }
    data = http_post("https://api.openai.com/v1/audio/speech", {"Authorization": f"Bearer {key}"}, body)
    Path(out).write_bytes(data)


def trim_silence(path):
    """Срезаем тишину в начале и конце фразы, чтобы тайминги были точными."""
    tmp = Path(str(path) + ".trim.mp3")
    af = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-af", af, "-ar", "44100", "-b:a", "160k", str(tmp)], check=True)
    tmp.replace(path)


def pick_source(sc, args):
    if args.none:
        return ("none", None)
    if args.source:
        return ("file", Path(args.source))
    v = sc.get("voice") or {}
    if v.get("mode") == "file" and v.get("source"):
        return ("file", ROOT / v["source"])
    if v.get("mode") == "none":
        return ("none", None)
    real = lambda k: os.environ.get(k) and os.environ.get(k) not in ("", "your-key")  # noqa: E731
    prov = args.provider or v.get("provider")
    if prov == "elevenlabs" or (not prov and real("ELEVENLABS_API_KEY")):
        if real("ELEVENLABS_API_KEY"):
            return ("tts", "elevenlabs")
    if prov == "openai" or (not prov and real("OPENAI_API_KEY")):
        if real("OPENAI_API_KEY"):
            return ("tts", "openai")
    if v.get("source") and (ROOT / v["source"]).exists():
        return ("file", ROOT / v["source"])
    for cand in (ROOT / "voice.mp3", ROOT / "voice.wav", ROOT / "voice.m4a"):
        if cand.exists():
            return ("file", cand)
    raise SystemExit("Нет ключа TTS (ELEVENLABS_API_KEY / OPENAI_API_KEY в .env) и нет файла voice.mp3 — нечем озвучить.")


def build_track(segments, total, out):
    """segments: [(file, start_sec)] → одна дорожка длиной total."""
    inputs, filters = [], []
    for i, (f, start) in enumerate(segments):
        inputs += ["-i", str(f)]
        ms = int(round(start * 1000))
        filters.append(f"[{i}]adelay={ms}|{ms},aformat=channel_layouts=stereo[a{i}]")
    mix = "".join(f"[a{i}]" for i in range(len(segments)))
    filters.append(f"{mix}amix=inputs={len(segments)}:normalize=0:dropout_transition=0,apad,atrim=0:{total:.3f}[out]")
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filters), "-map", "[out]", "-ar", "44100", "-b:a", "192k", str(out)],
        check=True,
    )


def retime(src, dst, tempo):
    if abs(tempo - 1) < 0.005:
        shutil.copyfile(src, dst)
    else:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", f"atempo={tempo:.4f}", "-ar", "44100", "-b:a", "160k", str(dst)], check=True)


def scene_words(text):
    return [norm(w) for w in re.split(r"\s+", text or "") if norm(w)]


def fit_from_file(sc, words, audio_len):
    """Границы сцен по транскрипту пользовательской записи."""
    scenes = sc["scenes"]
    script = []
    owner = []
    for i, s in enumerate(scenes):
        ws = scene_words(s.get("voiceover"))
        script += ws
        owner += [i] * len(ws)
    starts = [None] * len(scenes)
    if script and words:
        import difflib

        a = [norm(w["text"]) for w in words]
        sm = difflib.SequenceMatcher(a=a, b=script, autojunk=False)
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op in ("equal", "replace"):
                for k in range(min(i2 - i1, j2 - j1)):
                    sidx = owner[j1 + k]
                    if starts[sidx] is None:
                        starts[sidx] = words[i1 + k]["start"]
    if all(x is None for x in starts):
        # текста нет — пропорционально запланированным длительностям
        plan = [s["duration"] for s in scenes]
        tot = sum(plan)
        acc = 0.0
        for i, p in enumerate(plan):
            starts[i] = audio_len * acc / tot
            acc += p
    # дыры: интерполируем
    starts[0] = 0.0
    for i in range(1, len(starts)):
        if starts[i] is None:
            nxt = next((j for j in range(i + 1, len(starts)) if starts[j] is not None), None)
            end = starts[nxt] if nxt is not None else audio_len
            starts[i] = starts[i - 1] + (end - starts[i - 1]) / ((nxt or len(starts)) - i + 1)
        else:
            starts[i] = max(starts[i - 1] + 0.5, starts[i] - 0.12)
    ends = starts[1:] + [audio_len + 0.6]
    for s, a, b in zip(scenes, starts, ends):
        s["duration"] = round(max(0.6, b - a), 3)


def dialogue(sc, path, vdir, args):
    """Режим диалога: у сцен есть lines [{speaker, text, at, fit?}]. Длительности сцен не меняются.
    Каждая реплика озвучивается голосом из voice.speakers[speaker] и ставится в scene_start + at."""
    voice_cfg = dict(sc.get("voice") or {})
    # язык и модель озвучки из сценария: voice.language ("uz", "ru"…), voice.model (eleven_v3 для узбекского)
    if voice_cfg.get("language"):
        os.environ["TTS_LANG"] = voice_cfg["language"]
    if voice_cfg.get("model"):
        os.environ["ELEVENLABS_MODEL"] = voice_cfg["model"]
    speakers = voice_cfg.get("speakers") or {}
    scenes = sc["scenes"]
    fps = sc.get("fps", 30)
    # начало сцен так же, как в движке (кадры округляются)
    starts, f = [], 0
    for s in scenes:
        starts.append(f / fps)
        f += max(15, round(s["duration"] * fps))
    total = f / fps
    segs = []
    all_lines = [(i, ln) for i, s in enumerate(scenes) for ln in (s.get("lines") or [])]
    for k, (i, ln) in enumerate(all_lines):
        spk = speakers.get(ln["speaker"]) or {}
        vid = spk.get("voiceId", "JBFqnCBsd6RMkjVDRZzb")
        st = {key: spk[key] for key in ("stability", "style", "speed") if key in spk}
        h = hashlib.sha1(f"{vid}|{json.dumps(st, sort_keys=True)}|{ln['text']}".encode()).hexdigest()[:10]
        raw = vdir / f"line-{h}.mp3"
        if not raw.exists() or args.regen:
            prev_t = all_lines[k - 1][1]["text"] if k else None
            next_t = all_lines[k + 1][1]["text"] if k + 1 < len(all_lines) else None
            print(f"  {ln['speaker']}: {ln['text'][:70]}")
            tts_elevenlabs(ln["text"], raw, voice=vid, prev_text=prev_t, next_text=next_t, settings=st)
            trim_silence(raw)
        if ln.get("tight"):
            # паузы внутри фразы длиннее 0.25 c сжимаем до 0.12 c
            tight = raw.with_suffix(".tight.mp3")
            if not tight.exists() or args.regen:
                af = "silenceremove=stop_periods=-1:stop_duration=0.25:stop_threshold=-38dB:stop_silence=0.12"
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", af, "-ar", "44100", "-b:a", "160k", str(tight)], check=True)
            raw = tight
        length = ffprobe_duration(raw)
        tempo = 1.0
        if ln.get("fit") and length > ln["fit"]:
            tempo = min(1.15, length / ln["fit"])
            if length / ln["fit"] > 1.15:
                print(f"  ⚠ «{ln['text'][:40]}…» длится {length:.1f} c, в {ln['fit']} c не влезает даже ×1.15")
        fitf = raw.with_suffix(".fit.mp3")
        retime(raw, fitf, tempo)
        length = ffprobe_duration(fitf)
        vol = spk.get("volume", 1.0)
        if abs(vol - 1) > 0.01:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(fitf), "-af", f"volume={vol}", str(fitf) + ".v.mp3"], check=True)
            Path(str(fitf) + ".v.mp3").replace(fitf)
        start = starts[i] + ln["at"]
        ln["start"], ln["end"] = round(start, 3), round(start + length, 3)
        segs.append((fitf, start, length))
        print(f"    {ln['start']:6.2f}–{ln['end']:6.2f} c  (×{tempo:.2f})")
    # наложения реплик
    for (a, sa, la), (b, sb, lb) in zip(segs, segs[1:]):
        if sb < sa + la - 0.05:
            print(f"  ⚠ реплики накладываются: {sa + la:.2f} > {sb:.2f}")
    track = vdir / "voice.mp3"
    build_track([(f, st) for f, st, _ in segs], total, track)
    # «голос из трубки» на интервалах voice.phoneFx [[start, end], …] (полоса 300–3400 Гц)
    if voice_cfg.get("phoneFx"):
        en = "+".join(f"between(t,{a},{b})" for a, b in voice_cfg["phoneFx"])
        af = f"highpass=f=320:enable='{en}',lowpass=f=3200:enable='{en}',highpass=f=320:enable='{en}',lowpass=f=3200:enable='{en}',volume=1.25:enable='{en}'"
        tmp = vdir / "voice.phone.mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(track), "-af", af, "-ar", "44100", "-b:a", "192k", str(tmp)], check=True)
        tmp.replace(track)
    voice_cfg.update({"mode": "tts", "provider": "elevenlabs", "track": f"voice/{sc['id']}/voice.mp3", "speech": [[round(st, 3), round(st + ln, 3)] for _, st, ln in segs]})
    sc["voice"] = voice_cfg
    sc.pop("captions", None)
    dump_scenario(sc, path)
    print(f"Готово: {len(segs)} реплик, ролик {total:.1f} c")


def dump_scenario(sc, path):
    caps = sc.pop("captions", None)
    text = json.dumps(sc, ensure_ascii=False, indent=2)
    if caps is not None:
        lines = ",\n".join("    " + json.dumps(w, ensure_ascii=False) for w in caps)
        text = text[:-2] + f',\n  "captions": [\n{lines}\n  ]\n}}'
        sc["captions"] = caps
    Path(path).write_text(text + "\n", encoding="utf-8")


def main():
    load_env()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("scenario")
    ap.add_argument("--source")
    ap.add_argument("--provider", choices=["elevenlabs", "openai"])
    ap.add_argument("--voice")
    ap.add_argument("--regen", action="store_true")
    ap.add_argument("--scene")
    ap.add_argument("--subtitles", choices=["on", "off"])
    ap.add_argument("--no-fit", action="store_true")
    ap.add_argument("--target", type=float, help="желаемая длина ролика, c")
    ap.add_argument("--none", action="store_true")
    args = ap.parse_args()

    path = ROOT / args.scenario if not Path(args.scenario).is_absolute() else Path(args.scenario)
    sc = json.loads(path.read_text(encoding="utf-8"))
    sid = sc["id"]
    vdir = ROOT / "public" / "voice" / sid
    vdir.mkdir(parents=True, exist_ok=True)
    mode, src = pick_source(sc, args)
    voice_cfg = dict(sc.get("voice") or {})
    # язык и модель озвучки из сценария: voice.language ("uz", "ru"…), voice.model (eleven_v3 для узбекского)
    if voice_cfg.get("language"):
        os.environ["TTS_LANG"] = voice_cfg["language"]
    if voice_cfg.get("model"):
        os.environ["ELEVENLABS_MODEL"] = voice_cfg["model"]

    if args.subtitles:
        sc["subtitles"] = args.subtitles == "on"

    if mode == "none":
        sc["voice"] = {"mode": "none"}
        sc.pop("captions", None)
        dump_scenario(sc, path)
        print("Озвучка убрана.")
        return

    scenes = sc["scenes"]
    track = vdir / "voice.mp3"

    if mode == "tts" and any(s.get("lines") for s in scenes):
        if src != "elevenlabs":
            raise SystemExit("Диалог с несколькими голосами пока только через ElevenLabs.")
        dialogue(sc, path, vdir, args)
        return

    if mode == "tts":
        provider = src
        tts = tts_elevenlabs if provider == "elevenlabs" else tts_openai
        voice = args.voice or voice_cfg.get("voiceId")
        only = {int(x) - 1 for x in args.scene.split(",")} if args.scene else None
        texts = [s.get("voiceover", "").strip() for s in scenes]
        raw = {}
        for i, s in enumerate(scenes):
            text = texts[i]
            if not text:
                continue
            h = hashlib.sha1(f"{provider}|{voice}|{text}".encode()).hexdigest()[:10]
            f = vdir / f"scene-{i + 1:02d}-{h}.mp3"
            if not f.exists() or args.regen or (only is not None and i in only):
                for old in vdir.glob(f"scene-{i + 1:02d}-*"):
                    old.unlink()
                prev_t = next((texts[k] for k in range(i - 1, -1, -1) if texts[k]), None)
                next_t = next((texts[k] for k in range(i + 1, len(texts)) if texts[k]), None)
                print(f"  сцена {i + 1}: озвучиваю ({provider}) — {text[:60]}")
                tts(text, f, voice=voice, prev_text=prev_t, next_text=next_t)
                trim_silence(f)
            raw[i] = (f, ffprobe_duration(f))
        # темп речи под желаемую длину ролика
        tempo = 1.0
        if args.target and not args.no_fit:
            speech_sum = sum(ln for _, ln in raw.values())
            fixed = sum(s["duration"] for k, s in enumerate(scenes) if k not in raw) + len(raw) * (LEAD + TAIL)
            want = args.target - fixed
            if want > 0:
                tempo = speech_sum / want
            clamped = min(1.12, max(0.9, tempo))
            if abs(clamped - tempo) > 0.001:
                print(f"  ⚠ чтобы уложиться в {args.target:.0f} c, нужен темп ×{tempo:.2f}; беру ×{clamped:.2f}. Сократите/дополните текст.")
            tempo = clamped
        segs = []
        t = 0.0
        for i, s in enumerate(scenes):
            if i not in raw:
                t += s["duration"]
                continue
            f0, _ = raw[i]
            f = f0.with_suffix(".fit.mp3")
            retime(f0, f, tempo)
            length = ffprobe_duration(f)
            if not args.no_fit:
                s["duration"] = round(max(MIN_SCENE, LEAD + length + TAIL), 3)
            segs.append((f, t + LEAD, length))
            t += s["duration"]
        total = sum(s["duration"] for s in scenes)
        build_track([(f, st) for f, st, _ in segs], total, track)
        speech = [[round(st, 3), round(st + ln, 3)] for _, st, ln in segs]
        voice_cfg.update({"mode": "tts", "provider": provider, "track": f"voice/{sid}/voice.mp3", "speech": speech, "tempo": round(tempo, 3)})
        if voice:
            voice_cfg["voiceId"] = voice
        script_text = " ".join(x for x in texts if x)
    else:
        if not src.exists():
            raise SystemExit(f"Нет файла {src}")
        print(f"  беру ваш файл: {src}")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vn", "-ac", "2", "-ar", "44100", "-b:a", "192k", str(track)], check=True)
        audio_len = ffprobe_duration(track)
        print("  whisper: расшифровываю запись для таймингов…")
        tr = transcribe(track)
        if not args.no_fit:
            fit_from_file(sc, tr["words"], audio_len)
        speech = [[s["start"], s["end"]] for s in tr["segments"]]
        rel = os.path.relpath(src, ROOT)
        voice_cfg.update({"mode": "file", "source": rel, "track": f"voice/{sid}/voice.mp3", "speech": speech})
        script_text = " ".join(s.get("voiceover", "") for s in scenes).strip()
        if not script_text:
            (vdir / "transcript.txt").write_text(tr["text"], encoding="utf-8")
            print(f"  в сценах нет voiceover — расшифровка сохранена в public/voice/{sid}/transcript.txt")

    sc["voice"] = voice_cfg
    # слова для субтитров — whisper по готовой дорожке, орфография из сценария
    print("  whisper: тайминги слов для субтитров…")
    tr2 = transcribe(track, prompt=script_text or None)
    words = align_to_text(tr2["words"], script_text) if script_text else tr2["words"]
    sc["captions"] = words
    dump_scenario(sc, path)
    total = sum(s["duration"] for s in scenes)
    print(f"Готово: {path.relative_to(ROOT)} — {len(scenes)} сцен, {total:.1f} c, {len(words)} слов в субтитрах (показ: {'вкл' if sc.get('subtitles') else 'выкл'})")


if __name__ == "__main__":
    main()
