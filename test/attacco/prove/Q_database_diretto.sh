#!/bin/bash
# Q · Richieste dirette al database (Postgres 16 locale, gli SQL del repo in ordine di data): si salta l'interfaccia. 3 volte.
P="psql -h /tmp -p 5544 -U postgres -d pee -q -t -A"
id(){ printf '00000000-0000-0000-0000-%012d' $1; }
come(){ $P 2>&1 <<SQL
set role authenticated; set request.jwt.claim.sub='$(id $1)';
$2
SQL
}
PIANO=20000000-0000-0000-0000-000000000001; G=30000000-0000-0000-0000-000000000001; G2=30000000-0000-0000-0000-000000000002
prepara(){ $P >/dev/null 2>&1 <<SQL
truncate auth.users cascade;
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid, 'p'||n||'@x.it', now(), jsonb_build_object('nome','Persona '||n) from generate_series(1,9) n;
insert into public.pee_profili(user_id,nome,ruolo,branca,gruppo,sezione) values
 ('$(id 1)','CG','cg',null,'1','Pesaro'),('$(id 2)','CU E','cu','E','1','Pesaro'),('$(id 3)','CU L','cu','L','1','Pesaro'),('$(id 4)','Vice CU L','vcu','L','1','Pesaro'),('$(id 5)','Lettore esterno','cds',null,'','Pesaro'),('$(id 6)','Altro Gruppo','cu','E','2','Pesaro'),('$(id 7)','VCG','vcg',null,'1','Pesaro'),('$(id 8)','Altra Sezione','cds',null,'','Fano');
insert into public.pee_piani(id,owner_id,owner_email,tipo,titolo,anno_inizio,stato,data) values ('$PIANO','$(id 1)','p1@x.it','gruppo','Piano',2026,'deliberato','{"obiettivi":[{"id":"o1","testo":"Ob"}],"azioni":[{"id":"z1","ob":"o1","testo":"Az","chi":["unita"],"branche":["L","E"]}]}');
insert into public.pee_piani_membri(piano_id,invitato_da,email,ruolo) values ('$PIANO','$(id 1)','p5@x.it','lettore'),('$PIANO','$(id 1)','p7@x.it','cotitolare'),('$PIANO','$(id 1)','p2@x.it','lettore');
insert into public.pee_piani_giri(id,piano_id,n,stato,aperto_da) values ('$G','$PIANO',1,'aperto','$(id 1)');
SQL
}
conta(){ $P -c "$1"; }
for v in 1 2 3; do echo "──── volta $v"
prepara
echo "Q1 · chi NON è il Capo Unità E prova a togliere la risposta della Branca E"
for chi in "3 CapoUnitàL" "4 ViceCapoUnitàL" "5 LettoreDelPiano" "6 CapoUnitàAltroGruppo"; do set -- $chi
 come 2 "select pee_piano_risposta_imposta('$PIANO','z1','E','fatta','Serata finta',null,'');" >/dev/null
 a=$(conta "select count(*) from pee_piani_risposte where branca='E'"); e=$(come $1 "select pee_piano_risposta_togli('$PIANO','z1','E');" | grep -o "ERROR.*" | cut -c1-90); d=$(conta "select count(*) from pee_piani_risposte where branca='E'")
 [ "$d" = 0 ] && x="DIFETTO: risposta cancellata" || x="regge: $e"; echo "   $2: prima $a, dopo $d → $x"; done
echo "   confronto: gli stessi provano a SCRIVERLA al posto della Branca E"
for chi in "3 CapoUnitàL" "5 LettoreDelPiano"; do set -- $chi; echo "   $2: $(come $1 "select pee_piano_risposta_imposta('$PIANO','z1','E','fatta','Falsa',null,'');" | grep -o "ERROR.*" | cut -c1-80)"; done
echo "Q2 · Mazzo persona anonimo: la soglia promessa è 4 persone. Rispondono in 1 sola persona con 4 domande"
come 2 "select pee_piano_giro_persona('$G','[{\"q\":\"p1\",\"testo\":\"voce uno\"},{\"q\":\"p2\",\"testo\":\"voce due\"},{\"q\":\"p3\",\"testo\":\"voce tre\"},{\"q\":\"p8\",\"testo\":\"una cosa che nessuno dice\"}]'::jsonb);" >/dev/null
come 1 "select pee_piano_giro_chiudi('$G','anticipata');" >/dev/null
r=$(come 1 "select count(*)||' voci lette · hanno risposto: '||(select string_agg(u.nome,',') from pee_piani_giri_persona g join (values ('$(id 2)'::uuid,'CU E')) u(id,nome) on u.id=g.user_id) from pee_piani_voci_anonime where giro_id='$G';")
n=$(echo "$r" | grep -o '^[0-9]*' | tail -1); [ "${n:-0}" -gt 0 ] && x=DIFETTO || x=regge; echo "   il titolare legge: $r → $x"
echo "Q3 · turni: tocca a chi ha scritto il progetto, il revisore scrive lo stesso una nota con una richiesta diretta"
$P >/dev/null 2>&1 <<SQL
insert into public.pee_revisori_ammessi(email) values ('p5@x.it') on conflict do nothing;
insert into public.pee_archivi(id,user_id,anno,titolo,data) values ('10000000-0000-0000-0000-000000000001','$(id 1)',2026,'PP','{"a":1}');
insert into public.pee_giri(id,archivio_id,owner_id,n,sezioni,data) values ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','$(id 1)',1,'{1}','{}');
insert into public.pee_giri_dest(giro_id,email,ruolo) values ('40000000-0000-0000-0000-000000000001','p5@x.it','revisore');
update public.pee_revisioni set fase='compilatore'; insert into public.pee_revisioni_punto(revisione_id,chiave,stato) select id,'c:1|x','fatto' from public.pee_revisioni;
SQL
a=$(conta "select fase from pee_revisioni"); e=$(come 5 "insert into pee_giri_rev(giro_id,user_id,autore_ruolo,tipo,chiave,testo) values ('40000000-0000-0000-0000-000000000001','$(id 5)','revisore','nota','c:1|x','riscritta fuori turno');" | grep -o "ERROR.*" | cut -c1-100)
d=$(conta "select stato from pee_revisioni_punto"); [ -z "$e" ] && [ "$d" = da_fare ] && x="DIFETTO: nota accettata e punto già «fatto» riaperto" || x="regge: $e / $d"; echo "   turno di: $a; punto dopo: $d → $x"
done
