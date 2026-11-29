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
