#!/bin/bash
# Prove del blocco «Capo Gruppo» in Condividi (build 202612021850) sul Postgres vero (porta 5544), con gli SQL di sempre
# (fino a supabase_aggiornamento_1dicembre_verbali_presenti.sql, più pee_profili). Riproduce ciò che fa l'app:
#  invito = insert in pee_membri come lettore; autorizzazione = rpc pee_staff_consenso_imposta; «Togli» = delete membro + consenso off.
# Un solo errore = uscita 1.
P="psql -h /tmp -p 5544 -U postgres -d pee -q -t -A"
U(){ printf '00000000-0000-0000-0000-%012s' "$1" | tr ' ' 0; }
A(){ printf '10000000-0000-0000-0000-%012s' "$1" | tr ' ' 0; }
G=$(U a1); C=$(U a2); X=$(U a3); E=$(U a4); H=$(U a5)   # Gina (titolare), Cesare (CG), Dora (estranea), Enzo (co-titolare), Hana (altra titolare)
U1=$(A b1); U2=$(A b2); H1=$(A b3)
ANNO=$($P -c "select case when extract(month from now())>=9 then extract(year from now())::int else extract(year from now())::int-1 end")
FAIL=0; N=0
chk(){ N=$((N+1)); if [ "$2" = "$3" ]; then echo "  ok   $1"; else echo "  ✗✗✗ $1 | atteso «$2» ottenuto «$3»"; FAIL=1; fi; }
q(){ $P -c "$1" 2>&1 | tr '\n' ' ' | sed 's/ *$//'; }
as(){ $P 2>&1 <<SQL | grep -v '^BEGIN\|^SET\|^COMMIT' | tr '\n' ' ' | sed 's/ *$//'
begin; set local role authenticated; set local request.jwt.claim.sub='$1'; set local request.jwt.claims='{"email":"$2"}';
$3;
commit;
SQL
}
GM=gina@x.it; CM=cesare@x.it; XM=dora@x.it; EM=enzo@x.it; HM=hana@x.it
# esito di un comando che deve riuscire / fallire
rc(){ r="$(as "$1" "$2" "$3")"; if echo "$r" | grep -qi 'error'; then echo no; else echo si; fi; }
# quante righe rilascia una select
cnt(){ as "$1" "$2" "select count(*) from ($3) t" | tr -d ' '; }
echo "== preparazione"
$P >/dev/null 2>&1 <<SQL
truncate auth.users cascade; truncate public.pee_staff_consensi;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 ('$G','$GM',now(),'{"nome":"Gina"}'),('$C','$CM',now(),'{"nome":"Cesare"}'),('$X','$XM',now(),'{"nome":"Dora"}'),('$E','$EM',now(),'{"nome":"Enzo"}'),('$H','$HM',now(),'{"nome":"Hana"}');
insert into public.pee_profili(user_id,nome,ruolo,branca,sezione,gruppo) values ('$G','Gina','cu','E','Pesaro','1'),('$C','Cesare','cg',null,'Pesaro','1'),('$H','Hana','cu','L','Pesaro','2');
insert into public.pee_archivi(id,user_id,anno,titolo,data,meta) values
 ('$U1','$G',$ANNO,'Reparto Uno','{"scheda":{"pp":{"staffTab":[{"ruolo":"Capo Unità","nome":"Gina Rossi","mail":"gina@x.it","tel":"3331112222"},{"ruolo":"Aiuto","nome":"Luigi Neri","mail":"luigi@x.it","tel":"3334445555"}]},"bozzaCarta":"BOZZA-SEGRETA-U1"}}','{"mode":"giovani","fascia":"E","nome":"Reparto Uno"}'),
 ('$U2','$G',$ANNO,'Branco Due','{"scheda":{"pp":{"staffTab":[{"ruolo":"Akela","nome":"Gina Rossi","mail":"gina@x.it"}]}}}','{"mode":"giovani","fascia":"L","nome":"Branco Due"}'),
 ('$H1','$H',$ANNO,'Compagnia Hana','{"scheda":{"pp":{"staffTab":[{"ruolo":"Capo","nome":"Hana","mail":"hana@x.it"}]}}}','{"mode":"giovani","fascia":"R","nome":"Compagnia Hana"}');
insert into public.pee_membri(archivio_id,owner_id,owner_email,email,ruolo) values ('$U1','$G','Gina ($GM)','$EM','cotitolare');
SQL
echo "== 1 · prima dell'invito: il CG non vede nulla"
chk "CG non legge il progetto U1" 0 "$(cnt $C $CM "select 1 from public.pee_archivi where id='$U1'")"
chk "CG non vede lo staff di Gina" 0 "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where owner_mail='$GM'")"
echo "== 2 · «Invita il Capo Gruppo»: invito come lettore + autorizzazione (come fa l'app)"
chk "Gina invita il CG come lettore (insert pee_membri)" si "$(rc $G $GM "insert into public.pee_membri(archivio_id,email,owner_email,ruolo) values ('$U1','$CM','Gina ($GM)','lettore')")"
chk "Gina autorizza il CG (rpc)" si "$(rc $G $GM "select public.pee_staff_consenso_imposta('$CM', true)")"
chk "CG legge il progetto U1" 1 "$(cnt $C $CM "select 1 from public.pee_archivi where id='$U1'")"
chk "CG legge anche le bozze non consegnate (scelta di Luca: non nascoste)" 1 "$(cnt $C $CM "select 1 from public.pee_archivi where id='$U1' and data::text like '%BOZZA-SEGRETA-U1%'")"
chk "CG vede i nomi dello staff di U1 (2 persone)" 2 "$(as $C $CM "select jsonb_array_length(staff) from public.pee_staff_unita_visibili() where unita='Reparto Uno'")"
chk "CG vede lo staff anche di U2 (il consenso vale per tutti i progetti di Unità)" 1 "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where unita='Branco Due'")"
chk "lo staff visibile non espone il telefono" 0 "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where staff::text like '%3331112222%'")"
echo "== 3 · il CG è un lettore: non scrive, non invita, non cancella"
chk "CG non modifica U1" 0 "$(as $C $CM "with d as (update public.pee_archivi set titolo='HACK' where id='$U1' returning 1) select count(*) from d" | tr -d ' ')"
chk "titolo di U1 invariato" "Reparto Uno" "$(q "select titolo from public.pee_archivi where id='$U1'")"
chk "CG non cancella U1" 0 "$(as $C $CM "with d as (delete from public.pee_archivi where id='$U1' returning 1) select count(*) from d" | tr -d ' ')"
chk "CG non invita nessuno su U1" no "$(rc $C $CM "insert into public.pee_membri(archivio_id,email,owner_email,ruolo) values ('$U1','$XM','Cesare ($CM)','lettore')")"
chk "CG non si promuove a collaboratore" 0 "$(as $C $CM "with d as (update public.pee_membri set ruolo='collaboratore' where archivio_id='$U1' and email='$CM' returning 1) select count(*) from d" | tr -d ' ')"
chk "CG non cancella l'invito di altri (Enzo)" 0 "$(as $C $CM "with d as (delete from public.pee_membri where archivio_id='$U1' and email='$EM' returning 1) select count(*) from d" | tr -d ' ')"
chk "CG non legge la tabella dei consensi direttamente" no "$(rc $C $CM "select * from public.pee_staff_consensi")"
chk "CG non vede le autorizzazioni di Gina (lista rpc è solo la propria)" 0 "$(cnt $C $CM "select 1 from public.pee_staff_consenso_lista()")"
echo "== 4 · gli altri non vedono nulla"
chk "estranea non legge U1" 0 "$(cnt $X $XM "select 1 from public.pee_archivi where id='$U1'")"
chk "estranea non vede lo staff di Gina" 0 "$(cnt $X $XM "select 1 from public.pee_staff_unita_visibili()")"
chk "Hana (altra titolare) non legge U1" 0 "$(cnt $H $HM "select 1 from public.pee_archivi where id='$U1'")"
chk "il CG non vede lo staff di Hana (non l'ha autorizzato)" 0 "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where owner_mail='$HM'")"
chk "il CG non legge il progetto di Hana" 0 "$(cnt $C $CM "select 1 from public.pee_archivi where id='$H1'")"
echo "== 5 · autorizzare è un atto personale: nessuno può autorizzare al posto di Gina"
chk "il CG che si autorizza da solo su Gina non ottiene nulla di Gina (consente solo i propri)" si "$(rc $C $CM "select public.pee_staff_consenso_imposta('$XM', true)")"
chk "Dora non vede lo staff di Gina dopo l'autorizzazione di Cesare" 0 "$(cnt $X $XM "select 1 from public.pee_staff_unita_visibili() where owner_mail='$GM'")"
chk "il co-titolare Enzo autorizza il CG (a nome suo)" si "$(rc $E $EM "select public.pee_staff_consenso_imposta('$CM', true)")"
chk "l'autorizzazione di Enzo non fa comparire lo staff di Gina due volte per Enzo" 0 "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where owner_mail='$EM' and jsonb_array_length(staff)>0")"
chk "il co-titolare non cancella l'invito del CG (revoca solo il titolare)" 1 "$(q "select count(*) from public.pee_membri where archivio_id='$U1' and email='$CM'")"
echo "== 6 · «Togli» (revoca membro + consenso)"
chk "Gina toglie l'invito del CG su U1" 1 "$(as $G $GM "with d as (delete from public.pee_membri where archivio_id='$U1' and email='$CM' returning 1) select count(*) from d" | tr -d ' ')"
chk "Gina toglie l'autorizzazione" si "$(rc $G $GM "select public.pee_staff_consenso_imposta('$CM', false)")"
chk "CG non legge più U1" 0 "$(cnt $C $CM "select 1 from public.pee_archivi where id='$U1'")"
chk "CG non vede più lo staff di Gina in nessuna Unità" 0 "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where owner_mail='$GM'")"
chk "la lista autorizzazioni di Gina è vuota" 0 "$(cnt $G $GM "select 1 from public.pee_staff_consenso_lista()")"
chk "togliere due volte non dà errore" si "$(rc $G $GM "select public.pee_staff_consenso_imposta('$CM', false)")"
echo "== 7 · caso segnalato: il consenso è per ACCOUNT, il CG è membro anche di U2"
$P >/dev/null 2>&1 <<SQL
insert into public.pee_membri(archivio_id,owner_id,owner_email,email,ruolo) values ('$U1','$G','Gina ($GM)','$CM','lettore'),('$U2','$G','Gina ($GM)','$CM','lettore');
select 1;
SQL
as $G $GM "select public.pee_staff_consenso_imposta('$CM', true)" >/dev/null
chk "CG legge U1 e U2" 2 "$(cnt $C $CM "select 1 from public.pee_archivi where id in ('$U1','$U2')")"
as $G $GM "delete from public.pee_membri where archivio_id='$U1' and email='$CM'; select public.pee_staff_consenso_imposta('$CM', false)" >/dev/null
chk "«Togli» dal progetto U1: il CG perde U1" 0 "$(cnt $C $CM "select 1 from public.pee_archivi where id='$U1'")"
chk "…ma legge ancora U2 (invito separato)" 1 "$(cnt $C $CM "select 1 from public.pee_archivi where id='$U2'")"
chk "…e di U2 NON vede più i nomi dello staff (consenso globale revocato)" 0 "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where unita='Branco Due' and jsonb_array_length(staff)>0")"
echo "== 8 · stati a metà"
$P >/dev/null 2>&1 <<SQL
delete from public.pee_membri where email='$CM';
SQL
as $G $GM "select public.pee_staff_consenso_imposta('$CM', true)" >/dev/null
chk "solo consenso: nomi visibili ma progetto illeggibile" "1/0" "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where jsonb_array_length(staff)>0 limit 1")/$(cnt $C $CM "select 1 from public.pee_archivi where id='$U1'")"
as $G $GM "select public.pee_staff_consenso_imposta('$CM', false)" >/dev/null
$P >/dev/null 2>&1 <<SQL
insert into public.pee_membri(archivio_id,owner_id,owner_email,email,ruolo) values ('$U1','$G','Gina ($GM)','$CM','lettore');
SQL
chk "solo invito: progetto leggibile, nomi no" "0/1" "$(cnt $C $CM "select 1 from public.pee_staff_unita_visibili() where jsonb_array_length(staff)>0")/$(cnt $C $CM "select 1 from public.pee_archivi where id='$U1'")"
echo "== 9 · limiti e sicurezza dell'rpc"
chk "anon non può chiamare l'rpc" no "$($P 2>&1 <<SQL | grep -qi 'permission denied\|error' && echo no || echo si
begin; set local role anon; select public.pee_staff_consenso_imposta('x@y.it', true); commit;
SQL
)"
chk "email non valida rifiutata" no "$(rc $G $GM "select public.pee_staff_consenso_imposta('non-una-mail', true)")"
chk "autorizzare se stessi rifiutato" no "$(rc $G $GM "select public.pee_staff_consenso_imposta('$GM', true)")"
chk "email in maiuscolo/spazi normalizzata (una sola riga)" 1 "$(as $G $GM "select public.pee_staff_consenso_imposta('  CESARE@X.IT ', true); select public.pee_staff_consenso_imposta('cesare@x.it', true); select count(*) from public.pee_staff_consenso_lista()" | grep -o '[0-9]*$')"
for i in 1 2 3 4 5 6 7 8 9; do as $G $GM "select public.pee_staff_consenso_imposta('p$i@x.it', true)" >/dev/null; done
chk "undicesima autorizzazione rifiutata (max 10)" no "$(rc $G $GM "select public.pee_staff_consenso_imposta('p10@x.it', true)")"
chk "la decima persona già presente si può rimettere" si "$(rc $G $GM "select public.pee_staff_consenso_imposta('p9@x.it', true)")"
echo "== $N prove, $FAIL difformi"; [ $FAIL = 0 ] && echo "TUTTO OK ($N prove)"; exit $FAIL
