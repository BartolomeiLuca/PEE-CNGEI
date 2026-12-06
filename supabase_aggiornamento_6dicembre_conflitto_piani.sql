-- 6 dicembre 2026 · conflitto di salvataggio dei piani: codice nuovo (PE409 al posto di 40001)
-- PROBLEMA: con 40001 il server, quando una pagina vecchia salva, non risponde più. Gli altri errori rispondono subito.
-- CORREZIONE: un controllo piccolo che scatta PRIMA di quello esistente (ordine alfabetico dei nomi) e usa il codice PE409.
-- La funzione pee_piani_prima resta com'è. Rieseguibile. Nessun dato toccato.
-- Rollback: drop trigger pee_piani_a_conflitto on public.pee_piani; drop function public.pee_piani_conflitto();
create or replace function public.pee_piani_conflitto() returns trigger language plpgsql as $f$
begin
  if new.rev is distinct from old.rev then
    raise exception 'Il piano è stato modificato da un''altra persona: ricarica prima di salvare' using errcode = 'PE409';
  end if;
  return new;
end $f$;
drop trigger if exists pee_piani_a_conflitto on public.pee_piani;
create trigger pee_piani_a_conflitto before update on public.pee_piani for each row execute function public.pee_piani_conflitto();
