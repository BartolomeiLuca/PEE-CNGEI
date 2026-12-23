// S1 · Se per pubblicare si copia anteprima/index.html al posto di index.html senza altre modifiche, che interfaccia si apre?  (lanciare con SITE=/tmp/radice)
import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs'; await avvia();
await ripeti('S1 anteprima copiata alla radice', async () => { const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const w = await chi(db, u, 'uso'); const r = await w.ev(() => ({guscio_nuovo:!!(window.SH && SH.on), radice:!!document.getElementById('sh-root'), piani:!!document.getElementById('sh-piani'), testo:document.body.innerText.replace(/\s+/g, ' ').slice(0, 120)})); await w.ctx.close(); return {atteso:'interfaccia nuova', ottenuto:JSON.stringify(r), difetto:!r.guscio_nuovo}; });
await fine();
