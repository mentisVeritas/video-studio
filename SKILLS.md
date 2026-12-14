# Скиллы студии: что делает каждый, где работает, как ставится

Все скиллы лежат в `.claude/skills/`. Claude Code подхватывает их сам, когда папка студии открыта как проект, а Managed Agents — когда репозиторий подключён к сессии. Выбирать скилл вручную не нужно: агент сам выбирает по таблице в `CLAUDE.md` («Какой инструмент под задачу»). Пишите обычными словами или через `/make`.

**Установка всего сразу:** `bash scripts/setup.sh --full`. Проверка, что стоит: `bash scripts/setup.sh --check`.

## Где что работает

| Скилл | Mac локально | Облако Claude Code | Managed Agents | Ставится |
|---|---|---|---|---|
| Студия: `/make`, `/video`, `/product`, `/film`, `/edit`, `/voice`, `/series`, `/style-from-ref` | ✅ | ✅ | ✅ | `setup.sh` (ядро) |
| `hyperframes`, `hyperframes-cli`, `slideshow`, `reverse-any-video`, `remotion-to-hyperframes` | ✅ | ✅ | ⚠️ нужен Chrome в контейнере | `setup.sh --hyperframes` |
| `ffmpeg-skill` | ✅ | ✅ | ✅ | ничего (нужен ffmpeg) |
| `claude-shorts` (`/shorts`) | ✅ | ⚠️ нужен хост `download.pytorch.org` | ⚠️ тяжело (PyTorch ~1 ГБ) | `setup.sh --shorts` |
| `ghost-editor` | ✅ | ✅ | ⚠️ нужен Chrome | `--hyperframes` |
| `ppt-master` | ✅ | ✅ | ✅ | `setup.sh --ppt` |
| `diagram-design`, `text-to-lottie`, `hallmark`, `canvas-design`, `frontend-design`, `algorithmic-art`, `theme-factory` | ✅ | ✅ | ✅ | ничего |
| Open Montage | ✅ | ✅ (долго ставится) | ❌ слишком тяжёлый | `setup.sh --openmontage` |
| **Blender + Blender MCP (3D)** | ✅ **только здесь** | ❌ | ❌ | `setup.sh --blender` |
| Съёмка экрана сайта (`scripts/capture.mjs`, Playwright) | ✅ | ✅ (хост сайта в разрешённых) | ✅ (хост сайта в environment.yaml) | ядро |

**Только локально (на своём Mac):**
- Blender и 3D: нужна программа Blender с окном, а MCP-сервер подключается к ней на вашем компьютере.
- Работа с вашими файлами без загрузки: видео с телефона, папки с фото, записи экрана, сделанные вручную.
- Запись экрана вашего браузера под вашим логином.
- Всё, что требует GPU (Open Montage `make install-gpu`, локальные генеративные модели).

## Свои скиллы студии

| Команда | Что делает |
|---|---|
| `/make <идея>` | Главный вход: агент сам понимает жанр (реклама, мультик, объяснялка, инструкция, презентация, рилс), выбирает шаблон и инструменты, пишет короткий план и сразу делает. |
| `/video <идея>` | Ролик-объяснялка или инфографика из сцен (Remotion). |
| `/product <продукт>` | Промо продукта: экраны, фото, преимущества, CTA. |
| `/edit <id> <что поменять>` | Правка готового ролика словами: «больше анимации», «убери третью сцену», «голос живее». |
| `/voice <id>` | Озвучка ElevenLabs (или ваш mp3), подгонка сцен под голос, субтитры по словам. |
| `/series <тема> <N>` | Серия роликов в одном стиле. |
| `/film <бриф>` | Кино-ролик: свой стиль-кит, кадры `shot` делают параллельные агенты, реальные экраны продукта. Брифы-образцы — `docs/briefs/`. |
| `/style-from-ref <видео>` | Новый стиль по примеру чужого ролика. |

Заготовки: `templates/` (промо, объяснялка, рилс, презентация, мультик), образы и голоса — `templates/README.md`. Сцены движка: фото, встроенное в композицию (`photo`), мультик с персонажами (`story`), Lottie (`lottie`), экраны, графики, счётчики — `CLAUDE.md`.

## Сторонние скиллы подробно

### HyperFrames (`hyperframes`, `hyperframes-cli`, `slideshow`, `reverse-any-video`, `remotion-to-hyperframes`)
- **Что:** видео из HTML/CSS/GSAP. Моушн-логотипы, заставки, титры, слайд-шоу; `reverse-any-video` разбирает чужой ролик и повторяет приём; `remotion-to-hyperframes` переводит Remotion-сцены.
- **Как работает:** агент создаёт проект `npx hyperframes init`, пишет `index.html`, проверяет `check`, снимает кадры `snapshot`, рендерит `render`. Все команды идут через `node .claude/skills/hyperframes/scripts/plugin-cli.mjs <команда>`.
- **Ставится:** `setup.sh --hyperframes` кладёт CLI (~20 МБ) в кеш npx. Нужны Node 22+, ffmpeg и Chrome (на Mac — обычный Chrome).
- **Важно:** CLI один раз отправляет HeyGen отметку об использовании. Агент об этом скажет, можно отказаться. Есть необязательное приложение HyperFrames Studio для правки в браузере.
- **Источник:** heygen-com/hyperframes, Apache-2.0.

### ffmpeg-skill
- **Что:** 41 инструмент монтажа на FFmpeg: резка, склейка, удаление пауз, субтитры и караоке, вертикаль, LUT, громкость, проверка перед публикацией.
- **Как работает:** агент вызывает скрипты из скилла на ваших файлах; всё локально, ключи не нужны.
- **Ставится:** ничего, только ffmpeg (есть в ядре). Источник: kajisho5/ffmpeg-skill, MIT.

### claude-shorts (`/shorts`)
- **Что:** длинное видео (подкаст, стрим, лекция) → вертикальные шортсы: находит лучшие моменты, кадрирует по лицу, делает анимированные титры.
- **Ставится:** `setup.sh --shorts`: Python-окружение `~/.shorts-skill` (faster-whisper, mediapipe, opencv, PyTorch CPU ~1 ГБ) и Remotion внутри скилла.
- **Где:** удобно на Mac. В облаке нужен хост `download.pytorch.org` в окружении. Источник: AgriciDaniel/claude-shorts, MIT.

### ghost-editor
- **Что:** запись «говорящей головы» → готовый рилс: убирает дубли и паузы, ставит субтитры так, чтобы не закрывали лицо, добавляет графику.
- **Ставится:** использует HyperFrames и ffmpeg (`--hyperframes`). Для озвучки берёт ELEVENLABS_API_KEY из `.env`. Источник: kurbaitaev/ghost-editor, MIT.

### ppt-master
- **Что:** документ, PDF, сайт или текст → редактируемая презентация PowerPoint (настоящие фигуры, не картинки), с озвучкой слайдов.
- **Ставится:** `setup.sh --ppt` (python-pptx, PyMuPDF и др. в `.venv`). Для редких форматов (.doc, .odt) — `brew install pandoc`. Источник: hugohe3/ppt-master, MIT. PyMuPDF — AGPL, используется только для чтения PDF.

### diagram-design
- **Что:** схемы и диаграммы в журнальном стиле (HTML+SVG): процессы, архитектура, сравнения. Агент вставляет их в ролик как картинку или экран. MIT.

### text-to-lottie
- **Что:** Lottie-анимации по описанию: иконки, логотипы, персонажи, плашки. Готовый JSON кладётся в `public/lottie/` и вставляется сценой `lottie`. MIT.

### hallmark, frontend-design
- **Что:** сайты и лендинги без «ИИ-вида». В видео — экраны продукта, которых ещё нет: агент делает страницу и снимает её. MIT / Anthropic.

### canvas-design, algorithmic-art, theme-factory
- **Что:** постеры, обложки и превью (PNG/PDF), генеративная графика для фонов, цветовые темы. Из anthropics/skills, лицензии в папках.

## Open Montage
- **Что:** большой фреймворк AI-видео: генерация картинок и видео (Veo, Kling, Sora и др.), озвучка, монтаж по пайплайнам. Для сложных роликов, где нужны сгенерированные кадры.
- **Ставится:** `setup.sh --openmontage` → `tools/OpenMontage` (~165 МБ + Python и npm-зависимости; в git не попадает). Ключ ElevenLabs копируется из `.env` студии в `tools/OpenMontage/.env`. Ключи генераторов (FAL_KEY, GOOGLE_API_KEY, KLING_API_KEY…) — по желанию, в тот же файл.
- **Как работает:** агент студии сам заходит в `tools/OpenMontage` и работает по его `CLAUDE.md`. Можно и открыть эту папку отдельно в Claude Code.
- **Лицензия:** AGPL-3.0 (поэтому лежит рядом, а не внутри кода студии).

## Blender + Blender MCP (только на своём Mac)
- **Что:** 3D-сцены и анимация: персонажи, продукт в 3D, облёт камерой. Агент управляет Blender через MCP.
- **Ставится:** `setup.sh --blender` на Mac:
  1. `brew install --cask blender`, `brew install uv`;
  2. скачивает аддон `tools/blender/addon.py` (ahujasid/blender-mcp) и включает его в Blender;
  3. `claude mcp add blender -s project -- uvx blender-mcp` (запись в `.mcp.json` проекта).
- **Перед работой:** откройте Blender → нажмите N → вкладка BlenderMCP → Connect to Claude. Затем в Claude Code: «сделай 3D-заставку…». Рендер Blender агент склеивает в ролик студией.
- **Не работает:** в облаке Claude Code и в Managed Agents — там нет окна Blender.

## Ключи
- ElevenLabs — только в `.env` (локально) или в Network secrets (облако) или в vault (Managed Agents). `.env` в `.gitignore`, в репозиторий не попадает.
- Права ключа ElevenLabs: Text to Speech + Voices (read). Создаётся на elevenlabs.io → Developers → API Keys.
- Перед первым запуском чужих скриптов полезно их пролистать: это сторонний код.
