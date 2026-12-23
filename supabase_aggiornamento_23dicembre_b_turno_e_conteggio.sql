-- PEE CNGEI · 23 dicembre 2026, secondo file · Sostituisce la regola del primo (si può eseguire anche senza averlo eseguito)
-- 1) Chi rivede scrive note, stati, check-list ed esito solo nel proprio turno e solo a revisione aperta. Resta sempre possibile «Concludi» (stato «chiuso»).
-- 2) Chi è titolare di un Piano sa quante Carte altrui andrebbero perse eliminandolo, comprese quelle di chi non fa più parte del Piano: solo il numero, mai il contenuto.
-- Non cambia e non cancella nessun dato. Si può eseguire più volte.
create or replace function public.pee_giri_rev_turno() returns trigger
language plpgsql set search_path = public as $$
declare x public.pee_giri_rev; v_stato text; v_fase text;
begin
  if tg_op = 'DELETE' then x := old; else x := new; end if;
  if current_user in ('authenticated', 'anon') and x.autore_ruolo = 'revisore' and x.user_id = auth.uid()
     and not (x.tipo = 'stato' and x.chiave = 'chiuso')
     and (tg_op <> 'UPDATE' or new.testo is distinct from old.testo or new.valore is distinct from old.valore or new.chiave is distinct from old.chiave or new.tipo is distinct from old.tipo) then
    select r.stato, r.fase into v_stato, v_fase
      from public.pee_revisioni r join public.pee_giri g on g.archivio_id = r.archivio_id
     where g.id = x.giro_id order by (r.stato = 'aperta') desc, r.aperta_il desc limit 1;
    if v_stato = 'aperta' and v_fase = 'compilatore' then
      raise exception 'Tocca a chi ha scritto il progetto: potrai scrivere di nuovo quando ti restituisce il turno';
    elsif v_stato = 'chiusa' then
      raise exception 'La revisione è chiusa: per scrivere ancora, riaprila';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists pee_giri_rev_turno on public.pee_giri_rev;
create trigger pee_giri_rev_turno before insert or update or delete on public.pee_giri_rev
  for each row execute function public.pee_giri_rev_turno();

create or replace function public.pee_piano_conta_consegne(p_piano uuid) returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not exists (select 1 from public.pee_piani where id = p_piano and owner_id = auth.uid()) then raise exception 'Solo chi è titolare del piano'; end if;
  return (select jsonb_build_object('carte', count(*) filter (where tipo = 'carte'), 'unita', count(*) filter (where tipo = 'unita'))
            from public.pee_piani_contributi where piano_id = p_piano and consegnato and autore_id <> auth.uid());
end $$;
revoke all on function public.pee_piano_conta_consegne(uuid) from public, anon;
grant execute on function public.pee_piano_conta_consegne(uuid) to authenticated;
