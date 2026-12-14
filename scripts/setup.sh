#!/bin/bash
# Установка студии одной командой. Повторный запуск безопасен (ставит только недостающее).
#
#   bash scripts/setup.sh           — ядро: npm-пакеты, Python venv (whisper, rembg), .env, модель вырезки фото
#   bash scripts/setup.sh --full    — ВСЁ: ядро + модель whisper + HyperFrames + ppt-master + claude-shorts
#                                     + Open Montage + (на Mac) Blender и Blender MCP
#   Отдельно: --whisper --hyperframes --ppt --shorts --openmontage --blender
#   bash scripts/setup.sh --check   — только проверить, что стоит
#
# Где работает: Mac (Homebrew), Linux, облако Claude Code, контейнер Managed Agents.
# Ключи (ElevenLabs и др.) живут только в .env — он в .gitignore и в git не попадает.
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
MAC=0; [ "$(uname)" = "Darwin" ] && MAC=1
ARGS=("$@")

want() { for a in "${ARGS[@]}"; do if [ "$a" = "$1" ] || [ "$a" = "--full" ]; then return 0; fi; done; return 1; }
need() { command -v "$1" >/dev/null 2>&1; }
say() { printf "\n\033[1m==> %s\033[0m\n" "$*"; }
ok() { printf "  \033[32m✓\033[0m %s\n" "$*"; }
no() { printf "  \033[33m✗\033[0m %s\n" "$*"; }

check() {
  say "Проверка"
  if need node; then ok "node $(node --version)"; else no "node"; fi
  if need ffmpeg; then ok "ffmpeg"; else no "ffmpeg"; fi
  if [ -d node_modules/remotion ]; then ok "npm-пакеты (Remotion)"; else no "npm-пакеты"; fi
  if .venv/bin/python -c "import faster_whisper" 2>/dev/null; then ok "faster-whisper"; else no "faster-whisper"; fi
  if .venv/bin/python -c "import rembg" 2>/dev/null; then ok "rembg (вырезка фото)"; else no "rembg"; fi
  if [ -n "$(find models/rembg -name '*.onnx' 2>/dev/null | head -1)" ]; then ok "модель вырезки фото"; else no "модель вырезки (скачается при первом фото)"; fi
  if ls -d models/hf/hub/models--Systran* >/dev/null 2>&1; then ok "модель whisper"; else no "модель whisper (скачается при первой расшифровке; --whisper)"; fi
  if [ -f .env ] && grep -qE '^ELEVENLABS_API_KEY=.+' .env; then ok ".env с ключом ElevenLabs"
  elif [ -n "${ELEVENLABS_API_KEY:-}" ]; then ok "ключ ElevenLabs в переменной окружения"
  else no "ключ ElevenLabs не задан — впишите ELEVENLABS_API_KEY= в .env"; fi
  if [ -f "$HOME/.cache/hyperframes-ok" ]; then ok "HyperFrames CLI"; else no "HyperFrames (--hyperframes)"; fi
  if .venv/bin/python -c "import pptx" 2>/dev/null; then ok "ppt-master"; else no "ppt-master (--ppt)"; fi
  if [ -d .claude/skills/claude-shorts/remotion/node_modules ]; then ok "claude-shorts"; else no "claude-shorts (--shorts)"; fi
  if [ -d tools/OpenMontage/.venv ]; then ok "Open Montage"; else no "Open Montage (--openmontage)"; fi
  if [ $MAC = 1 ]; then
    if [ -d /Applications/Blender.app ]; then ok "Blender"; else no "Blender (--blender)"; fi
  fi
}

if [ "${1:-}" = "--check" ]; then check; exit 0; fi

# ── системные зависимости ──
say "Системные зависимости"
if [ $MAC = 1 ]; then
  if need brew; then
    need node || brew install node
    need ffmpeg || brew install ffmpeg
    need python3 || brew install python@3.12
    need git || brew install git
  else
    echo "Нужен Homebrew: https://brew.sh (одна команда в Терминале), затем запустите снова." >&2
    exit 1
  fi
elif need apt-get && [ "$(id -u)" = 0 ]; then
  need ffmpeg || { apt-get update -qq && apt-get install -y -qq ffmpeg; }
fi
for c in node npm python3 ffmpeg; do need "$c" || { echo "Нет $c — установите и запустите снова." >&2; exit 1; }; done
ok "node, python3, ffmpeg"

# ── ядро ──
say "npm-пакеты студии"
npm ci --no-audit --no-fund || npm i --no-audit --no-fund
say "Python venv (whisper, вырезка фото)"
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q faster-whisper numpy scipy pillow "rembg[cpu]"

if [ ! -f .env ]; then
  cp .env.example .env
  if [ -n "${CLAUDE_CODE_REMOTE:-}" ]; then
    # облако Claude Code: настоящий ключ подставляет прокси (Network secrets)
    sed -i.bak 's/^ELEVENLABS_API_KEY=.*/ELEVENLABS_API_KEY=proxy-injected/' .env && rm -f .env.bak
  fi
  # Managed Agents: ключ приходит переменной окружения из vault — в .env не пишем, voice.py берёт его из окружения
fi

say "Модель вырезки фото (u2netp, ~5 МБ)"
mkdir -p models/rembg
if U2NET_HOME="$ROOT/models/rembg" .venv/bin/python -c "from rembg import new_session; new_session('u2netp')" >/dev/null 2>&1; then ok "models/rembg"
else no "не скачалась (нет доступа к github.com) — скачается при первом фото"; fi

# ── дополнительно ──
if want --whisper; then
  say "Модель whisper (${WHISPER_MODEL:-small}, ~460 МБ)"
  HF_HOME="$ROOT/models/hf" .venv/bin/python -c "
import os
from faster_whisper import WhisperModel
WhisperModel(os.environ.get('WHISPER_MODEL','small'), device='cpu', compute_type='int8')" && ok "models/hf"
fi

if want --hyperframes; then
  say "HyperFrames CLI (видео из HTML; ~20 МБ в кеше npx)"
  HF=.claude/skills/hyperframes/scripts/plugin-cli.mjs
  if v=$(node $HF --cli-version latest --version 2>/dev/null) || v=$(node $HF --version 2>/dev/null); then
    mkdir -p "$HOME/.cache" && touch "$HOME/.cache/hyperframes-ok"
    ok "HyperFrames $v"
  else no "HyperFrames не скачался (нужен доступ к registry.npmjs.org)"; fi
fi

if want --ppt; then
  say "ppt-master (PowerPoint)"
  .venv/bin/pip install -q -r .claude/skills/ppt-master/requirements.txt && ok "готово"
fi

if want --shorts; then
  say "claude-shorts (шортсы из длинного видео; PyTorch ~1 ГБ в ~/.shorts-skill)"
  if bash .claude/skills/claude-shorts/setup.sh; then ok "готово"; else no "claude-shorts: ошибка установки"; fi
fi

if want --openmontage; then
  say "Open Montage (AI-пайплайны; ~165 МБ + зависимости)"
  sh tools/setup-openmontage.sh
  if (cd tools/OpenMontage && make setup); then ok "tools/OpenMontage"; else no "Open Montage: ошибка make setup"; fi
  # тот же ключ ElevenLabs, что у студии (файл .env Open Montage тоже вне git)
  if [ -f .env ] && [ -f tools/OpenMontage/.env ] && ! grep -qE '^ELEVENLABS_API_KEY=.+' tools/OpenMontage/.env; then
    k=$(grep -E '^ELEVENLABS_API_KEY=.+' .env | head -1 || true)
    if [ -n "$k" ]; then
      grep -v '^ELEVENLABS_API_KEY=' tools/OpenMontage/.env > tools/OpenMontage/.env.tmp
      echo "$k" >> tools/OpenMontage/.env.tmp && mv tools/OpenMontage/.env.tmp tools/OpenMontage/.env
    fi
  fi
fi

if want --blender; then
  if [ $MAC = 1 ]; then
    say "Blender + Blender MCP (3D, только на своём Mac)"
    [ -d /Applications/Blender.app ] || brew install --cask blender
    need uv || brew install uv
    BL=/Applications/Blender.app/Contents/MacOS/Blender
    mkdir -p tools/blender
    curl -fsSL -o tools/blender/addon.py https://raw.githubusercontent.com/ahujasid/blender-mcp/main/addon.py
    if "$BL" --background --python-expr "import bpy; bpy.ops.preferences.addon_install(filepath='$ROOT/tools/blender/addon.py', overwrite=True); bpy.ops.preferences.addon_enable(module='addon'); bpy.ops.wm.save_userpref()" >/dev/null 2>&1; then
      ok "аддон Blender MCP включён"
    else no "аддон: включите вручную (Blender → Settings → Add-ons → Install from Disk → tools/blender/addon.py)"; fi
    if need claude; then
      claude mcp add blender -s project -- uvx blender-mcp >/dev/null 2>&1 || true
      ok "MCP-сервер blender в .mcp.json проекта"
    else no "claude CLI не найден — потом: claude mcp add blender -s project -- uvx blender-mcp"; fi
    echo "  Перед 3D-работой: откройте Blender → боковая панель (N) → BlenderMCP → Connect to Claude."
  else
    no "Blender пропущен: только на своём Mac (не в облаке и не в Managed Agents)"
  fi
fi

check
echo
echo "Студия готова. Откройте папку в Claude Code и пишите: /make <что снять>. Подробности — README.md и SKILLS.md."
