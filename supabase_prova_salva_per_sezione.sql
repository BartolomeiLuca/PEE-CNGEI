-- PROVA, da eseguire SOLO sulla copia «PEE prova» (non sul progetto vero).
-- Salva solo le sezioni (chiavi di primo livello) cambiate di un Piano, con lo stesso controllo di rev.
-- Rollback: drop function public.pee_piano_salva_chiavi(uuid, int, jsonb, text[]);
create or replace function public.pee_piano_salva_chiavi(p_id uuid, p_rev int, p_chiavi jsonb, p_togli text[] default '{}')
returns table(nuova_rev int, nuovo_ts timestamptz)
language plpgsql security invoker set search_path = public as $f$
begin
  if jsonb_typeof(p_chiavi) is distinct from 'object' then
    raise exception 'p_chiavi deve essere un oggetto';
  end if;
  update public.pee_piani p
     set data = (p.data - coalesce(p_togli, '{}')) || p_chiavi, rev = p_rev
   where p.id = p_id
  returning p.rev, p.updated_at into nuova_rev, nuovo_ts;
  if found then return next; end if;
end $f$;
revoke all on function public.pee_piano_salva_chiavi(uuid, int, jsonb, text[]) from public, anon;
grant execute on function public.pee_piano_salva_chiavi(uuid, int, jsonb, text[]) to authenticated;
