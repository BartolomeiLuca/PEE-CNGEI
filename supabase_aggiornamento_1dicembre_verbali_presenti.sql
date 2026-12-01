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
