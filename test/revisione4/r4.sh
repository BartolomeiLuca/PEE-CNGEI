cd /home/claude/pee-cngei/test/revisione4; export SITE=/home/claude/fissa/N PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw VOLTE=1; V=$1; E=$2; O=/tmp/r4_${V}_$E; mkdir -p $O; rm -f $O/*
L=${3:-"a:a1 a:a2 a:a3 a:a4 a:a4b a:a5 a:a6 b:b1 b:b2 b:b3 b:b4 b:b5 b:b6 d:p1 d:p2 d:p3 d:p4 d:m1 d:m2 d:m3 e:q1 e:r1 e:r2 g:g1 g:g2 g:g3 h:h1 u5:u5 u6:u6"}; [ $V = uso ] && L="h:h1 u5:u5 u6:u6"
i=0; for t in $L; do i=$((i+1)); echo "$((9500+i)) $t $V $E $O"; done | xargs -P2 -L1 bash -c 'n=${1#*:}; SOLO=$n PORT=$0 timeout 500 node ${1%:*}.mjs $2 $3 > $4/$n.txt 2>&1'
grep -hE "^==" $O/*.txt | grep -v "difetto 0"; echo "retti: $(grep -hE '^==' $O/*.txt | grep -c 'difetto 0')"; for f in $O/*.txt; do grep -q "^==" $f || echo "SENZA ESITO $f"; done
