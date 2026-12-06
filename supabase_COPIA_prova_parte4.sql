-- PEE CNGEI · COPIA DI PROVA · parte 4 di 4 · 6 dicembre 2026
-- Da eseguire in ordine (parte 1, 2, 3, 4) su un progetto Supabase NUOVO e VUOTO. Ogni parte si può rieseguire.
-- Contiene: supabase_aggiornamento_28novembre_verbali_2.sql, supabase_aggiornamento_29novembre_calendari_clan_sezione.sql, supabase_aggiornamento_29novembre_calendario_inviti.sql, supabase_aggiornamento_29novembre_consiglio_di_clan_e_riaperture.sql, supabase_aggiornamento_29novembre_lettura_piani.sql, supabase_correzione_29novembre_riunione_di_clan.sql, supabase_aggiornamento_30novembre_staff_della_pe.sql, supabase_aggiornamento_1dicembre_verbali_presenti.sql, supabase_aggiornamento_4dicembre_percorso_cg_nel_piano.sql, supabase_aggiornamento_4dicembre_risposte_delle_branche.sql, supabase_aggiornamento_6dicembre_conflitto_piani.sql


-- ════════ supabase_aggiornamento_28novembre_verbali_2.sql ════════
-- 28 novembre 2026 (pomeriggio) — Correzione ai Verbali (da eseguire DOPO supabase_aggiornamento_28novembre_verbali.sql, già lanciato).
-- Rieseguibile, non tocca dati: sostituisce solo la funzione di lettura pee_verbali_lista().
-- 1) Consiglio di Gruppo: lo legge chi ne fa parte PER RUOLO (Capo Gruppo, Vice, Capi Unità, Vice, Senior in Servizio del Gruppo), non chiunque abbia un Gruppo nel profilo
--    (il Coordinatore Senior che era stato Capo Gruppo se lo ritrovava scritto e lo leggeva); Commissario e Vice restano.
-- 2) Il verbale del Comitato di Sezione con la spunta «Visibile a tutta la Sezione» lo legge ogni iscritto della Sezione (anche Senior e adulti in formazione).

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


-- ════════ supabase_aggiornamento_29novembre_calendari_clan_sezione.sql ════════
-- 29 novembre 2026 (sera, rev. 20:40) — Calendari: gli appuntamenti di Gruppo, Clan e Sezione li vede TUTTA la Sezione, da quando il piano è deliberato; i Consigli li vede già in bozza chi siede nell'organo.
-- Da eseguire dopo supabase_aggiornamento_28novembre_calendario_sezione.sql e _29novembre_calendario_inviti.sql. Rieseguibile (sostituisce la versione delle 19:00 e quella delle 20:00). NON crea tabelle, NON copia e NON modifica nessun dato.
--
-- Cosa cambia:
--  • pee_cal_sezione: chiunque abbia una Sezione nel profilo la legge. Figure di Unità, di Gruppo e di Sezione e chi ha la spunta del Comitato vedono tutto, come prima.
--    Gli altri iscritti (Senior, volontari...) vedono gli appuntamenti del Clan E della Sezione (prima il Senior vedeva solo il Clan).
--  • Uscite, campi, bivacchi, assemblee del Progetto di Clan, del Progetto di Sezione e del Piano di Gruppo escono solo quando il piano è «deliberato» o «approvato». Quelli delle Unità restano com'erano.
--  • I CONSIGLI (tipo «consiglio»: Consiglio di Gruppo, Consiglio di Sezione, Riunione di Clan, e le tappe «Consiglio di Gruppo» con data) escono GIÀ IN BOZZA, ma solo a chi siede in quell'organo,
--    perché servono proprio a deliberare il piano:
--      Piano di Gruppo  → Capo Gruppo, Vice, Capi Unità, Vice e Senior in Servizio dello stesso Gruppo + Commissario e Vice Commissario;
--      Progetto di Clan → tutta la Sezione (il Clan è fatto da tutti i soci maggiorenni);
--      Progetto di Sezione → Capi Gruppo, Commissario e Coordinatore Senior.
--    Da deliberato tornano come gli altri appuntamenti (tutta la Sezione).
--    Sempre fuori: riunioni, eventi «Riservato», staff, senza data.
--  • pee_cal_inviti: la legge chiunque abbia una Sezione nel profilo (prima solo le figure di Unità, Gruppo e Sezione).

drop function if exists public.pee_cal_sezione(int);
create function public.pee_cal_sezione(p_anno int default null)
returns table(origine text, tipo text, titolo text, data_da date, data_a date, gruppo text, branca text, unita text)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text; v_a int; v_da date; v_a2 date; v_limite boolean; v_ruolo text; v_gr text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.gruppo, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'Il calendario della Sezione lo leggono gli iscritti di una Sezione.'; end if;
  v_sez := public.pee_norm(me.sezione); v_ruolo := coalesce(me.ruolo, ''); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  -- chi vede tutto: figure di Unità, di Gruppo e di Sezione e chi fa parte del Comitato; tutti gli altri iscritti (Senior, volontari...) vedono gli eventi del Clan e della Sezione
  v_limite := coalesce(me.ruolo, '') = 'snr'
              or not (coalesce(me.ruolo, '') in ('cu', 'vcu', 'senior', 'cg', 'vcg', 'cds', 'vcds', 'pres', 'tes', 'coords', 'cos')
                      or coalesce((me.dashboard->'cos'->>'membro') = 'true', false));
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
       and (p.stato in ('deliberato', 'approvato')   -- tutto il resto: da quando il piano è deliberato, mai in bozza
            or (coalesce(t.o->>'tipo', '') = 'consiglio'   -- i Consigli (servono a deliberare): già in bozza, a chi siede nell'organo
                and (case p.tipo::text
                       when 'clan' then true
                       when 'gruppo' then v_ruolo in ('cds', 'vcds') or (v_ruolo in ('cg', 'vcg', 'cu', 'vcu', 'senior') and v_gr <> '' and v_gr = public.pee_norm(pr.gruppo))
                       else v_ruolo in ('cg', 'cds', 'coords') end)))
    union all
    -- Consigli di Gruppo con una data (tappe del Piano di Gruppo)
    select 'gruppo', 'consiglio', 'Consiglio di Gruppo', public.pee_data_iso(t.o->>'data'), null, coalesce(pr.gruppo, ''), '', ''
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
      cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'tappe') = 'array' then p.data->'tappe' else '[]'::jsonb end) as t(o)
     where p.tipo = 'gruppo' and public.pee_norm(pr.sezione) = v_sez and jsonb_typeof(t.o) = 'object' and t.o->>'tipo' = 'cdg'
       and (p.stato in ('deliberato', 'approvato')
            or v_ruolo in ('cds', 'vcds') or (v_ruolo in ('cg', 'vcg', 'cu', 'vcu', 'senior') and v_gr <> '' and v_gr = public.pee_norm(pr.gruppo)))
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
     where public.pee_norm(pr.sezione) = v_sez and not v_limite
       and coalesce(a.meta->>'mode', '') not in ('staff', 'anno') and (a.meta->'cest') is null
       and jsonb_typeof(u.v) = 'object' and coalesce(u.v->>'del', 'false') <> 'true' and coalesce(u.v->>'dest', '') <> 'staff'
       and coalesce(u.v->>'modello', '') in ('giorno', 'bivacco', 'campo') and coalesce(u.v->>'risSez', 'false') <> 'true'
  )
  select distinct e.origine, e.tipo, e.titolo, e.d1, (case when e.d2 is not null and e.d2 > e.d1 then e.d2 else null end), e.gruppo, e.branca, e.unita
    from ev e
   where e.d1 is not null and e.d1 <= v_a2 and coalesce(e.d2, e.d1) >= v_da
     and (not v_limite or e.origine in ('clan', 'sezione'))
   order by 4, 2, 3;
end $$;

revoke all on function public.pee_cal_sezione(int) from public, anon;
grant execute on function public.pee_cal_sezione(int) to authenticated;

drop function if exists public.pee_cal_inviti(int);
create function public.pee_cal_inviti(p_anno int default null)
returns table(origine text, tipo text, titolo text, data_da date, data_a date, gruppo text, modo text, piano text)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_mail text; v_sez text; v_a int; v_da date; v_a2 date;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'Gli inviti ai piani li leggono gli iscritti di una Sezione.'; end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  select lower(btrim(u.email)) into v_mail from auth.users u where u.id = auth.uid();
  if coalesce(v_mail, '') = '' then return; end if;
  v_a := coalesce(p_anno, case when extract(month from current_date) >= 9 then extract(year from current_date)::int else extract(year from current_date)::int - 1 end);
  v_da := make_date(v_a, 9, 1); v_a2 := make_date(v_a + 1, 8, 31);

  return query
  select distinct p.tipo::text,
         (case when t.o->>'tipo' in ('riunione', 'uscita', 'bivacco', 'campo', 'consiglio', 'assemblea') then t.o->>'tipo' else 'altro' end)::text,
         coalesce(nullif(btrim(left(coalesce(t.o->>'titolo', ''), 100)), ''), 'Senza titolo')::text,
         public.pee_data_iso(t.o->>'d1'),
         (case when public.pee_data_iso(t.o->>'d2') > public.pee_data_iso(t.o->>'d1') then public.pee_data_iso(t.o->>'d2') else null end),
         coalesce(pr.gruppo, '')::text,
         (case when t.o->>'modo' in ('presenza', 'online') then t.o->>'modo' else '' end)::text,
         left(btrim(coalesce(p.titolo, '')), 100)::text
    from public.pee_piani p
    join public.pee_profili pr on pr.user_id = p.owner_id
    cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'cal') = 'array' then p.data->'cal' else '[]'::jsonb end) as t(o)
   where p.tipo in ('gruppo', 'sezione', 'clan') and p.owner_id <> auth.uid() and public.pee_norm(pr.sezione) = v_sez
     and jsonb_typeof(t.o) = 'object' and jsonb_typeof(t.o->'invm') = 'array'
     and exists (select 1 from jsonb_array_elements_text(t.o->'invm') m(x) where lower(btrim(m.x)) = v_mail)
     and public.pee_data_iso(t.o->>'d1') is not null
     and public.pee_data_iso(t.o->>'d1') <= v_a2 and coalesce(public.pee_data_iso(t.o->>'d2'), public.pee_data_iso(t.o->>'d1')) >= v_da
   order by 4, 2, 3;
end $$;

revoke all on function public.pee_cal_inviti(int) from public, anon;
grant execute on function public.pee_cal_inviti(int) to authenticated;


-- ════════ supabase_aggiornamento_29novembre_calendario_inviti.sql ════════
-- 29 novembre 2026 — Calendario unico: gli appuntamenti dei piani (Gruppo, Sezione, Clan) a cui SEI INVITATO per email, anche riunioni e «Riservati».
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Rieseguibile. NON crea tabelle, NON copia e NON modifica nessun dato: la funzione legge al momento dell'apertura.
-- Cosa esce (e nient'altro): tipo, titolo, date, modalità (presenza/online), Gruppo di chi ha scritto il piano, titolo del piano. Mai note, mai l'elenco degli altri invitati.
-- Chi la legge: figure di Unità, di Gruppo e di Sezione (stesso elenco del calendario della Sezione) e chi ha la spunta del Comitato di Sezione; solo piani della propria Sezione;
--   solo gli appuntamenti in cui la propria email (quella di accesso) compare tra gli invitati. I propri piani non escono (li leggi già per intero).
-- Gli invitati sono salvati nell'appuntamento come nomi (campo inv) e, per chi ha un'email in «Chi fa parte», come email in minuscolo (campo invm).

drop function if exists public.pee_cal_inviti(int);
create function public.pee_cal_inviti(p_anno int default null)
returns table(origine text, tipo text, titolo text, data_da date, data_a date, gruppo text, modo text, piano text)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_mail text; v_sez text; v_a int; v_da date; v_a2 date;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found or not (coalesce(me.ruolo, '') in ('cu', 'vcu', 'senior', 'cg', 'vcg', 'cds', 'vcds', 'pres', 'tes', 'coords', 'snr', 'cos')
                       or coalesce((me.dashboard->'cos'->>'membro') = 'true', false)) then
    raise exception 'Gli inviti ai piani li leggono le figure di Unità, di Gruppo e di Sezione.';
  end if;
  v_sez := public.pee_norm(me.sezione);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  select lower(btrim(u.email)) into v_mail from auth.users u where u.id = auth.uid();
  if coalesce(v_mail, '') = '' then return; end if;
  v_a := coalesce(p_anno, case when extract(month from current_date) >= 9 then extract(year from current_date)::int else extract(year from current_date)::int - 1 end);
  v_da := make_date(v_a, 9, 1); v_a2 := make_date(v_a + 1, 8, 31);

  return query
  select distinct p.tipo::text,
         (case when t.o->>'tipo' in ('riunione', 'uscita', 'bivacco', 'campo', 'consiglio', 'assemblea') then t.o->>'tipo' else 'altro' end)::text,
         coalesce(nullif(btrim(left(coalesce(t.o->>'titolo', ''), 100)), ''), 'Senza titolo')::text,
         public.pee_data_iso(t.o->>'d1'),
         (case when public.pee_data_iso(t.o->>'d2') > public.pee_data_iso(t.o->>'d1') then public.pee_data_iso(t.o->>'d2') else null end),
         coalesce(pr.gruppo, '')::text,
         (case when t.o->>'modo' in ('presenza', 'online') then t.o->>'modo' else '' end)::text,
         left(btrim(coalesce(p.titolo, '')), 100)::text
    from public.pee_piani p
    join public.pee_profili pr on pr.user_id = p.owner_id
    cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'cal') = 'array' then p.data->'cal' else '[]'::jsonb end) as t(o)
   where p.tipo in ('gruppo', 'sezione', 'clan') and p.owner_id <> auth.uid() and public.pee_norm(pr.sezione) = v_sez
     and jsonb_typeof(t.o) = 'object' and jsonb_typeof(t.o->'invm') = 'array'
     and exists (select 1 from jsonb_array_elements_text(t.o->'invm') m(x) where lower(btrim(m.x)) = v_mail)
     and public.pee_data_iso(t.o->>'d1') is not null
     and public.pee_data_iso(t.o->>'d1') <= v_a2 and coalesce(public.pee_data_iso(t.o->>'d2'), public.pee_data_iso(t.o->>'d1')) >= v_da
   order by 4, 2, 3;
end $$;

revoke all on function public.pee_cal_inviti(int) from public, anon;
grant execute on function public.pee_cal_inviti(int) to authenticated;


-- ════════ supabase_aggiornamento_29novembre_consiglio_di_clan_e_riaperture.sql ════════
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


-- ════════ supabase_aggiornamento_29novembre_lettura_piani.sql ════════
-- 29 novembre 2026 — Lettura dei piani senza invito.
-- Da eseguire dopo supabase_aggiornamento_28novembre_presidente_e_senior.sql (usa pee_norm e pee_my_email). Rieseguibile, non cambia e non cancella nessun dato.
--
-- Cosa cambia (decisioni di Luca, 29/11):
--  • Progetto di Clan e Progetto di Sezione: da quando sono «deliberati» (o «approvati») li legge TUTTA la Sezione, intero, in sola lettura, senza invito.
--    Il Clan è fatto da tutti i soci maggiorenni; il Progetto di Sezione riguarda tutti.
--  • Piano di Gruppo: da quando è «deliberato» (o «approvato») lo leggono, in sola lettura, gli adulti dello stesso Gruppo:
--    Capo Gruppo, Vice Capo Gruppo, Capi Unità, Vice Capi Unità e Senior in Servizio che hanno nel profilo lo stesso Gruppo. Le bozze: mai.
--  • Restano com'erano gli inviti (lettore, collaboratore, cotitolare) e le altre funzioni di lettura (Commissario, Presidente, Coordinatore Senior, Comitato).
-- La nuova funzione è pee_piani_letti(): non restituisce i piani che chi chiama ha scritto o a cui è già invitato (quelli li vede già).

drop function if exists public.pee_piani_letti();
create function public.pee_piani_letti()
returns table(id uuid, tipo text, titolo text, anno_inizio int, durata int, stato text, data jsonb, rev int, updated_at timestamptz, created_at timestamptz, gruppo text)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text; v_gr text; m text; v_mail text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.gruppo into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'I piani della Sezione li leggono gli iscritti di una Sezione.'; end if;
  m := coalesce(me.ruolo, '');
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  v_mail := coalesce(public.pee_my_email(), '');
  return query
    select p.id, p.tipo, p.titolo, p.anno_inizio, p.durata, p.stato, p.data, p.rev, p.updated_at, p.created_at, pr.gruppo
      from public.pee_piani p
      join public.pee_profili pr on pr.user_id = p.owner_id
     where p.stato in ('deliberato', 'approvato')
       and p.owner_id <> auth.uid()
       and public.pee_norm(pr.sezione) = v_sez
       and (p.tipo in ('sezione', 'clan')
            or (p.tipo = 'gruppo' and v_gr <> '' and public.pee_norm(pr.gruppo) = v_gr and m in ('cg', 'vcg', 'cu', 'vcu', 'senior')))
       and not exists (select 1 from public.pee_piani_membri mb where mb.piano_id = p.id and mb.email = v_mail)
     order by p.tipo, p.anno_inizio desc, p.updated_at desc;
end $$;

revoke all on function public.pee_piani_letti() from public, anon;
grant execute on function public.pee_piani_letti() to authenticated;


-- ════════ supabase_correzione_29novembre_riunione_di_clan.sql ════════
-- 29 novembre 2026 (correzione) — «Riunione di Clan»: chi la legge.
-- Da eseguire DOPO supabase_aggiornamento_29novembre_consiglio_di_clan_e_riaperture.sql (già eseguito). Rieseguibile, non tocca nessun dato.
--
-- Il Clan è fatto da tutti i soci maggiorenni della Sezione. Un verbale di «Riunione di Clan» (tipo `clan`) NON riservato lo legge ora TUTTA la Sezione,
-- non più solo i Senior. Se chi scrive spunta «Riservato», lo leggono soltanto: Coordinatore Senior (l'autore), Commissario, Vice Commissario e Presidente.
-- Le bozze restano visibili solo a chi le scrive. Chi scrive resta il solo Coordinatore Senior. Cambia solo la funzione pee_verbali_lista.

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


-- ════════ supabase_aggiornamento_30novembre_staff_della_pe.sql ════════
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


-- ════════ supabase_aggiornamento_1dicembre_verbali_presenti.sql ════════
-- 1 dicembre 2026 — Verbali: li leggono anche CHI C'ERA (oltre a chi sta sopra).
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Rieseguibile. Non tocca nessun dato esistente.
-- Va eseguito DOPO supabase_correzione_29novembre_riunione_di_clan.sql (già eseguito): ne riprende la funzione di lettura e aggiunge una regola.
--
-- Come funziona:
--   · l'app, quando salva un verbale, scrive in `presenti_mail` le email delle persone segnate tra i presenti che hanno l'email nella tabella
--     («Il mio staff», «Chi fa parte»); chi non ha l'email nella tabella non può leggere il verbale (vale solo la regola «chi sta sopra»).
--   · chi ha un account con una di quelle email, ed è iscritto alla stessa Sezione, legge il verbale appena non è più «bozza».
--   · la regola «chi sta sopra» resta com'era. Un verbale «riservato» (Riunione di Clan) NON si apre ai presenti: lo leggono solo i ruoli già indicati.
--   · le email non escono mai dalla funzione di lettura: pee_verbali_lista() non le restituisce.

alter table public.pee_verbali add column if not exists presenti_mail text[] not null default '{}'::text[];
alter table public.pee_verbali drop constraint if exists pee_verbali_presenti_ck;
alter table public.pee_verbali add constraint pee_verbali_presenti_ck check (cardinality(presenti_mail) <= 60);

-- prima di salvare: email in minuscolo, senza spazi, senza doppioni, senza voci vuote o assurde (max 254 caratteri l'una)
create or replace function public.pee_verbali_presenti() returns trigger
language plpgsql set search_path = public as $$
begin
  new.presenti_mail := coalesce((select array_agg(m order by m) from (select distinct lower(btrim(x)) as m from unnest(coalesce(new.presenti_mail, '{}'::text[])) x) q
                                 where m <> '' and char_length(m) <= 254 and position('@' in m) > 1), '{}'::text[]);
  return new;
end $$;
drop trigger if exists pee_verbali_presenti_trg on public.pee_verbali;
create trigger pee_verbali_presenti_trg before insert or update on public.pee_verbali for each row execute function public.pee_verbali_presenti();

-- l'elenco dei verbali che chi chiama può leggere (come prima, più: «chi c'era»)
drop function if exists public.pee_verbali_lista(int);
create function public.pee_verbali_lista(p_anno int default null)
returns table(id uuid, tipo text, titolo text, data date, modalita text, luogo text, partecipanti text, odg text, sintesi text, decisioni text, azioni jsonb,
              prossima date, stato text, approvato_il date, sez boolean, autore_nome text, autore_ruolo text, gruppo text, mio boolean, updated_at timestamptz,
              riservato boolean, riaperture jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare me record; v_sez text; v_gr text; m text; v_cos boolean; v_da date; v_a date; v_mail text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select pr.ruolo, pr.sezione, pr.gruppo, pr.dashboard into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'I verbali li leggono gli iscritti di una Sezione.'; end if;
  m := coalesce(me.ruolo, '');
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  select lower(btrim(u.email)) into v_mail from auth.users u where u.id = auth.uid();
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
          or (v.stato <> 'bozza' and public.pee_norm(v.sezione) = v_sez and ((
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
                  else false end)
              -- chi c'era (la sua email è tra i presenti segnati dall'autore) legge il verbale, a meno che sia «riservato»
              or (v_mail is not null and v_mail <> '' and not v.riservato and v_mail = any(v.presenti_mail)))))
   order by v.data desc, v.created_at desc
   limit 1000;
end $$;

revoke all on function public.pee_verbali_lista(int) from public, anon;
grant execute on function public.pee_verbali_lista(int) to authenticated;
revoke all on function public.pee_verbale_puo(text, jsonb, text, text) from public, anon;
grant execute on function public.pee_verbale_puo(text, jsonb, text, text) to authenticated;


-- ════════ supabase_aggiornamento_4dicembre_percorso_cg_nel_piano.sql ════════
-- 4 dicembre 2026 — «Leggi il percorso»: chi legge un Piano di Gruppo vede il percorso del PP del Capo Gruppo, sempre aggiornato (sola lettura).
-- Una sola funzione, in sola lettura. Non cambia né cancella nessun dato. Si può rieseguire.
--
-- Come funziona
--   Il PP del Capo Gruppo tiene dentro di sé una «vetrina» del percorso (scheda.cg2.vetrina): la riscrive l'app a ogni salvataggio,
--   ma solo se il titolare del PP ha dato il consenso (scheda.cg2.piano.cond = true) e ha collegato quel Piano (scheda.cg2.piano.id).
--   La vetrina contiene solo: Obiettivo, Indicatori di Risultato (testo e data), attività e azioni. Mai verifica, 7 caratteristiche, esiti.
--   Questa funzione la restituisce a chi ha già un ruolo nel Piano (titolare, co-titolare, collaboratore, lettore), a queste condizioni:
--     · il Piano è un Piano di Gruppo;
--     · il PP appartiene al titolare del Piano o a un suo co-titolare (nessun altro può «appendere» contenuti a un Piano);
--     · il PP non è nel cestino;
--     · la vetrina è un oggetto di dimensione ragionevole (≤ 300 KB).
--   Esce solo la vetrina (rimontata chiave per chiave) più il nome di chi l'ha scritta e la data dell'ultimo salvataggio del PP.
--   Togliendo il consenso nel PP la vetrina smette di uscire subito. Il resto del PP resta invisibile: la tabella dei progetti
--   continua ad avere la regola «ognuno vede solo i propri».

create or replace function public.pee_percorso_cg_del_piano(p_piano uuid)
returns table(archivio_id uuid, autore_id uuid, autore_nome text, aggiornato timestamptz, perc jsonb)
language plpgsql stable security definer set search_path = public, auth as $$
declare v_own uuid; v_tipo text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  select p.owner_id, p.tipo into v_own, v_tipo from public.pee_piani p where p.id = p_piano;
  if not found or public.pee_piano_ruolo(p_piano) is null then raise exception 'Non hai accesso a questo Piano.'; end if;
  if v_tipo <> 'gruppo' then return; end if;
  return query
    select a.id, a.user_id,
           coalesce(nullif(btrim(u.raw_user_meta_data->>'nome'), ''), split_part(coalesce(u.email, ''), '@', 1)),
           a.updated_at,
           jsonb_build_object(
             'v', 1,
             'anno', left(coalesce(vt.v->>'anno', ''), 20),
             'agg', left(coalesce(vt.v->>'agg', ''), 40),
             'e', case when jsonb_typeof(vt.v->'e') = 'object' then vt.v->'e' else '{}'::jsonb end,
             'a', case when jsonb_typeof(vt.v->'a') = 'object' then vt.v->'a' else '{}'::jsonb end)
      from public.pee_archivi a
      join auth.users u on u.id = a.user_id
      cross join lateral (select a.data->'scheda'->'cg2'->'vetrina' as v) vt
     where (a.user_id = v_own
            or exists (select 1 from public.pee_piani_membri m
                        where m.piano_id = p_piano and m.ruolo = 'cotitolare' and m.email = lower(u.email)))
       and a.data->'scheda'->'cg2'->'piano'->>'id' = p_piano::text
       and a.data->'scheda'->'cg2'->'piano'->>'cond' = 'true'
       and jsonb_typeof(vt.v) = 'object'
       and octet_length(vt.v::text) <= 300000
       and ((a.meta->'cest') is null or (a.meta->'cest') = 'false'::jsonb or (a.meta->'cest') = 'null'::jsonb)
     order by a.updated_at desc;
end $$;

revoke all on function public.pee_percorso_cg_del_piano(uuid) from public, anon;
grant execute on function public.pee_percorso_cg_del_piano(uuid) to authenticated;


-- ════════ supabase_aggiornamento_4dicembre_risposte_delle_branche.sql ════════
-- 4 dicembre 2026 (sera) — «Le Branche rispondono al Piano di Gruppo»: ogni azione del Piano che nomina una Branca riceve la risposta del suo Capo Unità.
-- Da eseguire dopo gli script del 23 novembre (piani), 25 novembre (pee_norm) e 29 novembre (lettura dei piani). Rieseguibile. Non cambia e non cancella nessun dato esistente:
-- aggiunge una tabella nuova (chiusa) e quattro funzioni.
--
-- Come funziona
--   Nel Piano di Gruppo un'azione per l'Unità indica le Branche coinvolte (Lupetti e Lupette, Esploratori ed Esploratrici, Rover).
--   Il Capo Unità di quella Branca, nello stesso Gruppo e nella stessa Sezione del Piano, risponde una volta per Branca:
--     · «programmata»  (con il nome dell'attività e, se vuole, una data) · «fatta»  (idem) · «non riusciamo»  (con un motivo, obbligatorio).
--   Chi legge il Piano (titolare, co-titolari, collaboratori, lettori; e dopo la delibera gli adulti del Gruppo che già lo leggono) vede solo queste risposte,
--   cioè lo stato e quello che il Capo Unità ha scelto di scrivere. La programmazione dell'Unità resta dell'Unità: il Piano non la vede mai.
--   Risponde SOLO il Capo Unità della Branca (non il Vice, non il Senior, non il Capo Gruppo); gli altri leggono.
--   Si risponde solo a Piani di Gruppo «deliberati» o «approvati», e solo per azioni che nel Piano hanno «Unità» tra i «Chi» e quella Branca tra le Branche.
--   La tabella non si legge né si scrive direttamente: solo con queste funzioni.

create table if not exists public.pee_piani_risposte (
  id          uuid primary key default gen_random_uuid(),
  piano_id    uuid not null references public.pee_piani(id) on delete cascade,
  azione_id   text not null check (char_length(azione_id) between 1 and 60),
  branca      text not null check (branca in ('L', 'E', 'R')),
  stato       text not null check (stato in ('programmata', 'fatta', 'non_riusciamo')),
  attivita    text not null default '' check (char_length(attivita) <= 200),
  quando      date,
  motivo      text not null default '' check (char_length(motivo) <= 500),
  autore_id   uuid references auth.users(id) on delete set null,
  autore_nome text not null default '',
  updated_at  timestamptz not null default now(),
  unique (piano_id, azione_id, branca)
);
alter table public.pee_piani_risposte enable row level security;
revoke all on public.pee_piani_risposte from public, anon, authenticated;

-- chi può leggere le risposte di un Piano: chi ha un ruolo nel Piano, oppure (Piano di Gruppo deliberato/approvato) gli adulti dello stesso Gruppo e Sezione
create or replace function public.pee_piano_risposte_vedo(p uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select auth.uid() is not null and (
    public.pee_piano_ruolo(p) is not null
    or exists (
      select 1 from public.pee_piani pi
        join public.pee_profili ow on ow.user_id = pi.owner_id
        join public.pee_profili me on me.user_id = auth.uid()
       where pi.id = p and pi.tipo = 'gruppo' and pi.stato in ('deliberato', 'approvato')
         and me.ruolo in ('cg', 'vcg', 'cu', 'vcu', 'senior')
         and public.pee_norm(me.sezione) <> '' and public.pee_norm(me.sezione) = public.pee_norm(ow.sezione)
         and public.pee_norm(me.gruppo) <> '' and public.pee_norm(me.gruppo) = public.pee_norm(ow.gruppo)))
$$;

-- chi può rispondere per una Branca: il Capo Unità di quella Branca, stesso Gruppo e stessa Sezione di chi ha scritto il Piano
create or replace function public.pee_piano_risponde_per(p uuid, b text) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select auth.uid() is not null and exists (
    select 1 from public.pee_piani pi
      join public.pee_profili ow on ow.user_id = pi.owner_id
      join public.pee_profili me on me.user_id = auth.uid()
     where pi.id = p and pi.tipo = 'gruppo' and pi.stato in ('deliberato', 'approvato')
       and me.ruolo = 'cu' and me.branca = b and b in ('L', 'E', 'R')
       and public.pee_norm(me.sezione) <> '' and public.pee_norm(me.sezione) = public.pee_norm(ow.sezione)
       and public.pee_norm(me.gruppo) <> '' and public.pee_norm(me.gruppo) = public.pee_norm(ow.gruppo))
$$;

-- le risposte di un Piano
create or replace function public.pee_piano_risposte_lista(p_piano uuid)
returns table(azione_id text, branca text, stato text, attivita text, quando date, motivo text, autore_nome text, aggiornato timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  if not public.pee_piano_risposte_vedo(p_piano) then raise exception 'Non hai accesso a questo Piano.'; end if;
  return query
    select r.azione_id, r.branca, r.stato, r.attivita, r.quando, r.motivo, r.autore_nome, r.updated_at
      from public.pee_piani_risposte r where r.piano_id = p_piano order by r.azione_id, r.branca;
end $$;

-- scrive (o riscrive) la risposta della propria Branca a un'azione
create or replace function public.pee_piano_risposta_imposta(p_piano uuid, p_azione text, p_branca text, p_stato text, p_attivita text, p_quando date, p_motivo text)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_dati jsonb; v_att text; v_mot text; v_nome text;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  if not public.pee_piano_risponde_per(p_piano, p_branca) then
    raise exception 'Risponde il Capo Unità di questa Branca, per un Piano di Gruppo deliberato del suo Gruppo.';
  end if;
  select pi.data into v_dati from public.pee_piani pi where pi.id = p_piano;
  if not exists (
    select 1 from jsonb_array_elements(case when jsonb_typeof(v_dati->'azioni') = 'array' then v_dati->'azioni' else '[]'::jsonb end) e
     where e->>'id' = p_azione
       and jsonb_typeof(e->'chi') = 'array' and (e->'chi') ? 'unita'
       and jsonb_typeof(e->'branche') = 'array' and (e->'branche') ? p_branca) then
    raise exception 'Questa azione del Piano non riguarda la tua Branca.';
  end if;
  if p_stato not in ('programmata', 'fatta', 'non_riusciamo') then raise exception 'Scegli: programmata, fatta o non riusciamo.'; end if;
  v_att := left(btrim(coalesce(p_attivita, '')), 200); v_mot := left(btrim(coalesce(p_motivo, '')), 500);
  if p_stato in ('programmata', 'fatta') and char_length(v_att) < 2 then raise exception 'Scrivi il nome dell''attività.'; end if;
  if p_stato = 'non_riusciamo' and char_length(v_mot) < 3 then raise exception 'Scrivi il motivo: serve al Consiglio di Gruppo.'; end if;
  v_nome := coalesce(nullif(public.pee_mio_nome(), ''), split_part(coalesce(public.pee_my_email(), ''), '@', 1));
  insert into public.pee_piani_risposte(piano_id, azione_id, branca, stato, attivita, quando, motivo, autore_id, autore_nome, updated_at)
  values (p_piano, p_azione, p_branca, p_stato, case when p_stato = 'non_riusciamo' then '' else v_att end, case when p_stato = 'non_riusciamo' then null else p_quando end,
          v_mot, auth.uid(), v_nome, now())
  on conflict (piano_id, azione_id, branca) do update
    set stato = excluded.stato, attivita = excluded.attivita, quando = excluded.quando, motivo = excluded.motivo,
        autore_id = excluded.autore_id, autore_nome = excluded.autore_nome, updated_at = now();
end $$;

-- toglie la risposta della propria Branca (torna «nessuna risposta»)
create or replace function public.pee_piano_risposta_togli(p_piano uuid, p_azione text, p_branca text)
returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  if not public.pee_piano_risponde_per(p_piano, p_branca) then
    raise exception 'Risponde il Capo Unità di questa Branca, per un Piano di Gruppo deliberato del suo Gruppo.';
  end if;
  delete from public.pee_piani_risposte where piano_id = p_piano and azione_id = p_azione and branca = p_branca;
end $$;

revoke all on function public.pee_piano_risposte_vedo(uuid), public.pee_piano_risponde_per(uuid, text), public.pee_piano_risposte_lista(uuid),
  public.pee_piano_risposta_imposta(uuid, text, text, text, text, date, text), public.pee_piano_risposta_togli(uuid, text, text) from public, anon;
grant execute on function public.pee_piano_risposte_vedo(uuid), public.pee_piano_risponde_per(uuid, text), public.pee_piano_risposte_lista(uuid),
  public.pee_piano_risposta_imposta(uuid, text, text, text, text, date, text), public.pee_piano_risposta_togli(uuid, text, text) to authenticated;


-- ════════ supabase_aggiornamento_6dicembre_conflitto_piani.sql ════════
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

