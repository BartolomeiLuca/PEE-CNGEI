-- PEE CNGEI · COPIA DI PROVA · parte 3 di 4 · 6 dicembre 2026
-- Da eseguire in ordine (parte 1, 2, 3, 4) su un progetto Supabase NUOVO e VUOTO. Ogni parte si può rieseguire.
-- Contiene: supabase_aggiornamento_26novembre_senior_e_ruolo_carte.sql, supabase_aggiornamento_27novembre_carta_di_unita.sql, supabase_aggiornamento_27novembre_sis_legge_carta.sql, supabase_aggiornamento_28novembre_clan_e_gruppi.sql, supabase_aggiornamento_28novembre_calendario_sezione.sql, supabase_aggiornamento_28novembre_cos_da_tabella.sql, supabase_aggiornamento_28novembre_pdg_alla_sezione.sql, supabase_aggiornamento_28novembre_pds_alla_sezione.sql, supabase_aggiornamento_28novembre_presidente_e_senior.sql, supabase_aggiornamento_28novembre_staff_unita.sql, supabase_aggiornamento_28novembre_verbali.sql


-- ════════ supabase_aggiornamento_26novembre_senior_e_ruolo_carte.sql ════════
-- PEE CNGEI — 26/11/2026 — (1) i Senior in Servizio compaiono nell'elenco persone del Gruppo (GRU.4: fanno parte del Consiglio di Gruppo);
-- (2) sulle carte del giro restano ruolo e Branca di chi le ha scritte, per mostrarli accanto al nome.
-- Non cancella nessun dato. Si può rieseguire.

-- ══ 1. Elenco persone del Gruppo: aggiunge i Senior in Servizio (ruolo 'senior' del profilo) ══
create or replace function public.pee_persone_elenco(p_tipo text)
returns table(persona_id uuid, nome text, ruolo text, branca text, gruppo text, sezione text, incarichi jsonb, email text)
language plpgsql stable security definer set search_path = public, auth as $$
declare
  me public.pee_profili%rowtype;
  v_sez text; v_gr text; v_comm boolean;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  if p_tipo is null or p_tipo not in ('gruppo', 'sezione', 'clan') then raise exception 'Elenco non valido.'; end if;
  select * into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'Completa prima il tuo profilo.'; end if;
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  v_comm := me.ruolo = 'cds'
         or (me.ruolo = 'cos' and exists (select 1 from jsonb_array_elements_text(coalesce(me.dashboard->'cos'->'incarichi', '[]'::jsonb)) x where public.pee_norm(x) = 'commissario'));
  if p_tipo = 'gruppo' then
    if me.ruolo not in ('cg', 'vcg') then raise exception 'Solo chi guida il Gruppo vede questo elenco.'; end if;
    if v_gr = '' then raise exception 'Nel tuo profilo manca il Gruppo.'; end if;
  elsif p_tipo = 'sezione' then
    if not (v_comm or me.ruolo = 'vcds') then raise exception 'Solo chi guida la Sezione vede questo elenco.'; end if;
  else
    if me.ruolo <> 'coords' then raise exception 'Solo il Coordinatore Senior vede questo elenco.'; end if;
  end if;

  return query
    select pr.user_id, pr.nome, pr.ruolo, pr.branca, pr.gruppo, pr.sezione,
           coalesce(pr.dashboard->'cos'->'incarichi', '[]'::jsonb), lower(u.email)
      from public.pee_profili pr
      join auth.users u on u.id = pr.user_id and u.email_confirmed_at is not null
     where pr.user_id <> auth.uid()
       and public.pee_norm(pr.sezione) = v_sez
       and ( (p_tipo = 'gruppo'  and ((public.pee_norm(pr.gruppo) = v_gr and pr.ruolo in ('cu', 'vcu', 'cg', 'vcg', 'senior')) or pr.ruolo in ('cds', 'vcds', 'cos', 'coords')))
          or (p_tipo = 'sezione' and pr.ruolo in ('cg', 'vcg', 'cds', 'vcds', 'cos', 'coords'))
          or (p_tipo = 'clan'    and pr.ruolo in ('cg', 'vcg', 'cds', 'vcds', 'cos')) )
     order by pr.nome;
end $$;

revoke all on function public.pee_persone_elenco(text) from public, anon;
grant execute on function public.pee_persone_elenco(text) to authenticated;

-- ══ 2. Ruolo e Branca sulle carte ══
alter table public.pee_piani_contributi add column if not exists autore_etichetta text not null default '' check (char_length(autore_etichetta) <= 60);
alter table public.pee_piani_contributi add column if not exists autore_branca text not null default '' check (autore_branca in ('', 'L', 'E', 'R'));

create or replace function public.pee_etichetta_profilo(r text, inc jsonb) returns text
language plpgsql stable set search_path = public as $$
begin
  return case r
    when 'cu' then 'Capo Unità' when 'vcu' then 'Vice Capo Unità' when 'senior' then 'Senior in Servizio'
    when 'cg' then 'Capo Gruppo' when 'vcg' then 'Vice Capo Gruppo'
    when 'cds' then 'Commissario di Sezione' when 'vcds' then 'Vice Commissario di Sezione'
    when 'coords' then 'Coordinatore Senior'
    when 'cos' then case
        when exists (select 1 from jsonb_array_elements_text(coalesce(inc, '[]'::jsonb)) x where public.pee_norm(x) = 'commissario') then 'Commissario di Sezione'
        when exists (select 1 from jsonb_array_elements_text(coalesce(inc, '[]'::jsonb)) x where public.pee_norm(x) = 'presidente') then 'Presidente'
        else 'Comitato di Sezione' end
    when 'volontario' then 'Adulto in formazione'
    else '' end;
end $$;

create or replace function public.pee_piani_contributi_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare gp uuid; nn text; rr text; bb text; ee text;
begin
  select piano_id into gp from public.pee_piani_giri where id = new.giro_id;
  if gp is null then raise exception 'Giro non trovato'; end if;
  new.piano_id := gp;
  new.updated_at := now();
  -- etichetta (ruolo) e Branca di chi scrive, dal profilo: fotografia al momento in cui scrive, finché il giro è aperto
  ee := ''; bb := '';
  if auth.uid() is not null and (tg_op = 'INSERT' or auth.uid() = old.autore_id) then
    select public.pee_etichetta_profilo(pr.ruolo, pr.dashboard->'cos'->'incarichi'), case when pr.branca in ('L', 'E', 'R') then pr.branca else '' end
      into ee, bb from public.pee_profili pr where pr.user_id = auth.uid();
    ee := coalesce(ee, ''); bb := coalesce(bb, '');
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    if auth.uid() is not null then
      new.autore_id := auth.uid();
      new.autore_nome := public.pee_mio_nome();
      new.autore_etichetta := ee; new.autore_branca := bb;
    end if;
  else
    new.created_at := old.created_at;
    new.giro_id := old.giro_id; new.autore_id := old.autore_id; new.tipo := old.tipo;
    nn := '';
    if auth.uid() is null then nn := new.autore_nome;               -- lanciato dall'editor SQL (non da una persona): si lascia com'è
    elsif auth.uid() = old.autore_id then nn := public.pee_mio_nome(); end if;
    new.autore_nome := case when nn <> '' then nn else old.autore_nome end;
    if auth.uid() is null then null;                                 -- lanciato dall'editor SQL (non da una persona): si lascia ciò che è scritto
    elsif auth.uid() = old.autore_id and ee <> '' then new.autore_etichetta := ee; new.autore_branca := bb;
    else new.autore_etichetta := old.autore_etichetta; new.autore_branca := old.autore_branca; end if;
  end if;
  if new.consegnato then
    if tg_op = 'UPDATE' and old.consegnato then new.consegnato_il := old.consegnato_il;
    else new.consegnato_il := now(); end if;
  else
    new.consegnato_il := null;
  end if;
  return new;
end $$;

-- allinea subito le carte già scritte (ruolo e Branca di oggi dal profilo)
update public.pee_piani_contributi c
   set autore_etichetta = coalesce(public.pee_etichetta_profilo(pr.ruolo, pr.dashboard->'cos'->'incarichi'), ''),
       autore_branca = case when pr.branca in ('L', 'E', 'R') then pr.branca else '' end
  from public.pee_profili pr
 where pr.user_id = c.autore_id and c.autore_etichetta = '';


-- ════════ supabase_aggiornamento_27novembre_carta_di_unita.sql ════════
-- PEE CNGEI — 27/11/2026 — Carta di Unità: la consegna solo il Capo Unità, solo dalla programmazione dell'Unità.
-- La legge: chi la scrive, chi coordina il piano e il Vice Capo Unità della stessa Unità (stessa Sezione, Gruppo e Branca).
-- Le altre persone del piano vedono solo i segnali (i semafori), con la funzione pee_giro_unita_semaforo.
-- Non cancella nessun dato: le Carte già consegnate restano dove sono. Si può rieseguire.
-- Richiede gli script del 23, 24 e 26 novembre.

-- ══ 1. Chi può consegnare la Carta di Unità ══
create or replace function public.pee_piani_contributi_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare gp uuid; nn text; rr text; bb text; ee text; dd jsonb;
begin
  select piano_id into gp from public.pee_piani_giri where id = new.giro_id;
  if gp is null then raise exception 'Ascolto non trovato'; end if;
  new.piano_id := gp;
  new.updated_at := now();
  -- Carta di Unità: la consegna il Capo Unità (o chi ha indicato nel profilo la sua Unità), dalla programmazione dell'Unità
  if new.tipo = 'unita' and auth.uid() is not null then
    select pr.ruolo, pr.dashboard into rr, dd from public.pee_profili pr where pr.user_id = auth.uid();
    if not (coalesce(rr, '') = 'cu' or (coalesce(rr, '') in ('cg', 'cds') and coalesce(dd->'unita'->>'branca', '') in ('L', 'E', 'R'))) then
      raise exception 'La Carta di Unità la consegna il Capo Unità, dalla programmazione dell’Unità.';
    end if;
    if coalesce(new.data->>'fonte', '') <> 'pee' then
      raise exception 'La Carta di Unità si consegna dalla programmazione dell’Unità: apri la voce «Carta di Unità» e consegnala da lì.';
    end if;
  end if;
  -- etichetta (ruolo) e Branca di chi scrive, dal profilo: fotografia al momento in cui scrive, finché l'Ascolto è aperto
  ee := ''; bb := '';
  if auth.uid() is not null and (tg_op = 'INSERT' or auth.uid() = old.autore_id) then
    select public.pee_etichetta_profilo(pr.ruolo, pr.dashboard->'cos'->'incarichi'), case when pr.branca in ('L', 'E', 'R') then pr.branca else '' end
      into ee, bb from public.pee_profili pr where pr.user_id = auth.uid();
    ee := coalesce(ee, ''); bb := coalesce(bb, '');
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    if auth.uid() is not null then
      new.autore_id := auth.uid();
      new.autore_nome := public.pee_mio_nome();
      new.autore_etichetta := ee; new.autore_branca := bb;
    end if;
  else
    new.created_at := old.created_at;
    new.giro_id := old.giro_id; new.autore_id := old.autore_id; new.tipo := old.tipo;
    nn := '';
    if auth.uid() is null then nn := new.autore_nome;               -- lanciato dall'editor SQL (non da una persona): si lascia com'è
    elsif auth.uid() = old.autore_id then nn := public.pee_mio_nome(); end if;
    new.autore_nome := case when nn <> '' then nn else old.autore_nome end;
    if auth.uid() is null then null;                                 -- lanciato dall'editor SQL (non da una persona): si lascia ciò che è scritto
    elsif auth.uid() = old.autore_id and ee <> '' then new.autore_etichetta := ee; new.autore_branca := bb;
    else new.autore_etichetta := old.autore_etichetta; new.autore_branca := old.autore_branca; end if;
  end if;
  if new.consegnato then
    if tg_op = 'UPDATE' and old.consegnato then new.consegnato_il := old.consegnato_il;
    else new.consegnato_il := now(); end if;
  else
    new.consegnato_il := null;
  end if;
  return new;
end $$;

-- ══ 2. Chi può leggere una Carta di Unità ══
-- il Vice Capo Unità della stessa Unità: stessa Sezione, stesso Gruppo, stessa Branca di chi l'ha scritta
create or replace function public.pee_vcu_stessa_unita(a uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.pee_profili me join public.pee_profili au on au.user_id = a
     where me.user_id = auth.uid() and me.ruolo = 'vcu' and me.branca in ('L', 'E', 'R')
       and au.ruolo in ('cu', 'cg', 'cds')
       and me.branca = (case when au.ruolo = 'cu' then au.branca else au.dashboard->'unita'->>'branca' end)
       and public.pee_norm(me.gruppo) <> '' and public.pee_norm(me.gruppo) = public.pee_norm(au.gruppo)
       and public.pee_norm(me.sezione) = public.pee_norm(au.sezione))
$$;
revoke all on function public.pee_vcu_stessa_unita(uuid) from public, anon;
grant execute on function public.pee_vcu_stessa_unita(uuid) to authenticated;

drop policy if exists "contributi: leggo i miei e, dopo la consegna, quelli consegnati" on public.pee_piani_contributi;
create policy "contributi: leggo i miei e, dopo la consegna, quelli consegnati" on public.pee_piani_contributi
  for select to authenticated
  using (autore_id = auth.uid()
         or (consegnato and public.pee_piano_ruolo(piano_id) is not null and public.pee_giro_vedo_altri(giro_id)
             and (tipo = 'carte' or public.pee_piano_coordina(piano_id) or public.pee_vcu_stessa_unita(autore_id))));

-- ══ 3. I segnali delle Unità, per tutte le persone del piano (senza il testo della Carta) ══
create or replace function public.pee_giro_unita_semaforo(g uuid)
returns table(unita text, branca text, s jsonb, consegnato_il timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  if public.pee_piano_ruolo(public.pee_giro_piano(g)) is null then raise exception 'Non hai accesso a questo piano.'; end if;
  if not public.pee_giro_vedo_altri(g) then raise exception 'Consegna prima le tue carte: poi potrai vedere i segnali delle Unità.'; end if;
  return query
    select coalesce(nullif(c.data->>'unita', ''), c.autore_nome)::text, c.autore_branca::text,
           case when jsonb_typeof(c.data->'s') = 'object' then c.data->'s' else '{}'::jsonb end, c.consegnato_il
      from public.pee_piani_contributi c
     where c.giro_id = g and c.tipo = 'unita' and c.consegnato
     order by 1;
end $$;
revoke all on function public.pee_giro_unita_semaforo(uuid) from public, anon;
grant execute on function public.pee_giro_unita_semaforo(uuid) to authenticated;


-- ════════ supabase_aggiornamento_27novembre_sis_legge_carta.sql ════════
-- 27 novembre 2026 · Il Senior in Servizio legge la Carta di Unità della sua Unità (sola lettura)
-- Richiede lo script del 27 novembre «carta di Unità». Rieseguibile, non cancella né modifica dati.
-- La stessa regola del Vice Capo Unità: stessa Branca, stesso Gruppo, stessa Sezione.
-- La Carta la consegna e la modifica solo il Capo Unità: questo script non cambia chi scrive.

create or replace function public.pee_vcu_stessa_unita(a uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.pee_profili me join public.pee_profili au on au.user_id = a
     where me.user_id = auth.uid() and me.ruolo in ('vcu', 'senior') and me.branca in ('L', 'E', 'R')
       and au.ruolo in ('cu', 'cg', 'cds')
       and me.branca = (case when au.ruolo = 'cu' then au.branca else au.dashboard->'unita'->>'branca' end)
       and public.pee_norm(me.gruppo) <> '' and public.pee_norm(me.gruppo) = public.pee_norm(au.gruppo)
       and public.pee_norm(me.sezione) = public.pee_norm(au.sezione))
$$;
revoke all on function public.pee_vcu_stessa_unita(uuid) from public, anon;
grant execute on function public.pee_vcu_stessa_unita(uuid) to authenticated;


-- ════════ supabase_aggiornamento_28novembre_clan_e_gruppi.sql ════════
-- 28 novembre 2026 — Progetto di Clan e Piani di Gruppo si parlano, in sola lettura e senza nomi.
-- Due funzioni, entrambe rieseguibili, che non cambiano né cancellano nessun dato. Richiedono lo script del 25 novembre (pee_norm).
--
-- 1) pee_richieste_al_clan(): il Coordinatore Senior vede le AZIONI dei Piani di Gruppo della propria Sezione che hanno segnato «Chi: Clan»
--    (es. persone per i campi). Per ogni azione: testo, obiettivo a cui appartiene, anno di inizio, mese, stato, «con i genitori».
--    NON escono: referente, indicatore, analisi, Ascolto, altri obiettivi, note.
-- 2) pee_pdc_della_mia_sezione(): chi guida la Sezione (Commissario, Vice Commissario, Comitato con incarico Commissario) legge dei Progetti di Clan
--    della propria Sezione (anche in bozza) gli obiettivi (testo, aree, indirizzi) e la parte «Disponibilità e prospettive». NON escono analisi, azioni,
--    verifiche né le valutazioni sul Clan.
-- La Sezione e il Gruppo sono quelli del profilo di chi possiede il piano.

create or replace function public.pee_richieste_al_clan()
returns table(id uuid, titolo text, gruppo text, anno_inizio int, durata int, stato text, richieste jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or me.ruolo <> 'coords' then
    raise exception 'Le richieste dei Gruppi le legge il Coordinatore Senior.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, pr.gruppo, p.anno_inizio, p.durata, p.stato, r.richieste
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
      cross join lateral (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'id', left(coalesce(a.o->>'id', ''), 60),
                 'testo', left(coalesce(a.o->>'testo', ''), 600),
                 'obiettivo', left(coalesce((select ob->>'testo' from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) ob
                                              where jsonb_typeof(ob) = 'object' and ob->>'id' = a.o->>'ob' limit 1), ''), 600),
                 'inizio', case when (a.o->>'inizio') ~ '^[0-9]{1,2}$' then (a.o->>'inizio')::int else 1 end,
                 'mese', left(coalesce(a.o->>'mese', ''), 7),
                 'stato', left(coalesce(a.o->>'stato', 'da_iniziare'), 20),
                 'genitori', coalesce(a.o->>'genitori', 'false') = 'true'
               ) order by a.n), '[]'::jsonb) as richieste
          from jsonb_array_elements(case when jsonb_typeof(p.data->'azioni') = 'array' then p.data->'azioni' else '[]'::jsonb end) with ordinality as a(o, n)
         where jsonb_typeof(a.o) = 'object' and btrim(coalesce(a.o->>'testo', '')) <> ''
           and jsonb_typeof(a.o->'chi') = 'array' and (a.o->'chi') ? 'clan'
      ) r
     where p.tipo = 'gruppo' and public.pee_norm(pr.sezione) = v_sez and jsonb_array_length(r.richieste) > 0
     order by pr.gruppo, p.anno_inizio desc, p.updated_at desc;
end $$;

create or replace function public.pee_pdc_della_mia_sezione()
returns table(id uuid, titolo text, anno_inizio int, durata int, stato text, obiettivi jsonb, disponibilita jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or not (me.ruolo in ('cds', 'vcds')
       or (me.ruolo = 'cos' and exists (select 1 from jsonb_array_elements_text(coalesce(me.dashboard->'cos'->'incarichi', '[]'::jsonb)) x where public.pee_norm(x) = 'commissario'))) then
    raise exception 'Il Progetto di Clan lo legge chi guida la Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, p.anno_inizio, p.durata, p.stato,
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'testo', left(coalesce(t.o->>'testo', ''), 600),
                     'aree', case when jsonb_typeof(t.o->'aree') = 'array' then t.o->'aree' else '[]'::jsonb end,
                     'indirizzi', case when jsonb_typeof(t.o->'indirizzi') = 'array' then t.o->'indirizzi' else '[]'::jsonb end
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object' and btrim(coalesce(t.o->>'testo', '')) <> ''),
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'cosa', left(coalesce(t.o->>'cosa', ''), 300),
                     'quanti', left(coalesce(t.o->>'quanti', ''), 80),
                     'quando', left(coalesce(t.o->>'quando', ''), 120),
                     'note', left(coalesce(t.o->>'note', ''), 600)
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'disp') = 'array' then p.data->'disp' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object' and btrim(coalesce(t.o->>'cosa', '')) <> '')
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.tipo = 'clan' and public.pee_norm(pr.sezione) = v_sez
     order by p.anno_inizio desc, p.updated_at desc;
end $$;

revoke all on function public.pee_richieste_al_clan() from public, anon;
revoke all on function public.pee_pdc_della_mia_sezione() from public, anon;
grant execute on function public.pee_richieste_al_clan() to authenticated;
grant execute on function public.pee_pdc_della_mia_sezione() to authenticated;


-- ════════ supabase_aggiornamento_28novembre_calendario_sezione.sql ════════
-- 28 novembre 2026 (sera) — Calendario della Sezione: la somma, in sola lettura, degli appuntamenti pubblicati dai Piani di Gruppo, dal Progetto di Sezione, dal Progetto di Clan e dalle Unità.
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Rieseguibile. NON crea tabelle, NON copia e NON modifica nessun dato: la funzione legge al momento dell'apertura.
-- Cosa esce (e nient'altro): tipo di evento, titolo, date, Gruppo, Branca, nome dell'Unità. Mai note, mai nomi, mai il resto del progetto.
-- Cosa NON esce: le riunioni, gli eventi segnati «Riservato», gli eventi dello staff (momenti formativi), gli eventi senza data o con data non valida.
-- Chi la legge: Capi Unità, Vice, Senior in Servizio, Capi Gruppo, Vice, Commissario, Vice, Presidente, Tesoriere, Coordinatore Senior e chi ha la spunta del Comitato di Sezione, della propria Sezione. Il Senior vede solo gli eventi del Clan.

-- data ISO «aaaa-mm-gg» valida, altrimenti null (una data scritta male non deve far fallire la funzione)
create or replace function public.pee_data_iso(t text) returns date
language plpgsql immutable set search_path = public as $$
begin
  if t is null or t !~ '^\d{4}-\d{2}-\d{2}' then return null; end if;
  return left(t, 10)::date;
exception when others then return null;
end $$;

drop function if exists public.pee_cal_sezione(int);
create function public.pee_cal_sezione(p_anno int default null)
returns table(origine text, tipo text, titolo text, data_da date, data_a date, gruppo text, branca text, unita text)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text; v_a int; v_da date; v_a2 date; v_clan boolean;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or not (coalesce(me.ruolo, '') in ('cu', 'vcu', 'senior', 'cg', 'vcg', 'cds', 'vcds', 'pres', 'tes', 'coords', 'snr', 'cos')
                       or coalesce((me.dashboard->'cos'->>'membro') = 'true', false)) then
    raise exception 'Il calendario della Sezione lo leggono le figure di Unità, di Gruppo e di Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  v_clan := coalesce(me.ruolo, '') = 'snr';   -- il Senior vede solo gli eventi del Clan
  v_a := coalesce(p_anno, case when extract(month from current_date) >= 9 then extract(year from current_date)::int else extract(year from current_date)::int - 1 end);
  v_da := make_date(v_a, 9, 1); v_a2 := make_date(v_a + 1, 8, 31);

  return query
  with ev as (
    -- appuntamenti dei piani (Gruppo, Sezione, Clan): non riunioni, non riservati
    select p.tipo::text as origine,
           (case when t.o->>'tipo' in ('uscita', 'bivacco', 'campo', 'consiglio', 'assemblea') then t.o->>'tipo' else 'altro' end)::text as tipo,
           coalesce(nullif(btrim(left(coalesce(t.o->>'titolo', ''), 100)), ''), 'Senza titolo')::text as titolo,
           public.pee_data_iso(t.o->>'d1') as d1, public.pee_data_iso(t.o->>'d2') as d2,
           coalesce(pr.gruppo, '')::text as gruppo, ''::text as branca, ''::text as unita
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
      cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'cal') = 'array' then p.data->'cal' else '[]'::jsonb end) as t(o)
     where p.tipo in ('gruppo', 'sezione', 'clan') and public.pee_norm(pr.sezione) = v_sez
       and jsonb_typeof(t.o) = 'object' and coalesce(t.o->>'tipo', '') <> 'riunione' and coalesce(t.o->>'ris', 'false') <> 'true'
    union all
    -- Consigli di Gruppo con una data (tappe del Piano di Gruppo)
    select 'gruppo', 'consiglio', 'Consiglio di Gruppo', public.pee_data_iso(t.o->>'data'), null, coalesce(pr.gruppo, ''), '', ''
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
      cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'tappe') = 'array' then p.data->'tappe' else '[]'::jsonb end) as t(o)
     where p.tipo = 'gruppo' and public.pee_norm(pr.sezione) = v_sez and jsonb_typeof(t.o) = 'object' and t.o->>'tipo' = 'cdg'
    union all
    -- uscite, bivacchi e campi delle Unità (non quelli dello staff, non le riunioni, non i «Riservati»)
    select 'unita', (case when u.v->>'modello' = 'giorno' then 'uscita' when u.v->>'modello' = 'bivacco' then 'bivacco' else 'campo' end)::text,
           coalesce(nullif(btrim(left(coalesce(u.v->>'testo', ''), 100)), ''), 'Uscita senza titolo')::text,
           public.pee_data_iso(u.v->'ax'->>'data'),
           case when u.v->'ax'->>'durata' = 'piu' then public.pee_data_iso(u.v->'ax'->>'dataFine') else null end,
           coalesce(pr.gruppo, '')::text,
           (case when pr.branca in ('L', 'E', 'R') then pr.branca else '' end)::text,
           left(btrim(coalesce(a.data->>'UNIT_NAME', '')), 60)::text
      from public.pee_archivi a
      join public.pee_profili pr on pr.user_id = a.user_id
      cross join lateral jsonb_each(case when jsonb_typeof(a.data->'scheda'->'uscite') = 'object' then a.data->'scheda'->'uscite' else '{}'::jsonb end) as u(k, v)
     where public.pee_norm(pr.sezione) = v_sez and not v_clan
       and coalesce(a.meta->>'mode', '') not in ('staff', 'anno') and (a.meta->'cest') is null
       and jsonb_typeof(u.v) = 'object' and coalesce(u.v->>'del', 'false') <> 'true' and coalesce(u.v->>'dest', '') <> 'staff'
       and coalesce(u.v->>'modello', '') in ('giorno', 'bivacco', 'campo') and coalesce(u.v->>'risSez', 'false') <> 'true'
  )
  select distinct e.origine, e.tipo, e.titolo, e.d1, (case when e.d2 is not null and e.d2 > e.d1 then e.d2 else null end), e.gruppo, e.branca, e.unita
    from ev e
   where e.d1 is not null and e.d1 <= v_a2 and coalesce(e.d2, e.d1) >= v_da
     and (not v_clan or e.origine = 'clan')
   order by 4, 2, 3;
end $$;

revoke all on function public.pee_cal_sezione(int) from public, anon;
grant execute on function public.pee_cal_sezione(int) to authenticated;
revoke all on function public.pee_data_iso(text) from public, anon;
grant execute on function public.pee_data_iso(text) to authenticated;


-- ════════ supabase_aggiornamento_28novembre_cos_da_tabella.sql ════════
-- 28 novembre 2026 (sera) — Verbali del Comitato di Sezione: li legge chi è nella tabella «Comitato di Sezione (COS)» del Progetto di Sezione.
-- Da eseguire DOPO supabase_aggiornamento_28novembre_verbali.sql e _verbali_2.sql. Rieseguibile, non tocca nessun dato: sostituisce due funzioni.
--
-- Cosa cambia
-- 1) LEGGERE i verbali del COS (quelli non «visibili a tutta la Sezione»): Commissario, Presidente, Tesoriere e «membro COS» per ruolo (come prima)
--    + chiunque abbia l'email nella tabella COS di un Progetto di Sezione della propria Sezione.
--    Il Progetto di Sezione conta solo se il TITOLARE è il Commissario o il Presidente di quella Sezione (il Presidente, co-titolare del piano del Commissario, lo
--    può compilare comunque): nessuno può darsi accesso scrivendosi in un piano proprio, nemmeno invitando il Presidente come co-titolare.
--    Transizione: la vecchia spunta «Comitato di Sezione» del profilo vale ancora SOLO finché la Sezione non ha una tabella COS compilata.
-- 2) SCRIVERE i verbali del COS: solo Commissario e Presidente. Tesoriere e membri della tabella leggono soltanto.
--    (I verbali già scritti restano di chi li ha scritti: li vede e li modifica come prima.)

-- vero se chi chiama è nella tabella COS di un Progetto di Sezione «autorevole» della Sezione p_sez (già normalizzata con pee_norm)
create or replace function public.pee_cos_da_tabella(p_sez text) returns boolean
language plpgsql stable security definer set search_path = public, auth as $$
declare v_me text;
begin
  if auth.uid() is null or coalesce(p_sez, '') = '' then return false; end if;
  select lower(btrim(u.email)) into v_me from auth.users u where u.id = auth.uid();
  if coalesce(v_me, '') = '' then return false; end if;
  return exists (
    select 1
      from public.pee_piani p
     where p.tipo = 'sezione'
       and jsonb_typeof(p.data #> '{persone,cos}') = 'array'
       and exists (select 1 from jsonb_array_elements(p.data #> '{persone,cos}') e
                    where jsonb_typeof(e) = 'object' and lower(btrim(coalesce(e->>'mail', ''))) = v_me)
       and exists (select 1 from public.pee_profili o where o.user_id = p.owner_id and o.ruolo in ('cds', 'pres') and public.pee_norm(o.sezione) = p_sez));
end $$;

-- vero se la Sezione ha una tabella COS compilata (almeno una persona con email) in un Progetto di Sezione autorevole: serve alla transizione
create or replace function public.pee_cos_tabella_esiste(p_sez text) returns boolean
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if coalesce(p_sez, '') = '' then return false; end if;
  return exists (
    select 1
      from public.pee_piani p
     where p.tipo = 'sezione'
       and jsonb_typeof(p.data #> '{persone,cos}') = 'array'
       and exists (select 1 from jsonb_array_elements(p.data #> '{persone,cos}') e
                    where jsonb_typeof(e) = 'object' and btrim(coalesce(e->>'mail', '')) <> '')
       and exists (select 1 from public.pee_profili o where o.user_id = p.owner_id and o.ruolo in ('cds', 'pres') and public.pee_norm(o.sezione) = p_sez));
end $$;

-- chi può scrivere quale tipo di verbale (il COS lo scrivono solo Commissario e Presidente)
create or replace function public.pee_verbale_puo(p_ruolo text, p_dash jsonb, p_gruppo text, p_tipo text) returns boolean
language sql immutable set search_path = public as $$
  select case
    when coalesce(p_tipo, '') = 'staff' then
      coalesce(p_ruolo, '') in ('cds', 'vcds', 'coords')
      or (coalesce(p_ruolo, '') in ('cu', 'vcu', 'senior', 'cg', 'vcg') and public.pee_norm(p_gruppo) <> '')
    when p_tipo = 'cdg' then coalesce(p_ruolo, '') in ('cg', 'vcg') and public.pee_norm(p_gruppo) <> ''
    when p_tipo in ('rica', 'cosez') then coalesce(p_ruolo, '') in ('cds', 'vcds')
    when p_tipo = 'cos' then coalesce(p_ruolo, '') in ('cds', 'pres')
    else false end
$$;

-- l'elenco dei verbali che chi chiama può leggere
drop function if exists public.pee_verbali_lista(int);
create function public.pee_verbali_lista(p_anno int default null)
returns table(id uuid, tipo text, titolo text, data date, modalita text, luogo text, partecipanti text, odg text, sintesi text, decisioni text, azioni jsonb,
              prossima date, stato text, approvato_il date, sez boolean, autore_nome text, autore_ruolo text, gruppo text, mio boolean, updated_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text; v_gr text; m text; v_cos boolean; v_da date; v_a date;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.gruppo, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'I verbali li leggono gli iscritti di una Sezione.'; end if;
  m := coalesce(me.ruolo, '');
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  v_cos := m in ('cds', 'pres', 'tes', 'cos')
        or public.pee_cos_da_tabella(v_sez)
        or (coalesce((me.dashboard->'cos'->>'membro') = 'true', false) and not public.pee_cos_tabella_esiste(v_sez));
  if p_anno is not null then v_da := make_date(p_anno, 9, 1); v_a := make_date(p_anno + 1, 8, 31); end if;

  return query
  select v.id, v.tipo, v.titolo, v.data, v.modalita, v.luogo, v.partecipanti, v.odg, v.sintesi, v.decisioni, v.azioni,
         v.prossima, v.stato, v.approvato_il, v.sez, v.autore_nome, v.autore_ruolo, v.gruppo, (v.owner_id = auth.uid()), v.updated_at
    from public.pee_verbali v
   where (p_anno is null or (v.data >= v_da and v.data <= v_a))
     and (v.owner_id = auth.uid()
          or (v.stato <> 'bozza' and public.pee_norm(v.sezione) = v_sez and (
                case v.tipo
                  when 'staff' then
                       (v.autore_ruolo in ('cu', 'vcu', 'senior') and ((m in ('cg', 'vcg') and v_gr <> '' and v_gr = public.pee_norm(v.gruppo)) or m in ('cds', 'vcds')))
                    or (v.autore_ruolo in ('cg', 'vcg', 'coords') and m in ('cds', 'vcds'))
                    or (v.autore_ruolo in ('cds', 'vcds') and m = 'pres')
                  when 'cdg' then (m in ('cu', 'vcu', 'senior', 'cg', 'vcg') and v_gr <> '' and v_gr = public.pee_norm(v.gruppo)) or m in ('cds', 'vcds')
                  when 'rica' then m in ('cu', 'vcu', 'senior', 'cg', 'vcg', 'coords', 'cds', 'vcds')
                  when 'cosez' then m in ('cg', 'vcg', 'coords', 'cds', 'vcds')
                  when 'cos' then v_cos or v.sez
                  else false end)))
   order by v.data desc, v.created_at desc
   limit 1000;
end $$;

revoke all on function public.pee_cos_da_tabella(text) from public, anon;
revoke all on function public.pee_cos_tabella_esiste(text) from public, anon;
grant execute on function public.pee_cos_da_tabella(text) to authenticated;
grant execute on function public.pee_cos_tabella_esiste(text) to authenticated;
revoke all on function public.pee_verbali_lista(int) from public, anon;
grant execute on function public.pee_verbali_lista(int) to authenticated;
revoke all on function public.pee_verbale_puo(text, jsonb, text, text) from public, anon;
grant execute on function public.pee_verbale_puo(text, jsonb, text, text) to authenticated;


-- ════════ supabase_aggiornamento_28novembre_pdg_alla_sezione.sql ════════
-- 28 novembre 2026 — Il Progetto di Sezione legge gli obiettivi dei Piani di Gruppo della propria Sezione («Porta dai Gruppi»).
-- Una sola funzione, in sola lettura, per chi guida la Sezione (Commissario, Vice Commissario, Comitato con incarico Commissario).
-- Restituisce, dei Piani di Gruppo (anche in bozza) della Sezione scritta nel tuo profilo: titolo, Gruppo, periodo, stato e degli obiettivi
-- solo testo, aree e indirizzi del Piano nazionale. Non dà accesso al piano: né azioni, né analisi, né Ascolto, né nomi, né note.
-- La Sezione e il Gruppo sono quelli del profilo di chi possiede il piano. Non cambia né cancella nessun dato. Si può rieseguire.
-- Richiede lo script del 25 novembre (pee_norm).

create or replace function public.pee_pdg_della_mia_sezione()
returns table(id uuid, titolo text, gruppo text, anno_inizio int, durata int, stato text, obiettivi jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or not (me.ruolo in ('cds', 'vcds')
       or (me.ruolo = 'cos' and exists (select 1 from jsonb_array_elements_text(coalesce(me.dashboard->'cos'->'incarichi', '[]'::jsonb)) x where public.pee_norm(x) = 'commissario'))) then
    raise exception 'I Piani di Gruppo li legge chi guida la Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, pr.gruppo, p.anno_inizio, p.durata, p.stato,
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'testo', left(coalesce(t.o->>'testo', ''), 600),
                     'aree', case when jsonb_typeof(t.o->'aree') = 'array' then t.o->'aree' else '[]'::jsonb end,
                     'indirizzi', case when jsonb_typeof(t.o->'indirizzi') = 'array' then t.o->'indirizzi' else '[]'::jsonb end
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object' and btrim(coalesce(t.o->>'testo', '')) <> '')
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.tipo = 'gruppo' and public.pee_norm(pr.sezione) = v_sez
     order by pr.gruppo, p.anno_inizio desc, p.updated_at desc;
end $$;

revoke all on function public.pee_pdg_della_mia_sezione() from public, anon;
grant execute on function public.pee_pdg_della_mia_sezione() to authenticated;


-- ════════ supabase_aggiornamento_28novembre_pds_alla_sezione.sql ════════
-- 28 novembre 2026 — Il Piano di Gruppo (e il Progetto di Clan) leggono il Progetto di Sezione della propria Sezione.
-- Una sola funzione, in sola lettura: restituisce, dei Progetti di Sezione DELIBERATI o APPROVATI della Sezione scritta nel tuo profilo,
-- solo titolo, periodo e obiettivi (testo, aree, indirizzi del Piano nazionale). Non dà accesso al piano: né azioni, né analisi, né nomi, né note.
-- La Sezione di un Progetto è quella del profilo di chi lo possiede (non quella scritta dentro il piano). Una bozza non si vede.
-- Non cambia né cancella nessun dato. Si può rieseguire. Richiede lo script del 25 novembre (pee_norm).

create or replace function public.pee_pds_della_mia_sezione()
returns table(id uuid, titolo text, anno_inizio int, durata int, stato text, sezione text, obiettivi jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or me.ruolo not in ('cg', 'vcg', 'cu', 'vcu', 'senior', 'cds', 'vcds', 'cos', 'coords') then
    raise exception 'Il Progetto di Sezione lo leggono le figure di Gruppo e di Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, p.anno_inizio, p.durata, p.stato, pr.sezione,
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'testo', left(coalesce(t.o->>'testo', ''), 600),
                     'aree', case when jsonb_typeof(t.o->'aree') = 'array' then t.o->'aree' else '[]'::jsonb end,
                     'indirizzi', case when jsonb_typeof(t.o->'indirizzi') = 'array' then t.o->'indirizzi' else '[]'::jsonb end
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object')
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.tipo = 'sezione' and p.stato in ('deliberato', 'approvato') and public.pee_norm(pr.sezione) = v_sez
     order by p.anno_inizio desc, p.updated_at desc;
end $$;

revoke all on function public.pee_pds_della_mia_sezione() from public, anon;
grant execute on function public.pee_pds_della_mia_sezione() to authenticated;


-- ════════ supabase_aggiornamento_28novembre_presidente_e_senior.sql ════════
-- 28 novembre 2026 (sera) — Presidente, Tesoriere e Senior sono ruoli a sé; «Comitato di Sezione» diventa una spunta del profilo; i Senior leggono il Progetto di Clan.
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Rieseguibile. Non cancella né modifica nessun dato.
-- Richiede gli script del 23, 25, 26, 27 e 28 novembre (pee_norm, pee_piani, carta di Unità, pds_alla_sezione, clan_e_gruppi).
--
--  1) Ruoli ammessi in pee_profili: si aggiungono 'pres' (Presidente), 'tes' (Tesoriere), 'snr' (Senior, i giovani del Clan: NON il Senior in Servizio, che resta 'senior').
--     'cos' resta ammesso solo per i profili già salvati: l'app chiede di scegliere il ruolo vero al prossimo accesso.
--  2) pee_etichetta_profilo: le tre etichette nuove.
--  3) Carta di Unità: la consegnano anche Vice Capo Gruppo, Vice Commissario, Presidente, Tesoriere e Coordinatore Senior che hanno indicato l'Unità nel profilo;
--     la leggono i Vice Capi Unità e i Senior in Servizio della stessa Unità (pee_vcu_stessa_unita).
--  4) pee_persone_elenco (cambia: aggiunge la colonna «comitato»), 5) pee_pds_della_mia_sezione (la leggono anche Presidente, Tesoriere e chi ha la spunta del Comitato),
--  6) pee_pdg_della_mia_sezione e 7) pee_pdc_della_mia_sezione (Commissario, Vice Commissario e Presidente),
--  8) pee_richieste_al_clan: un profilo senza ruolo non la legge (prima, per un NULL nel controllo, la leggeva).
--  9) pee_pdc_per_senior (NUOVA): i Senior della Sezione leggono, in sola lettura, i Progetti di Clan DELIBERATI o APPROVATI (mai le bozze).

alter table public.pee_profili drop constraint if exists pee_profili_ruolo_check;
alter table public.pee_profili add constraint pee_profili_ruolo_check
  check (ruolo is null or ruolo in ('cu','vcu','cg','cds','senior','volontario','cos','coords','vcg','vcds','pres','tes','snr'));

create or replace function public.pee_etichetta_profilo(r text, inc jsonb) returns text
language plpgsql stable set search_path = public as $$
begin
  return case r
    when 'cu' then 'Capo Unità' when 'vcu' then 'Vice Capo Unità' when 'senior' then 'Senior in Servizio'
    when 'cg' then 'Capo Gruppo' when 'vcg' then 'Vice Capo Gruppo'
    when 'cds' then 'Commissario di Sezione' when 'vcds' then 'Vice Commissario di Sezione'
    when 'pres' then 'Presidente' when 'tes' then 'Tesoriere' when 'snr' then 'Senior'
    when 'coords' then 'Coordinatore Senior'
    when 'cos' then 'Comitato di Sezione'
    when 'volontario' then 'Adulto in formazione'
    else '' end;
end $$;

create or replace function public.pee_piani_contributi_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare gp uuid; nn text; rr text; bb text; ee text; dd jsonb;
begin
  select piano_id into gp from public.pee_piani_giri where id = new.giro_id;
  if gp is null then raise exception 'Ascolto non trovato'; end if;
  new.piano_id := gp;
  new.updated_at := now();
  -- Carta di Unità: la consegna il Capo Unità (o chi ha indicato nel profilo la sua Unità: Capo Gruppo, Commissario, Vice, Presidente, Tesoriere, Coordinatore Senior), dalla programmazione dell'Unità
  if new.tipo = 'unita' and auth.uid() is not null then
    select pr.ruolo, pr.dashboard into rr, dd from public.pee_profili pr where pr.user_id = auth.uid();
    if not (coalesce(rr, '') = 'cu' or (coalesce(rr, '') in ('cg', 'cds', 'vcg', 'vcds', 'pres', 'tes', 'coords') and coalesce(dd->'unita'->>'branca', '') in ('L', 'E', 'R'))) then
      raise exception 'La Carta di Unità la consegna il Capo Unità, dalla programmazione dell’Unità.';
    end if;
    if coalesce(new.data->>'fonte', '') <> 'pee' then
      raise exception 'La Carta di Unità si consegna dalla programmazione dell’Unità: apri la voce «Carta di Unità» e consegnala da lì.';
    end if;
  end if;
  -- etichetta (ruolo) e Branca di chi scrive, dal profilo: fotografia al momento in cui scrive, finché l'Ascolto è aperto
  ee := ''; bb := '';
  if auth.uid() is not null and (tg_op = 'INSERT' or auth.uid() = old.autore_id) then
    select public.pee_etichetta_profilo(pr.ruolo, pr.dashboard->'cos'->'incarichi'), case when pr.branca in ('L', 'E', 'R') then pr.branca else '' end
      into ee, bb from public.pee_profili pr where pr.user_id = auth.uid();
    ee := coalesce(ee, ''); bb := coalesce(bb, '');
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    if auth.uid() is not null then
      new.autore_id := auth.uid();
      new.autore_nome := public.pee_mio_nome();
      new.autore_etichetta := ee; new.autore_branca := bb;
    end if;
  else
    new.created_at := old.created_at;
    new.giro_id := old.giro_id; new.autore_id := old.autore_id; new.tipo := old.tipo;
    nn := '';
    if auth.uid() is null then nn := new.autore_nome;               -- lanciato dall'editor SQL (non da una persona): si lascia com'è
    elsif auth.uid() = old.autore_id then nn := public.pee_mio_nome(); end if;
    new.autore_nome := case when nn <> '' then nn else old.autore_nome end;
    if auth.uid() is null then null;                                 -- lanciato dall'editor SQL (non da una persona): si lascia ciò che è scritto
    elsif auth.uid() = old.autore_id and ee <> '' then new.autore_etichetta := ee; new.autore_branca := bb;
    else new.autore_etichetta := old.autore_etichetta; new.autore_branca := old.autore_branca; end if;
  end if;
  if new.consegnato then
    if tg_op = 'UPDATE' and old.consegnato then new.consegnato_il := old.consegnato_il;
    else new.consegnato_il := now(); end if;
  else
    new.consegnato_il := null;
  end if;
  return new;
end $$;

create or replace function public.pee_vcu_stessa_unita(a uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.pee_profili me join public.pee_profili au on au.user_id = a
     where me.user_id = auth.uid() and me.ruolo in ('vcu', 'senior') and me.branca in ('L', 'E', 'R')
       and au.ruolo in ('cu', 'cg', 'cds', 'vcg', 'vcds', 'pres', 'tes', 'coords')
       and me.branca = (case when au.ruolo = 'cu' then au.branca else au.dashboard->'unita'->>'branca' end)
       and public.pee_norm(me.gruppo) <> '' and public.pee_norm(me.gruppo) = public.pee_norm(au.gruppo)
       and public.pee_norm(me.sezione) = public.pee_norm(au.sezione))
$$;
grant execute on function public.pee_vcu_stessa_unita(uuid) to authenticated;

drop function if exists public.pee_persone_elenco(text);
create function public.pee_persone_elenco(p_tipo text)
returns table(persona_id uuid, nome text, ruolo text, branca text, gruppo text, sezione text, incarichi jsonb, comitato boolean, email text)
language plpgsql stable security definer set search_path = public, auth as $$
declare
  me public.pee_profili%rowtype;
  v_sez text; v_gr text; v_comm boolean;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  if p_tipo is null or p_tipo not in ('gruppo', 'sezione', 'clan') then raise exception 'Elenco non valido.'; end if;
  select * into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'Completa prima il tuo profilo.'; end if;
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  v_comm := coalesce(me.ruolo, '') in ('cds', 'pres');
  if p_tipo = 'gruppo' then
    if coalesce(me.ruolo, '') not in ('cg', 'vcg') then raise exception 'Solo chi guida il Gruppo vede questo elenco.'; end if;
    if v_gr = '' then raise exception 'Nel tuo profilo manca il Gruppo.'; end if;
  elsif p_tipo = 'sezione' then
    if not (v_comm or coalesce(me.ruolo, '') = 'vcds') then raise exception 'Solo chi guida la Sezione vede questo elenco.'; end if;
  else
    if coalesce(me.ruolo, '') <> 'coords' then raise exception 'Solo il Coordinatore Senior vede questo elenco.'; end if;
  end if;

  return query
    select pr.user_id, pr.nome, pr.ruolo, pr.branca, pr.gruppo, pr.sezione,
           coalesce(pr.dashboard->'cos'->'incarichi', '[]'::jsonb),
           (pr.ruolo in ('cds', 'pres', 'tes', 'cos') or coalesce((pr.dashboard->'cos'->>'membro') = 'true', false)),
           lower(u.email)
      from public.pee_profili pr
      join auth.users u on u.id = pr.user_id and u.email_confirmed_at is not null
     where pr.user_id <> auth.uid()
       and public.pee_norm(pr.sezione) = v_sez
       and ( (p_tipo = 'gruppo'  and ((public.pee_norm(pr.gruppo) = v_gr and pr.ruolo in ('cu', 'vcu', 'cg', 'vcg', 'senior')) or pr.ruolo in ('cds', 'vcds', 'pres', 'coords')))
          or (p_tipo = 'sezione' and (pr.ruolo in ('cg', 'vcg', 'cds', 'vcds', 'pres', 'tes', 'coords') or (pr.dashboard->'cos'->>'membro') = 'true'))
          or (p_tipo = 'clan'    and pr.ruolo in ('cg', 'vcg', 'cds', 'vcds', 'pres', 'snr')) )
     order by pr.nome;
end $$;

create or replace function public.pee_pds_della_mia_sezione()
returns table(id uuid, titolo text, anno_inizio int, durata int, stato text, sezione text, obiettivi jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or not (coalesce(me.ruolo, '') in ('cg', 'vcg', 'cu', 'vcu', 'senior', 'cds', 'vcds', 'pres', 'tes', 'cos', 'coords') or coalesce((me.dashboard->'cos'->>'membro') = 'true', false)) then
    raise exception 'Il Progetto di Sezione lo leggono le figure di Gruppo e di Sezione e chi fa parte del Comitato di Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, p.anno_inizio, p.durata, p.stato, pr.sezione,
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'testo', left(coalesce(t.o->>'testo', ''), 600),
                     'aree', case when jsonb_typeof(t.o->'aree') = 'array' then t.o->'aree' else '[]'::jsonb end,
                     'indirizzi', case when jsonb_typeof(t.o->'indirizzi') = 'array' then t.o->'indirizzi' else '[]'::jsonb end
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object')
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.tipo = 'sezione' and p.stato in ('deliberato', 'approvato') and public.pee_norm(pr.sezione) = v_sez
     order by p.anno_inizio desc, p.updated_at desc;
end $$;

create or replace function public.pee_pdg_della_mia_sezione()
returns table(id uuid, titolo text, gruppo text, anno_inizio int, durata int, stato text, obiettivi jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or coalesce(me.ruolo, '') not in ('cds', 'vcds', 'pres') then
    raise exception 'I Piani di Gruppo li legge chi guida la Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, pr.gruppo, p.anno_inizio, p.durata, p.stato,
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'testo', left(coalesce(t.o->>'testo', ''), 600),
                     'aree', case when jsonb_typeof(t.o->'aree') = 'array' then t.o->'aree' else '[]'::jsonb end,
                     'indirizzi', case when jsonb_typeof(t.o->'indirizzi') = 'array' then t.o->'indirizzi' else '[]'::jsonb end
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object' and btrim(coalesce(t.o->>'testo', '')) <> '')
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.tipo = 'gruppo' and public.pee_norm(pr.sezione) = v_sez
     order by pr.gruppo, p.anno_inizio desc, p.updated_at desc;
end $$;

create or replace function public.pee_pdc_della_mia_sezione()
returns table(id uuid, titolo text, anno_inizio int, durata int, stato text, obiettivi jsonb, disponibilita jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or coalesce(me.ruolo, '') not in ('cds', 'vcds', 'pres') then
    raise exception 'Il Progetto di Clan lo legge chi guida la Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, p.anno_inizio, p.durata, p.stato,
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'testo', left(coalesce(t.o->>'testo', ''), 600),
                     'aree', case when jsonb_typeof(t.o->'aree') = 'array' then t.o->'aree' else '[]'::jsonb end,
                     'indirizzi', case when jsonb_typeof(t.o->'indirizzi') = 'array' then t.o->'indirizzi' else '[]'::jsonb end
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object' and btrim(coalesce(t.o->>'testo', '')) <> ''),
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'id', left(coalesce(t.o->>'id', ''), 60),
                     'cosa', left(coalesce(t.o->>'cosa', ''), 300),
                     'quanti', left(coalesce(t.o->>'quanti', ''), 80),
                     'quando', left(coalesce(t.o->>'quando', ''), 120),
                     'note', left(coalesce(t.o->>'note', ''), 600)
                   ) order by t.n), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(p.data->'disp') = 'array' then p.data->'disp' else '[]'::jsonb end) with ordinality as t(o, n)
             where jsonb_typeof(t.o) = 'object' and btrim(coalesce(t.o->>'cosa', '')) <> '')
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.tipo = 'clan' and public.pee_norm(pr.sezione) = v_sez
     order by p.anno_inizio desc, p.updated_at desc;
end $$;

drop function if exists public.pee_pdc_per_senior();
create function public.pee_pdc_per_senior()
returns table(id uuid, tipo text, titolo text, anno_inizio int, durata int, stato text, data jsonb, rev int, updated_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or coalesce(me.ruolo, '') <> 'snr' then raise exception 'Il Progetto di Clan lo leggono i Senior della Sezione (il ruolo «Senior», non il Senior in Servizio).'; end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.tipo, p.titolo, p.anno_inizio, p.durata, p.stato, p.data, p.rev, p.updated_at, p.created_at
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.tipo = 'clan' and p.stato in ('deliberato', 'approvato') and public.pee_norm(pr.sezione) = v_sez
     order by p.anno_inizio desc, p.updated_at desc;
end $$;

-- pee_richieste_al_clan (script clan_e_gruppi): stessa regola, ma un profilo senza ruolo non la legge
create or replace function public.pee_richieste_al_clan()
returns table(id uuid, titolo text, gruppo text, anno_inizio int, durata int, stato text, richieste jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or coalesce(me.ruolo, '') <> 'coords' then
    raise exception 'Le richieste dei Gruppi le legge il Coordinatore Senior.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  return query
    select p.id, p.titolo, pr.gruppo, p.anno_inizio, p.durata, p.stato, r.richieste
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
      cross join lateral (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'id', left(coalesce(a.o->>'id', ''), 60),
                 'testo', left(coalesce(a.o->>'testo', ''), 600),
                 'obiettivo', left(coalesce((select ob->>'testo' from jsonb_array_elements(case when jsonb_typeof(p.data->'obiettivi') = 'array' then p.data->'obiettivi' else '[]'::jsonb end) ob
                                              where jsonb_typeof(ob) = 'object' and ob->>'id' = a.o->>'ob' limit 1), ''), 600),
                 'inizio', case when (a.o->>'inizio') ~ '^[0-9]{1,2}$' then (a.o->>'inizio')::int else 1 end,
                 'mese', left(coalesce(a.o->>'mese', ''), 7),
                 'stato', left(coalesce(a.o->>'stato', 'da_iniziare'), 20),
                 'genitori', coalesce(a.o->>'genitori', 'false') = 'true'
               ) order by a.n), '[]'::jsonb) as richieste
          from jsonb_array_elements(case when jsonb_typeof(p.data->'azioni') = 'array' then p.data->'azioni' else '[]'::jsonb end) with ordinality as a(o, n)
         where jsonb_typeof(a.o) = 'object' and btrim(coalesce(a.o->>'testo', '')) <> ''
           and jsonb_typeof(a.o->'chi') = 'array' and (a.o->'chi') ? 'clan'
      ) r
     where p.tipo = 'gruppo' and public.pee_norm(pr.sezione) = v_sez and jsonb_array_length(r.richieste) > 0
     order by pr.gruppo, p.anno_inizio desc, p.updated_at desc;
end $$;

revoke all on function public.pee_persone_elenco(text) from public, anon;
revoke all on function public.pee_richieste_al_clan() from public, anon;
grant execute on function public.pee_richieste_al_clan() to authenticated;
revoke all on function public.pee_pds_della_mia_sezione() from public, anon;
revoke all on function public.pee_pdg_della_mia_sezione() from public, anon;
revoke all on function public.pee_pdc_della_mia_sezione() from public, anon;
revoke all on function public.pee_pdc_per_senior() from public, anon;
grant execute on function public.pee_persone_elenco(text) to authenticated;
grant execute on function public.pee_pds_della_mia_sezione() to authenticated;
grant execute on function public.pee_pdg_della_mia_sezione() to authenticated;
grant execute on function public.pee_pdc_della_mia_sezione() to authenticated;
grant execute on function public.pee_pdc_per_senior() to authenticated;


-- ════════ supabase_aggiornamento_28novembre_staff_unita.sql ════════
-- 28 novembre 2026 (sera) — «Chi vede lo staff della mia Unità»: consenso permanente + lettura dello staff di Unità.
-- Rieseguibile. Non tocca nessun dato esistente: aggiunge una tabella nuova (chiusa) e quattro funzioni.
--
-- Come funziona
-- * Il Capo Unità (o chiunque abbia un progetto Unità) autorizza una persona per email («il mio Capo Gruppo»). L'autorizzazione NON è legata
--   all'anno e NON è legata al progetto: dura finché la togli.
-- * La persona autorizzata legge SOLO nome, ruolo ed email delle persone della tabella dello staff dell'Unità dell'anno scout in corso
--   (mai telefono, professione, caratteristiche, formazione, né altro del progetto).
-- * Se l'autorizzazione c'è ma l'Unità non ha ancora un progetto dell'anno, o la tabella è vuota, la funzione lo dice (serve all'allerta).
-- * Il Capo Gruppo (e il Vice) vede anche chi sono i Capi Unità del suo Gruppo e se l'hanno autorizzato (solo nome, ruolo, Branca): serve all'allerta.
-- * La tabella dei consensi non si legge né si scrive direttamente: solo con queste funzioni.

create table if not exists public.pee_staff_consensi (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email      text not null check (email = lower(btrim(email)) and char_length(email) between 5 and 254 and email like '%_@_%._%'),
  created_at timestamptz not null default now(),
  unique (owner_id, email)
);
alter table public.pee_staff_consensi enable row level security;
revoke all on public.pee_staff_consensi from public, anon, authenticated;

-- le autorizzazioni date da chi chiama
create or replace function public.pee_staff_consenso_lista()
returns table(email text, created_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  return query select c.email, c.created_at from public.pee_staff_consensi c where c.owner_id = auth.uid() order by c.created_at;
end $$;

-- dà (p_on = true) o toglie (p_on = false) l'autorizzazione a una persona
create or replace function public.pee_staff_consenso_imposta(p_email text, p_on boolean)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_mail text; v_me text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  v_mail := lower(btrim(coalesce(p_email, '')));
  if v_mail not like '%_@_%._%' or char_length(v_mail) > 254 then raise exception 'Controlla l''email.'; end if;
  select lower(u.email) into v_me from auth.users u where u.id = auth.uid();
  if v_mail = coalesce(v_me, '') then raise exception 'Non serve autorizzare te stesso.'; end if;
  if p_on then
    if (select count(*) from public.pee_staff_consensi c where c.owner_id = auth.uid()) >= 10
       and not exists (select 1 from public.pee_staff_consensi c where c.owner_id = auth.uid() and c.email = v_mail) then
      raise exception 'Hai già autorizzato troppe persone: toglierne qualcuna prima.';
    end if;
    insert into public.pee_staff_consensi(owner_id, email) values (auth.uid(), v_mail) on conflict (owner_id, email) do nothing;
  else
    delete from public.pee_staff_consensi c where c.owner_id = auth.uid() and c.email = v_mail;
  end if;
end $$;

-- gli staff di Unità che mi hanno autorizzato (anno scout in corso, o p_anno).
-- Una riga per ogni persona che mi ha autorizzato e per ogni suo progetto Unità dell'anno; se non ha un progetto: unita e staff vuoti.
create or replace function public.pee_staff_unita_visibili(p_anno int default null)
returns table(owner_id uuid, owner_nome text, owner_mail text, owner_ruolo text, unita text, fascia text, anno int, aggiornato timestamptz, staff jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare v_me text; v_anno int;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select lower(u.email) into v_me from auth.users u where u.id = auth.uid();
  if v_me is null or v_me = '' then return; end if;
  v_anno := coalesce(p_anno, case when extract(month from now()) >= 9 then extract(year from now())::int else extract(year from now())::int - 1 end);
  return query
  select g.owner_id,
         coalesce(pr.nome, '')::text,
         lower(coalesce(ou.email, ''))::text,
         coalesce(pr.ruolo, '')::text,
         case when a.id is null then null else coalesce(nullif(btrim(a.meta->>'nome'), ''), nullif(btrim(a.data->>'UNIT_NAME'), ''), a.titolo) end::text,
         case when a.id is null then null else a.meta->>'fascia' end::text,
         case when a.id is null then null else a.anno end,
         case when a.id is null then null else a.updated_at end,
         case when a.id is null then '[]'::jsonb else coalesce((
           select jsonb_agg(jsonb_build_object(
                    'ruolo', left(btrim(coalesce(e->>'ruolo', '')), 40),
                    'nome',  left(btrim(coalesce(e->>'nome', '')), 80),
                    'mail',  left(coalesce((regexp_split_to_array(lower(btrim(coalesce(e->>'mail', ''))), '[\s,;]+'))[1], ''), 120)))
             from jsonb_array_elements(case when jsonb_typeof(a.data #> '{scheda,pp,staffTab}') = 'array' then a.data #> '{scheda,pp,staffTab}' else '[]'::jsonb end) e
            where jsonb_typeof(e) = 'object' and (btrim(coalesce(e->>'nome', '')) <> '' or btrim(coalesce(e->>'mail', '')) <> '')), '[]'::jsonb) end
    from public.pee_staff_consensi g
    left join public.pee_profili pr on pr.user_id = g.owner_id
    left join auth.users ou on ou.id = g.owner_id
    left join lateral (select x.* from public.pee_archivi x
                        where x.user_id = g.owner_id and x.anno = v_anno and x.meta->>'mode' = 'giovani'
                          and not (x.meta ? 'cest') and x.titolo !~* '^Esempio'
                        order by x.updated_at desc limit 5) a on true
   where g.email = v_me
   order by coalesce(pr.nome, ''), a.updated_at desc;
end $$;

-- i Capi Unità del mio Gruppo (solo se sono Capo Gruppo o Vice): nome, ruolo e Branca, e se mi hanno autorizzato.
-- Serve all'allerta «questa Unità non mi ha ancora autorizzato». Niente email, niente altro del profilo.
create or replace function public.pee_staff_unita_attese()
returns table(owner_id uuid, nome text, ruolo text, branca text, autorizzato boolean)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_me text; v_sez text; v_gr text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.gruppo into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or coalesce(me.ruolo, '') not in ('cg', 'vcg') then return; end if;
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' or v_gr = '' then return; end if;
  select lower(u.email) into v_me from auth.users u where u.id = auth.uid();
  return query
  select p.user_id, coalesce(p.nome, '')::text, p.ruolo::text, coalesce(p.branca, '')::text,
         exists (select 1 from public.pee_staff_consensi g where g.owner_id = p.user_id and g.email = coalesce(v_me, '#'))
    from public.pee_profili p
   where p.user_id <> auth.uid() and p.ruolo = 'cu' and public.pee_norm(p.sezione) = v_sez and public.pee_norm(p.gruppo) = v_gr
   order by coalesce(p.nome, '');
end $$;

revoke all on function public.pee_staff_consenso_lista() from public, anon;
revoke all on function public.pee_staff_consenso_imposta(text, boolean) from public, anon;
revoke all on function public.pee_staff_unita_visibili(int) from public, anon;
grant execute on function public.pee_staff_consenso_lista() to authenticated;
grant execute on function public.pee_staff_consenso_imposta(text, boolean) to authenticated;
grant execute on function public.pee_staff_unita_visibili(int) to authenticated;
revoke all on function public.pee_staff_unita_attese() from public, anon;
grant execute on function public.pee_staff_unita_attese() to authenticated;


-- ════════ supabase_aggiornamento_28novembre_verbali.sql ════════
-- 28 novembre 2026 (sera) — Verbali delle riunioni degli adulti: dallo staff di Unità fino al Comitato di Sezione.
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Rieseguibile. Non tocca nessun dato esistente: crea una tabella nuova.
-- Il verbale integra il libro dei verbali, non lo sostituisce.
--
-- Chi scrive cosa:
--   Riunione di staff ........ Capi Unità, Vice, Senior in Servizio, Capi Gruppo, Vice, Coordinatore Senior, Commissario, Vice
--   Consiglio di Gruppo ...... Capo Gruppo, Vice
--   RiCa, Consiglio di Sezione  Commissario, Vice
--   Comitato di Sezione ...... Commissario, Presidente, Tesoriere, chi ha la spunta del Comitato (anche i Vice, se ne fanno parte)
-- Chi legge (sempre nella stessa Sezione, e solo se il verbale non è più «bozza»; la bozza la legge solo chi la scrive):
--   Staff di Unità ........... il Capo Gruppo di quel Gruppo, Commissario e Vice
--   Staff di Gruppo / Clan ... Commissario e Vice
--   Staff del Commissario .... il Presidente
--   Consiglio di Gruppo ...... tutti gli adulti di quel Gruppo, Commissario e Vice
--   RiCa ..................... tutti i Capi della Sezione, il Coordinatore Senior, Commissario e Vice
--   Consiglio di Sezione ..... Capi Gruppo e Vice, Coordinatore Senior, Commissario e Vice (il Presidente no)
--   Comitato di Sezione ...... i membri del Comitato; con la spunta «Visibile a tutta la Sezione» tutti gli adulti
-- Il Consiglio di Gruppo lo legge chi ne fa parte per ruolo (Capo Gruppo, Vice, Capi Unità, Vice, Senior in Servizio del Gruppo): un Gruppo rimasto scritto nel profilo dopo un cambio di ruolo non basta.
-- Il verbale del Comitato di Sezione con la spunta «Visibile a tutta la Sezione» lo legge ogni iscritto della Sezione, Senior e adulti in formazione compresi; di tutti gli altri verbali questi leggono solo i propri.
-- Un verbale approvato non si modifica e non si cancella: va prima riaperto (torna «condiviso» o «bozza»).
-- La lettura passa SOLO dalla funzione pee_verbali_lista(): la tabella la legge direttamente solo chi ha scritto il verbale.

create table if not exists public.pee_verbali (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  sezione text not null default '',
  gruppo text not null default '',
  autore_ruolo text not null default '',
  autore_nome text not null default '',
  tipo text not null check (tipo in ('staff', 'cdg', 'rica', 'cosez', 'cos')),
  titolo text not null default '' check (char_length(titolo) <= 160),
  data date not null,
  modalita text not null default 'presenza' check (modalita in ('presenza', 'online')),
  luogo text not null default '' check (char_length(luogo) <= 200),
  partecipanti text not null default '' check (char_length(partecipanti) <= 4000),
  odg text not null default '' check (char_length(odg) <= 8000),
  sintesi text not null default '' check (char_length(sintesi) <= 30000),
  decisioni text not null default '' check (char_length(decisioni) <= 12000),
  azioni jsonb not null default '[]'::jsonb check (jsonb_typeof(azioni) = 'array' and jsonb_array_length(azioni) <= 100 and pg_column_size(azioni) <= 60000),
  prossima date,
  stato text not null default 'bozza' check (stato in ('bozza', 'condiviso', 'approvato')),
  approvato_il date,
  sez boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pee_verbali_sezione_idx on public.pee_verbali (sezione, data desc);
create index if not exists pee_verbali_owner_idx on public.pee_verbali (owner_id, data desc);

-- chi può scrivere quel tipo di verbale (ruolo, spunta del Comitato, Gruppo)
create or replace function public.pee_verbale_puo(p_ruolo text, p_dash jsonb, p_gruppo text, p_tipo text) returns boolean
language sql immutable set search_path = public as $$
  select case
    when coalesce(p_tipo, '') = 'staff' then
      coalesce(p_ruolo, '') in ('cds', 'vcds', 'coords')
      or (coalesce(p_ruolo, '') in ('cu', 'vcu', 'senior', 'cg', 'vcg') and public.pee_norm(p_gruppo) <> '')
    when p_tipo = 'cdg' then coalesce(p_ruolo, '') in ('cg', 'vcg') and public.pee_norm(p_gruppo) <> ''
    when p_tipo in ('rica', 'cosez') then coalesce(p_ruolo, '') in ('cds', 'vcds')
    when p_tipo = 'cos' then coalesce(p_ruolo, '') in ('cds', 'pres', 'tes', 'cos') or coalesce((p_dash->'cos'->>'membro') = 'true', false)
    else false end
$$;

-- prima di salvare: l'autore, la Sezione e il Gruppo vengono dal profilo (non da ciò che manda l'app); regole di scrittura e di stato
create or replace function public.pee_verbali_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare pr record;
begin
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.created_at := now();
  else
    new.owner_id := old.owner_id; new.created_at := old.created_at;
    if old.stato = 'approvato' and new.stato = 'approvato' then
      raise exception 'Il verbale approvato non si modifica: riaprilo prima.';
    end if;
  end if;
  select p.nome, p.ruolo, p.sezione, p.gruppo, p.dashboard into pr from public.pee_profili p where p.user_id = new.owner_id;
  if not found or public.pee_norm(pr.sezione) = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  if not public.pee_verbale_puo(pr.ruolo, pr.dashboard, pr.gruppo, new.tipo) then
    raise exception 'Con il tuo ruolo non puoi scrivere questo tipo di verbale.';
  end if;
  new.sezione := btrim(pr.sezione); new.gruppo := btrim(coalesce(pr.gruppo, '')); new.autore_ruolo := coalesce(pr.ruolo, '');
  new.autore_nome := left(btrim(coalesce(pr.nome, '')), 120);
  new.sez := coalesce(new.sez, false) and new.tipo = 'cos';
  if new.stato = 'approvato' then new.approvato_il := coalesce(new.approvato_il, current_date); else new.approvato_il := null; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists pee_verbali_prima_trg on public.pee_verbali;
create trigger pee_verbali_prima_trg before insert or update on public.pee_verbali for each row execute function public.pee_verbali_prima();

alter table public.pee_verbali enable row level security;
drop policy if exists pee_verbali_sel on public.pee_verbali;
drop policy if exists pee_verbali_ins on public.pee_verbali;
drop policy if exists pee_verbali_upd on public.pee_verbali;
drop policy if exists pee_verbali_del on public.pee_verbali;
create policy pee_verbali_sel on public.pee_verbali for select to authenticated using (owner_id = auth.uid());
create policy pee_verbali_ins on public.pee_verbali for insert to authenticated with check (owner_id = auth.uid());
create policy pee_verbali_upd on public.pee_verbali for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy pee_verbali_del on public.pee_verbali for delete to authenticated using (owner_id = auth.uid() and stato <> 'approvato');
revoke all on public.pee_verbali from public, anon;
grant select, insert, update, delete on public.pee_verbali to authenticated;

-- l'elenco dei verbali che chi chiama può leggere (suoi, e degli altri secondo le regole in testa a questo file)
drop function if exists public.pee_verbali_lista(int);
create function public.pee_verbali_lista(p_anno int default null)
returns table(id uuid, tipo text, titolo text, data date, modalita text, luogo text, partecipanti text, odg text, sintesi text, decisioni text, azioni jsonb,
              prossima date, stato text, approvato_il date, sez boolean, autore_nome text, autore_ruolo text, gruppo text, mio boolean, updated_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text; v_gr text; m text; v_cos boolean; v_da date; v_a date;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.gruppo, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  m := coalesce(me.ruolo, '');
  v_cos := m in ('cds', 'pres', 'tes', 'cos') or coalesce((me.dashboard->'cos'->>'membro') = 'true', false);
  if not found then raise exception 'I verbali li leggono gli iscritti di una Sezione.'; end if;
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  if p_anno is not null then v_da := make_date(p_anno, 9, 1); v_a := make_date(p_anno + 1, 8, 31); end if;

  return query
  select v.id, v.tipo, v.titolo, v.data, v.modalita, v.luogo, v.partecipanti, v.odg, v.sintesi, v.decisioni, v.azioni,
         v.prossima, v.stato, v.approvato_il, v.sez, v.autore_nome, v.autore_ruolo, v.gruppo, (v.owner_id = auth.uid()), v.updated_at
    from public.pee_verbali v
   where (p_anno is null or (v.data >= v_da and v.data <= v_a))
     and (v.owner_id = auth.uid()
          or (v.stato <> 'bozza' and public.pee_norm(v.sezione) = v_sez and (
                case v.tipo
                  when 'staff' then
                       (v.autore_ruolo in ('cu', 'vcu', 'senior') and ((m in ('cg', 'vcg') and v_gr <> '' and v_gr = public.pee_norm(v.gruppo)) or m in ('cds', 'vcds')))
                    or (v.autore_ruolo in ('cg', 'vcg', 'coords') and m in ('cds', 'vcds'))
                    or (v.autore_ruolo in ('cds', 'vcds') and m = 'pres')
                  when 'cdg' then (m in ('cu', 'vcu', 'senior', 'cg', 'vcg') and v_gr <> '' and v_gr = public.pee_norm(v.gruppo)) or m in ('cds', 'vcds')
                  when 'rica' then m in ('cu', 'vcu', 'senior', 'cg', 'vcg', 'coords', 'cds', 'vcds')
                  when 'cosez' then m in ('cg', 'vcg', 'coords', 'cds', 'vcds')
                  when 'cos' then v_cos or v.sez
                  else false end)))
   order by v.data desc, v.created_at desc
   limit 1000;
end $$;

revoke all on function public.pee_verbali_lista(int) from public, anon;
grant execute on function public.pee_verbali_lista(int) to authenticated;
revoke all on function public.pee_verbale_puo(text, jsonb, text, text) from public, anon;
grant execute on function public.pee_verbale_puo(text, jsonb, text, text) to authenticated;

