#!/bin/bash
# Prove d'attacco (22-23/12): ognuna prova a ottenere ciò che non deve. Esce 0 se la versione regge, 1 se c'è un difetto o la prova non è valida.
# uso: SITE=<copia del repo con indirizzo finto> prova.sh <sigla|tutte> [nuova|uso] [chromium|webkit|firefox] ["iPhone 13"]   (VOLTE=1)
export PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-/home/claude/pw} VOLTE=${VOLTE:-1}
D="$(cd "$(dirname "$0")" && pwd)/prove"; OUT=${OUT:-/tmp/attacco}; mkdir -p "$OUT"; export D OUT
if [ "$1" = tutte ]; then
  v=${2:-nuova}; e=${3:-chromium}; i=0; rm -f "$OUT"/*_"$v"_"$e".txt
  L=$(ls "$D"/*.mjs | xargs -n1 basename); [ "$v" = uso ] && L=$(ls "$D" | grep -E '^(E1b|D1|D3|F4|T3|T4)_')
  for f in $L; do i=$((i+1)); echo "$((9200+i)) $f $v $e"; done | xargs -P "${PAR:-2}" -L1 bash -c 'cd "$D"; PORT=$0 timeout 600 node $1 $2 $3 > "$OUT/${1%%.mjs}_$2_$3.txt" 2>&1 && echo "OK  $1" || echo "ROSSO $1"' | sort | tee "$OUT/esito_${v}_$e.log"
  exit $(grep -c ROSSO "$OUT/esito_${v}_$e.log")
fi
cd "$D" && PORT=${PORT:-$((9600 + RANDOM % 300))} exec timeout 600 node $(ls $1* | head -1) "${@:2}"
