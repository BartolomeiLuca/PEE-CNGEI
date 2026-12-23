-- PEE CNGEI · 23 dicembre 2026 · Le note di chi rivede si scrivono solo nel proprio turno
-- L'app lo impedisce già; qui lo impedisce anche il database, per chi provasse con una richiesta diretta.
-- Non cambia e non cancella nessun dato. Si può eseguire più volte.
-- Per tornare indietro: drop trigger if exists pee_giri_rev_turno on public.pee_giri_rev;
create or replace function public.pee_giri_rev_turno() returns trigger
language plpgsql set search_path = public as $$
declare x public.pee_giri_rev;
begin
  if tg_op = 'DELETE' then x := old; else x := new; end if;
  if current_user in ('authenticated', 'anon') and x.tipo = 'nota' and x.autore_ruolo = 'revisore' and x.user_id = auth.uid()
     and (tg_op <> 'UPDATE' or new.testo is distinct from old.testo or new.valore is distinct from old.valore or new.chiave is distinct from old.chiave)
     and exists (select 1 from public.pee_revisioni r join public.pee_giri g on g.archivio_id = r.archivio_id
                  where g.id = x.giro_id and r.stato = 'aperta' and r.fase = 'compilatore') then
    raise exception 'Tocca a chi ha scritto il progetto: potrai scrivere di nuovo quando ti restituisce il turno';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists pee_giri_rev_turno on public.pee_giri_rev;
create trigger pee_giri_rev_turno before insert or update or delete on public.pee_giri_rev
  for each row execute function public.pee_giri_rev_turno();
