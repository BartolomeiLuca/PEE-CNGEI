# prove della revisione: rev.sh <versione> <motore> <volte>
cd /home/claude/pee-cngei/test/revisione; export SITE=/home/claude/fissa/N PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw VOLTE=${3:-1}; O=/tmp/rev_$1_$2; mkdir -p $O; rm -f $O/*
L="c:c1 c:c2 c:c3 c:c4 c:c5 c:c6 c:c7 c:c8 c:c9 f:d1 f:d2 f:d3 e:e1 e:e2 e:e2b e:e3 e:e4 e:e5 e:e6 f:f1 f:g1 g:h1 g:h2 i:i1 i:i2 i:i3 x:x1 x:x2 x:x3 x:x4 x:x5 x:x6 e:a3"; [ $1 = uso ] && L="c:c5 c:c6 i:i1 i:i2 i:i3 e:a3"
i=0; for t in $L; do i=$((i+1)); echo "$((9300+i)) $t $1 $2 $O"; done | xargs -P2 -L1 bash -c 'n=${1#*:}; SOLO=$n PORT=$0 timeout 400 node ${1%:*}.mjs $2 $3 > $4/$n.txt 2>&1'
grep -hE "^==" $O/*.txt | grep -v "difetto 0"; echo "retti: $(grep -hE '^==' $O/*.txt | grep -c 'difetto 0')"; for f in $O/*.txt; do grep -q "^==" $f || echo "SENZA ESITO $f"; done
