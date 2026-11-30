-- PEE CNGEI — aggiornamento 30 novembre: lo staff è della Programmazione (PE), non del singolo ciclo
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
--
-- Che cosa cambia
--   Una PE = tutti i cicli (e la «Verifica dell'anno») della stessa persona, dello stesso anno scout e della stessa Branca.
--   · Invitare una persona su un ciclo la invita su tutta la PE, con lo stesso ruolo.
--   · Cambiare il ruolo di una persona lo cambia su tutta la PE.
--   · Togliere l'accesso lo toglie da tutta la PE.
--   · Un ciclo nuovo (creato con «Nuovo ciclo») o la Verifica dell'anno, quando nasce, ereditano lo staff della PE.
--     Una copia («… (copia)») o un progetto nuovo indipendente partono SENZA staff e non fanno parte della PE.
--   · Lo staff NON passa da un anno all'altro: ogni anno si dà accesso di nuovo (dalla tabella dello staff, in «Condividi con lo staff»).
--   · Allineamento dei dati di oggi: dove una persona ha ruoli diversi nei vari cicli vince il ruolo più alto
--     (co-titolare > collaboratore > lettore); chi manca in un ciclo viene aggiunto. Nessun invito viene tolto,
--     nessun progetto viene letto o modificato nel contenuto.
--   · Non toccano questo meccanismo: i progetti «Esempio…», i progetti dello staff, i Piani (Gruppo, Clan, Sezione),
--     il Progetto Personale, il ruolo Commissario di Sezione.
--   · Cancellare un ciclo NON toglie lo staff dagli altri cicli.
-- Non cancella né modifica nessun dato dei progetti. Il sito principale continua a funzionare uguale
-- (gli inviti fatti da lì si propagano comunque, perché la regola sta nel database).

-- ── 1. Che cos'è una PE ──
create or replace function public.pee_e_pe(m jsonb, t text) returns boolean
language sql immutable as $$
  select coalesce(t, '') !~* '^Esempio'
     and coalesce(t, '') !~* '\(copia( [0-9]+)?\)\s*$'      -- le copie («… (copia)») sono progetti a sé
     and ( (coalesce(m->>'mode', '') = 'giovani' and coalesce(nullif(m->>'tipo', ''), 'AN') = 'AN')
        or  coalesce(m->>'mode', '') = 'anno' )
$$;

-- ── 2. Gli altri progetti della stessa PE (stessa persona, stesso anno, stessa Branca) ──
create or replace function public.pee_pe_fratelli(a uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select y.id
    from public.pee_archivi x
    join public.pee_archivi y on y.user_id = x.user_id and y.anno = x.anno and y.id <> x.id
   where x.id = a
     and public.pee_e_pe(x.meta, x.titolo) and public.pee_e_pe(y.meta, y.titolo)
     and ( coalesce(x.meta->>'fascia', '') = '' or coalesce(y.meta->>'fascia', '') = ''
           or x.meta->>'fascia' = y.meta->>'fascia' )
$$;

create or replace function public.pee_ruolo_rango(r text) returns int
language sql immutable as $$ select case r when 'cotitolare' then 3 when 'collaboratore' then 2 when 'lettore' then 1 else 0 end $$;

-- ── 3. Nuovo invito: arriva a tutti i progetti della PE ──
create or replace function public.pee_membri_pe_ins() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 or public.pee_ruolo_rango(new.ruolo) = 0 then return new; end if;
  -- gli altri cicli ricevono l'invito «in silenzio» (visto_il = adesso): la persona vede una sola notifica, quella del progetto per cui l'hai invitata
  insert into public.pee_membri(archivio_id, owner_id, owner_email, email, ruolo, visto_il)
    select f, new.owner_id, new.owner_email, new.email, new.ruolo, now() from public.pee_pe_fratelli(new.archivio_id) f
  on conflict (archivio_id, email) do update set ruolo = excluded.ruolo
    where public.pee_ruolo_rango(public.pee_membri.ruolo) <> public.pee_ruolo_rango(excluded.ruolo)
      and public.pee_ruolo_rango(public.pee_membri.ruolo) > 0;
  return new;
end $$;
drop trigger if exists pee_membri_pe_ins on public.pee_membri;
create trigger pee_membri_pe_ins after insert on public.pee_membri
  for each row execute function public.pee_membri_pe_ins();

-- ── 4. Cambio di ruolo: vale per tutta la PE ──
create or replace function public.pee_membri_pe_upd() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 or new.ruolo is not distinct from old.ruolo
     or public.pee_ruolo_rango(new.ruolo) = 0 or public.pee_ruolo_rango(old.ruolo) = 0 then return new; end if;
  update public.pee_membri set ruolo = new.ruolo
   where email = new.email and ruolo is distinct from new.ruolo
     and public.pee_ruolo_rango(ruolo) > 0
     and archivio_id in (select public.pee_pe_fratelli(new.archivio_id));
  return new;
end $$;
drop trigger if exists pee_membri_pe_upd on public.pee_membri;
create trigger pee_membri_pe_upd after update of ruolo on public.pee_membri
  for each row execute function public.pee_membri_pe_upd();

-- ── 5. Revoca: vale per tutta la PE (ma non quando a sparire è il progetto intero) ──
create or replace function public.pee_membri_pe_del() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 or public.pee_ruolo_rango(old.ruolo) = 0 then return old; end if;
  if not exists (select 1 from public.pee_archivi where id = old.archivio_id) then return old; end if;   -- cancellazione del progetto: lo staff degli altri cicli resta
  delete from public.pee_membri
   where email = old.email and public.pee_ruolo_rango(ruolo) > 0
     and archivio_id in (select public.pee_pe_fratelli(old.archivio_id));
  return old;
end $$;
drop trigger if exists pee_membri_pe_del on public.pee_membri;
create trigger pee_membri_pe_del after delete on public.pee_membri
  for each row execute function public.pee_membri_pe_del();

-- ── 6. Ciclo nuovo (o Verifica dell'anno appena creata): eredita lo staff della PE, con il ruolo più alto di ognuno ──
create or replace function public.pee_archivi_pe_ins() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 or not public.pee_e_pe(new.meta, new.titolo) then return new; end if;
  -- eredita lo staff solo ciò che nasce davvero come ciclo della PE (con il ciclo di partenza dentro la stessa PE) o la Verifica dell'anno:
  -- una copia, o un progetto nuovo indipendente, parte senza staff
  if coalesce(new.meta->>'mode', '') <> 'anno' then
    if (new.data->'scheda' ? 'copiaDa')
       or not exists (select 1 from public.pee_pe_fratelli(new.id) f where f::text = coalesce(new.data->'scheda'->>'cicloDa', '')) then
      return new;
    end if;
  end if;
  insert into public.pee_membri(archivio_id, owner_id, owner_email, email, ruolo, visto_il)
    select distinct on (m.email) new.id, m.owner_id, m.owner_email, m.email, m.ruolo, now()
      from public.pee_membri m
     where m.archivio_id in (select public.pee_pe_fratelli(new.id)) and public.pee_ruolo_rango(m.ruolo) > 0
     order by m.email, public.pee_ruolo_rango(m.ruolo) desc, m.created_at
  on conflict (archivio_id, email) do nothing;
  return new;
end $$;
drop trigger if exists pee_archivi_pe_ins on public.pee_archivi;
create trigger pee_archivi_pe_ins after insert on public.pee_archivi
  for each row execute function public.pee_archivi_pe_ins();

-- ── 7. Allineamento dei dati di oggi: il ruolo più alto vince, chi manca viene aggiunto ──
do $$
declare a record; n_agg int := 0; n_mod int := 0; c int;
begin
  for a in select id, meta, titolo from public.pee_archivi where public.pee_e_pe(meta, titolo) loop
    with tutti as (
      select m.email, m.owner_id, m.owner_email, m.ruolo, m.created_at
        from public.pee_membri m
       where (m.archivio_id = a.id or m.archivio_id in (select public.pee_pe_fratelli(a.id)))
         and public.pee_ruolo_rango(m.ruolo) > 0
    ), migliori as (
      select distinct on (email) email, owner_id, owner_email, ruolo
        from tutti order by email, public.pee_ruolo_rango(ruolo) desc, created_at
    )
    insert into public.pee_membri(archivio_id, owner_id, owner_email, email, ruolo, visto_il)
      select a.id, owner_id, owner_email, email, ruolo, now() from migliori
    on conflict (archivio_id, email) do update set ruolo = excluded.ruolo
      where public.pee_ruolo_rango(public.pee_membri.ruolo) < public.pee_ruolo_rango(excluded.ruolo);
    get diagnostics c = row_count; n_agg := n_agg + c;
  end loop;
  raise notice 'Allineamento: % inviti aggiunti o alzati di ruolo (nessuno tolto).', n_agg;
end $$;
