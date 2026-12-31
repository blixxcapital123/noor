#!/bin/bash
# Renderiza toda a arte e os curtas. Retomável: pula o que já existe.
cd "$(dirname "$0")"; P=${PY:-python3}
$P build.py still
for v in livro:0 espaco:0 dinos:0 dinos:1 mar:0 fazenda:0 robo:0 lebre:0 uvas:0 arca:0 princesa:0 corrida:0 heroi:0 lab:0 lua:0 davi:0 trem:0 cogumelos:0 fazenda:1 robo:1; do $P build.py video $v; done
echo ALLDONE
