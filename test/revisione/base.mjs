export * from '../attacco/lib.mjs';
import { sleep, chi, FakeDB, utente } from '../attacco/lib.mjs';
export const S = process.argv[5] || '';
export const vuole = n => !process.env.SOLO || process.env.SOLO.split(',').includes(n);
export const apriCarta = async (w, id = 'a1') => { await w.ev(id => { shOpen(id, 0); }, id).catch(() => {}); await sleep(3800); await w.ev(() => shCdU()); await sleep(1600); await apri(w); };
export const apri = w => w.ev(() => document.querySelectorAll('#panel-pp details').forEach(x => { x.open = true; }));
export const stato = w => w.ev(() => (document.getElementById('cdu-st') || {}).textContent);
