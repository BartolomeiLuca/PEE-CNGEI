export * from '../attacco/lib.mjs';
import { sleep, chi, FakeDB, utente } from '../attacco/lib.mjs';
export const vuole = n => !process.env.SOLO || process.env.SOLO.split(',').includes(n);
export const cp = x => JSON.parse(JSON.stringify(x));
export const apri = w => w.ev(() => document.querySelectorAll('#panel-pp details').forEach(x => { x.open = true; }));
export const apriCarta = async (w, id = 'a1', ms = 1800) => { await w.ev(id => { shOpen(id, 0); }, id).catch(() => {}); await sleep(3800); await w.ev(() => shCdU()); await sleep(ms); await apri(w); };
export const riapri = async (w, ms = 1800) => { await w.ev(() => shCdU()); await sleep(ms); await apri(w); };
export const stato = w => w.ev(() => ((document.getElementById('cdu-st') || {}).textContent || '').trim());
export const toast = w => w.ev(() => { window.__t = []; const o = window.showToast; window.showToast = function(t){ window.__t.push(String(t)); return o.apply(this, arguments); }; });
export const toasts = w => w.ev(() => window.__t || []);
// ritarda SOLO alcune richieste: quando(req, n) → {prima:ms, dopo:ms} (prima = la richiesta arriva tardi al database, dopo = arriva subito, ma la risposta torna tardi)
export function lento(db, quando){ const h = db.handle.bind(db); let n = 0; db.handle = async (r, p) => { const k = quando(r, n, p); if(!k) return h(r, p); n++; if(k.prima) await sleep(k.prima); const x = await h(r, p); if(k.dopo) await sleep(k.dopo); return x; }; return () => { db.handle = h; }; }
export const isC = (r, op) => r.kind === 'query' && r.q.table === 'pee_piani_contributi' && (!op || r.q.op === op);
export const campo = '#cdu-r-gs-n';
