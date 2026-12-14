---
name: voice
description: Добавить или перегенерировать озвучку ролика (ElevenLabs/OpenAI по ключу из .env или файл пользователя voice.mp3), подогнать тайминги сцен и обновить слова для субтитров, затем перерендерить. Вызов /voice <ролик> [файл.mp3] [пожелания].
argument-hint: <id или scenarios/<id>.json> [voice.mp3] [голос/темп/субтитры]
---

# /voice — озвучка ролика

Аргументы: `$ARGUMENTS`. Ролик = `scenarios/<id>.json` (можно передать только id).

## Источник голоса (как в CLAUDE.md)
1. Пользователь дал файл (`voice.mp3`, путь, вложение) → `--source <файл>`. Запись берётся как есть, whisper расставляет границы сцен по словам из `voiceover`.
2. Иначе ключ в `.env`: `ELEVENLABS_API_KEY` (приоритет) или `OPENAI_API_KEY` → генерация на русском по `voiceover` сцен.
3. Иначе `voice.mp3` в корне проекта.
4. Иначе озвучить нечем: скажи об этом и предложи прислать файл или ключ.

## Команды
```
.venv/bin/python scripts/voice.py scenarios/<id>.json [--target <сек>]   # озвучить (кэш: неизменённые сцены не перегенерируются)
  --regen                 перегенерировать всё (другой голос/интонация)
  --scene 2,4             перегенерировать только эти сцены
  --voice <voice_id>      другой голос (ElevenLabs id; OpenAI: alloy, onyx, nova, shimmer…)
  --provider openai       принудительно провайдер
  --source путь.mp3       файл пользователя
  --subtitles on|off      показ субтитров
  --none                  убрать озвучку
```
- `--target` держит общую длину: темп речи меняется в пределах 0.9–1.12. Если скрипт пишет «⚠», сократи или дополни `voiceover`.
- Если в сценах нет `voiceover`, а пользователь дал свою запись, скрипт сохранит расшифровку в `public/voice/<id>/transcript.txt`. Разложи текст по сценам (`voiceover`) и запусти ещё раз, чтобы границы сцен встали точно.
- Голоса ElevenLabs: `curl -s -H "xi-api-key: $KEY" https://api.elevenlabs.io/v1/voices`. Голос по умолчанию George (`JBFqnCBsd6RMkjVDRZzb`), меняется через `ELEVENLABS_VOICE_ID` в .env.

## После озвучки
1. Проверь вывод: длительность, число слов в субтитрах.
2. `node scripts/preview.mjs scenarios/<id>.json`: субтитры не должны налезать на контент.
3. `node scripts/render.mjs scenarios/<id>.json`, затем отчёт и кадры пользователю.
