# Prove di carico sulla COPIA di PEE (mai sul database vero)

Servono un progetto Supabase di prova creato con `supabase_COPIA_prova_parte1..4.sql`, «Confirm email» spento, e due variabili d'ambiente:
`PEE_URL` (URL del progetto copia) e `PEE_KEY` (chiave pubblica). Gli script si rifiutano di partire se l'URL è quello del progetto vero.
Installare prima: `npm i @supabase/supabase-js`.

- `smoke.mjs`  prova a due persone: iscrizione, Piano, invito, tempo reale, conflitto PE409.
- `users.mjs N` crea N account di prova (attenzione: 30 iscrizioni ogni 5 minuti per IP) e scrive `sessions.json` (non committare).
- `ramp.mjs N SECONDI` carico: gruppi da 5 su un Piano ciascuno. Variabili: `IMIN`/`IMAX` (ms tra due salvataggi), `KB` (peso del Piano), `NORT=1` (senza tempo reale). Si ferma da solo se gli errori superano 15 ogni 10 s; stop a mano: `touch /tmp/STOP`.
- `size.mjs`    costo di un salvataggio al crescere del Piano (1 persona e 10 in parallelo).
- `arch.mjs N SECONDI` salvataggio dei progetti personali come fa clPush (una persona, un progetto). Variabili: `KB`, `DUTY` (quota di tempo in cui si scrive, 1 = senza pause).
- `ascolto.mjs N` un Ascolto con N persone: carte di ambito, Mazzo persona anonimo, letture, chiusura.
- `relogin.mjs` rinnova le sessioni di `sessions.json` (durano 1 ora); a scaglioni per il limite di 30 accessi ogni 5 minuti per IP.
- `ramp.mjs` varianti: `RET=1` (dopo il salvataggio chiede solo id, rev, updated_at), `EVT=1` (usa i dati dell'evento in tempo reale al posto della rilettura), `PRE=1` (controlla la rev prima di scrivere: non serve). Nota: il file `/tmp/STOP` lasciato da un arresto automatico blocca le prove successive: cancellarlo.
- `ramp.mjs` con `STRUCT=1` usa un Piano con la struttura reale (sezioni a elenco con id) e modifica una sola sezione; con `PATCH=1` salva solo quella sezione con la funzione `pee_piano_salva_chiavi` (SQL in `supabase_prova_salva_per_sezione.sql`, da eseguire SOLO sulla copia).
