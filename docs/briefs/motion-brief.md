# Motion upgrade brief (shared for all style agents)

Project: /home/user — a Remotion 4.0.548 video studio (read /home/user/CLAUDE.md first; it is the project's rulebook, and its quality rules are mandatory).
The user (Russian-speaking) watched the "music genres" video (scenarios/music-genres*.json, 16 scenes, 60 s, 9:16) and said:
"animations repeat and are a bit boring — I want more motion design". Voice and text are good — DO NOT change scenario texts, durations, voice, captions or music.

## What already exists (engine, done by the lead — do not edit files under src/)
- Scenes now OVERLAP during transitions (outgoing scene padded by `enterFrames`, both visible). Transitions: push | slide | zoom | wipe | fade | none | mix (mix = rotating per scene index). Implemented in src/components/Transition.tsx (SceneTransition) — it also adds a CAMERA inside every scene: slow push-in +4% (every 3rd scene pulls out), noise drift ±8 px, ±0.3°. So your scene content must NOT add its own full-scene zoom; base scale already 1.025.
- SceneProps now has `start` (absolute frame of scene start) and `music?: SceneMusic` (music file under this scene + its start frame) — use for audio-reactive visuals.
- Motion kit in src/components/Motion.tsx, exported from src/components/index.ts:
  - `EASE.out` (0.16,1,0.3,1 expo-out, main), `EASE.back` (overshoot), `EASE.whip`, `EASE.inOut`, `EASE.in`
  - `tween(frame, delay, dur, easing)` 0→1; `usePop(delay, "pop"|"snappy"|"soft")` spring (pop ≈ 10% overshoot)
  - `drift(seed, frame, fps, speed)` noise −1..1; `<Float seed amp rotate speed>` organic floating wrapper
  - `<MaskWords text delay stagger style>` words rise from under a mask; Caption also has `animation="mask" | "blur" | "pop"` and highlight markers/underlines now SWEEP in (left→right) after the word lands
  - `<Marker color delay>` sweeping highlight; `<DrawLine width thickness color delay>` line draws on
  - `<Burst size colors delay count seed>` particle burst (small sparks, not a brightness flash)
  - `<Rings size color period>` expanding thin rings (period ≥ 30 frames)
  - `<Equalizer music sceneStart width height bands colors delay mirror glow>` audio-reactive bars driven by the real music under the scene (smoothed, fast attack/slow release)
  - `<Spectrum music sceneStart bands>{(levels)=>…}</Spectrum>` raw levels 0..1 render-prop; `<Pulse music sceneStart>{(energy)=>…}</Pulse>` bass energy 0..1 (use for ≤4% scale pulses)
  - `Icon` has a new `draw` prop (0..1) — stroke draw-on for lucide icons
- Generic scenes (src/engine/generic-scenes.tsx) are being upgraded by the lead in parallel — don't touch.

## Research takeaways to apply (numbers at 30 fps)
- Entrances ease-out (EASE.out), exits ease-in, moves inOut. Small elements 8–12 frames, panels 14–20, springs/bounces 24–36 to settle.
- Follow-through: secondary parts lag the main one by 2–4 frames. Anticipation before big moves (3–5% opposite, 4–6 frames).
- Never fully static: after entering, keep secondary motion — Float (amp 6–15 px, slow), breathe period ≥ 2 s, Pulse to the beat ≤ 4% scale.
- Text: per-word stagger 2–3 frames; mask reveal (best "pro" look); key word scale pop 0.6→1.08→1; marker sweep 8–12 frames ~4 frames after word; underline draw 10–14 frames. Per-letter only for ≤3-word hero titles (Cyrillic: prefer per word).
- Icons: stroke draw-on 14–18 frames → fill/badge fades in 6 frames → scale settle 0.9→1 (pop).
- Lists: stagger 5–8 frames, each item slides 30–40 px + fade 10 frames; ALTERNATE choreography between list scenes (from left / from right / cards flip in / pop scale / drop from top) chosen by `index` so the 5 "Кому подходит" scenes don't look the same. Icon in each item pops after its card lands, with a small Burst.
- Counters: ease-out 30–45 frames, final value pops 1.06→1, add ring/progress arc drawing around.
- Decorative secondary: bursts of 6–12 sparks on key beats, floating shapes, line drawing, grain (if style fits).
- Audio-reactive: GENRE TITLE scenes (Поп, Хип-хоп, Рок, Электроника, R&B — `title` scenes with an `icon` and kicker "жанр N") must visibly react to their genre music: Equalizer bars and/or Pulse on the icon/rings. This is the highlight of the video. Keep reactive area small (< ~15–20% of frame) and moderate brightness.
- Variation: use `index` to vary layout/entry so similar scenes differ; never repeat the same entry choreography twice in a row. Strongest moves for the hook (scene 0), midpoint and CTA.

## Hard rules
- Deterministic only: no Math.random/Date; use `rand(seed)` (src/engine/anim.ts) or noise. No CSS animations/transitions. Animate with useCurrentFrame + interpolate/spring/tween.
- No flashes > 3/s: never pulse brightness/opacity of large areas; background color changes only at scene boundaries; oscillations period ≥ 2 s (beat Pulse only on small elements, scale ≤ 4%).
- Text sizes only from layout.text (≥ small); content inside layout.safe (9:16: top 220, bottom 420 px — subtitles live below). Max ~6 words per line, 3 lines.
- Keep the style's identity and its style.md rules; UPDATE style.md to document the new motion rules you add.
- `npx tsc -p .` must pass.

## How to check your work
- Preview stills: `node scripts/preview.mjs scenarios/<your-scenario>.json --frames 30,95,190,300,...` (outputs out/<id>/preview.jpg; use `--id _yourname-test` to avoid clobbering). Read the jpg with the Read tool and LOOK at it. Check mid-animation frames too (e.g. scene start + 6, +12) and late frames (75% of scene).
- Scene start frames for music-genres (30 fps): 0, 87, 235, 316, 420, 581, 674, 820, 906, 1029, 1137, 1245, 1377, 1480, 1599, 1712; total 1802.
- Optionally a short MP4 check of a range: `npx remotion render src/index.ts Scenario out/_x.mp4 --props=scenarios/<file>.json --frames=316-640 --browser-executable=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1) --concurrency=1` then `.venv/bin/python scripts/flash_check.py out/_x.mp4`. The machine has only 4 cores shared by 4 workers: use --concurrency=1 and do NOT run full renders — the lead will render final videos.
- Delete your temporary out/_* files when done.

## Report back
Short list of what you changed (files), what each scene type now does, and anything you need from the shared engine (don't edit src/ yourself — ask).
