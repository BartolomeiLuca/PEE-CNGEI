#!/bin/bash
# Q4 · Matrice persona × azione sui Piani, con richieste dirette al Postgres locale. Più: percorso del Capo Gruppo (consenso, co-titolare tolto, cestino).
P="psql -h /tmp -p 5544 -U postgres -d pee -q -t -A"; id(){ printf '00000000-0000-0000-0000-%012d' $1; }; PI=20000000-0000-0000-0000-000000000001; G=30000000-0000-0000-0000-000000000001; ERR=0; N=0
$P >/dev/null 2>&1 <<SQL
truncate auth.users cascade;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'p'||n||'@x.it',now(),'{}' from generate_series(1,6) n;
insert into public.pee_piani(id,owner_id,tipo,titolo,anno_inizio,data) values ('$PI','$(id 1)','gruppo','P',2026,'{"obiettivi":[],"azioni":[]}');
insert into public.pee_piani_membri(piano_id,invitato_da,email,ruolo) values ('$PI','$(id 1)','p2@x.it','cotitolare'),('$PI','$(id 1)','p3@x.it','collaboratore'),('$PI','$(id 1)','p4@x.it','lettore');
insert into public.pee_piani_giri(id,piano_id,n,stato,aperto_da) values ('$G','$PI',1,'aperto','$(id 1)');
insert into public.pee_piani_contributi(giro_id,piano_id,autore_id,tipo,data,consegnato) values ('$G','$PI','$(id 3)','carte','{"segreto":1}',false);
insert into public.pee_piani_versioni(piano_id,autore_id,data) values ('$PI','$(id 1)','{}');
insert into public.pee_archivi(id,user_id,anno,titolo,data) values ('10000000-0000-0000-0000-000000000002','$(id 2)',2026,'PP cot','{"scheda":{"cg2":{"piano":{"id":"$PI","cond":true},"vetrina":{"e":{},"a":{}},"valutazione":{"riservato":1}}}}');
SQL
prova(){ # <attesi: cifre delle persone che possono> <descrizione> <sql>
 for k in 1 2 3 4 5; do N=$((N+1)); o=$($P 2>&1 <<SQL
begin; set local role authenticated; set local request.jwt.claim.sub='$(id $k)';
$3
rollback;
SQL
); if echo "$o" | grep -q ERROR || [ -z "$(echo $o)" ]; then r=no; else r=si; fi; [[ "$1" == *$k* ]] && a=si || a=no; [ $r = $a ] || { ERR=$((ERR+1)); echo "  ✗ persona $k (1 titolare 2 co-titolare 3 collaboratore 4 lettore 5 estranea) · $2: atteso $a, ottenuto $r · $(echo "$o" | head -1 | cut -c1-90)"; }; done; }
prova 1234 "legge il Piano" "select id from pee_piani where id='$PI';"
prova 123 "modifica il contenuto" "update pee_piani set data=data||'{\"x\":1}' where id='$PI' returning id;"
prova 12 "cambia titolo" "update pee_piani set titolo='nuovo' where id='$PI' returning id;"
prova 12 "cambia stato (delibera)" "update pee_piani set stato='deliberato' where id='$PI' returning id;"
prova 12 "toglie una parte del contenuto" "update pee_piani set data='{\"obiettivi\":[]}' where id='$PI' returning id;"
prova "" "si prende il Piano" "update pee_piani set owner_id=auth.uid() where id='$PI' and owner_id<>auth.uid() returning id;"
prova 1 "elimina" "delete from pee_piani where id='$PI' returning id;"
prova 12 "invita un lettore" "insert into pee_piani_membri(piano_id,email,ruolo) values ('$PI','z@x.it','lettore') returning id;"
prova 1 "invita un co-titolare" "insert into pee_piani_membri(piano_id,email,ruolo) values ('$PI','z@x.it','cotitolare') returning id;"
prova 1 "si alza di ruolo / alza altri a co-titolare" "update pee_piani_membri set ruolo='cotitolare' where piano_id='$PI' and ruolo<>'cotitolare' returning id;"
prova 1234 "legge lo Storico" "select id from pee_piani_versioni where piano_id='$PI';"
prova "" "riscrive lo Storico" "update pee_piani_versioni set nota='x' where piano_id='$PI' returning id;"
prova 1 "cancella lo Storico" "delete from pee_piani_versioni where piano_id='$PI' returning id;"
prova 3 "legge la bozza non consegnata del collaboratore" "select id from pee_piani_contributi where giro_id='$G';"
prova "" "scrive una carta a nome di un altro" "insert into pee_piani_contributi(giro_id,piano_id,autore_id,tipo,data) values ('$G','$PI','$(id 6)','carte','{}') returning (case when autore_id='$(id 6)' then 'preso' end);"
prova 12 "apre un altro Ascolto dopo aver chiuso" "select pee_piano_giro_chiudi('$G','anticipata'); select pee_piano_giro_apri('$PI','standard','giro1',null);"
prova "" "legge la tabella delle risposte delle Branche" "select 1 from pee_piani_risposte union select 1;"
prova 1234 "legge il percorso del Capo Gruppo (con consenso)" "select autore_id from pee_percorso_cg_del_piano('$PI');"
prova "" "nel percorso c'è qualcosa di riservato" "select 1 from pee_percorso_cg_del_piano('$PI') x where x::text like '%riservato%';"
$P -c "update pee_archivi set data=jsonb_set(data,'{scheda,cg2,piano,cond}','false')" ; prova "" "legge il percorso dopo il consenso tolto" "select autore_id from pee_percorso_cg_del_piano('$PI');"
$P -c "update pee_archivi set data=jsonb_set(data,'{scheda,cg2,piano,cond}','true')"; $P -c "update pee_piani_membri set ruolo='lettore' where email='p2@x.it'"; prova "" "legge il percorso di chi non è più co-titolare" "select autore_id from pee_percorso_cg_del_piano('$PI');"
$P -c "update pee_piani_membri set ruolo='cotitolare' where email='p2@x.it'"; $P >/dev/null <<SQL
begin; set local role authenticated; set local request.jwt.claim.sub='$(id 2)'; update pee_archivi set meta='{"cest":{"at":1}}'; commit;
SQL
 prova "" "legge il percorso di un PP nel cestino" "select autore_id from pee_percorso_cg_del_piano('$PI');"
echo "Q4: $N combinazioni, $ERR diverse dall'atteso"
