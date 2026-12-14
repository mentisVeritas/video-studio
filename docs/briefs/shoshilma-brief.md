# Shoshilma film — brief for shot agents

Project: /home/user (Remotion 4.0.548 studio). Read /home/user/CLAUDE.md (rules), /home/user/styles/shoshilma/style.md (visual rules), and the kit:
- styles/shoshilma/components/Phone.tsx — phone body + generic banking-app UI kit + Shoshilma chat parts (screen coordinates 390×844 pt). Look at styles/shoshilma/components/shots/chat.tsx: it is currently a TEMPORARY kit demo showing how to use the kit (the phone agent will replace it).
- styles/shoshilma/components/Cinema.tsx — Bokeh, Grade, Grain (global overlay already), Vignette, LightLeak, LineSubs (cinema subtitles for dialogue lines), OnScreenText, GRADE colors.
- src/components/Motion.tsx — motion kit (EASE, tween, usePop, Float, drift, Burst...). src/components/Icon.tsx — lucide icons (kebab-case).
- Scenario: scenarios/shoshilma-demo.json — 10 `shot` scenes; all on-screen texts live in `scene.data` (USE THEM, character-for-character). Dialogue in `scene.lines` (start/end absolute seconds already filled).
- Shot component signature: `React.FC<SceneProps<ShotScene>>` (src/engine/style.ts): props scene, theme, layout, durationInFrames, index, start (absolute frame of scene start), music. Default export from styles/shoshilma/components/shots/<shot>.tsx (registered in styles/shoshilma/index.tsx — already done).

## The film
60 s, 16:9 1920×1080, **24 fps**. Fintech demo: "Shoshilma" (Uzbek "don't rush") — an AI verification assistant inside a generic mobile banking app in Uzbekistan. When antifraud flags a risky transfer, instead of an SMS code Shoshilma starts a short conversation, recognizes a scammer's script and stops the transfer. Setting: Tashkent, present day. Language: Russian.
We have NO photoreal video model. Make it feel cinematic with light, depth of field (Bokeh, blurred layers), slow camera moves (scale/translate 2–4% per shot, parallax: background slower than foreground), rack-focus (animate blur of layers), grain/vignette, color grading per world, well-composed close-ups of the phone. People are stylized silhouettes with soft rim light — elegant, not cartoony. No real bank logos/brands.

## Timeline (absolute seconds; scene start frames at 24 fps)
| # | shot | sec | start frame | content |
|---|---|---|---|---|
| 1 | stat | 0–5 | 0 | black; white text line1 fades in 0.4–1.6 s, line2 at 2.6 s; slow push-in; low hit sound at 0.3 |
| 2 | call | 5–10 | 120 | Dilorom's kitchen, warm daylight. Phone rings from 5.3 (caller ID «Служба безопасности банка» clearly readable on the incoming-call screen), she looks worried, answers at 6.8 (phone to ear). Scammer voice starts 7.0 (J-cut; heard via phone) — show LineSubs |
| 3 | scammer | 10–15 | 240 | cold dark room, scammer half in shadow reading from a script on the monitor (script lines in data.script), calm/confident, talking. Voice continues until 15.18 — LineSubs |
| 4 | transfer | 15–21 | 360 | close-up: Dilorom's hand copies the card number from a paper note into the app (typing 15.3–16.8), amount «15 000 000 сум» 17.0, presses «Перевести» 17.6, SMS banner with code arrives 18.0, she types code 18.4–19.0, «Перевод выполнен» 19.3. Caption (data.caption) visible 18.6–21.0. Quick insert: scammer smiles (ScammerSmile from ./scammer) around 19.8–20.6 |
| 5 | rewind | 21–25 | 504 | VHS rewind back to the moment before confirmation (reverse of shot 4 UI states, scanlines, RGB split, tracking band, «◀◀» timecode) 21.0–23.5; caption «А теперь — с Shoshilma» 23.0–25.0; at 23.6 instead of the SMS code the phone shows the Shoshilma chat opening, bubble «Shoshilma: давайте убедимся, что всё в порядке» at 24.0 |
| 6 | chat | 25–33 | 600 | phone-screen chat: AI bubble data.question at 25.4 (voice 25.50–28.24); Dilorom answers by voice 28.60–33.20 (recording wave + her transcribed reply data.answer appears progressively as a user bubble). Optionally a short shot of Dilorom speaking into the phone |
| 7 | stop | 33–42 | 792 | phone screen: red tag data.tag at 33.6, fact card data.fact at 34.4; AI voice 33.90–41.89 (data.warning shown as AI bubble or not — your call); transfer status changes to data.status «Перевод остановлен» at 40.6 |
| 8 | relief | 42–48 | 1008 | Dilorom hangs up at 42.6 and exhales with relief (warm); cut at 45.0 to scammer: his monitor shows «Перевод отклонён» (data.declined) at 45.2; pulls off headset in frustration at 46.2 |
| 9 | honest | 48–54 | 1152 | Aziz (24, grey hoodie) in a modern café sends «2 000 000 сум» to his brother: amount 48.6; Shoshilma asks «Для чего перевод?» 49.8; he types «Брату на учёбу» 50.6–51.6; green check «Готово» 52.2; caption «Честный перевод — 5 секунд.» 52.4–54 |
| 10 | outro | 54–60 | 1296 | clean white infographic: three blocks with arrows «Антифрод банка» → «Shoshilma (AI-разговор)» → «Решение» appearing 54.3/54.9/55.5; note line 56.2; then Shoshilma logo (round teal icon ShoshilmaMark + Wordmark) at 57.4 and tagline «Не спеши. Мы проверим.» 58.0; holds to 60 |
Total 1440 frames. Sound effects will be placed by the lead at exactly these times — please animate key events at these times (±0.1 s). Music: tense until 21 s, calm/hopeful from 21 s.

## Rules
- On-screen text from scene.data exactly; sharp and legible: UI text in the phone ≥ ~28 px in final frame when it's the subject (phone height ≥ ~850 px for close-ups), captions/titles ≥ 44 px at 1080p. High contrast.
- Only lead edits Phone.tsx / Cinema.tsx / index.tsx / scenario. If you need a kit change, write a local helper in your own file, or note it in your report.
- Each shot paints a full opaque background (cuts are hard cuts: the next scene is drawn over the previous one).
- No flashes (>3/s), no full-frame brightness pulses; screen glow on faces is static or slow. Grain is global already.
- Deterministic; no CSS animations; useCurrentFrame + interpolate/spring/tween/noise.
- `npx tsc -p .` must pass.

## Checking
- `node scripts/preview.mjs scenarios/shoshilma-demo.json --frames <absolute frames> --id _<yourname>` → out/_<yourname>/preview.jpg and individual PNGs in out/_<yourname>/preview/ (Read them — look at full-size PNGs for text sharpness).
- Optional short video check: `npx remotion render src/index.ts Scenario out/_<yourname>.mp4 --props=scenarios/shoshilma-demo.json --frames=<a>-<b> --browser-executable=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1) --concurrency=1` then `.venv/bin/python scripts/flash_check.py out/_<yourname>.mp4`. 4 shared cores — concurrency 1, no full renders. Delete your out/_* files when done.
- Report: what you built per shot, the exact event times you animated, any kit requests.
