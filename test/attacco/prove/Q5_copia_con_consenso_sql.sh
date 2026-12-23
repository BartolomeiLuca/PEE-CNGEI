#!/bin/bash
# Q5 · Conferma di E2 sul Postgres vero (locale): due PP dello stesso Capo Gruppo (originale senza consenso, copia che lo ha ereditato). Che cosa legge un lettore del Piano? 3 volte.
P="psql -h /tmp -p 5544 -U postgres -d pee -q -t -A"; id(){ printf '00000000-0000-0000-0000-%012d' $1; }; PIANO=20000000-0000-0000-0000-000000000001
for v in 1 2 3; do
$P >/dev/null 2>&1 <<SQL
truncate auth.users cascade;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid, 'p'||n||'@x.it', now(), jsonb_build_object('nome','Persona '||n) from generate_series(1,5) n;
insert into public.pee_profili(user_id,nome,ruolo,branca,gruppo,sezione) values ('$(id 1)','CG','cg',null,'1','Pesaro'),('$(id 5)','Lettore','cds',null,'','Pesaro');
insert into public.pee_piani(id,owner_id,owner_email,tipo,titolo,anno_inizio,stato,data) values ('$PIANO','$(id 1)','p1@x.it','gruppo','Piano',2026,'bozza','{}');
insert into public.pee_piani_membri(piano_id,invitato_da,email,ruolo) values ('$PIANO','$(id 1)','p5@x.it','lettore');
insert into public.pee_archivi(user_id,anno,titolo,data) values
 ('$(id 1)',2026,'PP','{"scheda":{"cg2":{"piano":{"id":"$PIANO","cond":false}}}}'),
 ('$(id 1)',2026,'PP (copia)','{"scheda":{"cg2":{"piano":{"id":"$PIANO","cond":true},"vetrina":{"e":{"testo":"SEGNO"},"a":{}}}}}');
SQL
n=$($P -c "select count(*) from pee_archivi"); r=$($P 2>&1 <<SQL
set role authenticated; set request.jwt.claim.sub='$(id 5)';
select count(*)||' percorso letto: '||coalesce(string_agg(perc::text,' '),'') from public.pee_percorso_cg_del_piano('$PIANO');
SQL
); echo "Q5 volta $v · progetti $n; il lettore riceve $r → $(echo "$r" | grep -q SEGNO && echo DIFETTO || echo regge)"; done
