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
