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
