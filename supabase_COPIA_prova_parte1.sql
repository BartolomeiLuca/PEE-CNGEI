-- PEE CNGEI · COPIA DI PROVA · parte 1 di 4 · 6 dicembre 2026
-- Da eseguire in ordine (parte 1, 2, 3, 4) su un progetto Supabase NUOVO e VUOTO. Ogni parte si può rieseguire.
-- Contiene: supabase_setup.sql, tabella pee_profili (definizione dal database vero), supabase_aggiornamento_ruoli.sql, supabase_aggiornamento_cotitolari.sql, supabase_aggiornamento_12ottobre.sql, supabase_aggiornamento_tempo_reale.sql, supabase_archivio_nazionale.sql, supabase_mail_archivio.sql, supabase_mail_benvenuto.sql, supabase_aggiornamento_11novembre.sql, supabase_aggiornamento_12novembre.sql, supabase_aggiornamento_12novembre_archivio_osservative.sql, supabase_aggiornamento_giri.sql


-- ════════ supabase_setup.sql ════════
-- PEE CNGEI — archivio per utente e per anno
-- Da eseguire una sola volta: Supabase > SQL Editor > New query > incolla tutto > Run

create table if not exists public.pee_archivi (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  anno        int  not null,
  titolo      text not null,
  meta        jsonb not null default '{}'::jsonb,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, anno, titolo)
);

create index if not exists pee_archivi_user_anno on public.pee_archivi (user_id, anno);

-- ogni utente vede e modifica SOLO i propri progetti
alter table public.pee_archivi enable row level security;

drop policy if exists "pee_archivi: solo i miei" on public.pee_archivi;
create policy "pee_archivi: solo i miei" on public.pee_archivi
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- updated_at cambia solo quando cambia il contenuto (non quando si rinomina):
-- serve al controllo "versione più recente su un altro dispositivo"
create or replace function public.pee_touch_updated_at() returns trigger
language plpgsql as $$
begin
  if new.data is distinct from old.data then new.updated_at = now(); end if;
  return new;
end $$;

drop trigger if exists pee_archivi_touch on public.pee_archivi;
create trigger pee_archivi_touch before update on public.pee_archivi
  for each row execute function public.pee_touch_updated_at();

-- ══ Cronologia delle versioni (aggiunta) ══
create table if not exists public.pee_versioni (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  archivio_id  uuid not null references public.pee_archivi(id) on delete cascade,
  label        text not null default 'Versione',
  data         jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index if not exists pee_versioni_arch on public.pee_versioni (archivio_id, created_at desc);

alter table public.pee_versioni enable row level security;

drop policy if exists "pee_versioni: solo le mie" on public.pee_versioni;
create policy "pee_versioni: solo le mie" on public.pee_versioni
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.pee_archivi a where a.id = archivio_id and a.user_id = auth.uid())
  );


-- ══ Condivisione con i colleghi e suggerimenti (aggiunta) ══
-- Lo script si può rieseguire senza danni.

-- email dell'utente collegato, solo se l'indirizzo è stato confermato
create or replace function public.pee_my_email() returns text
language sql stable security definer set search_path = public, auth as $$
  select lower(email) from auth.users where id = auth.uid() and email_confirmed_at is not null
$$;

create table if not exists public.pee_membri (
  id           uuid primary key default gen_random_uuid(),
  archivio_id  uuid not null references public.pee_archivi(id) on delete cascade,
  owner_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  owner_email  text not null default '',
  email        text not null check (email = lower(email)),
  created_at   timestamptz not null default now(),
  unique (archivio_id, email)
);
create index if not exists pee_membri_email on public.pee_membri (email);

-- funzioni di appoggio (security definer) per evitare ricorsioni tra le policy
create or replace function public.pee_is_owner(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pee_archivi where id = a and user_id = auth.uid())
$$;
create or replace function public.pee_is_member(a uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.pee_membri m where m.archivio_id = a and m.email = public.pee_my_email())
$$;

alter table public.pee_membri enable row level security;

drop policy if exists "pee_membri: il proprietario gestisce" on public.pee_membri;
create policy "pee_membri: il proprietario gestisce" on public.pee_membri
  for all to authenticated
  using (public.pee_is_owner(archivio_id))
  with check (public.pee_is_owner(archivio_id) and owner_id = auth.uid());

drop policy if exists "pee_membri: vedo i miei inviti" on public.pee_membri;
create policy "pee_membri: vedo i miei inviti" on public.pee_membri
  for select to authenticated
  using (email = public.pee_my_email());

drop policy if exists "pee_membri: esco da un progetto" on public.pee_membri;
create policy "pee_membri: esco da un progetto" on public.pee_membri
  for delete to authenticated
  using (email = public.pee_my_email());

-- i colleghi invitati possono LEGGERE il progetto (mai modificarlo)
drop policy if exists "pee_archivi: condivisi con me" on public.pee_archivi;
create policy "pee_archivi: condivisi con me" on public.pee_archivi
  for select to authenticated
  using (public.pee_is_member(id));

create table if not exists public.pee_suggerimenti (
  id           uuid primary key default gen_random_uuid(),
  archivio_id  uuid not null references public.pee_archivi(id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autore_nome  text not null default '',
  percorso     text not null check (char_length(percorso) between 1 and 160),
  testo        text not null check (char_length(testo) between 1 and 2000),
  stato        text not null default 'nuovo' check (stato in ('nuovo','letto')),
  created_at   timestamptz not null default now()
);
-- per chi aveva già creato la tabella con il limite precedente (8 caratteri)
alter table public.pee_suggerimenti drop constraint if exists pee_suggerimenti_percorso_check;
alter table public.pee_suggerimenti add constraint pee_suggerimenti_percorso_check check (char_length(percorso) between 1 and 160);
create index if not exists pee_sugg_archivio on public.pee_suggerimenti (archivio_id);

alter table public.pee_suggerimenti enable row level security;

-- il proprietario vede tutti i suggerimenti; un collega vede solo i propri
drop policy if exists "pee_sugg: lettura" on public.pee_suggerimenti;
create policy "pee_sugg: lettura" on public.pee_suggerimenti
  for select to authenticated
  using (public.pee_is_owner(archivio_id) or (user_id = auth.uid() and public.pee_is_member(archivio_id)));

drop policy if exists "pee_sugg: scrive solo un collega invitato" on public.pee_suggerimenti;
create policy "pee_sugg: scrive solo un collega invitato" on public.pee_suggerimenti
  for insert to authenticated
  with check (user_id = auth.uid() and public.pee_is_member(archivio_id) and stato = 'nuovo');

drop policy if exists "pee_sugg: il proprietario segna letto" on public.pee_suggerimenti;
create policy "pee_sugg: il proprietario segna letto" on public.pee_suggerimenti
  for update to authenticated
  using (public.pee_is_owner(archivio_id))
  with check (public.pee_is_owner(archivio_id));

drop policy if exists "pee_sugg: elimina autore o proprietario" on public.pee_suggerimenti;
create policy "pee_sugg: elimina autore o proprietario" on public.pee_suggerimenti
  for delete to authenticated
  using (user_id = auth.uid() or public.pee_is_owner(archivio_id));

-- il proprietario può cambiare solo lo stato (letto / da rileggere), mai il testo
create or replace function public.pee_sugg_solo_stato() returns trigger
language plpgsql as $$
begin
  if new.testo is distinct from old.testo or new.percorso is distinct from old.percorso
     or new.autore_nome is distinct from old.autore_nome or new.user_id is distinct from old.user_id
     or new.archivio_id is distinct from old.archivio_id then
    raise exception 'Di un suggerimento si può cambiare solo lo stato';
  end if;
  return new;
end $$;
drop trigger if exists pee_sugg_stato on public.pee_suggerimenti;
create trigger pee_sugg_stato before update on public.pee_suggerimenti
  for each row execute function public.pee_sugg_solo_stato();

-- ── Gruppi noti per Sezione (suggerimenti nel campo "Gruppo"; base per la futura vista del Capo Gruppo) ──
create table if not exists public.pee_gruppi (
  sezione text not null,
  gruppo  text not null,
  creato  timestamptz not null default now(),
  primary key (sezione, gruppo)
);
alter table public.pee_gruppi enable row level security;
drop policy if exists "gruppi_leggi" on public.pee_gruppi;
create policy "gruppi_leggi" on public.pee_gruppi for select to anon, authenticated using (true);
drop policy if exists "gruppi_aggiungi" on public.pee_gruppi;
create policy "gruppi_aggiungi" on public.pee_gruppi for insert to authenticated
  with check (char_length(sezione) between 1 and 80 and char_length(gruppo) between 1 and 80);


-- ════════ tabella pee_profili (definizione dal database vero) ════════
-- profili (definizione presa dal database vero il 6/12/2026)
create table if not exists public.pee_profili (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nome text, ruolo text, branca text, sezione text, gruppo text, area_rcdf text,
  dashboard jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (area_rcdf is null or char_length(area_rcdf) <= 40),
  check (branca is null or branca = any (array['L','E','R'])),
  check (pg_column_size(dashboard) <= 20000),
  check (gruppo is null or char_length(gruppo) <= 80),
  check (nome is null or char_length(nome) <= 120),
  check (ruolo is null or ruolo = any (array['cu','vcu','cg','cds','senior','volontario','cos','coords','vcg','vcds','pres','tes','snr'])),
  check (sezione is null or char_length(sezione) <= 80)
);
alter table public.pee_profili enable row level security;
create or replace function public.pee_profili_touch() returns trigger language plpgsql as $f$
begin new.updated_at := now(); return new; end $f$;
drop trigger if exists pee_profili_touch on public.pee_profili;
create trigger pee_profili_touch before update on public.pee_profili for each row execute function public.pee_profili_touch();
drop policy if exists "pee_profili: solo il mio" on public.pee_profili;
create policy "pee_profili: solo il mio" on public.pee_profili for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ════════ supabase_aggiornamento_ruoli.sql ════════
-- PEE CNGEI — aggiornamento: ruoli dei colleghi invitati (lettore / co-titolare / collaboratore)
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run.
-- Si può rieseguire senza danni. Non cancella né modifica i dati esistenti:
-- chi è già stato invitato resta "lettore" (sola lettura + suggerimenti), come oggi.

-- 1. due colonne nuove negli inviti
alter table public.pee_membri add column if not exists ruolo    text not null default 'lettore';
alter table public.pee_membri add column if not exists visto_il timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pee_membri_ruolo_check') then
    alter table public.pee_membri add constraint pee_membri_ruolo_check
      check (ruolo in ('lettore','cotitolare','collaboratore'));
  end if;
end $$;

-- gli inviti già aperti prima di questo aggiornamento non devono comparire come "nuovi"
update public.pee_membri set visto_il = now() where visto_il is null and created_at < now() - interval '1 day';

-- 2. chi può modificare un progetto oltre a chi lo ha creato
create or replace function public.pee_can_edit(a uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.pee_membri m
                 where m.archivio_id = a and m.email = public.pee_my_email()
                   and m.ruolo in ('cotitolare','collaboratore'))
$$;

drop policy if exists "pee_archivi: modificano co-titolari e collaboratori" on public.pee_archivi;
create policy "pee_archivi: modificano co-titolari e collaboratori" on public.pee_archivi
  for update to authenticated
  using (public.pee_can_edit(id))
  with check (public.pee_can_edit(id));

-- chi non è il proprietario non può cambiare proprietario, anno o titolo
create or replace function public.pee_archivi_guard() returns trigger
language plpgsql as $$
begin
  if old.user_id is distinct from auth.uid() then
    if new.user_id is distinct from old.user_id
       or new.anno   is distinct from old.anno
       or new.titolo is distinct from old.titolo then
      raise exception 'Solo chi ha creato il progetto può cambiarne anno, titolo o proprietario';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists pee_archivi_guard on public.pee_archivi;
create trigger pee_archivi_guard before update on public.pee_archivi
  for each row execute function public.pee_archivi_guard();

-- 3. versioni precedenti: anche co-titolari e collaboratori le vedono e le salvano
drop policy if exists "pee_versioni: co-autori leggono" on public.pee_versioni;
create policy "pee_versioni: co-autori leggono" on public.pee_versioni
  for select to authenticated
  using (public.pee_can_edit(archivio_id));

drop policy if exists "pee_versioni: co-autori salvano" on public.pee_versioni;
create policy "pee_versioni: co-autori salvano" on public.pee_versioni
  for insert to authenticated
  with check (user_id = auth.uid() and public.pee_can_edit(archivio_id));

-- 4. "ho visto l'invito": l'invitato lo segna, senza poter cambiare il proprio ruolo
create or replace function public.pee_segna_visto(m uuid) returns void
language sql security definer set search_path = public, auth as $$
  update public.pee_membri set visto_il = now()
  where id = m and email = public.pee_my_email()
$$;
revoke all on function public.pee_segna_visto(uuid) from public;
grant execute on function public.pee_segna_visto(uuid) to authenticated;


-- ════════ supabase_aggiornamento_cotitolari.sql ════════
-- PEE CNGEI — aggiornamento: anche i co-titolari possono invitare (lettori e collaboratori)
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Un co-titolare vede chi ha accesso al progetto e può invitare o cambiare il ruolo di lettori e collaboratori.
-- Non può creare altri co-titolari né togliere l'accesso a un co-titolare: quello resta a chi ha creato il progetto.

create or replace function public.pee_is_cotitolare(a uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.pee_membri m
                 where m.archivio_id = a and m.email = public.pee_my_email() and m.ruolo = 'cotitolare')
$$;

drop policy if exists "pee_membri: i co-titolari vedono" on public.pee_membri;
create policy "pee_membri: i co-titolari vedono" on public.pee_membri
  for select to authenticated
  using (public.pee_is_cotitolare(archivio_id));

drop policy if exists "pee_membri: i co-titolari invitano" on public.pee_membri;
create policy "pee_membri: i co-titolari invitano" on public.pee_membri
  for insert to authenticated
  with check (public.pee_is_cotitolare(archivio_id) and ruolo in ('lettore','collaboratore'));

drop policy if exists "pee_membri: i co-titolari cambiano ruolo" on public.pee_membri;
create policy "pee_membri: i co-titolari cambiano ruolo" on public.pee_membri
  for update to authenticated
  using (public.pee_is_cotitolare(archivio_id) and ruolo <> 'cotitolare')
  with check (public.pee_is_cotitolare(archivio_id) and ruolo in ('lettore','collaboratore'));

drop policy if exists "pee_membri: i co-titolari tolgono l'accesso" on public.pee_membri;
create policy "pee_membri: i co-titolari tolgono l'accesso" on public.pee_membri
  for delete to authenticated
  using (public.pee_is_cotitolare(archivio_id) and ruolo <> 'cotitolare');


-- ════════ supabase_aggiornamento_12ottobre.sql ════════
-- PEE CNGEI — aggiornamento del 12 ottobre 2026: cambio email e suggerimenti per i co-titolari
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non cancella né modifica i dati esistenti.

-- 1. Cambio email: chi cambia l'indirizzo dell'account non perde i progetti condivisi con lui.
--    Prima della conferma l'app annota «vecchia → nuova» (solo per l'email già confermata di chi è collegato);
--    dopo la conferma gli inviti passano alla nuova email e chi ha il progetto lo vede in «Per te».
alter table public.pee_membri add column if not exists email_prima text;

create table if not exists public.pee_cambi_email (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  vecchia    text not null,
  nuova      text not null check (nuova = lower(nuova)),
  created_at timestamptz not null default now()
);
alter table public.pee_cambi_email enable row level security;
-- nessuna policy: la tabella si usa solo attraverso le due funzioni qui sotto

create or replace function public.pee_prepara_cambio_email(nuova text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v text := public.pee_my_email();
begin
  if v is null then raise exception 'Email non confermata'; end if;
  insert into public.pee_cambi_email (user_id, vecchia, nuova)
  values (auth.uid(), v, lower(trim(nuova)))
  on conflict (user_id) do update set vecchia = excluded.vecchia, nuova = excluded.nuova, created_at = now();
end $$;

create or replace function public.pee_completa_cambio_email() returns int
language plpgsql security definer set search_path = public, auth as $$
declare c record; v text := public.pee_my_email(); n int := 0;
begin
  if v is null then return 0; end if;
  select * into c from public.pee_cambi_email where user_id = auth.uid() and nuova = v;
  if not found then return 0; end if;
  -- se per lo stesso progetto c'è già un invito alla nuova email, tengo quello e tolgo il vecchio
  delete from public.pee_membri m where m.email = c.vecchia
    and exists (select 1 from public.pee_membri x where x.archivio_id = m.archivio_id and x.email = c.nuova);
  update public.pee_membri set email = c.nuova, email_prima = c.vecchia where email = c.vecchia;
  get diagnostics n = row_count;
  -- nei progetti che ho condiviso io, il mio indirizzo mostrato agli invitati
  update public.pee_membri set owner_email = replace(owner_email, c.vecchia, c.nuova) where owner_id = auth.uid();
  delete from public.pee_cambi_email where user_id = auth.uid();
  return n;
end $$;

revoke all on function public.pee_prepara_cambio_email(text) from public;
revoke all on function public.pee_completa_cambio_email() from public;
grant execute on function public.pee_prepara_cambio_email(text) to authenticated;
grant execute on function public.pee_completa_cambio_email() to authenticated;

-- 2. Suggerimenti: anche i co-titolari li leggono e li segnano come letti (come chi ha creato il progetto)
drop policy if exists "pee_sugg: lettura co-titolari" on public.pee_suggerimenti;
create policy "pee_sugg: lettura co-titolari" on public.pee_suggerimenti
  for select to authenticated
  using (public.pee_is_cotitolare(archivio_id));

drop policy if exists "pee_sugg: i co-titolari segnano letto" on public.pee_suggerimenti;
create policy "pee_sugg: i co-titolari segnano letto" on public.pee_suggerimenti
  for update to authenticated
  using (public.pee_is_cotitolare(archivio_id))
  with check (public.pee_is_cotitolare(archivio_id));


-- ════════ supabase_aggiornamento_tempo_reale.sql ════════
-- PEE CNGEI — aggiornamento: avvisi in tempo reale
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Fa arrivare subito all'app le modifiche fatte da un collega o da un altro dispositivo
-- (progetto aggiornato, suggerimenti nuovi, inviti e ruoli). Le regole di accesso restano le stesse:
-- ognuno riceve solo le notifiche delle righe che può già vedere.

do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['pee_archivi','pee_suggerimenti','pee_membri'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;


-- ════════ supabase_archivio_nazionale.sql ════════
-- PEE CNGEI — archivio nazionale delle attività (22 ottobre 2026)
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Crea solo la tabella nuova pee_archivio_nazionale: non tocca né cancella nessun dato esistente.
-- Finché non la lanci, nell'app «Proponi all'archivio nazionale» resta nascosto e «Cerca» cerca solo fra le tue attività.

create table if not exists public.pee_archivio_nazionale (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  autore_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  stato          text not null default 'in_attesa' check (stato in ('in_attesa','approvata','rifiutata')),
  approvata_il   timestamptz,
  approvata_da   text,
  titolo         text not null check (char_length(titolo) between 3 and 140),
  branca         text,
  ambito         text,
  percorso_id    text,
  percorso_nome  text,
  obiettivi      jsonb not null default '[]'::jsonb,
  idr            jsonb not null default '[]'::jsonb,
  tipi           jsonb not null default '[]'::jsonb,
  strumenti      jsonb not null default '[]'::jsonb,
  durata_min     integer,
  sede           text,
  funzionato     text,
  contenuto      jsonb not null default '{}'::jsonb
);

-- Dal 30 ottobre 2026 Supabase non dà più accesso automatico alle tabelle nuove: i permessi vanno dati qui.
grant select, insert, update, delete on public.pee_archivio_nazionale to authenticated;
grant select, insert, update, delete on public.pee_archivio_nazionale to service_role;

alter table public.pee_archivio_nazionale enable row level security;

drop policy if exists "an_leggi" on public.pee_archivio_nazionale;
create policy "an_leggi" on public.pee_archivio_nazionale for select to authenticated
  using ( stato = 'approvata' or autore_id = auth.uid() or lower(coalesce(auth.jwt() ->> 'email','')) = 'luca.bartolomei@cngei.it' );

drop policy if exists "an_proponi" on public.pee_archivio_nazionale;
create policy "an_proponi" on public.pee_archivio_nazionale for insert to authenticated
  with check ( autore_id = auth.uid() and stato = 'in_attesa' );

drop policy if exists "an_decidi" on public.pee_archivio_nazionale;
create policy "an_decidi" on public.pee_archivio_nazionale for update to authenticated
  using ( lower(coalesce(auth.jwt() ->> 'email','')) = 'luca.bartolomei@cngei.it' )
  with check ( lower(coalesce(auth.jwt() ->> 'email','')) = 'luca.bartolomei@cngei.it' );

drop policy if exists "an_togli" on public.pee_archivio_nazionale;
create policy "an_togli" on public.pee_archivio_nazionale for delete to authenticated
  using ( (autore_id = auth.uid() and stato <> 'approvata') or lower(coalesce(auth.jwt() ->> 'email','')) = 'luca.bartolomei@cngei.it' );

create index if not exists pee_an_stato_idx on public.pee_archivio_nazionale (stato, created_at desc);


-- ════════ supabase_mail_archivio.sql ════════
-- PEE CNGEI — avviso via mail quando arriva una proposta per l'archivio nazionale (9 novembre 2026)
-- A ogni nuova proposta (tabella pee_archivio_nazionale, stato «in_attesa») il database chiede a Brevo
-- di mandare una mail al referente dell'archivio: luca.bartolomei@cngei.it.
-- Usa la stessa chiave e lo stesso mittente della mail di benvenuto (vault: brevo_api_key, brevo_mittente):
-- se hai già eseguito supabase_mail_benvenuto.sql non serve altro.
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non tocca né cancella nessun dato. Se Brevo non risponde, la proposta si salva lo stesso (la mail semplicemente non parte).

create extension if not exists pg_net with schema extensions;

create or replace function public.pee_html(t text) returns text
language sql immutable as $fn$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$fn$;

create or replace function public.pee_mail_proposta() returns trigger
language plpgsql security definer set search_path = public, extensions, vault, auth as $fn$
declare
  chiave   text;
  mittente text;
  dest     text := 'luca.bartolomei@cngei.it';
  autore   text;
  corpo    text;
begin
  begin
    select decrypted_secret into chiave   from vault.decrypted_secrets where name = 'brevo_api_key';
    select decrypted_secret into mittente from vault.decrypted_secrets where name = 'brevo_mittente';
    if chiave is null or mittente is null then return new; end if;
    select coalesce(nullif(trim(u.raw_user_meta_data->>'nome'), '') || ' (' || u.email || ')', u.email)
      into autore from auth.users u where u.id = new.autore_id;

    corpo :=
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222;max-width:560px">'
      || '<h2 style="color:#1b5e42;margin:0 0 12px">Nuova proposta per l’archivio nazionale</h2>'
      || '<p><b>' || pee_html(new.titolo) || '</b></p>'
      || '<p style="background:#f1f8f4;border:1px solid #cfe6d8;border-radius:8px;padding:10px 14px;margin:14px 0">'
      || 'Proposta da: ' || pee_html(coalesce(autore, 'una persona registrata')) || '<br>'
      || coalesce('Branca: ' || pee_html(nullif(new.branca, '')) || '<br>', '')
      || coalesce('Percorso: ' || pee_html(nullif(new.percorso_nome, '')) || '<br>', '')
      || coalesce('Ambito: ' || pee_html(nullif(new.ambito, '')) || '<br>', '')
      || 'Arrivata il ' || to_char(new.created_at at time zone 'Europe/Rome', 'DD/MM/YYYY HH24:MI') || '</p>'
      || '<p>La trovi in PEE CNGEI, nell’archivio nazionale, fra le proposte <b>in attesa</b>: lì puoi leggerla, approvarla o rifiutarla.</p>'
      || '<p style="margin:18px 0"><a href="https://pee-app.it/" style="background:#1b5e42;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Apri PEE CNGEI</a></p>'
      || '<p style="color:#777;font-size:12px;margin-top:20px">Ricevi questa mail perché sei il referente dell’archivio nazionale di PEE CNGEI.</p>'
      || '</div>';

    perform net.http_post(
      url     := 'https://api.brevo.com/v3/smtp/email',
      headers := jsonb_build_object('api-key', chiave, 'Content-Type', 'application/json', 'accept', 'application/json'),
      body    := jsonb_build_object(
        'sender',      jsonb_build_object('name', 'PEE CNGEI', 'email', mittente),
        'to',          jsonb_build_array(jsonb_build_object('email', dest, 'name', 'Archivio nazionale PEE')),
        'subject',     'PEE CNGEI: nuova proposta per l’archivio — ' || left(new.titolo, 80),
        'htmlContent', corpo),
      timeout_milliseconds := 5000);
  exception when others then
    raise warning 'pee_mail_proposta: %', sqlerrm;
  end;
  return new;
end
$fn$;

drop trigger if exists pee_mail_proposta on public.pee_archivio_nazionale;
create trigger pee_mail_proposta after insert on public.pee_archivio_nazionale
  for each row when (new.stato = 'in_attesa') execute function public.pee_mail_proposta();


-- ════════ supabase_mail_benvenuto.sql ════════
-- PEE CNGEI — mail di benvenuto al primo accesso (spedita da Brevo)
-- Quando qualcuno crea l'account, il database chiede a Brevo di mandargli una mail con:
-- l'email con cui entrare, il link all'app, «Password dimenticata?» e gli eventuali inviti già ricevuti.
-- La password NON c'è: Supabase la conserva cifrata e non la conosce.
--
-- PRIMA (una volta sola), in Supabase › SQL Editor, esegui queste due righe con i TUOI dati
-- (la chiave API di Brevo e il mittente verificato in Brevo), poi esegui tutto il resto dello script:
--
--   select vault.create_secret('xkeysib-LA-TUA-CHIAVE', 'brevo_api_key');
--   select vault.create_secret('no-reply@iltuodominio.it', 'brevo_mittente');
--
-- Per cambiarli in seguito: select vault.update_secret((select id from vault.secrets where name = 'brevo_api_key'), 'nuova-chiave');
-- Il mittente non deve essere una casella vera (basta un indirizzo del dominio verificato in Brevo):
-- se qualcuno risponde, la risposta arriva a luca.bartolomei@cngei.it.
-- Si può rieseguire senza danni. Se Brevo non risponde, l'account si crea lo stesso (la mail semplicemente non parte).

create extension if not exists pg_net with schema extensions;

-- testo sicuro dentro l'HTML
create or replace function public.pee_html(t text) returns text
language sql immutable as $fn$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$fn$;

create or replace function public.pee_mail_benvenuto() returns trigger
language plpgsql security definer set search_path = public, extensions, vault as $fn$
declare
  chiave   text;
  mittente text;
  app      text := 'https://pee-app.it/';
  nome     text := nullif(trim(coalesce(new.raw_user_meta_data->>'nome', '')), '');
  inviti   text := '';
  corpo    text;
  r        record;
begin
  begin
    select decrypted_secret into chiave   from vault.decrypted_secrets where name = 'brevo_api_key';
    select decrypted_secret into mittente from vault.decrypted_secrets where name = 'brevo_mittente';
    if chiave is null or mittente is null or new.email is null then return new; end if;

    -- progetti a cui la persona era già stata invitata prima di creare l'account
    for r in
      select a.anno, a.titolo, m.owner_email, m.ruolo
      from public.pee_membri m join public.pee_archivi a on a.id = m.archivio_id
      where m.email = lower(new.email)
      order by m.created_at limit 5
    loop
      inviti := inviti || '<li><b>' || pee_html(r.anno::text || ' · ' || r.titolo) || '</b>'
        || coalesce(', da ' || pee_html(nullif(trim(split_part(r.owner_email, ' (', 1)), '')), '')
        || ' — come ' || case r.ruolo when 'cotitolare' then 'co-titolare' when 'collaboratore' then 'collaboratore' else 'lettore' end || '</li>';
    end loop;

    corpo :=
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222;max-width:560px">'
      || '<h2 style="color:#1b5e42;margin:0 0 12px">Ciao' || coalesce(' ' || pee_html(split_part(nome, ' ', 1)), '') || '!</h2>'
      || '<p>Il tuo account su <b>PEE CNGEI</b> è pronto. Ti accompagna nella Scheda di Programmazione Educativa Esperienziale e nell’organizzazione delle attività, per conto tuo o con il tuo staff.</p>'
      || '<p style="background:#f1f8f4;border:1px solid #cfe6d8;border-radius:8px;padding:10px 14px;margin:14px 0">'
      || 'Per entrare usa sempre questa email: <b>' || pee_html(new.email) || '</b><br>e la password che hai scelto quando hai creato l’account.</p>'
      || case when inviti <> '' then '<p><b>Ti aspettano già questi progetti condivisi con te:</b></p><ul style="padding-left:18px;margin:0 0 12px">' || inviti
           || '</ul><p>Li trovi in <b>Archivio › Condivisi con me</b>.</p>' else '' end
      || '<p style="margin:18px 0"><a href="' || app || '" style="background:#1b5e42;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Apri PEE CNGEI</a></p>'
      || '<p>Se dimentichi la password, nella schermata di accesso premi <b>«Password dimenticata?»</b>: ti arriva un link per sceglierne una nuova.</p>'
      || '<p>Dubbi o idee? Dentro l’app c’è <b>Suggerimenti?</b>: il messaggio arriva direttamente a chi la cura.</p>'
      || '<p style="color:#777;font-size:12px;margin-top:20px">Hai ricevuto questa mail perché è stato creato un account PEE CNGEI con questo indirizzo. Se non hai creato tu l’account, ignorala o scrivi a luca.bartolomei@cngei.it.</p>'
      || '</div>';

    perform net.http_post(
      url     := 'https://api.brevo.com/v3/smtp/email',
      headers := jsonb_build_object('api-key', chiave, 'Content-Type', 'application/json', 'accept', 'application/json'),
      body    := jsonb_build_object(
        'sender',      jsonb_build_object('name', 'PEE CNGEI', 'email', mittente),
        'replyTo',     jsonb_build_object('email', 'luca.bartolomei@cngei.it', 'name', 'PEE CNGEI'),
        'to',          jsonb_build_array(jsonb_build_object('email', new.email, 'name', coalesce(nome, new.email))),
        'subject',     'PEE CNGEI: il tuo account è pronto',
        'htmlContent', corpo),
      timeout_milliseconds := 5000);
  exception when others then
    -- mai bloccare la creazione dell'account per un problema della mail
    raise warning 'pee_mail_benvenuto: %', sqlerrm;
  end;
  return new;
end $fn$;

revoke all on function public.pee_mail_benvenuto() from public, anon, authenticated;

drop trigger if exists pee_mail_benvenuto on auth.users;
create trigger pee_mail_benvenuto after insert on auth.users
  for each row execute function public.pee_mail_benvenuto();

-- Per controllare gli invii (le ultime risposte di Brevo; 201 = mail accettata):
--   select id, status_code, content, created from net._http_response order by created desc limit 5;


-- ════════ supabase_aggiornamento_11novembre.sql ════════
-- PEE CNGEI — aggiornamento dell'11 novembre 2026: regole di accesso più strette (verifica di sicurezza)
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non cancella né modifica i dati esistenti. Funziona con l'app così com'è (sito principale e anteprima).

-- 1. Cestino: solo chi ha creato il progetto può metterlo nel cestino o toglierlo.
--    Prima un co-titolare o un collaboratore, chiamando il database direttamente, poteva segnare il progetto
--    «nel cestino da più di 30 giorni»: alla prima apertura l'app del titolare lo avrebbe cancellato per sempre.
--    Ora il segno del cestino resta com'era, senza errore (il salvataggio normale di un collaboratore non lo tocca).
create or replace function public.pee_archivi_guard() returns trigger
language plpgsql as $$
begin
  if old.user_id is distinct from auth.uid() then
    if new.user_id is distinct from old.user_id
       or new.anno   is distinct from old.anno
       or new.titolo is distinct from old.titolo then
      raise exception 'Solo chi ha creato il progetto può cambiarne anno, titolo o proprietario';
    end if;
    if (new.meta -> 'cest') is distinct from (old.meta -> 'cest') then
      new.meta := (coalesce(new.meta, '{}'::jsonb) - 'cest')
                  || case when old.meta ? 'cest' then jsonb_build_object('cest', old.meta -> 'cest') else '{}'::jsonb end;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists pee_archivi_guard on public.pee_archivi;
create trigger pee_archivi_guard before update on public.pee_archivi
  for each row execute function public.pee_archivi_guard();

-- 2. Inviti: un co-titolare può cambiare il ruolo (lettore/collaboratore), non l'indirizzo dell'invito,
--    né il progetto a cui si riferisce. Prima poteva riscrivere l'indirizzo di un invito esistente
--    (anche quello di un altro co-titolare, passando di fatto quel ruolo a un'altra persona).
--    Il cambio di email dell'account (funzione pee_completa_cambio_email) continua a funzionare.
create or replace function public.pee_membri_guard() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') and not public.pee_is_owner(old.archivio_id) then
    if new.email is distinct from old.email
       or new.archivio_id is distinct from old.archivio_id
       or new.owner_id is distinct from old.owner_id then
      raise exception 'Solo chi ha creato il progetto può cambiare l''indirizzo o il progetto di un invito';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists pee_membri_guard on public.pee_membri;
create trigger pee_membri_guard before update on public.pee_membri
  for each row execute function public.pee_membri_guard();

-- 3. Versioni precedenti.
--    a) chi ha creato il progetto vede (e può sfoltire) tutte le versioni, anche quelle salvate da co-titolari
--       e collaboratori: prima non le vedeva, e le versioni automatiche degli altri non venivano mai sfoltite;
--    b) chi non ha più accesso al progetto non vede più le versioni che aveva salvato lui
--       (sono copie intere del progetto).
drop policy if exists "pee_versioni: solo le mie" on public.pee_versioni;
create policy "pee_versioni: solo le mie" on public.pee_versioni
  for all to authenticated
  using (user_id = auth.uid() and (public.pee_is_owner(archivio_id) or public.pee_can_edit(archivio_id)))
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.pee_archivi a where a.id = archivio_id and a.user_id = auth.uid())
  );

drop policy if exists "pee_versioni: il titolare le vede tutte" on public.pee_versioni;
create policy "pee_versioni: il titolare le vede tutte" on public.pee_versioni
  for select to authenticated
  using (public.pee_is_owner(archivio_id));

drop policy if exists "pee_versioni: il titolare sfoltisce" on public.pee_versioni;
create policy "pee_versioni: il titolare sfoltisce" on public.pee_versioni
  for delete to authenticated
  using (public.pee_is_owner(archivio_id));


-- ════════ supabase_aggiornamento_12novembre.sql ════════
-- PEE CNGEI — aggiornamento del 12 novembre 2026: raccolta anonima delle parole (strumento «Crea le tue attività osservative»)
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non tocca nessun dato esistente: crea solo una tabella nuova.
--
-- A cosa serve: lo strumento propone i percorsi da osservare leggendo la domanda scritta da chi usa l'app.
-- Per migliorarlo servono le parole con cui le persone descrivono davvero i loro dubbi.
-- Vengono salvate SOLO se chi usa l'app spunta la casella (spenta di default):
--   · le radici delle parole (per esempio «litig», «guid», «iniziat»), in ordine alfabetico, senza frasi;
--   · il percorso che la persona ha scelto alla fine e la Branca.
-- Non si salva: il testo, i nomi (le parole scritte con la maiuscola sono scartate), l'account, il progetto, la data precisa.
-- Chi usa l'app può solo AGGIUNGERE righe: nessuno può leggerle, cambiarle o cancellarle dall'app.
-- Le righe si leggono solo da qui (Supabase > Table Editor > pee_radici) con il tuo accesso.

-- controllo di forma delle radici (un CHECK non può contenere una sottoquery, quindi serve una funzione)
create or replace function public.pee_radici_ok(r text[]) returns boolean
language sql immutable as $$
  select coalesce(bool_and(length(x) between 2 and 24 and x ~ '^[a-zàèéìòù'']+$'), true) from unnest(r) as x
$$;

create table if not exists public.pee_radici (
  id        bigint generated always as identity primary key,
  giorno    date not null default current_date,
  branca    text not null check (branca in ('L','E','R')),
  radici    text[] not null,
  percorso  text not null check (percorso ~ '^[PCS][1-8]$'),
  altri     text[] not null default '{}',
  -- limiti di forma, così nessuno può usare la tabella per salvare testi lunghi
  constraint pee_radici_nr   check (cardinality(radici) between 2 and 30),
  constraint pee_radici_len  check (public.pee_radici_ok(radici)),
  constraint pee_radici_alt  check (cardinality(altri) <= 4)
);

alter table public.pee_radici enable row level security;

drop policy if exists "radici_aggiungi" on public.pee_radici;
create policy "radici_aggiungi" on public.pee_radici for insert to authenticated with check (true);

-- nessuna policy di lettura, modifica o cancellazione: dall'app non si può fare altro che aggiungere
revoke all on public.pee_radici from anon, authenticated;
grant insert on public.pee_radici to authenticated;


-- ════════ supabase_aggiornamento_12novembre_archivio_osservative.sql ════════
-- PEE CNGEI — aggiornamento del 12 novembre 2026 (2): archivio nazionale anche per le attività osservative
-- Da eseguire UNA volta, DOPO supabase_archivio_nazionale.sql: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non tocca né cancella nessuna riga: aggiunge solo una colonna alla tabella esistente.
--
-- La colonna «genere» dice che cosa è la riga: 'att' = attività educativa (tutte quelle già presenti), 'oss' = attività osservativa.
-- Le regole di lettura, proposta e approvazione restano quelle di prima: una proposta è visibile agli altri solo dopo la tua approvazione.
-- Nota: finché il sito principale non viene aggiornato, una proposta osservativa APPROVATA vi comparirebbe come una normale attività.
-- Se vuoi evitarlo, approva le proposte osservative solo dopo il passaggio dell'anteprima al sito principale.

alter table public.pee_archivio_nazionale add column if not exists genere text not null default 'att';
alter table public.pee_archivio_nazionale drop constraint if exists pee_an_genere_ck;
alter table public.pee_archivio_nazionale add constraint pee_an_genere_ck check (genere in ('att','oss'));
create index if not exists pee_an_genere_idx on public.pee_archivio_nazionale (genere, stato, created_at desc);


-- ════════ supabase_aggiornamento_giri.sql ════════
-- PEE CNGEI — giri di revisione del Progetto Personale (12 novembre 2026)
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non tocca né cancella dati esistenti. Funziona solo con l'anteprima: il sito principale non usa queste tabelle.
--
-- Cosa aggiunge
--   pee_giri          copie congelate (immutabili, eliminabili dal titolare) del Progetto Personale: «Giro 1, 2, 3…», quanti ne servono
--   pee_giri_dest     a chi è stato condiviso un giro in app: revisore (Tutor, ICdF) oppure in copia (Capo Gruppo, CdS)
--   pee_giri_rev      note, stati, check-list ed esiti del revisore; «recepita» lo segna chi ha scritto il progetto
--   pee_revisori_ammessi / pee_config   funzione ancora in prova: vale solo per gli indirizzi in elenco,
--                     oppure per tutti se l'interruttore «revisori_aperto» è su «si»
-- I giri non stanno in pee_versioni: lì le copie vengono sfoltite, qui mai (si eliminano solo se il titolare lo decide).
-- Il revisore NON diventa membro del progetto (pee_membri): vede solo la copia del giro a cui è stato invitato.

-- ══ 1. Interruttore e elenco ammessi (nessun accesso diretto: solo tramite la funzione) ══
create table if not exists public.pee_config (
  chiave  text primary key,
  valore  text not null default ''
);
alter table public.pee_config enable row level security;
insert into public.pee_config(chiave, valore) values ('revisori_aperto', 'no') on conflict (chiave) do nothing;

create table if not exists public.pee_revisori_ammessi (
  email       text primary key check (email = lower(email)),
  created_at  timestamptz not null default now()
);
alter table public.pee_revisori_ammessi enable row level security;
insert into public.pee_revisori_ammessi(email) values ('luca.bartolomei@cngei.it') on conflict (email) do nothing;
-- (nessuna policy: né tester né revisori possono leggere o scrivere queste due tabelle)

-- sì/no: questo indirizzo può ricevere un giro come revisore?
create or replace function public.revisore_abilitato(em text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select valore = 'si' from public.pee_config where chiave = 'revisori_aperto'), false)
      or exists (select 1 from public.pee_revisori_ammessi where email = lower(coalesce(em, '')))
$$;
revoke all on function public.revisore_abilitato(text) from public, anon;
grant execute on function public.revisore_abilitato(text) to authenticated;

-- ══ 2. Giri congelati ══
create table if not exists public.pee_giri (
  id            uuid primary key default gen_random_uuid(),
  archivio_id   uuid not null references public.pee_archivi(id) on delete cascade,
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  n             int  not null default 0,   -- il database assegna il successivo; l'app può chiedere un numero più alto (giri storici già segnati a mano)
  sezioni       int[] not null default '{}',
  nomi_inclusi  boolean not null default true,
  nota          text not null default '' check (char_length(nota) <= 2000),
  meta          jsonb not null default '{}'::jsonb,   -- intestazione leggera (nome, titolo, Branca) per l'elenco di chi deve rivedere
  data          jsonb not null,
  created_at    timestamptz not null default now(),
  unique (archivio_id, n)
);
alter table public.pee_giri add column if not exists meta jsonb not null default '{}'::jsonb;
create index if not exists pee_giri_arch on public.pee_giri (archivio_id, n);
alter table public.pee_giri enable row level security;

-- numero progressivo assegnato dal database (nessun tetto); copia immutabile
create or replace function public.pee_giri_prima() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('pee_giri:' || new.archivio_id::text));
    select greatest(coalesce(max(n), 0) + 1, coalesce(new.n, 0)) into new.n from public.pee_giri where archivio_id = new.archivio_id;
    return new;
  end if;
  raise exception 'Un giro congelato non si modifica: per cambiare qualcosa crea un nuovo giro';
end $$;
drop trigger if exists pee_giri_ins on public.pee_giri;
create trigger pee_giri_ins before insert on public.pee_giri for each row execute function public.pee_giri_prima();
drop trigger if exists pee_giri_upd on public.pee_giri;
create trigger pee_giri_upd before update on public.pee_giri for each row execute function public.pee_giri_prima();

-- ══ 3. Destinatari ══
create table if not exists public.pee_giri_dest (
  id          uuid primary key default gen_random_uuid(),
  giro_id     uuid not null references public.pee_giri(id) on delete cascade,
  email       text not null check (email = lower(email) and char_length(email) <= 200),
  ruolo       text not null check (ruolo in ('revisore', 'copia')),
  nome        text not null default '' check (char_length(nome) <= 120),
  created_at  timestamptz not null default now(),
  unique (giro_id, email)
);
create index if not exists pee_giri_dest_email on public.pee_giri_dest (email);
alter table public.pee_giri_dest enable row level security;

create or replace function public.pee_giro_is_owner(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pee_giri where id = g and owner_id = auth.uid())
$$;
-- ruolo di chi è collegato rispetto a un giro: 'revisore' (solo se la funzione è aperta a lui), 'copia' o null
create or replace function public.pee_giro_ruolo(g uuid) returns text
language sql stable security definer set search_path = public, auth as $$
  select d.ruolo from public.pee_giri_dest d
   where d.giro_id = g and d.email = public.pee_my_email()
     and (d.ruolo = 'copia' or public.revisore_abilitato(d.email))
   limit 1
$$;
revoke all on function public.pee_giro_is_owner(uuid) from public, anon;
revoke all on function public.pee_giro_ruolo(uuid) from public, anon;
grant execute on function public.pee_giro_is_owner(uuid) to authenticated;
grant execute on function public.pee_giro_ruolo(uuid) to authenticated;

-- ══ 4. Regole di accesso: giri ══
drop policy if exists "pee_giri: il titolare crea" on public.pee_giri;
create policy "pee_giri: il titolare crea" on public.pee_giri
  for insert to authenticated
  with check (owner_id = auth.uid() and public.pee_is_owner(archivio_id));

drop policy if exists "pee_giri: lettura" on public.pee_giri;
create policy "pee_giri: lettura" on public.pee_giri
  for select to authenticated
  using (owner_id = auth.uid() or public.pee_giro_ruolo(id) is not null);
-- un giro non si modifica mai (nessuna regola di modifica); il titolare può però eliminarlo: sparisce con la sua copia,
-- le sue note e gli inviti (chi l'aveva ricevuto in app non lo vede più)
drop policy if exists "pee_giri: il titolare elimina" on public.pee_giri;
create policy "pee_giri: il titolare elimina" on public.pee_giri
  for delete to authenticated
  using (owner_id = auth.uid());

-- ══ 5. Regole di accesso: destinatari ══
drop policy if exists "pee_giri_dest: il titolare gestisce" on public.pee_giri_dest;
create policy "pee_giri_dest: il titolare gestisce" on public.pee_giri_dest
  for all to authenticated
  using (public.pee_giro_is_owner(giro_id))
  with check (
    public.pee_giro_is_owner(giro_id)
    and (ruolo <> 'revisore' or public.revisore_abilitato(email))   -- funzione in prova: il database rifiuta gli altri
  );

drop policy if exists "pee_giri_dest: vedo i miei" on public.pee_giri_dest;
create policy "pee_giri_dest: vedo i miei" on public.pee_giri_dest
  for select to authenticated
  using (email = public.pee_my_email());

-- ══ 6. Note, stati, check-list ed esiti ══
create table if not exists public.pee_giri_rev (
  id            uuid primary key default gen_random_uuid(),
  giro_id       uuid not null references public.pee_giri(id) on delete cascade,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autore_nome   text not null default '' check (char_length(autore_nome) <= 120),
  autore_ruolo  text not null default 'revisore' check (autore_ruolo in ('revisore', 'copia', 'titolare')),
  tipo          text not null check (tipo in ('nota', 'stato', 'check', 'esito')),
  chiave        text not null default '' check (char_length(chiave) <= 160),
  valore        text not null default '' check (char_length(valore) <= 40),
  testo         text not null default '' check (char_length(testo) <= 2000),
  registrata    boolean not null default false,   -- esito registrato a mano dal compilatore («registrata dal compilatore»)
  recepita      boolean not null default false,
  recepita_il   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (tipo <> 'stato' or valore in ('ok', 'rivedere', 'domanda', '')),
  check (tipo <> 'esito' or valore in ('da_integrare', 'chiarimenti', 'approva'))
);
-- check-list: sì / parzialmente / no (se la tabella è già stata creata con la versione precedente, si sostituisce la regola)
do $$ declare r record; begin
  for r in select conname from pg_constraint where conrelid = 'public.pee_giri_rev'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%''check''%' loop
    execute format('alter table public.pee_giri_rev drop constraint %I', r.conname);
  end loop;
  alter table public.pee_giri_rev add constraint pee_giri_rev_check_val check (tipo <> 'check' or valore in ('si', 'parz', 'no', ''));
end $$;
create index if not exists pee_giri_rev_giro on public.pee_giri_rev (giro_id);
-- stato, check ed esito: una riga per persona e per voce (si aggiorna); le note possono essere più d'una
create unique index if not exists pee_giri_rev_unica on public.pee_giri_rev (giro_id, user_id, tipo, chiave, autore_nome)
  where tipo <> 'nota';
alter table public.pee_giri_rev enable row level security;

drop policy if exists "pee_giri_rev: lettura" on public.pee_giri_rev;
create policy "pee_giri_rev: lettura" on public.pee_giri_rev
  for select to authenticated
  using (public.pee_giro_is_owner(giro_id) or (user_id = auth.uid() and public.pee_giro_ruolo(giro_id) is not null));

-- il revisore scrive tutto; chi è in copia solo note (come un lettore); il titolare solo esiti registrati a mano
drop policy if exists "pee_giri_rev: scrive" on public.pee_giri_rev;
create policy "pee_giri_rev: scrive" on public.pee_giri_rev
  for insert to authenticated
  with check (
    user_id = auth.uid() and recepita = false and (
      (public.pee_giro_ruolo(giro_id) = 'revisore' and autore_ruolo = 'revisore' and registrata = false)
      or (public.pee_giro_ruolo(giro_id) = 'copia' and autore_ruolo = 'copia' and tipo = 'nota' and registrata = false)
      or (public.pee_giro_is_owner(giro_id) and autore_ruolo = 'titolare' and tipo = 'esito' and registrata = true)
    )
  );

drop policy if exists "pee_giri_rev: modifica" on public.pee_giri_rev;
create policy "pee_giri_rev: modifica" on public.pee_giri_rev
  for update to authenticated
  using (user_id = auth.uid() or public.pee_giro_is_owner(giro_id))
  with check (user_id = auth.uid() or public.pee_giro_is_owner(giro_id));

drop policy if exists "pee_giri_rev: elimina" on public.pee_giri_rev;
create policy "pee_giri_rev: elimina" on public.pee_giri_rev
  for delete to authenticated
  using (user_id = auth.uid() or public.pee_giro_is_owner(giro_id));

-- chi scrive il progetto cambia solo «recepita»; chi ha scritto la nota non può segnarsi recepita da solo
create or replace function public.pee_giri_rev_guard() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.id is distinct from old.id or new.giro_id is distinct from old.giro_id or new.user_id is distinct from old.user_id
       or new.tipo is distinct from old.tipo or new.registrata is distinct from old.registrata
       or new.autore_ruolo is distinct from old.autore_ruolo then
      raise exception 'Questi campi non si cambiano';
    end if;
    if old.user_id = auth.uid() and not public.pee_giro_is_owner(old.giro_id) then
      -- l'autore (revisore) cambia il proprio contenuto ma non «recepita»
      -- se rivede ciò che aveva scritto, «recepita» si azzera: chi ha scritto il progetto deve rileggerlo
      if new.valore is distinct from old.valore or new.testo is distinct from old.testo then new.recepita := false; new.recepita_il := null;
      else new.recepita := old.recepita; new.recepita_il := old.recepita_il; end if;
      if public.pee_giro_ruolo(old.giro_id) is null then raise exception 'Non hai più accesso a questo giro'; end if;
    elsif public.pee_giro_is_owner(old.giro_id) and old.user_id is distinct from auth.uid() then
      -- il titolare cambia solo «recepita»
      new.autore_nome := old.autore_nome; new.chiave := old.chiave; new.valore := old.valore; new.testo := old.testo;
      if new.recepita is distinct from old.recepita then new.recepita_il := case when new.recepita then now() else null end; end if;
    end if;
    new.updated_at := now();
  end if;
  return new;
end $$;
drop trigger if exists pee_giri_rev_guard on public.pee_giri_rev;
create trigger pee_giri_rev_guard before update on public.pee_giri_rev for each row execute function public.pee_giri_rev_guard();

-- ── 13 novembre: giro «visto» (per il numero rosso di chi è in copia) e mail di avviso a chi riceve un giro in app ──
alter table public.pee_giri_dest add column if not exists visto_il timestamptz;
create or replace function public.pee_giro_visto(g uuid) returns void
language sql security definer set search_path = public as $fn$
  update public.pee_giri_dest set visto_il = coalesce(visto_il, now())
   where giro_id = g and email = public.pee_my_email();
$fn$;
revoke all on function public.pee_giro_visto(uuid) from public;
grant execute on function public.pee_giro_visto(uuid) to authenticated;

do $$ begin create extension if not exists pg_net with schema extensions; exception when others then null; end $$;
create or replace function public.pee_html(t text) returns text
language sql immutable as $fn$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$fn$;

-- mail di avviso (spedita da Brevo, stessa chiave e stesso mittente delle altre mail dell'app): solo il link, nessun contenuto del progetto
create or replace function public.pee_mail_giro() returns trigger
language plpgsql security definer set search_path = public, extensions, vault, auth as $fn$
declare
  chiave text; mittente text; g record; chi text; corpo text; ogg text; rev boolean := (new.ruolo = 'revisore');
begin
  begin
    select decrypted_secret into chiave   from vault.decrypted_secrets where name = 'brevo_api_key';
    select decrypted_secret into mittente from vault.decrypted_secrets where name = 'brevo_mittente';
    if chiave is null or mittente is null then return new; end if;
    select n, meta into g from public.pee_giri where id = new.giro_id;
    chi := coalesce(nullif(trim(g.meta->>'nome'), ''), 'Una persona');
    ogg := case when rev then 'PEE CNGEI: ' || left(chi, 60) || ' ti ha inviato un Progetto Personale da rivedere'
                         else 'PEE CNGEI: ' || left(chi, 60) || ' ti ha inviato in copia un Progetto Personale' end;
    corpo :=
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222;max-width:560px">'
      || '<h2 style="color:#1b5e42;margin:0 0 12px">' || case when rev then 'Un Progetto Personale da rivedere' else 'Un Progetto Personale in copia' end || '</h2>'
      || '<p><b>' || pee_html(chi) || '</b> ti ha inviato in PEE CNGEI il <b>Giro ' || coalesce(g.n, 0) || '</b>'
      || coalesce(' del progetto «' || pee_html(nullif(g.meta->>'titolo', '')) || '»', '') || '.</p>'
      || '<p>' || case when rev then 'Lo trovi nella pagina <b>Progetti</b>, sotto «Giri da rivedere»: puoi leggerlo e lasciare le tue osservazioni.'
                       else 'Lo trovi nella pagina <b>Progetti</b>, sotto «Giri da rivedere»: puoi leggerlo e lasciare dei suggerimenti.' end || '</p>'
      || '<p style="margin:18px 0"><a href="https://pee-app.it/anteprima/#progetti" style="background:#1b5e42;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Apri PEE CNGEI</a></p>'
      || '<p style="color:#555;font-size:13px">Se non hai ancora un account, creane uno con questo stesso indirizzo email (' || pee_html(new.email) || '): vedrai il giro appena entri.</p>'
      || '<p style="color:#777;font-size:12px;margin-top:20px">Questa mail non contiene il progetto, solo l’avviso.</p></div>';
    perform net.http_post(
      url     := 'https://api.brevo.com/v3/smtp/email',
      headers := jsonb_build_object('api-key', chiave, 'Content-Type', 'application/json', 'accept', 'application/json'),
      body    := jsonb_build_object('sender', jsonb_build_object('name', 'PEE CNGEI', 'email', mittente),
        'to', jsonb_build_array(jsonb_build_object('email', new.email)), 'subject', ogg, 'htmlContent', corpo),
      timeout_milliseconds := 5000);
  exception when others then
    raise warning 'pee_mail_giro: %', sqlerrm;
  end;
  return new;
end
$fn$;
drop trigger if exists pee_mail_giro on public.pee_giri_dest;
create trigger pee_mail_giro after insert on public.pee_giri_dest for each row execute function public.pee_mail_giro();

-- ══ 9. Dialogo per punto: risposte tra chi ha scritto il progetto e chi lo rivede ══
-- Un filo per ogni punto commentato (chiave) e per ogni revisore; resta uguale da un giro all'altro. Un solo livello: messaggi brevi, nessuna modifica.
create table if not exists public.pee_giri_msg (
  id            uuid primary key default gen_random_uuid(),
  archivio_id   uuid not null,
  rev_id        uuid not null references auth.users(id) on delete cascade,   -- il revisore con cui è il filo
  chiave        text not null check (char_length(chiave) <= 160),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autore_nome   text not null default '' check (char_length(autore_nome) <= 120),
  autore_ruolo  text not null check (autore_ruolo in ('revisore', 'titolare')),
  testo         text not null check (char_length(testo) between 1 and 600),
  created_at    timestamptz not null default now()
);
create index if not exists pee_giri_msg_arch on public.pee_giri_msg (archivio_id, created_at);
alter table public.pee_giri_msg enable row level security;

create or replace function public.pee_arch_revisore(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pee_giri g where g.archivio_id = a and public.pee_giro_ruolo(g.id) = 'revisore');
$$;
revoke all on function public.pee_arch_revisore(uuid) from public, anon;
grant execute on function public.pee_arch_revisore(uuid) to authenticated;

drop policy if exists "pee_giri_msg: lettura" on public.pee_giri_msg;
create policy "pee_giri_msg: lettura" on public.pee_giri_msg
  for select to authenticated
  using (public.pee_is_owner(archivio_id) or rev_id = auth.uid());

drop policy if exists "pee_giri_msg: scrive" on public.pee_giri_msg;
create policy "pee_giri_msg: scrive" on public.pee_giri_msg
  for insert to authenticated
  with check (
    user_id = auth.uid() and (
      (autore_ruolo = 'titolare' and public.pee_is_owner(archivio_id))
      or (autore_ruolo = 'revisore' and rev_id = auth.uid() and public.pee_arch_revisore(archivio_id))
    )
  );

drop policy if exists "pee_giri_msg: elimina" on public.pee_giri_msg;
create policy "pee_giri_msg: elimina" on public.pee_giri_msg
  for delete to authenticated
  using (user_id = auth.uid());

-- ══ 10. Una revisione sola per progetto: si apre al primo invio, si chiude quando il revisore approva ══
-- Il revisore è uno solo (Tutor o ICdF), scelto all'invio. Ogni punto commentato ha uno stato:
--   da_fare → (il compilatore) fatto oppure attesa (ha un dubbio) → (il revisore) confermato, oppure di nuovo da_fare.
-- «fase» dice a chi tocca: 'revisore' (legge) o 'compilatore' (lavora). Le copie congelate (pee_giri) restano: una all'invio e una a ogni «Ho finito».
create table if not exists public.pee_revisioni (
  id              uuid primary key default gen_random_uuid(),
  archivio_id     uuid not null references public.pee_archivi(id) on delete cascade,
  owner_id        uuid not null references auth.users(id) on delete cascade,
  revisore_email  text check (revisore_email is null or (revisore_email = lower(revisore_email) and char_length(revisore_email) <= 200)),
  stato           text not null default 'aperta' check (stato in ('aperta', 'chiusa')),
  fase            text not null default 'revisore' check (fase in ('revisore', 'compilatore')),
  esito           text check (esito is null or esito in ('approvata', 'storica')),
  primo_giro_id   uuid references public.pee_giri(id) on delete set null,
  ultimo_giro_id  uuid references public.pee_giri(id) on delete set null,
  nota_chiusura   text not null default '' check (char_length(nota_chiusura) <= 600),
  aperta_il       timestamptz not null default now(),
  chiusa_il       timestamptz,
  updated_at      timestamptz not null default now()
);
create unique index if not exists pee_revisioni_una_aperta on public.pee_revisioni (archivio_id) where stato = 'aperta';
create index if not exists pee_revisioni_arch on public.pee_revisioni (archivio_id, aperta_il);
alter table public.pee_revisioni enable row level security;

create table if not exists public.pee_revisioni_punto (
  revisione_id   uuid not null references public.pee_revisioni(id) on delete cascade,
  chiave         text not null check (char_length(chiave) <= 160),
  stato          text not null default 'da_fare' check (stato in ('da_fare', 'attesa', 'fatto', 'confermato')),
  nota           text not null default '' check (char_length(nota) <= 300),   -- una riga del compilatore: perché «fatto» senza modifiche, o la domanda
  aggiornato_da  uuid default auth.uid(),
  updated_at     timestamptz not null default now(),
  primary key (revisione_id, chiave)
);
alter table public.pee_revisioni_punto enable row level security;

-- chi è chi in una revisione: 'titolare', 'revisore' o null
create or replace function public.pee_rev_ruolo(r uuid) returns text
language sql stable security definer set search_path = public, auth as $$
  select case when v.owner_id = auth.uid() then 'titolare'
              when public.pee_arch_revisore(v.archivio_id) then 'revisore' end
    from public.pee_revisioni v where v.id = r
$$;
revoke all on function public.pee_rev_ruolo(uuid) from public, anon;
grant execute on function public.pee_rev_ruolo(uuid) to authenticated;

drop policy if exists "pee_revisioni: lettura" on public.pee_revisioni;
create policy "pee_revisioni: lettura" on public.pee_revisioni for select to authenticated using (public.pee_rev_ruolo(id) is not null);
drop policy if exists "pee_revisioni_punto: lettura" on public.pee_revisioni_punto;
create policy "pee_revisioni_punto: lettura" on public.pee_revisioni_punto for select to authenticated using (public.pee_rev_ruolo(revisione_id) is not null);
revoke insert, update, delete on public.pee_revisioni, public.pee_revisioni_punto from authenticated, anon;

-- al primo invio si apre la revisione; gli invii successivi (ogni «Ho finito») si agganciano a quella aperta
create or replace function public.pee_rev_dopo_giro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('pee_rev:' || new.archivio_id::text));
  if exists (select 1 from public.pee_revisioni where archivio_id = new.archivio_id and stato = 'aperta') then
    update public.pee_revisioni set ultimo_giro_id = new.id, updated_at = now() where archivio_id = new.archivio_id and stato = 'aperta';
  else
    insert into public.pee_revisioni (archivio_id, owner_id, primo_giro_id, ultimo_giro_id) values (new.archivio_id, new.owner_id, new.id, new.id);
  end if;
  return new;
end $$;
drop trigger if exists pee_rev_dopo_giro on public.pee_giri;
create trigger pee_rev_dopo_giro after insert on public.pee_giri for each row execute function public.pee_rev_dopo_giro();

-- il revisore è uno solo: lo fissa il primo invio, poi non si cambia (chi scrive dall'app; l'amministratore del database può correggere)
create or replace function public.pee_rev_dest_prima() returns trigger
language plpgsql security definer set search_path = public as $$
declare v public.pee_revisioni;
begin
  if new.ruolo <> 'revisore' then return new; end if;
  select r.* into v from public.pee_revisioni r join public.pee_giri g on g.archivio_id = r.archivio_id
   where g.id = new.giro_id and r.stato = 'aperta';
  if v.id is null then return new; end if;
  if v.revisore_email is null then
    update public.pee_revisioni set revisore_email = new.email, updated_at = now() where id = v.id;
  elsif v.revisore_email <> new.email and auth.uid() is not null then
    raise exception 'Il revisore di questa revisione è già stato scelto (%): per cambiarlo bisogna chiuderla', v.revisore_email;
  end if;
  return new;
end $$;
drop trigger if exists pee_rev_dest_prima on public.pee_giri_dest;
create trigger pee_rev_dest_prima before insert on public.pee_giri_dest for each row execute function public.pee_rev_dest_prima();

-- ogni commento del revisore su un punto diventa (o riapre) un punto da fare; la vecchia casella «recepita» muove lo stesso stato
create or replace function public.pee_rev_dopo_nota() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid; cur text;
begin
  if new.tipo <> 'nota' or new.autore_ruolo = 'titolare' then return new; end if;
  select r.id into v from public.pee_revisioni r join public.pee_giri g on g.archivio_id = r.archivio_id
   where g.id = new.giro_id and r.stato = 'aperta';
  if v is null then return new; end if;
  select stato into cur from public.pee_revisioni_punto where revisione_id = v and chiave = new.chiave;
  if new.testo = '' then return new; end if;
  if tg_op = 'INSERT' or old.testo is distinct from new.testo then
    insert into public.pee_revisioni_punto (revisione_id, chiave, stato, aggiornato_da) values (v, new.chiave, 'da_fare', new.user_id)
      on conflict (revisione_id, chiave) do update set stato = 'da_fare', nota = '', updated_at = now() where public.pee_revisioni_punto.stato <> 'da_fare';
  elsif new.recepita and not old.recepita and cur = 'da_fare' then
    update public.pee_revisioni_punto set stato = 'fatto', updated_at = now() where revisione_id = v and chiave = new.chiave;
  elsif not new.recepita and old.recepita and cur = 'fatto' then
    update public.pee_revisioni_punto set stato = 'da_fare', updated_at = now() where revisione_id = v and chiave = new.chiave;
  end if;
  return new;
end $$;
drop trigger if exists pee_rev_dopo_nota on public.pee_giri_rev;
create trigger pee_rev_dopo_nota after insert or update on public.pee_giri_rev for each row execute function public.pee_rev_dopo_nota();

-- azioni (le sole che cambiano gli stati)
create or replace function public.pee_rev_punto(r uuid, k text, s text, n text default '') returns void
language plpgsql security definer set search_path = public as $$
declare ru text := public.pee_rev_ruolo(r); v public.pee_revisioni; cur text;
begin
  select * into v from public.pee_revisioni where id = r;
  if ru is null or v.stato <> 'aperta' then raise exception 'Revisione non disponibile'; end if;
  select stato into cur from public.pee_revisioni_punto where revisione_id = r and chiave = k;
  if ru = 'titolare' then
    if s not in ('fatto', 'attesa') or cur is null then raise exception 'Azione non consentita'; end if;
    if cur = 'confermato' then raise exception 'Punto già confermato dal revisore'; end if;
  else
    if s not in ('da_fare', 'confermato') then raise exception 'Azione non consentita'; end if;
    if cur is null and s <> 'da_fare' then raise exception 'Punto inesistente'; end if;
  end if;
  insert into public.pee_revisioni_punto (revisione_id, chiave, stato, nota, aggiornato_da) values (r, k, s, left(coalesce(n, ''), 300), auth.uid())
    on conflict (revisione_id, chiave) do update set stato = excluded.stato, nota = case when excluded.nota <> '' then excluded.nota else public.pee_revisioni_punto.nota end, aggiornato_da = auth.uid(), updated_at = now();
  update public.pee_revisioni set updated_at = now() where id = r;
end $$;

create or replace function public.pee_rev_ho_finito(r uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pee_rev_ruolo(r) is distinct from 'titolare' then raise exception 'Solo chi ha scritto il progetto'; end if;
  if not exists (select 1 from public.pee_revisioni where id = r and stato = 'aperta' and fase = 'compilatore') then raise exception 'Non è il tuo turno'; end if;
  if exists (select 1 from public.pee_revisioni_punto where revisione_id = r and stato in ('da_fare', 'attesa')) then raise exception 'Ci sono ancora punti da fare o in attesa di risposta'; end if;
  update public.pee_revisioni set fase = 'revisore', updated_at = now() where id = r;
end $$;

create or replace function public.pee_rev_rimanda(r uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pee_rev_ruolo(r) is distinct from 'revisore' then raise exception 'Solo il revisore'; end if;
  if not exists (select 1 from public.pee_revisioni where id = r and stato = 'aperta' and fase = 'revisore') then raise exception 'Non è il tuo turno'; end if;
  if not exists (select 1 from public.pee_revisioni_punto where revisione_id = r and stato in ('da_fare', 'attesa')) then raise exception 'Nessun punto da riaprire: puoi approvare'; end if;
  update public.pee_revisioni set fase = 'compilatore', updated_at = now() where id = r;
end $$;

create or replace function public.pee_rev_approva(r uuid, n text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pee_rev_ruolo(r) is distinct from 'revisore' then raise exception 'Solo il revisore'; end if;
  if not exists (select 1 from public.pee_revisioni where id = r and stato = 'aperta' and fase = 'revisore') then raise exception 'Non è il tuo turno'; end if;
  if exists (select 1 from public.pee_revisioni_punto where revisione_id = r and stato <> 'confermato') then raise exception 'Ci sono punti non ancora confermati'; end if;
  update public.pee_revisioni set stato = 'chiusa', esito = 'approvata', nota_chiusura = left(coalesce(n, ''), 600), chiusa_il = now(), updated_at = now() where id = r;
end $$;
revoke all on function public.pee_rev_punto(uuid, text, text, text), public.pee_rev_ho_finito(uuid), public.pee_rev_rimanda(uuid), public.pee_rev_approva(uuid, text) from public, anon;
grant execute on function public.pee_rev_punto(uuid, text, text, text), public.pee_rev_ho_finito(uuid), public.pee_rev_rimanda(uuid), public.pee_rev_approva(uuid, text) to authenticated;

-- giri e commenti già esistenti: una revisione per progetto (chiusa se l'ultimo giro ha un esito, altrimenti aperta); nessun dato viene toccato
insert into public.pee_revisioni (archivio_id, owner_id, revisore_email, stato, fase, esito, primo_giro_id, ultimo_giro_id, aperta_il, chiusa_il)
select g.archivio_id, (array_agg(g.owner_id order by g.n))[1],
       (select d.email from public.pee_giri_dest d join public.pee_giri g2 on g2.id = d.giro_id where g2.archivio_id = g.archivio_id and d.ruolo = 'revisore' order by g2.n desc, d.created_at limit 1),
       case when x.chiusa then 'chiusa' else 'aperta' end, 'revisore', case when x.chiusa then 'storica' end,
       (array_agg(g.id order by g.n))[1], (array_agg(g.id order by g.n desc))[1], min(g.created_at), case when x.chiusa then max(g.created_at) end
  from public.pee_giri g
  cross join lateral (select exists (select 1 from public.pee_giri_rev e where e.tipo = 'esito' and e.giro_id = (select id from public.pee_giri where archivio_id = g.archivio_id order by n desc limit 1)) as chiusa) x
 where not exists (select 1 from public.pee_revisioni r where r.archivio_id = g.archivio_id)
 group by g.archivio_id, x.chiusa;

insert into public.pee_revisioni_punto (revisione_id, chiave, stato, aggiornato_da)
select distinct on (r.id, n.chiave) r.id, n.chiave,
       case when r.stato = 'chiusa' or n.recepita then (case when r.stato = 'chiusa' then 'confermato' else 'fatto' end) else 'da_fare' end, n.user_id
  from public.pee_revisioni r
  join public.pee_giri g on g.archivio_id = r.archivio_id
  join public.pee_giri_rev n on n.giro_id = g.id and n.tipo = 'nota' and n.testo <> '' and n.autore_ruolo <> 'titolare'
 order by r.id, n.chiave, n.updated_at desc
on conflict do nothing;

