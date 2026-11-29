-- 29 novembre 2026 — Verbali: «Riunione di Clan» e traccia delle riaperture.
-- Da eseguire DOPO supabase_aggiornamento_28novembre_verbali.sql, _verbali_2.sql e _cos_da_tabella.sql. Rieseguibile, non cancella e non modifica nessun verbale esistente.
--
-- Cosa cambia
-- 1) Nuovo tipo di verbale «clan» (Riunione di Clan). Lo scrive il Coordinatore Senior. Il Clan è fatto da tutti i soci maggiorenni della Sezione:
--    lo leggono TUTTI gli iscritti della Sezione (chiunque il ruolo), a meno che chi scrive spunti «Riservato» (colonna `riservato`): allora lo leggono solo
--    Coordinatore Senior, Commissario, Vice Commissario e Presidente.
--    Le bozze restano visibili solo a chi le scrive, come per ogni verbale.
--    I verbali di tipo «staff» già scritti (Staff di Gruppo, del Clan, del Commissario) restano com'erano: nessun dato cambia.
-- 2) Traccia delle riaperture: quando un verbale approvato viene riaperto, la colonna `riaperture` registra giorno della riapertura e giorno dell'approvazione di prima
--    (al massimo 50 voci). L'app la mostra nel verbale e nel Word.

-- 1a) il tipo «clan» ammesso dal controllo sulla colonna tipo
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.pee_verbali'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%tipo%staff%' loop
    execute format('alter table public.pee_verbali drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.pee_verbali drop constraint if exists pee_verbali_tipo_ck;
alter table public.pee_verbali add constraint pee_verbali_tipo_ck check (tipo in ('staff', 'cdg', 'rica', 'cosez', 'cos', 'clan'));

-- 1b) nuove colonne
alter table public.pee_verbali add column if not exists riservato boolean not null default false;
alter table public.pee_verbali add column if not exists riaperture jsonb not null default '[]'::jsonb;
alter table public.pee_verbali drop constraint if exists pee_verbali_riaperture_ck;
alter table public.pee_verbali add constraint pee_verbali_riaperture_ck check (jsonb_typeof(riaperture) = 'array' and jsonb_array_length(riaperture) <= 50);

-- 1c) chi può scrivere quale tipo di verbale (aggiunto: il Riunione di Clan lo scrive il Coordinatore Senior)
create or replace function public.pee_verbale_puo(p_ruolo text, p_dash jsonb, p_gruppo text, p_tipo text) returns boolean
language sql immutable set search_path = public as $$
  select case
    when coalesce(p_tipo, '') = 'staff' then
      coalesce(p_ruolo, '') in ('cds', 'vcds', 'coords')
      or (coalesce(p_ruolo, '') in ('cu', 'vcu', 'senior', 'cg', 'vcg') and public.pee_norm(p_gruppo) <> '')
    when p_tipo = 'cdg' then coalesce(p_ruolo, '') in ('cg', 'vcg') and public.pee_norm(p_gruppo) <> ''
    when p_tipo in ('rica', 'cosez') then coalesce(p_ruolo, '') in ('cds', 'vcds')
    when p_tipo = 'cos' then coalesce(p_ruolo, '') in ('cds', 'pres')
    when p_tipo = 'clan' then coalesce(p_ruolo, '') = 'coords'
    else false end
$$;

-- 2) prima di salvare: come prima, più «riservato» (solo per il Riunione di Clan) e la traccia di riapertura
create or replace function public.pee_verbali_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare pr record;
begin
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.created_at := now(); new.riaperture := '[]'::jsonb;
  else
    new.owner_id := old.owner_id; new.created_at := old.created_at;
    if old.stato = 'approvato' and new.stato = 'approvato' then
      raise exception 'Il verbale approvato non si modifica: riaprilo prima.';
    end if;
    new.riaperture := coalesce(old.riaperture, '[]'::jsonb);   -- la traccia non la scrive l'app: la scrive solo questa funzione
    if old.stato = 'approvato' and new.stato <> 'approvato' then
      new.riaperture := (case when jsonb_array_length(new.riaperture) >= 50 then new.riaperture - 0 else new.riaperture end)
                        || jsonb_build_array(jsonb_build_object('il', to_char(current_date, 'YYYY-MM-DD'), 'appr', coalesce(to_char(old.approvato_il, 'YYYY-MM-DD'), '')));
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
  new.riservato := coalesce(new.riservato, false) and new.tipo = 'clan';
  if new.stato = 'approvato' then new.approvato_il := coalesce(new.approvato_il, current_date); else new.approvato_il := null; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists pee_verbali_prima_trg on public.pee_verbali;
create trigger pee_verbali_prima_trg before insert or update on public.pee_verbali for each row execute function public.pee_verbali_prima();

-- 3) l'elenco dei verbali che chi chiama può leggere (aggiunti: tipo «clan», colonne riservato e riaperture)
drop function if exists public.pee_verbali_lista(int);
create function public.pee_verbali_lista(p_anno int default null)
returns table(id uuid, tipo text, titolo text, data date, modalita text, luogo text, partecipanti text, odg text, sintesi text, decisioni text, azioni jsonb,
              prossima date, stato text, approvato_il date, sez boolean, autore_nome text, autore_ruolo text, gruppo text, mio boolean, updated_at timestamptz,
              riservato boolean, riaperture jsonb)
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
         v.prossima, v.stato, v.approvato_il, v.sez, v.autore_nome, v.autore_ruolo, v.gruppo, (v.owner_id = auth.uid()), v.updated_at,
         v.riservato, v.riaperture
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
                  when 'clan' then not v.riservato or m in ('coords', 'cds', 'vcds', 'pres')
                  else false end)))
   order by v.data desc, v.created_at desc
   limit 1000;
end $$;

revoke all on function public.pee_verbali_lista(int) from public, anon;
grant execute on function public.pee_verbali_lista(int) to authenticated;
revoke all on function public.pee_verbale_puo(text, jsonb, text, text) from public, anon;
grant execute on function public.pee_verbale_puo(text, jsonb, text, text) to authenticated;
