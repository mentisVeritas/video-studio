# Видеостудия через API (Claude Managed Agents)

Для встраивания студии в другие проекты: Anthropic держит цикл агента и контейнер, вы шлёте задачу по API и забираете готовые файлы.
Это **beta**, оплата — по токенам API плюс время работы сессии (не из лимитов подписки claude.ai). История сессий хранится, пока вы её не удалите.

## Как устроено
- `agents/video-studio/agent.md` — сам агент: модель `claude-opus-5-5`, встроенные инструменты (bash, файлы), системная подсказка. Вся логика — в `CLAUDE.md` репозитория.
- `agents/video-studio/environment.yaml` — контейнер: npm/PyPI, ElevenLabs, huggingface (модель whisper).
- `agents/video-studio/vault.yaml` — хранилище секретов (пустой контейнер; ключ кладётся командой, в git его нет).
- В каждую сессию монтируется **этот репозиторий** (`github_repository`): агент видит все скиллы из `.claude/skills/` и читает `CLAUDE.md`. Обновили репозиторий — следующие сессии берут новую версию.

## Один раз: создать агента
Нужен `ant` CLI и вход в Console:
```
ant auth login        # или переменная ANTHROPIC_API_KEY
cd deploy/managed-agents
ant apply --dry-run -v agents/video-studio/agent.md agents/video-studio/environment.yaml agents/video-studio/vault.yaml
ant apply agents/video-studio/agent.md agents/video-studio/environment.yaml agents/video-studio/vault.yaml
```
`ant apply` создаст агента, окружение и хранилище и запишет их ID в `claude-lock.json` (его коммитим).

Ключ ElevenLabs — в хранилище как учётные данные типа `environment_variable` с именем `ELEVENLABS_API_KEY`
(в контейнере будет только заглушка, настоящий ключ подставляется на выходе к api.elevenlabs.io).
Команды — в документации: https://platform.claude.com/docs (раздел Managed Agents → Vaults).

## Каждый раз: запустить сессию
Сессия = агент + окружение + хранилище + репозиторий:
- `agent`: ID агента из `claude-lock.json`;
- `environment_id`: ID окружения;
- `vault_ids`: [ID хранилища];
- `resources`: `{type: github_repository, url: https://github.com/mentisVeritas/video-studio, authorization_token: <GitHub токен с доступом Contents: Read>, mount_path: /workspace/video-studio}` (токен в контейнер не попадает);
- первое сообщение — задача словами: «Сделай промо-ролик 30 с для …».

Готовые файлы агент кладёт в `/mnt/session/outputs/`; забрать их: `ant beta:files list --scope-id <session_id> --beta managed-agents-2026-04-01`, затем скачать по id.
Код клиента (TypeScript/Python) — по шаблонам из документации Managed Agents (sessions.create, поток событий, files.list по scope_id).

## Что работает в этом режиме
В начале сессии агент сам ставит ядро студии, HyperFrames и PowerPoint-инструменты (`setup.sh --hyperframes --ppt`, 2–4 минуты). Работает: все ролики студии (промо, мультики, объяснялки, фото, Lottie), озвучка ElevenLabs, whisper, ffmpeg-skill, ppt-master, диаграммы, постеры, съёмка сайтов (хост сайта добавьте в `environment.yaml`).

## Что не работает
- Blender (3D): нужен ваш Mac с открытым Blender.
- Open Montage и claude-shorts: тяжёлые для разовой сессии (PyTorch, сотни МБ) — делайте на Mac.
- HyperFrames нужен Chrome; если в контейнере его нет, агент делает моушн средствами студии (Remotion).
- Ваши локальные файлы — только если загрузить их в сессию (Files API, `resources`).
- Длинные ролики рендерятся минутами, это нормально.
