# Prove di carico sulla COPIA di PEE (mai sul database vero)

Servono un progetto Supabase di prova creato con `supabase_COPIA_prova_parte1..4.sql`, «Confirm email» spento, e due variabili d'ambiente:
`PEE_URL` (URL del progetto copia) e `PEE_KEY` (chiave pubblica). Gli script si rifiutano di partire se l'URL è quello del progetto vero.
Installare prima: `npm i @supabase/supabase-js`.

- `smoke.mjs`  prova a due persone: iscrizione, Piano, invito, tempo reale, conflitto PE409.
- `users.mjs N` crea N account di prova (attenzione: 30 iscrizioni ogni 5 minuti per IP) e scrive `sessions.json` (non committare).
- `ramp.mjs N SECONDI` carico: gruppi da 5 su un Piano ciascuno. Variabili: `IMIN`/`IMAX` (ms tra due salvataggi), `KB` (peso del Piano), `NORT=1` (senza tempo reale). Si ferma da solo se gli errori superano 15 ogni 10 s; stop a mano: `touch /tmp/STOP`.
- `size.mjs`    costo di un salvataggio al crescere del Piano (1 persona e 10 in parallelo).
- `arch.mjs N SECONDI` salvataggio dei progetti personali come fa clPush (una persona, un progetto). Variabili: `KB`, `DUTY` (quota di tempo in cui si scrive, 1 = senza pause).
