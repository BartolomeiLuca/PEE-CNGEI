#!/bin/bash
# Prove dello script SQL del 30 novembre (lo staff è della PE, non del ciclo) sul Postgres vero (porta 5544).
# Richiede il database di prova con gli script SQL di sempre (setup, ruoli, cotitolari, tempo_reale, 12ottobre, 11novembre,
# 16novembre_inviti_owner, 17novembre_guardia, 20novembre_commissario) e poi supabase_aggiornamento_30novembre_staff_della_pe.sql.
# Un solo errore = uscita 1.
cd "$(dirname "$0")/../.."
P="psql -h /tmp -p 5544 -U postgres -d pee -q -t -A"
U(){ printf '00000000-0000-0000-0000-%012s' "$1" | tr ' ' 0; }
A(){ printf '10000000-0000-0000-0000-%012s' "$1" | tr ' ' 0; }
G=$(U a1); B=$(U a2); D=$(U a3)
C1=$(A c1); C2=$(A c2); AN=$(A a0); EX=$(A e0); ST=$(A f0); C3=$(A c3); CL=$(A c9)
FAIL=0; N=0
chk(){ N=$((N+1)); if [ "$2" = "$3" ]; then echo "  ok   $1"; else echo "  ✗✗✗ $1 | atteso «$2» ottenuto «$3»"; FAIL=1; fi; }
q(){ $P -c "$1" 2>&1 | tr '\n' ' ' | sed 's/ *$//'; }
as(){ # as <uuid> <email> <sql>
  $P 2>&1 <<SQL | grep -v '^BEGIN\|^SET\|^COMMIT' | tr '\n' ' ' | sed 's/ *$//'
begin; set local role authenticated; set local request.jwt.claim.sub='$1'; set local request.jwt.claims='{"email":"$2"}';
$3;
commit;
SQL
}
# chi c'è in un progetto: «email:ruolo,…» ordinato
st(){ q "select coalesce(string_agg(email||':'||ruolo, ',' order by email), '-') from public.pee_membri where archivio_id='$1'"; }
echo "== preparazione"
$P >/dev/null 2>&1 <<SQL
drop trigger if exists pee_membri_pe_ins on public.pee_membri; drop trigger if exists pee_membri_pe_upd on public.pee_membri; drop trigger if exists pee_membri_pe_del on public.pee_membri; drop trigger if exists pee_archivi_pe_ins on public.pee_archivi;
truncate auth.users cascade;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 ('$G','gina@x.it',now(),'{"nome":"Gina"}'),('$B','bruno@x.it',now(),'{"nome":"Bruno"}'),('$D','dario@x.it',now(),'{}');
insert into public.pee_archivi(id,user_id,anno,titolo,data,meta) values
 ('$C1','$G',2026,'Programmazione Annuale · Ciclo 1','{"x":1}','{"mode":"giovani","fascia":"E"}'),
 ('$C2','$G',2026,'Programmazione Annuale · Ciclo 2','{"x":2}','{"mode":"giovani","fascia":"E"}'),
 ('$AN','$G',2026,'Verifica dell''anno 2026-27','{"ver":{}}','{"mode":"anno","fascia":"E","tipo":"ANNO"}'),
 ('$EX','$G',2026,'Esempio · Reparto','{"x":3}','{"mode":"giovani","fascia":"E"}'),
 ('$ST','$G',2026,'Staff','{"x":4}','{"mode":"staff"}'),
 ('$C3','$G',2027,'Altro anno','{"x":5}','{"mode":"giovani","fascia":"E"}'),
 ('$CL','$G',2026,'Un Branco','{"x":6}','{"mode":"giovani","fascia":"L"}');
insert into public.pee_membri(archivio_id,owner_id,owner_email,email,ruolo) values
 ('$C1','$G','Gina (gina@x.it)','bruno@x.it','cotitolare'),
 ('$C1','$G','Gina (gina@x.it)','dario@x.it','lettore'),
 ('$C2','$G','Gina (gina@x.it)','dario@x.it','collaboratore'),
 ('$C2','$G','Gina (gina@x.it)','eva@x.it','lettore'),
 ('$EX','$G','Gina (gina@x.it)','zeno@x.it','lettore'),
 ('$ST','$G','Gina (gina@x.it)','zeno@x.it','lettore'),
 ('$C3','$G','Gina (gina@x.it)','zeno@x.it','lettore'),
 ('$CL','$G','Gina (gina@x.it)','zeno@x.it','lettore');
SQL
echo "== 1. prima dello script nuovo: staff diversi per ciclo"
# (i trigger della PE si installano con lo script: se ci sono già da una prova precedente, si tolgono per riprodurre lo stato di oggi)
$P >/dev/null 2>&1 <<SQL
drop trigger if exists pee_membri_pe_ins on public.pee_membri; drop trigger if exists pee_membri_pe_upd on public.pee_membri; drop trigger if exists pee_membri_pe_del on public.pee_membri; drop trigger if exists pee_archivi_pe_ins on public.pee_archivi;
SQL
chk "C1 oggi" "bruno@x.it:cotitolare,dario@x.it:lettore" "$(st $C1)"
chk "C2 oggi" "dario@x.it:collaboratore,eva@x.it:lettore" "$(st $C2)"
echo "== 2. si lancia lo script (due volte: deve essere rieseguibile)"
out=$($P -f supabase_aggiornamento_30novembre_staff_della_pe.sql 2>&1); echo "$out" | grep -i "error" && FAIL=1
out2=$($P -f supabase_aggiornamento_30novembre_staff_della_pe.sql 2>&1); echo "$out2" | grep -i "error" && FAIL=1
ALL="bruno@x.it:cotitolare,dario@x.it:collaboratore,eva@x.it:lettore"
chk "C1 allineato (il più alto vince)" "$ALL" "$(st $C1)"
chk "C2 allineato" "$ALL" "$(st $C2)"
chk "Verifica dell'anno allineata" "$ALL" "$(st $AN)"
chk "Esempio intatto" "zeno@x.it:lettore" "$(st $EX)"
chk "progetto dello staff intatto" "zeno@x.it:lettore" "$(st $ST)"
chk "altro anno intatto" "zeno@x.it:lettore" "$(st $C3)"
chk "altra Branca intatta" "zeno@x.it:lettore" "$(st $CL)"
chk "contenuto dei progetti intatto" "7" "$(q "select count(*) from public.pee_archivi where data is not null")"
echo "== 3. la proprietaria invita, cambia ruolo, revoca (da utente vero, con le regole di accesso)"
as $G gina@x.it "insert into public.pee_membri(archivio_id,owner_email,email,ruolo) values ('$C1','Gina (gina@x.it)','fede@x.it','lettore')" >/dev/null
chk "invito su C1 → arriva su C2 e sulla Verifica dell'anno, da lettore" "3 lettore" "$(q "select count(*)||' '||min(ruolo) from public.pee_membri where email='fede@x.it' and archivio_id in ('$C1','$C2','$AN') having count(distinct ruolo)=1")"
chk "e NON su Esempio/staff/altro anno/altra Branca" "0" "$(q "select count(*) from public.pee_membri where email='fede@x.it' and archivio_id in ('$EX','$ST','$C3','$CL')")"
chk "gli inviti agli altri cicli sono silenziosi (una sola notifica per persona): fede ha visto_il pieno su C2 e AN (C1, dove l'hai invitata, resta da aprire)" "2" "$(q "select count(*) from public.pee_membri where email='fede@x.it' and archivio_id in ('$C2','$AN') and visto_il is not null")"
as $G gina@x.it "update public.pee_membri set ruolo='cotitolare' where archivio_id='$C2' and email='dario@x.it'" >/dev/null
chk "cambio di ruolo su C2 → vale per tutti i progetti della PE" "cotitolare,cotitolare,cotitolare" "$(q "select string_agg(ruolo,',') from public.pee_membri where email='dario@x.it' and archivio_id in ('$C1','$C2','$AN')")"
as $G gina@x.it "delete from public.pee_membri where archivio_id='$AN' and email='eva@x.it'" >/dev/null
chk "revoca → eva via da C1, C2 e Verifica dell'anno" "0" "$(q "select count(*) from public.pee_membri where email='eva@x.it'")"
echo "== 4. un co-titolare invita e cambia ruolo (con i limiti di sempre)"
as $B bruno@x.it "insert into public.pee_membri(archivio_id,owner_email,email,ruolo) values ('$C2','Gina (gina@x.it)','gigi@x.it','collaboratore')" >/dev/null
chk "invito del co-titolare su C2 → arriva su C1 e sulla Verifica dell'anno" "3" "$(q "select count(*) from public.pee_membri where email='gigi@x.it' and archivio_id in ('$C1','$C2','$AN')")"
r=$(as $B bruno@x.it "insert into public.pee_membri(archivio_id,owner_email,email,ruolo) values ('$C2','Gina (gina@x.it)','ugo@x.it','cotitolare')")
chk "un co-titolare NON può nominare un altro co-titolare (regola di sempre)" "ERROR" "$(echo "$r" | grep -o ERROR | head -1)"
chk "…e non è comparso nulla da nessuna parte" "0" "$(q "select count(*) from public.pee_membri where email='ugo@x.it'")"
as $B bruno@x.it "update public.pee_membri set ruolo='lettore' where archivio_id='$C1' and email='gigi@x.it'" >/dev/null
chk "il co-titolare declassa gigi su C1 → vale per tutta la PE" "lettore,lettore,lettore" "$(q "select string_agg(ruolo,',') from public.pee_membri where email='gigi@x.it' and archivio_id in ('$C1','$C2','$AN')")"
r=$(as $B bruno@x.it "update public.pee_membri set ruolo='lettore' where archivio_id='$C1' and email='dario@x.it'")
chk "il co-titolare NON può declassare un altro co-titolare" "cotitolare,cotitolare,cotitolare" "$(q "select string_agg(ruolo,',') from public.pee_membri where email='dario@x.it' and archivio_id in ('$C1','$C2','$AN')")"
as $B bruno@x.it "delete from public.pee_membri where archivio_id='$C2' and email='gigi@x.it'" >/dev/null
chk "il co-titolare toglie gigi → via da tutta la PE" "0" "$(q "select count(*) from public.pee_membri where email='gigi@x.it'")"
echo "== 5. un lettore e un'estranea non cambiano nulla"
r=$(as $D dario@x.it "select 1")   # (dario è co-titolare adesso: provo con un lettore vero)
as $G gina@x.it "insert into public.pee_membri(archivio_id,owner_email,email,ruolo) values ('$C1','Gina (gina@x.it)','lia@x.it','lettore')" >/dev/null
L=$(U a9); $P >/dev/null 2>&1 <<SQL
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values ('$L','lia@x.it',now(),'{}') on conflict do nothing;
SQL
as $L lia@x.it "update public.pee_membri set ruolo='cotitolare' where email='lia@x.it'" >/dev/null
chk "la lettrice non può farsi co-titolare" "lettore,lettore,lettore" "$(q "select string_agg(ruolo,',') from public.pee_membri where email='lia@x.it' and archivio_id in ('$C1','$C2','$AN')")"
echo "== 6. ciclo nuovo: eredita lo staff; cancellare un ciclo non toglie lo staff dagli altri"
C4=$(A c4)
as $G gina@x.it "insert into public.pee_archivi(id,user_id,anno,titolo,data,meta) values ('$C4','$G',2026,'Programmazione Annuale · Ciclo 4','{\"x\":9,\"scheda\":{\"cicloDa\":\"$C1\"}}','{\"mode\":\"giovani\",\"fascia\":\"E\"}')" >/dev/null
chk "C4 eredita lo staff" "$(st $C1)" "$(st $C4)"
chk "lo staff ereditato non è vuoto" "4" "$(q "select count(*) from public.pee_membri where archivio_id='$C4'")"
C5=$(A c5); C6=$(A c6); C7=$(A c7)
as $G gina@x.it "insert into public.pee_archivi(id,user_id,anno,titolo,data,meta) values ('$C5','$G',2026,'Programmazione Annuale (copia)','{\"x\":1,\"scheda\":{\"cicloDa\":\"$C1\",\"copiaDa\":\"$C1\"}}','{\"mode\":\"giovani\",\"fascia\":\"E\"}')" >/dev/null
chk "una copia (con il suo marchio) parte senza staff" "0" "$(q "select count(*) from public.pee_membri where archivio_id='$C5'")"
as $G gina@x.it "insert into public.pee_archivi(id,user_id,anno,titolo,data,meta) values ('$C6','$G',2026,'Programmazione Annuale (copia 2)','{\"x\":1}','{\"mode\":\"giovani\",\"fascia\":\"E\"}')" >/dev/null
chk "anche una copia vecchia (solo dal titolo) parte senza staff" "0" "$(q "select count(*) from public.pee_membri where archivio_id='$C6'")"
as $G gina@x.it "insert into public.pee_archivi(id,user_id,anno,titolo,data,meta) values ('$C7','$G',2026,'Un altro progetto indipendente','{\"x\":1}','{\"mode\":\"giovani\",\"fascia\":\"E\"}')" >/dev/null
chk "un progetto nuovo indipendente (senza ciclo di partenza) parte senza staff" "0" "$(q "select count(*) from public.pee_membri where archivio_id='$C7'")"
as $G gina@x.it "insert into public.pee_membri(archivio_id,owner_email,email,ruolo) values ('$C1','Gina (gina@x.it)','nuova@x.it','lettore')" >/dev/null
chk "un invito nuovo non arriva alle copie" "0" "$(q "select count(*) from public.pee_membri where email='nuova@x.it' and archivio_id in ('$C5','$C6')")"
chk "(un progetto indipendente dello stesso anno e Branca è della stessa PE per definizione: l'invito ci arriva)" "1" "$(q "select count(*) from public.pee_membri where email='nuova@x.it' and archivio_id='$C7'")"
as $G gina@x.it "delete from public.pee_membri where email='nuova@x.it' and archivio_id='$C1'" >/dev/null
$P >/dev/null 2>&1 <<SQL
delete from public.pee_archivi where id in ('$C5','$C6','$C7');
SQL
as $G gina@x.it "delete from public.pee_archivi where id='$C4'" >/dev/null
chk "cancellato C4 → C1 conserva lo staff" "4" "$(q "select count(*) from public.pee_membri where archivio_id='$C1'")"
chk "cancellato C4 → C2 conserva lo staff" "4" "$(q "select count(*) from public.pee_membri where archivio_id='$C2'")"
as $G gina@x.it "delete from public.pee_archivi where id='$C2'" >/dev/null
chk "cancellato C2 → C1 e Verifica dell'anno conservano lo staff" "4,4" "$(q "select (select count(*) from public.pee_membri where archivio_id='$C1')||','||(select count(*) from public.pee_membri where archivio_id='$AN')")"
echo "== 7. un ciclo di un'altra persona non c'entra"
$P >/dev/null 2>&1 <<SQL
insert into public.pee_archivi(id,user_id,anno,titolo,data,meta) values ('$(A b1)','$B',2026,'Ciclo di Bruno','{}','{"mode":"giovani","fascia":"E"}');
SQL
chk "il ciclo di Bruno non eredita lo staff di Gina" "0" "$(q "select count(*) from public.pee_membri where archivio_id='$(A b1)'")"
echo "== 8. rieseguire lo script non cambia nulla"
prima=$(q "select md5(string_agg(archivio_id::text||email||ruolo, ',' order by archivio_id, email)) from public.pee_membri")
$P -f supabase_aggiornamento_30novembre_staff_della_pe.sql >/dev/null 2>&1
dopo=$(q "select md5(string_agg(archivio_id::text||email||ruolo, ',' order by archivio_id, email)) from public.pee_membri")
chk "stesso stato dopo la riesecuzione" "$prima" "$dopo"
echo; [ $FAIL = 0 ] && echo "TUTTO OK ($N prove)" || echo "FALLITO"; exit $FAIL
