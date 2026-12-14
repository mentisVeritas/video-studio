#!/bin/sh
# Скачать Open Montage (https://github.com/calesthio/OpenMontage, AGPL-3.0) в tools/OpenMontage.
set -eu
cd "$(dirname "$0")"
if [ -d OpenMontage/.git ]; then
  git -C OpenMontage pull --ff-only
else
  git clone --depth 1 https://github.com/calesthio/OpenMontage OpenMontage
fi
echo "Готово: tools/OpenMontage. Дальше: cd tools/OpenMontage && make setup"
