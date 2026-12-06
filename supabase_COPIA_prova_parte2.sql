-- PEE CNGEI · COPIA DI PROVA · parte 2 di 4 · 6 dicembre 2026
-- Da eseguire in ordine (parte 1, 2, 3, 4) su un progetto Supabase NUOVO e VUOTO. Ogni parte si può rieseguire.
-- Contiene: supabase_aggiornamento_13novembre_mail_revisione.sql, supabase_aggiornamento_15novembre_turni.sql, supabase_aggiornamento_15novembre_turni_b.sql, supabase_aggiornamento_15novembre_turni_c.sql, supabase_aggiornamento_16novembre_inviti_owner.sql, supabase_aggiornamento_16novembre_ritira.sql, supabase_aggiornamento_17novembre_guardia_collaboratore.sql, supabase_aggiornamento_18novembre_revisione_solo_con_revisore.sql, supabase_aggiornamento_18novembre_mail_nome_revisore.sql, supabase_aggiornamento_20novembre_commissario.sql, supabase_aggiornamento_20novembre_risposte_pareri.sql, supabase_aggiornamento_23novembre_figure_profilo.sql, supabase_aggiornamento_23novembre_piani.sql, supabase_aggiornamento_24novembre_giri_piani.sql, supabase_aggiornamento_25novembre_nome_autore.sql, supabase_aggiornamento_25novembre_elenco_persone.sql


-- ════════ supabase_aggiornamento_13novembre_mail_revisione.sql ════════
-- PEE CNGEI — mail di avviso sui passaggi di turno della revisione (13/11/2026)
-- Si può rieseguire senza danni. Non tocca i dati. Se Brevo non risponde, il passaggio di turno avviene lo stesso.
-- Richiede i segreti brevo_api_key e brevo_mittente nel vault (gli stessi delle altre mail dell'app).
--  · «Rimanda al compilatore»  → mail a chi ha scritto il progetto: ci sono punti da sistemare
--  · «Approva»                 → mail a chi ha scritto il progetto: revisione approvata
--  · «Ho finito, può rileggere» → già coperto dalla mail «ti ha inviato un Progetto Personale» (nuova copia al revisore)
create or replace function public.pee_mail_revisione() returns trigger
language plpgsql security definer set search_path = public, extensions, vault, auth as $fn$
declare
  chiave text; mittente text; dest text; chi text; ogg text; msg text; corpo text; npt int;
begin
  begin
    if new.stato = 'chiusa' and old.stato is distinct from 'chiusa' and new.esito = 'approvata' then
      msg := 'ha <b>approvato</b> il tuo Progetto Personale: la revisione è chiusa.' || coalesce('<br>Nota: ' || pee_html(nullif(new.nota_chiusura, '')), '');
      ogg := 'PEE CNGEI: il tuo Progetto Personale è stato approvato';
    elsif new.stato = 'aperta' and new.fase = 'compilatore' and old.fase is distinct from 'compilatore' then
      select count(*) into npt from public.pee_revisioni_punto where revisione_id = new.id and stato in ('da_fare', 'attesa');
      msg := 'ti ha rimandato il progetto con <b>' || npt || ' ' || case when npt = 1 then 'punto' else 'punti' end || '</b> da sistemare o a cui rispondere.';
      ogg := 'PEE CNGEI: ci sono punti da sistemare nel tuo Progetto Personale';
    else
      return new;
    end if;
    select decrypted_secret into chiave   from vault.decrypted_secrets where name = 'brevo_api_key';
    select decrypted_secret into mittente from vault.decrypted_secrets where name = 'brevo_mittente';
    if chiave is null or mittente is null then return new; end if;
    select u.email into dest from auth.users u where u.id = new.owner_id;
    if dest is null then return new; end if;
    chi := coalesce(nullif(trim(new.revisore_email), ''), 'Chi rivede il tuo progetto');
    corpo :=
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222;max-width:560px">'
      || '<h2 style="color:#1b5e42;margin:0 0 12px">Aggiornamento sulla revisione</h2>'
      || '<p><b>' || pee_html(chi) || '</b> ' || msg || '</p>'
      || '<p style="margin:18px 0"><a href="https://pee-app.it/anteprima/" style="background:#1b5e42;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Apri PEE CNGEI</a></p>'
      || '<p style="color:#777;font-size:12px;margin-top:20px">Questa mail non contiene il progetto, solo l’avviso.</p></div>';
    perform net.http_post(
      url     := 'https://api.brevo.com/v3/smtp/email',
      headers := jsonb_build_object('api-key', chiave, 'Content-Type', 'application/json', 'accept', 'application/json'),
      body    := jsonb_build_object('sender', jsonb_build_object('name', 'PEE CNGEI', 'email', mittente),
        'to', jsonb_build_array(jsonb_build_object('email', dest)), 'subject', ogg, 'htmlContent', corpo),
      timeout_milliseconds := 5000);
  exception when others then
    raise warning 'pee_mail_revisione: %', sqlerrm;
  end;
  return new;
end
$fn$;
drop trigger if exists pee_mail_revisione on public.pee_revisioni;
create trigger pee_mail_revisione after update on public.pee_revisioni for each row execute function public.pee_mail_revisione();


-- ════════ supabase_aggiornamento_15novembre_turni.sql ════════
-- 15 novembre 2026 · Revisione a turni
-- 1) «Ho finito, può rileggere»: una domanda ancora aperta (stato «attesa») non blocca più l'invio; restano bloccanti solo i punti «da fare».
-- 2) I punti si cambiano solo nel proprio turno: il revisore solo quando tocca a lui, il compilatore solo quando tocca a lui.
-- Rieseguibile; non tocca nessun dato esistente.
create or replace function public.pee_rev_ho_finito(r uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pee_rev_ruolo(r) is distinct from 'titolare' then raise exception 'Solo chi ha scritto il progetto'; end if;
  if not exists (select 1 from public.pee_revisioni where id = r and stato = 'aperta' and fase = 'compilatore') then raise exception 'Non è il tuo turno'; end if;
  if exists (select 1 from public.pee_revisioni_punto where revisione_id = r and stato = 'da_fare') then raise exception 'Ci sono ancora punti da fare'; end if;
  update public.pee_revisioni set fase = 'revisore', updated_at = now() where id = r;
end $$;

create or replace function public.pee_rev_punto(r uuid, k text, s text, n text default '') returns void
language plpgsql security definer set search_path = public as $$
declare ru text := public.pee_rev_ruolo(r); v public.pee_revisioni; cur text;
begin
  select * into v from public.pee_revisioni where id = r;
  if ru is null or v.stato <> 'aperta' then raise exception 'Revisione non disponibile'; end if;
  select stato into cur from public.pee_revisioni_punto where revisione_id = r and chiave = k;
  if ru = 'titolare' then
    if v.fase <> 'compilatore' then raise exception 'Tocca al revisore'; end if;
    if s not in ('fatto', 'attesa') or cur is null then raise exception 'Azione non consentita'; end if;
    if cur = 'confermato' then raise exception 'Punto già confermato dal revisore'; end if;
  else
    if v.fase <> 'revisore' then raise exception 'Tocca al compilatore'; end if;
    if s not in ('da_fare', 'confermato') then raise exception 'Azione non consentita'; end if;
    if cur is null and s <> 'da_fare' then raise exception 'Punto inesistente'; end if;
  end if;
  insert into public.pee_revisioni_punto (revisione_id, chiave, stato, nota, aggiornato_da) values (r, k, s, left(coalesce(n, ''), 300), auth.uid())
    on conflict (revisione_id, chiave) do update set stato = excluded.stato, nota = case when excluded.nota <> '' then excluded.nota else public.pee_revisioni_punto.nota end, aggiornato_da = auth.uid(), updated_at = now();
  update public.pee_revisioni set updated_at = now() where id = r;
end $$;


-- ════════ supabase_aggiornamento_15novembre_turni_b.sql ════════
-- 15 novembre 2026 · Revisione a turni (parte B)
-- Il revisore può segnare «Visto» (stato confermato) anche un punto non richiesto da lui: serve per le modifiche che chi ha scritto il progetto fa fuori dalle richieste.
-- Sostituisce la funzione della parte A (rieseguibile, non tocca i dati).
create or replace function public.pee_rev_punto(r uuid, k text, s text, n text default '') returns void
language plpgsql security definer set search_path = public as $$
declare ru text := public.pee_rev_ruolo(r); v public.pee_revisioni; cur text;
begin
  select * into v from public.pee_revisioni where id = r;
  if ru is null or v.stato <> 'aperta' then raise exception 'Revisione non disponibile'; end if;
  select stato into cur from public.pee_revisioni_punto where revisione_id = r and chiave = k;
  if ru = 'titolare' then
    if v.fase <> 'compilatore' then raise exception 'Tocca al revisore'; end if;
    if s not in ('fatto', 'attesa') or cur is null then raise exception 'Azione non consentita'; end if;
    if cur = 'confermato' then raise exception 'Punto già confermato dal revisore'; end if;
  else
    if v.fase <> 'revisore' then raise exception 'Tocca al compilatore'; end if;
    if s not in ('da_fare', 'confermato') then raise exception 'Azione non consentita'; end if;
  end if;
  insert into public.pee_revisioni_punto (revisione_id, chiave, stato, nota, aggiornato_da) values (r, k, s, left(coalesce(n, ''), 300), auth.uid())
    on conflict (revisione_id, chiave) do update set stato = excluded.stato, nota = case when excluded.nota <> '' then excluded.nota else public.pee_revisioni_punto.nota end, aggiornato_da = auth.uid(), updated_at = now();
  update public.pee_revisioni set updated_at = now() where id = r;
end $$;


-- ════════ supabase_aggiornamento_15novembre_turni_c.sql ════════
-- 15 novembre 2026 · Revisione a turni (parte C)
-- Il revisore può riaprire una revisione già approvata, ma solo con una nota obbligatoria.
-- La revisione torna aperta e il turno resta al revisore (per segnare i punti da rifare e rimandarli). Rieseguibile, non tocca i dati.
create or replace function public.pee_rev_riapri(r uuid, n text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pee_rev_ruolo(r) is distinct from 'revisore' then raise exception 'Solo il revisore'; end if;
  if length(trim(coalesce(n, ''))) = 0 then raise exception 'Scrivi perché riapri la revisione'; end if;
  if not exists (select 1 from public.pee_revisioni where id = r and stato = 'chiusa' and esito = 'approvata') then raise exception 'La revisione non è approvata'; end if;
  if exists (select 1 from public.pee_revisioni x join public.pee_revisioni y on y.archivio_id = x.archivio_id and y.id <> x.id and y.stato = 'aperta' where x.id = r) then raise exception 'Per questo progetto c''è già un''altra revisione aperta'; end if;
  update public.pee_revisioni set stato = 'aperta', fase = 'revisore', esito = null, chiusa_il = null, nota_chiusura = left('Riaperta: ' || trim(n), 600), updated_at = now() where id = r;
end $$;
revoke all on function public.pee_rev_riapri(uuid, text) from public, anon;
grant execute on function public.pee_rev_riapri(uuid, text) to authenticated;


-- ════════ supabase_aggiornamento_16novembre_inviti_owner.sql ════════
-- PEE CNGEI — aggiornamento: nell'invito fatto da un co-titolare, "chi ha invitato" non può essere un altro utente
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non cancella né modifica i dati esistenti: l'app non cambia comportamento (owner_id vale già l'utente che invita);
-- si chiude solo la possibilità di scrivere a mano un owner_id diverso.

drop policy if exists "pee_membri: i co-titolari invitano" on public.pee_membri;
create policy "pee_membri: i co-titolari invitano" on public.pee_membri
  for insert to authenticated
  with check (
    public.pee_is_cotitolare(archivio_id)
    and ruolo in ('lettore','collaboratore')
    and owner_id = auth.uid()
  );


-- ════════ supabase_aggiornamento_16novembre_ritira.sql ════════
-- 16 novembre 2026 · Revisione a turni (parte D)
-- Il revisore può ritirare una richiesta che non ha ancora inviato (punto «da fare» nel suo turno).
-- Il punto viene tolto dall'elenco; il commento si svuota dall'app. Rieseguibile, non tocca altri dati.
create or replace function public.pee_rev_ritira(r uuid, k text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.pee_rev_ruolo(r) is distinct from 'revisore' then raise exception 'Solo il revisore'; end if;
  if not exists (select 1 from public.pee_revisioni where id = r and stato = 'aperta' and fase = 'revisore') then raise exception 'Non è il tuo turno'; end if;
  delete from public.pee_revisioni_punto where revisione_id = r and chiave = k and stato = 'da_fare';
  if not found then raise exception 'Questa richiesta non si può ritirare'; end if;
  update public.pee_revisioni set updated_at = now() where id = r;
end $$;
revoke all on function public.pee_rev_ritira(uuid, text) from public, anon;
grant execute on function public.pee_rev_ritira(uuid, text) to authenticated;


-- ════════ supabase_aggiornamento_17novembre_guardia_collaboratore.sql ════════
-- PEE CNGEI — aggiornamento 17/11: guardia sul server per il ruolo «collaboratore»
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non tocca né modifica i dati esistenti: aggiunge solo un controllo in scrittura.
--
-- Prima: le regole del collaboratore (può scrivere solo le parti affidate a lui) erano applicate solo
-- dall'interfaccia; chiamando direttamente l'API un collaboratore poteva riscrivere l'intero progetto.
-- Ora, quando a scrivere è un collaboratore (non chi ha creato il progetto, non un co-titolare):
--   1. il contenuto deve restare un oggetto JSON (niente cancellazioni totali o sostituzioni con altro);
--   2. nessuna voce di primo livello già presente può sparire;
--   3. restano com'erano i campi che definiscono il progetto: tipo di lavoro (MODE), fascia (FASCIA),
--      nome dell'Unità (UNIT_NAME), tipo e anno scout del progetto (scheda.tipoProgetto, scheda.annoScout).
-- Titolo, anno e proprietario erano già protetti (pee_archivi_guard).
-- Le parti affidate (attività, verifiche, calendario, osservazione) restano modificabili come prima.
--
-- Per tornare indietro: drop trigger if exists pee_archivi_guard_collab on public.pee_archivi;

create or replace function public.pee_archivi_guard_collab() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare
  k text;
begin
  -- esecuzioni dal pannello di Supabase (nessun utente collegato) e proprietario: nessun limite
  if auth.uid() is null or old.user_id = auth.uid() then return new; end if;
  -- solo per chi è collaboratore di questo progetto
  if not exists (select 1 from public.pee_membri m
                 where m.archivio_id = old.id and m.email = public.pee_my_email() and m.ruolo = 'collaboratore') then
    return new;
  end if;

  if new.data is null or jsonb_typeof(new.data) <> 'object' then
    raise exception 'Un collaboratore non può sostituire il contenuto del progetto';
  end if;

  if old.data is not null and jsonb_typeof(old.data) = 'object' then
    for k in select jsonb_object_keys(old.data) loop
      if not (new.data ? k) then
        raise exception 'Un collaboratore non può eliminare parti del progetto (%)', k;
      end if;
    end loop;
    foreach k in array array['MODE','FASCIA','UNIT_NAME'] loop
      if old.data->k is not null and jsonb_typeof(old.data->k) <> 'null' and new.data->k is distinct from old.data->k then
        raise exception 'Un collaboratore non può cambiare «%» del progetto', k;
      end if;
    end loop;
    foreach k in array array['tipoProgetto','annoScout'] loop
      if old.data->'scheda'->k is not null and jsonb_typeof(old.data->'scheda'->k) <> 'null'
         and new.data->'scheda'->k is distinct from old.data->'scheda'->k then
        raise exception 'Un collaboratore non può cambiare «%» del progetto', k;
      end if;
    end loop;
  end if;
  return new;
end $$;

drop trigger if exists pee_archivi_guard_collab on public.pee_archivi;
create trigger pee_archivi_guard_collab before update on public.pee_archivi
  for each row execute function public.pee_archivi_guard_collab();


-- ════════ supabase_aggiornamento_18novembre_revisione_solo_con_revisore.sql ════════
-- 18/11/2026 · La «revisione» (turno del revisore) si apre solo quando c'è davvero un revisore.
-- Prima: ogni giro congelato apriva una revisione, anche senza destinatari o con la sola mail, e il progetto restava in attesa di un revisore che non c'era.
-- Ora: congelare un giro non apre nulla; la revisione nasce quando si condivide un giro in app con un revisore (Tutor / ICdF). Nessun giro e nessun dato viene toccato.
-- ESEGUIRE IN DUE PARTI (A, poi B), come gli altri aggiornamenti.

-- ═══ PARTE A · le due funzioni ═══
create or replace function public.pee_rev_dopo_giro() returns trigger
language plpgsql security definer set search_path = public as $body$
begin
  perform pg_advisory_xact_lock(hashtext('pee_rev:' || new.archivio_id::text));
  update public.pee_revisioni set ultimo_giro_id = new.id, updated_at = now() where archivio_id = new.archivio_id and stato = 'aperta';
  return new;
end $body$;

create or replace function public.pee_rev_dest_prima() returns trigger
language plpgsql security definer set search_path = public as $body$
declare v public.pee_revisioni; g public.pee_giri;
begin
  if new.ruolo <> 'revisore' then return new; end if;
  select * into g from public.pee_giri where id = new.giro_id;
  if g.id is null then return new; end if;
  perform pg_advisory_xact_lock(hashtext('pee_rev:' || g.archivio_id::text));
  select * into v from public.pee_revisioni where archivio_id = g.archivio_id and stato = 'aperta';
  if v.id is null then
    insert into public.pee_revisioni (archivio_id, owner_id, revisore_email, primo_giro_id, ultimo_giro_id) values (g.archivio_id, g.owner_id, new.email, g.id, g.id);
  elsif v.revisore_email is null then
    update public.pee_revisioni set revisore_email = new.email, ultimo_giro_id = g.id, updated_at = now() where id = v.id;
  elsif v.revisore_email <> new.email and auth.uid() is not null then
    raise exception 'Il revisore di questa revisione è già stato scelto (%): per cambiarlo bisogna chiuderla', v.revisore_email;
  end if;
  return new;
end $body$;

-- ═══ PARTE B · pulizia: le revisioni rimaste aperte senza nessun revisore (nate da giri solo congelati) ═══
-- Non hanno punti né commenti (senza revisore nessuno può scriverne): si tolgono; i giri restano tutti.
delete from public.pee_revisioni v where v.stato = 'aperta' and v.revisore_email is null
  and not exists (select 1 from public.pee_revisioni_punto p where p.revisione_id = v.id);


-- ════════ supabase_aggiornamento_18novembre_mail_nome_revisore.sql ════════
-- PEE CNGEI — mail di avviso della revisione: nome di chi rivede al posto dell'indirizzo email; link a pee-app.it (18/11/2026)
-- Sostituisce la funzione del 13/11 (stessa logica, stessi destinatari). Rieseguibile.
-- Si può rieseguire senza danni. Non tocca i dati. Se Brevo non risponde, il passaggio di turno avviene lo stesso.
-- Richiede i segreti brevo_api_key e brevo_mittente nel vault (gli stessi delle altre mail dell'app).
--  · «Rimanda al compilatore»  → mail a chi ha scritto il progetto: ci sono punti da sistemare
--  · «Approva»                 → mail a chi ha scritto il progetto: revisione approvata
--  · «Ho finito, può rileggere» → già coperto dalla mail «ti ha inviato un Progetto Personale» (nuova copia al revisore)
create or replace function public.pee_mail_revisione() returns trigger
language plpgsql security definer set search_path = public, extensions, vault, auth as $fn$
declare
  chiave text; mittente text; dest text; chi text; ogg text; msg text; corpo text; npt int;
begin
  begin
    if new.stato = 'chiusa' and old.stato is distinct from 'chiusa' and new.esito = 'approvata' then
      msg := 'ha <b>approvato</b> il tuo Progetto Personale: la revisione è chiusa.' || coalesce('<br>Nota: ' || pee_html(nullif(new.nota_chiusura, '')), '');
      ogg := 'PEE CNGEI: il tuo Progetto Personale è stato approvato';
    elsif new.stato = 'aperta' and new.fase = 'compilatore' and old.fase is distinct from 'compilatore' then
      select count(*) into npt from public.pee_revisioni_punto where revisione_id = new.id and stato in ('da_fare', 'attesa');
      msg := 'ti ha rimandato il progetto con <b>' || npt || ' ' || case when npt = 1 then 'punto' else 'punti' end || '</b> da sistemare o a cui rispondere.';
      ogg := 'PEE CNGEI: ci sono punti da sistemare nel tuo Progetto Personale';
    else
      return new;
    end if;
    select decrypted_secret into chiave   from vault.decrypted_secrets where name = 'brevo_api_key';
    select decrypted_secret into mittente from vault.decrypted_secrets where name = 'brevo_mittente';
    if chiave is null or mittente is null then return new; end if;
    select u.email into dest from auth.users u where u.id = new.owner_id;
    if dest is null then return new; end if;
    -- il nome che chi rivede ha scritto nel suo profilo; se manca, l'indirizzo email; se manca anche quello, una frase neutra
    select nullif(trim(u.raw_user_meta_data->>'nome'), '') into chi from auth.users u where lower(u.email) = lower(new.revisore_email) limit 1;
    chi := coalesce(chi, nullif(trim(new.revisore_email), ''), 'Chi rivede il tuo progetto');
    corpo :=
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#222;max-width:560px">'
      || '<h2 style="color:#1b5e42;margin:0 0 12px">Aggiornamento sulla revisione</h2>'
      || '<p><b>' || pee_html(chi) || '</b> ' || msg || '</p>'
      || '<p style="margin:18px 0"><a href="https://pee-app.it/#progetti" style="background:#1b5e42;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Apri PEE CNGEI</a></p>'
      || '<p style="color:#777;font-size:12px;margin-top:20px">Questa mail non contiene il progetto, solo l’avviso.</p></div>';
    perform net.http_post(
      url     := 'https://api.brevo.com/v3/smtp/email',
      headers := jsonb_build_object('api-key', chiave, 'Content-Type', 'application/json', 'accept', 'application/json'),
      body    := jsonb_build_object('sender', jsonb_build_object('name', 'PEE CNGEI', 'email', mittente),
        'to', jsonb_build_array(jsonb_build_object('email', dest)), 'subject', ogg, 'htmlContent', corpo),
      timeout_milliseconds := 5000);
  exception when others then
    raise warning 'pee_mail_revisione: %', sqlerrm;
  end;
  return new;
end
$fn$;
drop trigger if exists pee_mail_revisione on public.pee_revisioni;
create trigger pee_mail_revisione after update on public.pee_revisioni for each row execute function public.pee_mail_revisione();

-- mail «ti ha inviato un Progetto Personale»: identica a prima, cambia solo il link (ora pee-app.it)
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
      || '<p style="margin:18px 0"><a href="https://pee-app.it/#progetti" style="background:#1b5e42;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Apri PEE CNGEI</a></p>'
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


-- ════════ supabase_aggiornamento_20novembre_commissario.sql ════════
-- PEE CNGEI — aggiornamento 20/11: nuovo ruolo «commissario» (Commissario di Sezione) per gli inviti
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non cancella né modifica nessun dato: allarga solo l'elenco dei ruoli ammessi in pee_membri.
--
-- Cosa cambia: chi ha creato il progetto può invitare una persona come «commissario».
-- Cosa NON cambia (volutamente, nessuna regola nuova):
--   · il commissario legge il progetto come ogni invitato, ma NON lo modifica (pee_can_edit conta solo co-titolari e collaboratori);
--   · può scrivere suggerimenti/pareri firmati (come ogni invitato) e vede solo i propri;
--   · un co-titolare NON può invitare un commissario (le sue regole ammettono solo lettore e collaboratore): lo invita solo chi ha creato il progetto.
-- Il sito principale, che non conosce questo ruolo, lo tratta come lettore (sola lettura): niente si rompe.
--

alter table public.pee_membri drop constraint if exists pee_membri_ruolo_check;
alter table public.pee_membri add constraint pee_membri_ruolo_check
  check (ruolo in ('lettore','cotitolare','collaboratore','commissario'));


-- ════════ supabase_aggiornamento_20novembre_risposte_pareri.sql ════════
-- PEE CNGEI — aggiornamento 20/11 (sera): il Capo Gruppo può rispondere a un suggerimento o a un parere
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non cancella né modifica nessun dato: aggiunge tre colonne vuote a pee_suggerimenti e allarga di poco la guardia sul testo.
--
-- Chi può rispondere: chi ha creato il progetto e i co-titolari (le stesse persone che già segnano un suggerimento come «letto»,
-- grazie alle regole di accesso che ci sono già: non se ne aggiunge nessuna).
-- Chi ha scritto il suggerimento (o il parere) vede la risposta, e solo sul proprio; gli altri invitati non vedono nulla in più.
-- Il testo, il nome di chi scrive e il percorso restano immodificabili, come prima.

alter table public.pee_suggerimenti add column if not exists risposta    text;
alter table public.pee_suggerimenti add column if not exists risposta_da text;
alter table public.pee_suggerimenti add column if not exists risposta_il timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pee_sugg_risposta_check') then
    alter table public.pee_suggerimenti add constraint pee_sugg_risposta_check
      check (risposta is null or char_length(risposta) between 1 and 2000);
  end if;
end $$;

create or replace function public.pee_sugg_solo_stato() returns trigger
language plpgsql as $$
begin
  if new.testo is distinct from old.testo or new.percorso is distinct from old.percorso
     or new.autore_nome is distinct from old.autore_nome or new.user_id is distinct from old.user_id
     or new.archivio_id is distinct from old.archivio_id then
    raise exception 'Di un suggerimento si può cambiare solo lo stato e la risposta';
  end if;
  -- la data della risposta la mette il database, non chi scrive
  if new.risposta is distinct from old.risposta then
    new.risposta_il := case when new.risposta is null then null else now() end;
    if new.risposta is null then new.risposta_da := null; end if;
  elsif new.risposta_il is distinct from old.risposta_il or new.risposta_da is distinct from old.risposta_da then
    raise exception 'La risposta si cambia scrivendo il testo della risposta';
  end if;
  return new;
end $$;


-- ════════ supabase_aggiornamento_23novembre_figure_profilo.sql ════════
-- PEE CNGEI — aggiornamento 23/11: nuove figure nel profilo
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non cancella né modifica nessun dato: allarga solo l'elenco dei ruoli ammessi in pee_profili.
--
-- Nuovi ruoli: 'cos' (Comitato di Sezione, con gli incarichi nel campo dashboard), 'coords' (Coordinatore Senior),
-- 'vcg' (Vice Capo Gruppo), 'vcds' (Vice Commissario di Sezione).
-- Quelli che c'erano restano: cu, vcu, cg, cds, senior, volontario.
-- Il sito principale non conosce i nuovi ruoli: li tratta come un ruolo qualsiasi senza Branca, senza rompere nulla.

alter table public.pee_profili drop constraint if exists pee_profili_ruolo_check;
alter table public.pee_profili add constraint pee_profili_ruolo_check
  check (ruolo is null or ruolo in ('cu','vcu','cg','cds','senior','volontario','cos','coords','vcg','vcds'));


-- ════════ supabase_aggiornamento_23novembre_piani.sql ════════
-- PEE CNGEI — piani (Piano di Gruppo, Progetto di Clan, Progetto di Sezione) — 23 novembre 2026
-- Da eseguire UNA volta: Supabase > SQL Editor > New query > incolla tutto > Run. Si può rieseguire senza danni.
-- Non tocca né cancella nessun dato esistente: aggiunge solo tabelle nuove. Il sito principale non le usa.
--
-- Cosa aggiunge
--   pee_piani           un documento per ogni piano (tipo: gruppo, clan o sezione), nel suo periodo di 3 o 4 anni
--   pee_piani_versioni  copie dello storico (verifiche annuali, delibere, aggiornamenti): non si modificano mai
--   pee_piani_membri    chi ha accesso a un piano, oltre a chi l'ha creato: lettore, collaboratore o co-titolare
--
-- Perché una tabella propria: chi viene invitato a un PROGETTO riceve l'intero progetto; chi viene invitato a un
-- PIANO vede solo il piano. Gli inviti ai piani sono separati da quelli ai progetti (pee_membri non cambia).
--
-- Ruoli nel piano
--   titolare       chi lo ha creato: tutto, compreso eliminarlo e invitare co-titolari
--   cotitolare     modifica tutto; invita lettori e collaboratori; non elimina il piano
--   collaboratore  modifica il contenuto (le «parti affidate» sono limitate dall'app, come per i progetti); non può
--                  cambiare titolo, periodo o stato, né cancellare parti del piano; non invita
--   lettore        legge soltanto (nessun suggerimento: i pareri si raccolgono in presenza)
--
-- Modifiche contemporanee: ogni salvataggio deve indicare la versione (rev) che ha letto. Se nel frattempo
-- qualcun altro ha salvato, il database rifiuta (codice 40001) e l'app ricarica: nessuno cancella il lavoro di un altro.
--
-- Per tornare indietro (solo se servisse): drop table public.pee_piani_versioni, public.pee_piani_membri, public.pee_piani cascade;

-- ══ 1. Piani ══
create table if not exists public.pee_piani (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  owner_email      text not null default '' check (char_length(owner_email) <= 200),
  tipo             text not null check (tipo in ('gruppo', 'clan', 'sezione')),
  titolo           text not null default '' check (char_length(titolo) <= 160),
  anno_inizio      int  not null check (anno_inizio between 2020 and 2100),
  durata           int  not null default 3 check (durata in (3, 4)),
  stato            text not null default 'bozza' check (stato in ('bozza', 'deliberato', 'approvato')),
  archivio_id      uuid references public.pee_archivi(id) on delete set null,   -- il progetto del titolare in cui il piano «appare»
  data             jsonb not null default '{}'::jsonb
                   check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 2000000),
  rev              int  not null default 1,
  updated_by       uuid references auth.users(id) on delete set null,
  updated_by_nome  text not null default '' check (char_length(updated_by_nome) <= 120),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists pee_piani_owner on public.pee_piani (owner_id);
create index if not exists pee_piani_archivio on public.pee_piani (archivio_id);
alter table public.pee_piani enable row level security;

-- ══ 2. Inviti ai piani ══
create table if not exists public.pee_piani_membri (
  id          uuid primary key default gen_random_uuid(),
  piano_id    uuid not null references public.pee_piani(id) on delete cascade,
  invitato_da uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email       text not null check (email = lower(email) and char_length(email) <= 200),
  ruolo       text not null default 'lettore' check (ruolo in ('lettore', 'collaboratore', 'cotitolare')),
  etichetta   text not null default '' check (char_length(etichetta) <= 60),   -- «Commissario», «Presidente», «Vice Capo Gruppo»…
  nome        text not null default '' check (char_length(nome) <= 120),
  visto_il    timestamptz,
  created_at  timestamptz not null default now(),
  unique (piano_id, email)
);
create index if not exists pee_piani_membri_email on public.pee_piani_membri (email);
alter table public.pee_piani_membri enable row level security;

-- ══ 3. Storico ══
create table if not exists public.pee_piani_versioni (
  id          uuid primary key default gen_random_uuid(),
  piano_id    uuid not null references public.pee_piani(id) on delete cascade,
  n           int  not null default 0,
  motivo      text not null default 'manuale' check (motivo in ('manuale', 'stato', 'verifica', 'aggiornamento', 'staffetta', 'auto')),
  nota        text not null default '' check (char_length(nota) <= 500),
  stato       text not null default 'bozza',
  autore_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autore_nome text not null default '' check (char_length(autore_nome) <= 120),
  data        jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 2000000),
  created_at  timestamptz not null default now(),
  unique (piano_id, n)
);
create index if not exists pee_piani_versioni_piano on public.pee_piani_versioni (piano_id, n);
alter table public.pee_piani_versioni enable row level security;

-- ══ 4. Funzioni di appoggio (evitano ricorsioni tra le regole) ══
create or replace function public.pee_piano_is_owner(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pee_piani where id = p and owner_id = auth.uid())
$$;
-- ruolo di chi è collegato: 'titolare', 'cotitolare', 'collaboratore', 'lettore' oppure null
create or replace function public.pee_piano_ruolo(p uuid) returns text
language sql stable security definer set search_path = public, auth as $$
  select case when exists (select 1 from public.pee_piani where id = p and owner_id = auth.uid()) then 'titolare'
              else (select m.ruolo from public.pee_piani_membri m where m.piano_id = p and m.email = public.pee_my_email() limit 1) end
$$;
create or replace function public.pee_piano_can_edit(p uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce(public.pee_piano_ruolo(p) in ('titolare', 'cotitolare', 'collaboratore'), false)
$$;
create or replace function public.pee_piano_is_cotitolare(p uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.pee_piani_membri m
                 where m.piano_id = p and m.email = public.pee_my_email() and m.ruolo = 'cotitolare')
$$;
create or replace function public.pee_mio_nome() returns text
language sql stable security definer set search_path = public, auth as $$
  select coalesce(nullif(trim(raw_user_meta_data->>'nome'), ''), '') from auth.users where id = auth.uid()
$$;
revoke all on function public.pee_piano_is_owner(uuid), public.pee_piano_ruolo(uuid), public.pee_piano_can_edit(uuid),
  public.pee_piano_is_cotitolare(uuid), public.pee_mio_nome() from public, anon;
grant execute on function public.pee_piano_is_owner(uuid), public.pee_piano_ruolo(uuid), public.pee_piano_can_edit(uuid),
  public.pee_piano_is_cotitolare(uuid), public.pee_mio_nome() to authenticated;

-- ══ 5. Controlli in scrittura sui piani ══
create or replace function public.pee_piani_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare
  k text;
  collab boolean := false;
begin
  if tg_op = 'INSERT' then
    new.rev := 1;
    new.created_at := now(); new.updated_at := now();
    if auth.uid() is not null then
      new.owner_id := auth.uid();
      new.owner_email := coalesce(public.pee_my_email(), '');
      new.updated_by := auth.uid();
      new.updated_by_nome := public.pee_mio_nome();
      if new.archivio_id is not null and not exists (select 1 from public.pee_archivi a where a.id = new.archivio_id and a.user_id = auth.uid()) then
        raise exception 'Il piano si può collegare solo a un tuo progetto';
      end if;
    end if;
    return new;
  end if;

  -- modifica: chi salva deve aver letto l'ultima versione
  if new.rev is distinct from old.rev then
    raise exception 'Il piano è stato modificato da un''altra persona: ricarica prima di salvare' using errcode = '40001';
  end if;
  new.rev := old.rev + 1;
  new.updated_at := now();
  new.created_at := old.created_at;
  if new.tipo is distinct from old.tipo then raise exception 'Il tipo di piano non si cambia'; end if;
  if new.owner_id is distinct from old.owner_id then raise exception 'Il piano ha un solo titolare: non si cambia da qui'; end if;

  if auth.uid() is null then return new; end if;   -- esecuzioni dal pannello di Supabase: nessun altro limite
  new.updated_by := auth.uid();
  new.updated_by_nome := public.pee_mio_nome();
  new.owner_email := old.owner_email;

  if new.archivio_id is distinct from old.archivio_id then
    if old.owner_id <> auth.uid() then raise exception 'Solo il titolare collega il piano a un progetto'; end if;
    if new.archivio_id is not null and not exists (select 1 from public.pee_archivi a where a.id = new.archivio_id and a.user_id = auth.uid()) then
      raise exception 'Il piano si può collegare solo a un tuo progetto';
    end if;
  end if;

  if old.owner_id <> auth.uid() then
    collab := exists (select 1 from public.pee_piani_membri m
                      where m.piano_id = old.id and m.email = public.pee_my_email() and m.ruolo = 'collaboratore');
  end if;
  if collab then
    if new.titolo is distinct from old.titolo or new.anno_inizio is distinct from old.anno_inizio
       or new.durata is distinct from old.durata or new.stato is distinct from old.stato then
      raise exception 'Un collaboratore non può cambiare titolo, periodo o stato del piano';
    end if;
    for k in select jsonb_object_keys(old.data) loop
      if not (new.data ? k) then
        raise exception 'Un collaboratore non può eliminare parti del piano (%)', k;
      end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists pee_piani_prima_ins on public.pee_piani;
create trigger pee_piani_prima_ins before insert on public.pee_piani for each row execute function public.pee_piani_prima();
drop trigger if exists pee_piani_prima_upd on public.pee_piani;
create trigger pee_piani_prima_upd before update on public.pee_piani for each row execute function public.pee_piani_prima();

-- storico: numero progressivo dal database, nessuna modifica dopo
create or replace function public.pee_piani_versioni_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('pee_piani_versioni:' || new.piano_id::text));
    select coalesce(max(n), 0) + 1 into new.n from public.pee_piani_versioni where piano_id = new.piano_id;
    new.created_at := now();
    if auth.uid() is not null then
      new.autore_id := auth.uid();
      new.autore_nome := public.pee_mio_nome();
    end if;
    return new;
  end if;
  raise exception 'Una versione dello storico non si modifica';
end $$;
drop trigger if exists pee_piani_versioni_ins on public.pee_piani_versioni;
create trigger pee_piani_versioni_ins before insert on public.pee_piani_versioni for each row execute function public.pee_piani_versioni_prima();
drop trigger if exists pee_piani_versioni_upd on public.pee_piani_versioni;
create trigger pee_piani_versioni_upd before update on public.pee_piani_versioni for each row execute function public.pee_piani_versioni_prima();

-- ══ 6. Regole di accesso: piani ══
drop policy if exists "pee_piani: creo i miei" on public.pee_piani;
create policy "pee_piani: creo i miei" on public.pee_piani
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "pee_piani: leggo i miei e quelli a cui sono invitato" on public.pee_piani;
create policy "pee_piani: leggo i miei e quelli a cui sono invitato" on public.pee_piani
  for select to authenticated
  using (owner_id = auth.uid() or public.pee_piano_ruolo(id) is not null);

drop policy if exists "pee_piani: modificano titolare, co-titolari e collaboratori" on public.pee_piani;
create policy "pee_piani: modificano titolare, co-titolari e collaboratori" on public.pee_piani
  for update to authenticated
  using (public.pee_piano_can_edit(id))
  with check (public.pee_piano_can_edit(id));

drop policy if exists "pee_piani: elimina il titolare" on public.pee_piani;
create policy "pee_piani: elimina il titolare" on public.pee_piani
  for delete to authenticated
  using (owner_id = auth.uid());

-- ══ 7. Regole di accesso: storico ══
drop policy if exists "pee_piani_versioni: leggono tutti gli invitati" on public.pee_piani_versioni;
create policy "pee_piani_versioni: leggono tutti gli invitati" on public.pee_piani_versioni
  for select to authenticated
  using (public.pee_piano_ruolo(piano_id) is not null);

drop policy if exists "pee_piani_versioni: salvano chi può modificare" on public.pee_piani_versioni;
create policy "pee_piani_versioni: salvano chi può modificare" on public.pee_piani_versioni
  for insert to authenticated
  with check (autore_id = auth.uid() and public.pee_piano_can_edit(piano_id));

drop policy if exists "pee_piani_versioni: elimina il titolare" on public.pee_piani_versioni;
create policy "pee_piani_versioni: elimina il titolare" on public.pee_piani_versioni
  for delete to authenticated
  using (public.pee_piano_is_owner(piano_id));

-- ══ 8. Regole di accesso: inviti ══
drop policy if exists "pee_piani_membri: il titolare gestisce" on public.pee_piani_membri;
create policy "pee_piani_membri: il titolare gestisce" on public.pee_piani_membri
  for all to authenticated
  using (public.pee_piano_is_owner(piano_id))
  with check (public.pee_piano_is_owner(piano_id) and invitato_da = auth.uid());

drop policy if exists "pee_piani_membri: vedo i miei inviti" on public.pee_piani_membri;
create policy "pee_piani_membri: vedo i miei inviti" on public.pee_piani_membri
  for select to authenticated
  using (email = public.pee_my_email());

drop policy if exists "pee_piani_membri: esco da un piano" on public.pee_piani_membri;
create policy "pee_piani_membri: esco da un piano" on public.pee_piani_membri
  for delete to authenticated
  using (email = public.pee_my_email());

drop policy if exists "pee_piani_membri: i co-titolari vedono" on public.pee_piani_membri;
create policy "pee_piani_membri: i co-titolari vedono" on public.pee_piani_membri
  for select to authenticated
  using (public.pee_piano_is_cotitolare(piano_id));

drop policy if exists "pee_piani_membri: i co-titolari invitano" on public.pee_piani_membri;
create policy "pee_piani_membri: i co-titolari invitano" on public.pee_piani_membri
  for insert to authenticated
  with check (public.pee_piano_is_cotitolare(piano_id) and ruolo in ('lettore', 'collaboratore') and invitato_da = auth.uid());

drop policy if exists "pee_piani_membri: i co-titolari cambiano ruolo" on public.pee_piani_membri;
create policy "pee_piani_membri: i co-titolari cambiano ruolo" on public.pee_piani_membri
  for update to authenticated
  using (public.pee_piano_is_cotitolare(piano_id) and ruolo <> 'cotitolare')
  with check (public.pee_piano_is_cotitolare(piano_id) and ruolo in ('lettore', 'collaboratore'));

drop policy if exists "pee_piani_membri: i co-titolari tolgono l'accesso" on public.pee_piani_membri;
create policy "pee_piani_membri: i co-titolari tolgono l'accesso" on public.pee_piani_membri
  for delete to authenticated
  using (public.pee_piano_is_cotitolare(piano_id) and ruolo <> 'cotitolare');

-- «ho visto l'invito»: l'invitato lo segna, senza poter cambiare il proprio ruolo
create or replace function public.pee_piano_segna_visto(m uuid) returns void
language sql security definer set search_path = public, auth as $$
  update public.pee_piani_membri set visto_il = now() where id = m and email = public.pee_my_email()
$$;
revoke all on function public.pee_piano_segna_visto(uuid) from public, anon;
grant execute on function public.pee_piano_segna_visto(uuid) to authenticated;

-- ══ 9. Permessi di base e avvisi in tempo reale ══
grant select, insert, update, delete on public.pee_piani, public.pee_piani_membri, public.pee_piani_versioni to authenticated;
grant all on public.pee_piani, public.pee_piani_membri, public.pee_piani_versioni to service_role;

do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['pee_piani', 'pee_piani_membri'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;


-- ════════ supabase_aggiornamento_24novembre_giri_piani.sql ════════
-- PEE CNGEI — giri di raccolta dei piani (Regia del Piano) — 24 novembre 2026
-- Da eseguire UNA volta, DOPO lo script del 23 novembre (piani): Supabase > SQL Editor > New query > incolla tutto > Run.
-- Si può rieseguire senza danni. Non tocca né cancella nessun dato esistente: aggiunge solo tabelle e funzioni nuove.
--
-- Cosa aggiunge
--   pee_piani_giri            un «giro» di raccolta per piano (apertura, scadenza, chiusura): lo vedono tutte le persone invitate al piano
--   pee_piani_contributi      carte di ambito e Carta di Unità, CON NOME; fino alla consegna le vede solo chi le scrive;
--                             dopo la consegna le altre persone le vedono solo dopo aver consegnato la propria o a giro chiuso
--   pee_piani_giri_persona    chi ha risposto al Mazzo persona (SENZA le risposte)
--   pee_piani_voci_anonime    le risposte del Mazzo persona (SENZA autore: nessun campo le collega a una persona; solo la data, non l'ora)
--   pee_piani_giri_registro   chi non ha risposto, fissato alla chiusura: lo vedono solo titolare e co-titolari
--
-- Anonimato: le risposte del Mazzo persona si scrivono solo con la funzione pee_piano_giro_persona, che le salva senza autore.
-- Si leggono solo a giro chiuso, solo da titolare e co-titolari, e solo se hanno risposto almeno 4 persone.
-- È anonima per le persone del Consiglio, non per chi amministra il database.
--
-- Per tornare indietro (solo se servisse): drop table public.pee_piani_giri_registro, public.pee_piani_voci_anonime,
--   public.pee_piani_giri_persona, public.pee_piani_contributi, public.pee_piani_giri cascade;

-- ══ 1. Giri ══
create table if not exists public.pee_piani_giri (
  id             uuid primary key default gen_random_uuid(),
  piano_id       uuid not null references public.pee_piani(id) on delete cascade,
  n              int  not null default 0,
  ritmo          text not null default 'standard' check (ritmo in ('rapido', 'standard', 'bivacco')),
  fase           text not null default 'giro1' check (fase in ('giro1', 'giro2')),
  stato          text not null default 'aperto' check (stato in ('aperto', 'chiuso')),
  scadenza       date,
  aperto_da      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aperto_il      timestamptz not null default now(),
  chiuso_il      timestamptz,
  chiusura_tipo  text check (chiusura_tipo in ('scadenza', 'anticipata', 'completa')),
  unique (piano_id, n)
);
create unique index if not exists pee_piani_giri_uno_aperto on public.pee_piani_giri (piano_id) where stato = 'aperto';
alter table public.pee_piani_giri enable row level security;

-- ══ 2. Contributi con nome (carte di ambito, Carta di Unità) ══
create table if not exists public.pee_piani_contributi (
  id            uuid primary key default gen_random_uuid(),
  giro_id       uuid not null references public.pee_piani_giri(id) on delete cascade,
  piano_id      uuid not null references public.pee_piani(id) on delete cascade,
  autore_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autore_nome   text not null default '' check (char_length(autore_nome) <= 120),
  tipo          text not null check (tipo in ('carte', 'unita')),
  data          jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 100000),
  consegnato    boolean not null default false,
  consegnato_il timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (giro_id, autore_id, tipo)
);
create index if not exists pee_piani_contributi_giro on public.pee_piani_contributi (giro_id);
alter table public.pee_piani_contributi enable row level security;

-- ══ 3. Mazzo persona: chi ha risposto (senza risposte) e risposte (senza autore) ══
create table if not exists public.pee_piani_giri_persona (
  id        uuid primary key default gen_random_uuid(),
  giro_id   uuid not null references public.pee_piani_giri(id) on delete cascade,
  piano_id  uuid not null references public.pee_piani(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  giorno    date not null default current_date,
  unique (giro_id, user_id)
);
alter table public.pee_piani_giri_persona enable row level security;

create table if not exists public.pee_piani_voci_anonime (
  id        uuid primary key default gen_random_uuid(),
  giro_id   uuid not null references public.pee_piani_giri(id) on delete cascade,
  piano_id  uuid not null references public.pee_piani(id) on delete cascade,
  q         text not null check (q in ('p1','p2','p3','p4','p5','p6','p7','p8')),
  scelta    text[] not null default '{}' check (cardinality(scelta) <= 8),
  testo     text not null default '' check (char_length(testo) <= 1500),
  giorno    date not null default current_date
);
create index if not exists pee_piani_voci_anonime_giro on public.pee_piani_voci_anonime (giro_id);
alter table public.pee_piani_voci_anonime enable row level security;

-- ══ 4. Registro della chiusura (chi non ha risposto): solo titolare e co-titolari ══
create table if not exists public.pee_piani_giri_registro (
  giro_id  uuid primary key references public.pee_piani_giri(id) on delete cascade,
  piano_id uuid not null references public.pee_piani(id) on delete cascade,
  data     jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 100000)
);
alter table public.pee_piani_giri_registro enable row level security;

-- ══ 5. Funzioni di appoggio ══
create or replace function public.pee_giro_piano(g uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select piano_id from public.pee_piani_giri where id = g
$$;
create or replace function public.pee_giro_aperto(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select stato = 'aperto' from public.pee_piani_giri where id = g), false)
$$;
-- chi coordina: titolare o co-titolare del piano
create or replace function public.pee_piano_coordina(p uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce(public.pee_piano_ruolo(p) in ('titolare', 'cotitolare'), false)
$$;
-- le carte degli altri si vedono dopo aver consegnato la propria, oppure a giro chiuso
create or replace function public.pee_giro_vedo_altri(g uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.pee_piani_giri gi where gi.id = g and gi.stato = 'chiuso')
      or exists (select 1 from public.pee_piani_contributi c
                 where c.giro_id = g and c.autore_id = auth.uid() and c.tipo = 'carte' and c.consegnato)
$$;
-- le risposte anonime si leggono a giro chiuso, con almeno 4 persone che hanno risposto
create or replace function public.pee_giro_persona_leggibile(g uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.pee_piani_giri gi where gi.id = g and gi.stato = 'chiuso')
     and (select count(*) from public.pee_piani_giri_persona x where x.giro_id = g) >= 4
$$;
revoke all on function public.pee_giro_piano(uuid), public.pee_giro_aperto(uuid), public.pee_piano_coordina(uuid),
  public.pee_giro_vedo_altri(uuid), public.pee_giro_persona_leggibile(uuid) from public, anon;
grant execute on function public.pee_giro_piano(uuid), public.pee_giro_aperto(uuid), public.pee_piano_coordina(uuid),
  public.pee_giro_vedo_altri(uuid), public.pee_giro_persona_leggibile(uuid) to authenticated;

-- ══ 6. Controlli in scrittura sui contributi ══
create or replace function public.pee_piani_contributi_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare gp uuid;
begin
  select piano_id into gp from public.pee_piani_giri where id = new.giro_id;
  if gp is null then raise exception 'Giro non trovato'; end if;
  new.piano_id := gp;
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := now();
    if auth.uid() is not null then
      new.autore_id := auth.uid();
      new.autore_nome := public.pee_mio_nome();
    end if;
  else
    new.created_at := old.created_at;
    new.giro_id := old.giro_id; new.autore_id := old.autore_id; new.autore_nome := old.autore_nome; new.tipo := old.tipo;
  end if;
  if new.consegnato then
    if tg_op = 'UPDATE' and old.consegnato then new.consegnato_il := old.consegnato_il;
    else new.consegnato_il := now(); end if;
  else
    new.consegnato_il := null;
  end if;
  return new;
end $$;
drop trigger if exists pee_piani_contributi_ins on public.pee_piani_contributi;
create trigger pee_piani_contributi_ins before insert on public.pee_piani_contributi for each row execute function public.pee_piani_contributi_prima();
drop trigger if exists pee_piani_contributi_upd on public.pee_piani_contributi;
create trigger pee_piani_contributi_upd before update on public.pee_piani_contributi for each row execute function public.pee_piani_contributi_prima();

-- ══ 7. Regole di accesso ══
drop policy if exists "giri: li vedono le persone del piano" on public.pee_piani_giri;
create policy "giri: li vedono le persone del piano" on public.pee_piani_giri
  for select to authenticated
  using (public.pee_piano_ruolo(piano_id) is not null);
-- nessuna regola di scrittura sui giri: si apre, si sposta la scadenza e si chiude solo con le funzioni qui sotto

drop policy if exists "contributi: leggo i miei e, dopo la consegna, quelli consegnati" on public.pee_piani_contributi;
create policy "contributi: leggo i miei e, dopo la consegna, quelli consegnati" on public.pee_piani_contributi
  for select to authenticated
  using (autore_id = auth.uid()
         or (consegnato and public.pee_piano_ruolo(piano_id) is not null and public.pee_giro_vedo_altri(giro_id)));

drop policy if exists "contributi: scrivo i miei a giro aperto" on public.pee_piani_contributi;
create policy "contributi: scrivo i miei a giro aperto" on public.pee_piani_contributi
  for insert to authenticated
  with check (autore_id = auth.uid()
              and public.pee_piano_ruolo(public.pee_giro_piano(giro_id)) is not null
              and public.pee_giro_aperto(giro_id));

drop policy if exists "contributi: modifico i miei a giro aperto" on public.pee_piani_contributi;
create policy "contributi: modifico i miei a giro aperto" on public.pee_piani_contributi
  for update to authenticated
  using (autore_id = auth.uid() and public.pee_giro_aperto(giro_id))
  with check (autore_id = auth.uid() and public.pee_giro_aperto(giro_id));

drop policy if exists "contributi: tolgo una mia bozza a giro aperto" on public.pee_piani_contributi;
create policy "contributi: tolgo una mia bozza a giro aperto" on public.pee_piani_contributi
  for delete to authenticated
  using (autore_id = auth.uid() and not consegnato and public.pee_giro_aperto(giro_id));

-- chi ha risposto al Mazzo persona (senza le risposte): lo vede chi coordina e ciascuno per sé; si scrive solo con la funzione
drop policy if exists "persona: vedo la mia risposta o coordino" on public.pee_piani_giri_persona;
create policy "persona: vedo la mia risposta o coordino" on public.pee_piani_giri_persona
  for select to authenticated
  using (user_id = auth.uid() or public.pee_piano_coordina(piano_id));

-- risposte anonime: a giro chiuso, almeno 4 persone, solo chi coordina; nessuna scrittura diretta
drop policy if exists "voci anonime: le leggono titolare e co-titolari" on public.pee_piani_voci_anonime;
create policy "voci anonime: le leggono titolare e co-titolari" on public.pee_piani_voci_anonime
  for select to authenticated
  using (public.pee_piano_coordina(piano_id) and public.pee_giro_persona_leggibile(giro_id));

drop policy if exists "registro: lo leggono titolare e co-titolari" on public.pee_piani_giri_registro;
create policy "registro: lo leggono titolare e co-titolari" on public.pee_piani_giri_registro
  for select to authenticated
  using (public.pee_piano_coordina(piano_id));

-- ══ 8. Funzioni: aprire, spostare la scadenza, chiudere, rispondere al Mazzo persona, vedere chi ha consegnato ══
create or replace function public.pee_piano_giro_apri(p uuid, ritmo_ text default 'standard', fase_ text default 'giro1', scadenza_ date default null)
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare gid uuid; nn int;
begin
  if not public.pee_piano_coordina(p) then raise exception 'Solo il titolare o un co-titolare apre un giro'; end if;
  if exists (select 1 from public.pee_piani_giri where piano_id = p and stato = 'aperto') then
    raise exception 'C''è già un giro aperto: chiudilo prima di aprirne un altro';
  end if;
  perform pg_advisory_xact_lock(hashtext('pee_piani_giri:' || p::text));
  select coalesce(max(n), 0) + 1 into nn from public.pee_piani_giri where piano_id = p;
  insert into public.pee_piani_giri (piano_id, n, ritmo, fase, scadenza, aperto_da)
    values (p, nn, ritmo_, fase_, scadenza_, auth.uid()) returning id into gid;
  return gid;
end $$;

create or replace function public.pee_piano_giro_scadenza(g uuid, scadenza_ date) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.pee_piano_coordina(public.pee_giro_piano(g)) then raise exception 'Solo il titolare o un co-titolare cambia la scadenza'; end if;
  update public.pee_piani_giri set scadenza = scadenza_ where id = g and stato = 'aperto';
end $$;

-- chi ha consegnato cosa, senza i contenuti: lo vede solo chi coordina (serve per sollecitare chi non ha ancora risposto)
create or replace function public.pee_piano_giro_stato(g uuid)
returns table (email text, nome text, etichetta text, ruolo text, carte boolean, unita boolean, persona boolean)
language plpgsql stable security definer set search_path = public, auth as $$
declare p uuid := public.pee_giro_piano(g);
begin
  if p is null or not public.pee_piano_coordina(p) then raise exception 'Solo il titolare o un co-titolare vede chi ha consegnato'; end if;
  return query
  with persone as (
    select u.id as uid, lower(u.email)::text as em,
           coalesce(nullif(trim(u.raw_user_meta_data->>'nome'), ''), '')::text as nm, ''::text as et, 'titolare'::text as ru
      from public.pee_piani pi join auth.users u on u.id = pi.owner_id where pi.id = p
    union all
    select (select id from auth.users x where lower(x.email) = m.email limit 1), m.email::text, m.nome::text, m.etichetta::text, m.ruolo::text
      from public.pee_piani_membri m where m.piano_id = p
  )
  select pe.em, pe.nm, pe.et, pe.ru,
         exists (select 1 from public.pee_piani_contributi c where c.giro_id = g and c.autore_id = pe.uid and c.tipo = 'carte' and c.consegnato),
         exists (select 1 from public.pee_piani_contributi c where c.giro_id = g and c.autore_id = pe.uid and c.tipo = 'unita' and c.consegnato),
         exists (select 1 from public.pee_piani_giri_persona x where x.giro_id = g and x.user_id = pe.uid)
    from persone pe order by pe.nm, pe.em;
end $$;

-- chiusura: il giro si chiude e il registro di chi non ha risposto resta solo a chi coordina
create or replace function public.pee_piano_giro_chiudi(g uuid, tipo_ text default 'anticipata') returns void
language plpgsql security definer set search_path = public, auth as $$
declare p uuid := public.pee_giro_piano(g); reg jsonb; n_persona int;
begin
  if p is null or not public.pee_piano_coordina(p) then raise exception 'Solo il titolare o un co-titolare chiude il giro'; end if;
  if not public.pee_giro_aperto(g) then raise exception 'Il giro è già chiuso'; end if;
  if tipo_ not in ('scadenza', 'anticipata', 'completa') then raise exception 'Tipo di chiusura non valido'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('email', s.email, 'nome', s.nome, 'etichetta', s.etichetta)) filter (where not s.carte), '[]'::jsonb)
    into reg from public.pee_piano_giro_stato(g) s;
  select count(*) into n_persona from public.pee_piani_giri_persona where giro_id = g;
  insert into public.pee_piani_giri_registro (giro_id, piano_id, data)
    values (g, p, jsonb_build_object(
      'chiuso_da', public.pee_mio_nome(), 'chiusura_tipo', tipo_, 'chiuso_il', now(),
      'senza_carte', reg,
      'senza_persona', (select coalesce(jsonb_agg(jsonb_build_object('email', s.email, 'nome', s.nome, 'etichetta', s.etichetta)) filter (where not s.persona), '[]'::jsonb) from public.pee_piano_giro_stato(g) s),
      'risposte_persona', n_persona))
    on conflict (giro_id) do nothing;
  update public.pee_piani_giri set stato = 'chiuso', chiuso_il = now(), chiusura_tipo = tipo_ where id = g;
end $$;

-- risposta al Mazzo persona: salva le risposte SENZA autore e segna solo che la persona ha risposto
create or replace function public.pee_piano_giro_persona(g uuid, voci jsonb) returns void
language plpgsql security definer set search_path = public, auth as $$
declare p uuid := public.pee_giro_piano(g); v jsonb; sc text[];
begin
  if p is null or public.pee_piano_ruolo(p) is null then raise exception 'Non hai accesso a questo piano'; end if;
  if not public.pee_giro_aperto(g) then raise exception 'Il giro è chiuso'; end if;
  if jsonb_typeof(voci) <> 'array' or jsonb_array_length(voci) > 8 then raise exception 'Risposte non valide'; end if;
  if exists (select 1 from public.pee_piani_giri_persona where giro_id = g and user_id = auth.uid()) then
    raise exception 'Hai già risposto: le risposte anonime non si modificano';
  end if;
  insert into public.pee_piani_giri_persona (giro_id, piano_id, user_id) values (g, p, auth.uid());
  for v in select * from jsonb_array_elements(voci) loop
    select coalesce(array_agg(x), '{}') into sc from jsonb_array_elements_text(coalesce(v->'scelta', '[]'::jsonb)) x;
    if cardinality(sc) > 0 or coalesce(btrim(v->>'testo'), '') <> '' then
      insert into public.pee_piani_voci_anonime (giro_id, piano_id, q, scelta, testo)
        values (g, p, v->>'q', sc, left(coalesce(v->>'testo', ''), 1500));
    end if;
  end loop;
end $$;
revoke all on function public.pee_piano_giro_apri(uuid, text, text, date), public.pee_piano_giro_scadenza(uuid, date),
  public.pee_piano_giro_stato(uuid), public.pee_piano_giro_chiudi(uuid, text), public.pee_piano_giro_persona(uuid, jsonb) from public, anon;
grant execute on function public.pee_piano_giro_apri(uuid, text, text, date), public.pee_piano_giro_scadenza(uuid, date),
  public.pee_piano_giro_stato(uuid), public.pee_piano_giro_chiudi(uuid, text), public.pee_piano_giro_persona(uuid, jsonb) to authenticated;

-- ══ 9. Permessi di base e avvisi in tempo reale ══
grant select on public.pee_piani_giri, public.pee_piani_giri_persona, public.pee_piani_voci_anonime, public.pee_piani_giri_registro to authenticated;
grant select, insert, update, delete on public.pee_piani_contributi to authenticated;
grant all on public.pee_piani_giri, public.pee_piani_contributi, public.pee_piani_giri_persona,
  public.pee_piani_voci_anonime, public.pee_piani_giri_registro to service_role;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pee_piani_giri') then
    alter publication supabase_realtime add table public.pee_piani_giri;
  end if;
end $$;


-- ════════ supabase_aggiornamento_25novembre_nome_autore.sql ════════
-- 25/11/2026 · Il nome sulle carte segue il nome che la persona ha nel profilo, finché il giro è aperto.
-- Prima il nome veniva fissato alla prima consegna e non cambiava più. Ora, quando chi ha scritto la carta
-- la salva di nuovo (e il giro è ancora aperto), il nome si aggiorna. Le carte già consegnate restano com'erano
-- finché la persona non le salva di nuovo; il secondo comando in fondo le allinea subito.
-- Si può rieseguire senza danni.

create or replace function public.pee_piani_contributi_prima() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare gp uuid; nn text;
begin
  select piano_id into gp from public.pee_piani_giri where id = new.giro_id;
  if gp is null then raise exception 'Giro non trovato'; end if;
  new.piano_id := gp;
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := now();
    if auth.uid() is not null then
      new.autore_id := auth.uid();
      new.autore_nome := public.pee_mio_nome();
    end if;
  else
    new.created_at := old.created_at;
    new.giro_id := old.giro_id; new.autore_id := old.autore_id; new.tipo := old.tipo;
    nn := '';
    if auth.uid() is null then nn := new.autore_nome;               -- lanciato dall'editor SQL (non da una persona): si lascia com'è
    elsif auth.uid() = old.autore_id then nn := public.pee_mio_nome(); end if;
    new.autore_nome := case when nn <> '' then nn else old.autore_nome end;
  end if;
  if new.consegnato then
    if tg_op = 'UPDATE' and old.consegnato then new.consegnato_il := old.consegnato_il;
    else new.consegnato_il := now(); end if;
  else
    new.consegnato_il := null;
  end if;
  return new;
end $$;

-- allinea subito i nomi sulle carte dei giri ancora aperti
update public.pee_piani_contributi c
   set autore_nome = left(trim(u.raw_user_meta_data->>'nome'), 120)
  from auth.users u, public.pee_piani_giri g
 where u.id = c.autore_id and g.id = c.giro_id and g.stato = 'aperto'
   and coalesce(trim(u.raw_user_meta_data->>'nome'), '') <> ''
   and c.autore_nome is distinct from left(trim(u.raw_user_meta_data->>'nome'), 120);


-- ════════ supabase_aggiornamento_25novembre_elenco_persone.sql ════════
-- PEE CNGEI — 25/11/2026 — Elenco delle persone iscritte (per Gruppo e per Sezione), per invitarle ai piani
-- Non modifica né cancella nessun dato: aggiunge solo due funzioni. Si può rieseguire.
-- Chi può chiamarla e cosa vede:
--   'gruppo'  → Capo Gruppo / Vice Capo Gruppo: le persone del proprio Gruppo + le figure di Sezione
--   'sezione' → Commissario (ruolo Commissario o incarico Commissario nel Comitato) / Vice Commissario: le figure del Gruppo e di Sezione
--   'clan'    → Coordinatore Senior: le figure di Sezione e i Capi Gruppo (il Progetto di Clan va alla Sezione)
-- Il confronto di Gruppo e Sezione ignora maiuscole, spazi doppi e accenti, ma i campi restano autodichiarati dal profilo.
-- Ogni persona è sempre esclusa dal proprio elenco. Nessuna scrittura: restituisce nome, ruolo, Branca, Gruppo, Sezione, incarichi, email.

create or replace function public.pee_norm(t text) returns text language sql immutable as $$
  select translate(lower(regexp_replace(btrim(coalesce(t, '')), '\s+', ' ', 'g')),
                   'àáâäèéêëìíîïòóôöùúûü', 'aaaaeeeeiiiioooouuuu') $$;

create or replace function public.pee_persone_elenco(p_tipo text)
returns table(persona_id uuid, nome text, ruolo text, branca text, gruppo text, sezione text, incarichi jsonb, email text)
language plpgsql stable security definer set search_path = public, auth as $$
declare
  me public.pee_profili%rowtype;
  v_sez text; v_gr text; v_comm boolean;
begin
  if auth.uid() is null then raise exception 'Accesso necessario.'; end if;
  if p_tipo is null or p_tipo not in ('gruppo', 'sezione', 'clan') then raise exception 'Elenco non valido.'; end if;
  select * into me from public.pee_profili pr where pr.user_id = auth.uid();
  if not found then raise exception 'Completa prima il tuo profilo.'; end if;
  v_sez := public.pee_norm(me.sezione); v_gr := public.pee_norm(me.gruppo);
  if v_sez = '' then raise exception 'Nel tuo profilo manca la Sezione.'; end if;
  v_comm := me.ruolo = 'cds'
         or (me.ruolo = 'cos' and exists (select 1 from jsonb_array_elements_text(coalesce(me.dashboard->'cos'->'incarichi', '[]'::jsonb)) x where public.pee_norm(x) = 'commissario'));
  if p_tipo = 'gruppo' then
    if me.ruolo not in ('cg', 'vcg') then raise exception 'Solo chi guida il Gruppo vede questo elenco.'; end if;
    if v_gr = '' then raise exception 'Nel tuo profilo manca il Gruppo.'; end if;
  elsif p_tipo = 'sezione' then
    if not (v_comm or me.ruolo = 'vcds') then raise exception 'Solo chi guida la Sezione vede questo elenco.'; end if;
  else
    if me.ruolo <> 'coords' then raise exception 'Solo il Coordinatore Senior vede questo elenco.'; end if;
  end if;

  return query
    select pr.user_id, pr.nome, pr.ruolo, pr.branca, pr.gruppo, pr.sezione,
           coalesce(pr.dashboard->'cos'->'incarichi', '[]'::jsonb), lower(u.email)
      from public.pee_profili pr
      join auth.users u on u.id = pr.user_id and u.email_confirmed_at is not null
     where pr.user_id <> auth.uid()
       and public.pee_norm(pr.sezione) = v_sez
       and ( (p_tipo = 'gruppo'  and ((public.pee_norm(pr.gruppo) = v_gr and pr.ruolo in ('cu', 'vcu', 'cg', 'vcg')) or pr.ruolo in ('cds', 'vcds', 'cos', 'coords')))
          or (p_tipo = 'sezione' and pr.ruolo in ('cg', 'vcg', 'cds', 'vcds', 'cos', 'coords'))
          or (p_tipo = 'clan'    and pr.ruolo in ('cg', 'vcg', 'cds', 'vcds', 'cos')) )
     order by pr.nome;
end $$;

revoke all on function public.pee_persone_elenco(text) from public, anon;
grant execute on function public.pee_persone_elenco(text) to authenticated;

