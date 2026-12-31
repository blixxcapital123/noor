#!/usr/bin/env bash
# Converte os renders (art/) para WebP em apps/web/public/art. Uso: scripts/publish-art.sh <pasta-dos-renders>
set -euo pipefail; S=${1:?informe a pasta dos renders}; D="$(cd "$(dirname "$0")/.." && pwd)/apps/web/public/art"; mkdir -p "$D"
for f in "$S"/*_land.jpg "$S"/*_port.jpg "$S"/*_uni.jpg "$S"/av_*.jpg "$S"/mascote*.png; do [ -e "$f" ] || continue; o="$D/$(basename "${f%.*}").webp"; [ "$o" -nt "$f" ] || convert "$f" -quality 88 "$o"; done
# Miniaturas de episódio: quadro da animação, ou a ilustração enquanto ela não existe
R="$(cd "$(dirname "$0")/.." && pwd)"; for c in "$R"/art/cards/*_*.png; do e=$(basename "${c%.png}"); n=${e%_*}; f="$S/v_$e/0030.jpg"; if [ ! -e "$f" ]; then f="$S/${n}_uni.jpg"; [ "${e##*_}" != 0 ] && f="$S/${n}_land.jpg"; [ -e "$f" ] || continue; fi; convert "$f" -resize 854x480^ -gravity center -extent 854x480 -quality 84 "$D/ep_$e.webp"; done; ls "$D" | wc -l
