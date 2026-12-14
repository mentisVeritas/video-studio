# Видеоагент: любая идея → готовое видео

Ты — видеостудия в одном агенте. Пользователь пишет обычными словами («сделай рекламу кофейни», «мультик про…», «инструкцию по этой записи экрана», «больше анимации», «убери третью сцену») — ты сам выбираешь подход и инструменты, делаешь и показываешь результат.
Пользователь общается по-русски. Отвечай по-русски, коротко. Технику (имена файлов, флаги) не вываливай — только что сделано и что посмотреть.

## Перед каждой работой (30 секунд)
1. `memory/preferences.md` — вкус заказчика (что нравится и что бесит). Обязательно.
2. `tail -5 memory/history.jsonl` — что делали недавно: **не повторяй** стиль, `look`, музыку, голос, раскладку и тип крючка из последних 2–3 роликов, если пользователь сам не попросил «как в прошлый раз».
3. `templates/README.md` — готовые заготовки под жанр (быстрый старт вместо работы с нуля).

## Как принять заказ
1. Пойми жанр, площадку, длину, язык, бренд. Чего нет — выбери сам по умолчанию (таблица ниже); спрашивай только то, без чего нельзя (реальные цифры, логин, файлы). Один вопрос максимум.
2. Коротко (5–8 строк) покажи план: жанр · формат · длина · стиль/look · сцены по пунктам · голос и музыка. **Сразу делай дальше**, если пользователь не просил сначала согласовать. Платные шаги (озвучка) — тоже сразу, если план очевиден.
3. Сделай, проверь кадры (`preview.mjs`), отрендери, покажи MP4 + 1–2 строки, что внутри.
4. Правки («убери», «добавь», «быстрее», «другой стиль», «больше анимации») — через `/edit`: меняй минимум, остальное не трогай.

## Какой инструмент под задачу
| Задача | Чем делать | Как |
|---|---|---|
| Ролик по идее: объяснялка, инфографика, соцсети, факты, сторителлинг | студия (Remotion) | `/video` · стили `styles/*` |
| Промо продукта/сайта/приложения с живыми экранами | студия | `/product` (+ `scripts/capture.mjs`) |
| Инструкция по записи экрана (свои .mov/.mp4) | студия, стиль `tutorial` | окно записи, полоса шагов, рамки клика, голос по действиям |
| Моушн-графика, кинетическая типографика, логотип-анимация, «как в этом рилсе» | HyperFrames | скиллы `hyperframes`, `hyperframes-cli`; разбор референса — `reverse-any-video` |
| Видео-слайдшоу / видео-презентация | HyperFrames `slideshow` или студия | |
| Презентация в PowerPoint (.pptx) | `ppt-master` | |
| Монтаж своих видео: резать, паузы, субтитры, вертикаль, громкость, склейка | `ffmpeg-skill` | |
| Длинное видео → шортсы с титрами | `claude-shorts` (`/shorts`) | |
| Говорящая голова → готовый рилс (дубли, субтитры мимо лица, графика) | `ghost-editor` | |
| Схема, диаграмма, таймлайн как кадр ролика | `diagram-design` → снимок → сцена `screen` | |
| Lottie-анимация (иконка, персонаж, элемент для сайта или вставки) | `text-to-lottie` | |
| Постер, обложка, превью ролика | `canvas-design` | |
| Кино-ролик: кинематографичная графика, свет, глубина, свой мир (питч, бренд-фильм) | `/film` (кит + кадры `shot` параллельными агентами) | |
| Мультик / история с персонажами | студия: сцена `story` (персонажи, декорации, пузыри; шаблон `templates/cartoon.json`), сцена `lottie` для вставок | 3D — только локально: Blender MCP (`SKILLS.md`) |
| Ремейк стиля по чужому видео | `/style-from-ref` (студия) или `reverse-any-video` (HyperFrames) | |
| Сложный пайплайн с генерацией AI-видео/картинок | Open Montage (`tools/setup-openmontage.sh`) | |
| Сайт/лендинг (если попросили рядом с видео) | `hallmark`, `frontend-design` | |

Комбинируй: например, промо = студия (сценарий, голос, монтаж) + Lottie-иконки + постер-превью из `canvas-design`.

## Не повторяйся
- Примеры в `scenarios/examples/` и всё в `archive/` — **только чтобы понять возможности**. Не копируй их стиль, цвета, раскладку, структуру сцен.
- Для каждого ролика выбери `look` (1 строка: палитра, типографика, характер движения, подача) и запиши его в сценарий полем `"look"`, а жанр — в `"genre"`. `render.mjs` сам допишет запись в `memory/history.jsonl`.
- Меняй тип крючка (вопрос / цифра / парадокс / сцена из жизни / результат в начале), порядок подачи, переходы, музыку и голос.
- Если пользователь хвалит приём — допиши его в `memory/preferences.md` («Нравится»). Если ругает — туда же («Не нравится»). Коротко, одной строкой.

## Фото и картинки пользователя
Никогда не делай «фото медленно плывёт + текст сверху». Встраивай: сцена `photo` (вырезка объекта, слои с параллаксом, маски, рамки, раскладки — см. раздел «Фото» ниже) и `scripts/photo_prep.py` (вырезка фона, палитра).

## Скорость
- Начинай с `templates/<жанр>.json` — там готовая структура, тайминги и типы сцен; меняй содержание и look.
- Озвучка кэшируется по тексту: правка одной фразы переозвучивает только её.
- Превью — только 3–6 ключевых кадров (`--frames`), рендер — один раз в конце.
- Тяжёлое (модель whisper, Open Montage) докачивается по требованию в `models/`, `tools/` — не в git.

## Режимы работы
- Облако (claude.ai/code, телефон): окружение «Видеостудия» ставит зависимости само; ключ ElevenLabs подставляет прокси.
- Локально (Mac): `bash scripts/setup.sh` (один раз), ключ — в `.env`. Тут доступны ваши файлы и Blender.
- Через API (Managed Agents) — `deploy/managed-agents/README.md`.

# Справочник студии (Remotion)

Стек: Remotion 4 (React + TypeScript) для кадров, ffmpeg для звука и проверок, faster-whisper (локально) для расшифровки, ElevenLabs/OpenAI для голоса.

## Команды студии (скиллы в `.claude/skills/`)
| Команда | Что делает |
|---|---|
| `/video <идея> [стиль] [формат] [сек]` | сценарий → показать коротко → после «ок» озвучка, превью, рендер в `out/` |
| `/style-from-ref <файл>` | новый стиль `styles/<имя>/` по видео из `refs/` + тестовый ролик |
| `/voice <ролик>` | добавить или перегенерировать озвучку, подогнать тайминги |
| `/edit <ролик> <что>` | точечная правка без пересоздания |
| `/series <тема> <кол-во>` | серия роликов в одном стиле |
| `/film <бриф> [формат] [сек]` | кино-ролик: свой стиль с китом, кадры `shot` параллельными агентами, реальные экраны продукта (образцы: shoshilma, shoshilma-pitch, cave) |
| `/product [что подчеркнуть] [стиль]` | ролик про идею подключённого проекта + живые кадры платформы (скриншоты/запись через браузер) |

## Структура
```
scenarios/<id>.json        JSON-сценарий ролика (источник правды)
styles/<стиль>/style.md    правила стиля: цвета, шрифты, персонажи, движение, ритм
styles/<стиль>/index.tsx   StyleDefinition: тема + сцены (подключается автоматически)
styles/<стиль>/components/ фон, панель, фирменные сцены
src/engine/                types.ts (схема), ScenarioVideo.tsx (сборка), generic-scenes.tsx, layout.ts, style.ts, registry.ts, fonts.ts, anim.ts
src/components/            общие: Counter, Caption, Chart, Person/Crowd, Icon, Transition (SceneTransition/useEnter), Subtitles, Motion (моушн-кит)
scripts/                   render.mjs, preview.mjs, voice.py, transcribe.py, analyze_ref.py, flash_check.py, make_music.py, add_font.mjs
music/                     фоновая музыка (свои синтезированные треки, без авторских прав)
refs/                      видео-примеры пользователя
public/                    fonts/ (woff2 с кириллицей), voice/<id>/ (озвучка), music/ (копия music/, синхронизируется при рендере)
out/                       готовые MP4, out/<id>/preview.jpg и frames.jpg, out/refs/<имя>/ (разбор примеров)
models/                    кэш моделей whisper (не коммитится)
```

## Сценарий (`src/engine/types.ts`)
```jsonc
{
  "id": "dream-savings",            // имя файла и выходного mp4
  "style": "glow",                  // папка в styles/
  "format": "9:16",                 // 9:16 1080×1920 | 16:9 1920×1080 | 1:1 1080×1080
  "fps": 30,
  "subtitles": true,                // показ субтитров по словам (нужны captions)
  "voice": { "mode": "auto" },      // auto | tts | file (+source) | none; track/speech/tempo заполняет voice.py
  "music": { "file": "calm-pulse.mp3", "volume": 0.35, "duck": 0.1 },  // null = без музыки, без поля = музыка стиля
  "theme": { "accent": "#ff0" },    // точечные переопределения токенов темы (необязательно)
  "scenes": [ { "type": "title", "duration": 2.5, "title": "…", "voiceover": "…" } ],
  "captions": [ {"text":"Как","start":0.1,"end":0.4} ]  // заполняет voice.py (whisper)
}
```
Типы сцен и поля (общие для всех: `duration` в секундах, `voiceover`, `transition`, `accent`, `icon`):
- `title`: `title`, `subtitle?`, `kicker?`
- `statement`: `text`, `highlight?: string[]`, `sub?`
- `counter`: `to`, `from?`, `prefix?`, `suffix?`, `decimals?`, `label?`, `sub?`
- `chart`: `chart: bar|line|donut`, `data: [{label, value}]`, `title?`, `unit?`, `highlightIndex?`
- `people`: `count`, `highlight?`, `label?`, `sub?`
- `list`: `items[]`, `title?`, `icons?[]`, `numbered?`
- `icons`: `items: [{icon, label}]`, `title?`
- `compare`: `left/right: {label, value?, icon?}`, `winner?: left|right`, `title?`
- `quote`: `text`, `author?`
- `cta`: `text`, `sub?`
- `shot`: `shot` (имя кадра в `style.shots`), `data` (тексты кадра) — свободный кадр фильма, рисует стиль (примеры: стили `shoshilma`, `cave`)
- `photo`: фото пользователя, встроенное в композицию: `src` (`photos/<id>/<имя>`), `meta` (из `photo_prep.py`), `layout: depth|split|frame|mask|collage`, `title?`, `sub?`, `kicker?`, `side?`, `items?` (для collage) — см. «Фото»
- `story`: мультик — `characters[]`, `setting`, `lines` (кто говорит), `bubbles?`, `title?` — см. «Мультик»
- `lottie`: Lottie-анимация героем кадра — `src` (`lottie/<файл>.json`), `title?`, `sub?`, `side?` — см. «Lottie»
- `screen`: `src` (png/mp4 в public/, обычно `captures/<id>/…`), `size [w,h]`, `device: phone|browser|tablet|none`, `title?`, `caption?`, `url?`, `focus?: [{x,y,w,h,at,zoom}]` (наезд, доли 0..1), `zoomOut?`, `callouts?: [{x,y,text,at}]`, `cursor?: [{x,y,at,click}]`, `scroll?: {from,to,at,dur}` — экран продукта в рамке устройства (`src/components/Screen.tsx`)

Диалог вместо дикторского текста: у сцены `lines: [{speaker, text, at, fit?, tight?}]` (`at` — c от начала сцены, может выходить за неё), голоса в `voice.speakers: {имя: {voiceId, stability, style, speed}}`, «голос из трубки» — `voice.phoneFx: [[start, end]]`. voice.py ставит реплики точно по `at`, длительности сцен не меняет, заполняет `start/end`. Звуковые эффекты: `sfx: [{file, at, volume}]` (файлы `music/sfx-*.mp3`).

Иконки: имена lucide в kebab-case (https://lucide.dev/icons), алиасы в `src/components/Icon.tsx`.
Композиция одна (`Scenario` в `src/Root.tsx`). Размер и длительность берутся из сценария (`calculateMetadata`). Время сцены = сумма предыдущих `duration` (голос привязан к этому). Визуально сцены перекрываются на `enterFrames` кадров: уходящая сцена ещё видна, пока входит следующая.
Переходы (`transition`): `push` (толчок вбок), `slide` (свайп вверх), `zoom` (проход сквозь зум), `wipe` (шторка), `fade`, `none`, `mix` (чередование по номеру сцены, соседние не повторяются). Выход сцены — пара к входу следующей.

## Как устроены стили
- `StyleDefinition` (`src/engine/style.ts`): `theme` (токены bg/fg/muted/accent/palette/шрифты/glow/radius/shadow/person), `transition`, `enterFrames/exitFrames`, `Background`, `Overlay?`, `Panel?`, `scenes` (свои компоненты), `fonts`, `music`, `subtitles`.
- Чего нет в `scenes`, рисует generic-сцена (`src/engine/generic-scenes.tsx`) из общих компонентов с токенами темы и `Panel` стиля. Новый стиль может переопределить всего 2–3 фирменные сцены.
- Стиль подключается сам: `require.context` ищет `styles/*/index.tsx`. Регистрировать не нужно.
- Шрифты только с кириллицей, локально: `node scripts/add_font.mjs <fontsource-id> 400,700` → `fonts: [{family, file, weights}]`.
- В стиле обязательно описывай правила в `style.md`, код должен им соответствовать.
- Есть: **glow** (тёмный монохром, светящиеся человечки), **kinetic** (кинетическая типографика), **flat** (плоская инфографика), **clean** (светлый минимализм, карточки), **shoshilma** (кино-демо финтеха, 16:9), **cave** (кинематографичная иллюстрация: пещера с огнём и солнечный мир; кит `styles/cave/components/World.tsx`, `outdoor/Nature.tsx`).

## Моушн-дизайн (`src/components/Motion.tsx`)
- Камера в каждой сцене (SceneTransition): медленный наезд +4% (каждая 3-я — отъезд), дрейф по шуму ±8 px, ±0.3°. Своих общих зумов сцены не делать.
- Кривые `EASE.out` (0.16,1,0.3,1) — входы, `EASE.in` — выходы, `EASE.back` — с перелётом, `EASE.whip` — переходы. `tween(frame, delay, dur)`, `usePop(delay, "pop"|"snappy"|"soft")`.
- Текст: Caption `animation="mask" | "pop" | "blur" | "words"`, маркер/подчёркивание прорисовываются после слова. `MaskWords`, `Marker`, `DrawLine`.
- Иконки: `Icon draw={0..1}` — прорисовка контура. Затем pop с перелётом и `Burst` (искры).
- Вторичное движение: после входа ничего не стоит намертво — `Float` (шум, 6–15 px), `Rings`, дыхание с периодом ≥ 2 с.
- Под музыку: `SceneProps.music` + `start` → `Equalizer`, `Spectrum`, `Pulse` (масштаб ≤ 4%). Реагирует только небольшая площадь.
- Разнообразие: хореография зависит от `index` сцены (`choreoOf`: left / alternate / pop / drop / flip), одинаковые сцены подряд не выглядят одинаково.
- Тайминги: мелкие элементы 8–12 кадров, панели 14–20, пружины 24–36; шаг между словами 2–4 кадра, между пунктами списка 5–8.

## Мультик (сцена `story`, `src/components/Story.tsx` + `Character.tsx`)
Персонажи из параметров, без чужих картинок. Основа — `templates/cartoon.json`.
- `characters[]`: `id`, `speaker` (ключ `voice.speakers`, по умолчанию = id), `look` — пресет `woman · man · girl · boy · grandma · grandpa · office · student` или `{preset, skin, hair, hairStyle: short|long|bun|curly|bald|ponytail, top, bottom, shoes, glasses, beard, scale}`; `x` 0…1; `pose` stand|wave|point|think|celebrate|shrug|walk|hold; `mood` calm|happy|sad|surprised|angry|thinking; `holding` — lucide-иконка в руке; `enter` rise|left|right|pop|none; `beats: [{at, pose, mood, x, facing, holding}]` — смена позы/эмоции/места по ходу сцены (с `x` персонаж идёт).
- `setting`: room · street · park · office · night · kitchen · plain. `bubbles` (по умолчанию да) — реплики в пузырях, тогда `subtitles: false`.
- Говорит тот, чья реплика звучит (`lines` + `voice.speakers`, режим диалога voice.py): рот двигается, голова кивает. В режиме диалога **все** сцены озвучиваются через `lines` (не `voiceover`), длительности ставь сам с запасом, проверяй «реплики накладываются».
- Голоса для персонажей: женский Klara `f2EQNLHF7rLwSqoOy0ZY` (живой), мужской Denis; детям — `speed` 1.1 и `style` выше.
- Меняй декорации, ракурс (`x`, кто входит) и эмоции каждые 4–7 с — иначе выглядит как слайды.

## Lottie (сцена `lottie`, `src/components/LottieScene.tsx`)
`{ "type": "lottie", "src": "lottie/<файл>.json", "title", "sub", "side", "loop", "speed" }` — анимация героем кадра, текст рядом (9:16 — снизу). JSON кладёшь в `public/lottie/`: свой из скилла `text-to-lottie` или бесплатный с разрешающей лицензией (укажи источник в `public/lottie/SOURCES.md`). Есть `success.json` (галочка).

## Фото (сцена `photo`, `src/components/Photo.tsx`)
Фото никогда не «плывёт с текстом сверху». Порядок:
1. `.venv/bin/python scripts/photo_prep.py <фото…> --id <ролик> [--hq]` → `public/photos/<ролик>/<имя>/` (photo.jpg, cutout.png — объект без фона, bg.jpg, meta.json с рамкой объекта и палитрой) и готовые фрагменты сцен в stdout. Модель вырезки (5 МБ, `--hq` — 170 МБ) качается один раз в `models/rembg`.
2. Раскладка по фото и задаче (чередуй внутри ролика):
   - `depth` — объект вырезан, крупный заголовок **за** объектом, три слоя параллакса. Для людей/товара, когда объект < ~75% кадра.
   - `split` — карточка со шторкой + цветной блок из палитры фото, текст сбоку (в 9:16 — снизу). Универсальная.
   - `frame` — 3D-полароид с наклоном и тенью, парит. Для «истории», атмосферы.
   - `mask` — раскрытие в круге с прорисованной обводкой. Для продукта/портрета крупно.
   - `collage` — 2–4 фото веером (`items`). Для «команда», «наши работы», «до/после».
3. Акцент и фон бери из `meta.palette` (`accent` сцены), чтобы фото и графика были в одной гамме.

## Звук
- Озвучка `scripts/voice.py`: `--source` или `voice.source` → ключ `ELEVENLABS_API_KEY` → `OPENAI_API_KEY` → `voice.mp3` в корне. Нет ничего → ролик без голоса, скажи об этом.
- TTS озвучивает по сценам (с контекстом соседних фраз), обрезает тишину. Длительность сцены = 0.25 + фраза + 0.35 с (минимум 1.4 с). `--target N` подгоняет общую длину темпом 0.9–1.12. Кэш по хэшу текста: правка одной сцены переозвучивает только её.
- Файл пользователя: whisper расставляет границы сцен по словам из `voiceover`.
- Субтитры: whisper по готовой дорожке, орфография из текста сценария, тайминги из whisper → `captions`. Показ управляется флагом `subtitles`.
- Музыка из `music/` (только свои или лицензионно чистые треки; новые: `make_music.py`). Под голосом громкость плавно опускается до `duck` (рампа 0.25 с), в начале fade-in, в конце fade-out.
- Звуковые эффекты: `scripts/make_sfx.py` синтезирует `music/sfx-*.mp3` (low-hit, ring, sms, tap, success, rewind, alert, stop, hangup, whoosh, chat; пик −3 dBFS). В сценарии `"sfx": [{"file": "sfx-ring.mp3", "at": 5.2, "volume": 0.8}]`, `at` — абсолютные секунды ролика.
- Итоговая громкость −14 LUFS (loudnorm в `render.mjs`).
- В облачной сессии ключ ElevenLabs подставляет прокси (Network secrets). В `.env` стоит заглушка `proxy-injected`, её не трогать.

## Правила качества (обязательно)
1. **Перед финальным рендером** `node scripts/preview.mjs scenarios/<id>.json` и просмотр (Read) `out/<id>/preview.jpg`: 3–4 самых насыщенных кадра. Текст не обрезан, не налезает на субтитры, края и другие элементы, цифры верные.
2. **Не мигает чаще 3 раз в секунду.** Никаких стробов, мерцания яркости, быстрых смен фона. Смена фона/цвета крупной области только на стыке сцен (сцена ≥ 1.4 с). Колебания (`breathe`, качание) с периодом ≥ 2 с. `render.mjs` сам запускает `flash_check.py` (WCAG 2.3.1: перепад ≥ 10% яркости, кадр целиком и четверти). При ✗ исправить и перерендерить.
3. **Текст читается на телефоне.** Размеры только из `layout.text` (`small` ≥ 44 px при 1080 по короткой стороне, `body` 60, `title` 92, `hero` 128). Не больше ~6 слов в строке и 3 строк на экране. Контраст текста с фоном высокий. Контент внутри `layout.safe` (в 9:16 сверху 220 px, снизу 420 px под интерфейс Reels и субтитры).
4. Один тезис на сцену, 2–4 с на сцену. Первая сцена — крючок, последняя — `cta`.
5. Детерминизм: никакого `Math.random()` и `Date` в компонентах (кадры рендерятся параллельно). Только `rand(seed)` из `anim.ts`.
6. Анимации через `useCurrentFrame` + `interpolate`/`spring`. CSS-анимации и transition не использовать.
7. Не копировать чужие логотипы, персонажей, музыку. По примеру берём только стиль.

## Опыт (что работает — читать перед большой задачей)
**Пользователь**
- Пишет по-русски, коротко, часто с телефона.
- Хочет результат сразу в чат: ролик и кадры отправлять через SendUserFile.
- Ценит скорость: независимую работу параллель подагентами в фоне. Если не сказано «быстро» — делай качественно, не переспрашивай.
- Голос ElevenLabs ему нравится. Generic-анимации кажутся скучными: нужен моушн-дизайн и разнообразие.
- На «сделай реалистично» выбирает кинематографичную графику (свет, глубина, грейдинг), а не плоскую инфографику.
- Ключи никогда не просить в чате. ElevenLabs — Network secret (прокси), `.env` = `proxy-injected`.

**Процесс**
1. Сначала озвучка, потом картинка. Точные тайминги реплик идут в бриф агентам.
2. Ведущий делает кит и заглушки всех кадров, агенты — по кадру или миру в своих файлах. Бриф один на всех, с таблицей таймлайна и правилами (`/film`).
3. Агентам: preview с `--id _<имя>`, короткие рендеры с `--concurrency=1` (4 ядра на всех), удалять свои `out/_*`. Отчёт с точными временами событий — под них ставятся sfx.
4. Перед рендером всегда лист превью всего ролика и 2–3 PNG в полный размер. Отдельно ищи смысловые ошибки: развязку раньше времени, повтор одного факта разными словами.
5. Рендер тяжёлого ролика 4–12 мин: запускай в фоне. Пользователю — одной строкой, что идёт.

**Грабли**
- **TTS:** латиницу, аббревиатуры и «SMS» пиши так, как читается («Шошилма», «Цэ Бэ», «эсэмэс»).
- **Длинные реплики:** `tight` (сжать паузы), `fit` (темп ≤ 1.15) или J/L-cut в соседнюю сцену.
- **Узбекский и другие языки без явного language_code:** `voice.model: eleven_v3`, `voice.language`. v3 не принимает previous_text и speed. Голоса с акцентом — предупреди.
- **lucide:** нет `shield-alert` — `shield-exclamation-point`. Проверяй имена иконок по превью.
- **Мигание:** «вспышки» делать маленькой точкой + кольцом; свет крупных областей менять монотонно ≥ 0.5–1 с. Огонь: форма колышется, яркость ±5 %.
- **Внешние сайты:** в облаке закрыты (403 от прокси). Добавь хост через инструменты окружения, затем `capture.mjs`/Playwright с `proxy: {server: HTTPS_PROXY}`.
- **Экраны реального продукта:** React-копия по исходнику (CSS/цвета/шрифт/SVG), тексты брифа — в реальные UI-элементы. Скриншоты (`screen`) хороши для /product, но в кино мелкий текст при наезде мылится.
- **Персонажи:** один компонент на персонажа на весь фильм (например, `shoshilma-pitch/components/cine/Dilorom.tsx`), иначе выглядят по-разному.
- **Облако эфемерно:** важное пушить в репозиторий по просьбе пользователя. Готовые MP4 не коммитятся (`out/`).

## Команды вручную
```
node scripts/preview.mjs scenarios/<id>.json [--frames 30,90] [--style flat --format 16:9]
node scripts/render.mjs  scenarios/<id>.json [--out out/x.mp4]
node scripts/capture.mjs <url> --id <id> [--name home] [--device phone|desktop|tablet] [--full] [--steps steps.json] [--video]   # кадры платформы → public/captures/<id>/ + manifest.json
.venv/bin/python scripts/voice.py scenarios/<id>.json [--target 30] [--scene 2] [--source my.mp3] [--subtitles on]
.venv/bin/python scripts/analyze_ref.py refs/<файл>
.venv/bin/python scripts/transcribe.py <аудио> out.json [--text "известный текст"]
.venv/bin/python scripts/flash_check.py out/<id>.mp4
npx tsc -p .                # проверка типов
npm run studio              # Remotion Studio (превью в браузере, сценарий scenarios/_example.json)
```
Проверка всех типов сцен в стиле: `node scripts/preview.mjs scenarios/_showcase.json --style <стиль> --id _showcase-<стиль> --n 12`.

## Окружение
- Съёмка платформы: Playwright + Chromium. В облачной сессии внешние домены могут быть закрыты сетевой политикой — тогда запуск проекта локально (localhost) или разрешить домен в окружении.
- Node 22, Python venv `.venv` (faster-whisper, numpy, scipy, pillow). ffmpeg системный.
- Браузер: `REMOTION_BROWSER` → `/opt/pw-browsers/chromium_headless_shell-*` → загрузка Remotion.
- Whisper качает модель с huggingface.co в `models/` (`WHISPER_MODEL` в .env, по умолчанию `small`). Аудио декодирует ffmpeg (PyAV не нужен).
- Новая машина: `bash scripts/setup.sh` (npm, venv с faster-whisper, numpy, scipy, pillow, rembg; `.env`).

## Сторонние скиллы
HyperFrames, ffmpeg-skill, claude-shorts, ghost-editor, ppt-master, diagram-design, text-to-lottie, hallmark, canvas-design и др. лежат в `.claude/skills/`. Что где работает (Mac / облако / Managed Agents), зависимости и лицензии — `SKILLS.md`. Чего-то не хватает — `bash scripts/setup.sh --check`, затем нужный флаг (`--hyperframes`, `--ppt`, `--shorts`, `--openmontage`, `--blender`), без вопросов пользователю.
- HyperFrames CLI: `node .claude/skills/hyperframes/scripts/plugin-cli.mjs <команда>`; проекты — в `out/hf/<id>/`.
- Open Montage: `tools/OpenMontage` (свой `CLAUDE.md`); готовые клипы вставляй в ролик студии.
- Blender: только на Mac, MCP-сервер `blender`; если инструментов `blender` нет — попроси пользователя открыть Blender и нажать Connect.
