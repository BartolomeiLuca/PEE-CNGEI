#!/bin/bash
# lancia.sh <N|V> <prova> <nuova|uso> <motore> [volte] [solo]     N = commit d699d2b · V = commit 5425692
export SITE=/home/claude/fissa/$1 PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PORT=$((9000+RANDOM%900)) VOLTE=${5:-1} SOLO=$6
cd /home/claude/work/collaudo25; mkdir -p esiti; O=esiti/$2_${6:-tutte}_$3_$4_$1.txt; timeout 580 node $2.mjs $3 $4 > $O 2>&1; echo "### $1 $2 $3 $4"; cut -c1-${TAGLIO:-700} $O
