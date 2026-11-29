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
