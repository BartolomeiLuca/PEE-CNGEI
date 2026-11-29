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
