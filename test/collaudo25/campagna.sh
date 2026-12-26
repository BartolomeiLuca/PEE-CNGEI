#!/bin/bash
# campagna.sh <file elenco> <PAR>   righe: versione prova pagina motore volte solo
cd /home/claude/work/collaudo25; i=0
grep -v '^#' $1 | while read v p pg e n s; do i=$((i+1)); echo "$((15000+i)) $v $p $pg $e $n $s"; done | xargs -P ${2:-2} -L1 bash -c 'O=camp/$2_$6_$3_$4_$1.txt; [ -s $O ] && grep -q "^==" $O && exit 0; S=/home/claude/fissa/$1; SITE=$S PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PORT=$0 VOLTE=$5 SOLO=$6 timeout 900 node $2.mjs $3 $4 > $O 2>&1'
