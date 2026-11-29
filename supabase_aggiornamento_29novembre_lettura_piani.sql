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
