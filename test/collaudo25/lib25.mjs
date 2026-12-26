// Collaudo del 25 dicembre: strumenti comuni. Solo dati finti, database finto, tastiera e clic veri.
// uso: SITE=<copia> PORT=.. VOLTE=3 node <prova>.mjs <nuova|uso> <chromium|webkit|firefox>      (nuova = anteprima, uso = pagina principale)
export * from '../attacco/lib.mjs';
import { chi, mondoCarta, sleep, VER, ENG, N } from '../attacco/lib.mjs';
export const cp = x => JSON.parse(JSON.stringify(x));
export const SOLO = (process.env.SOLO || '').split(',').filter(Boolean); export const vuole = n => !SOLO.length || SOLO.includes(n);
export const A1 = (db, id = 'a1') => db.t.pee_archivi.find(x => x.id === id);
export const PP = (db, id = 'a1') => A1(db, id).data.scheda.pp;
// mondo: Elena ha il progetto a1 (e b1); Bruno e Carla ci lavorano come co-titolare e collaboratrice
export function mondo(o = {}){ const m = mondoCarta(o); const {db} = m; const f = (mail, nome) => { const u = db.addUser(mail, 'password123', nome); db.t.pee_profili.push({user_id:u.id, nome, ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}}); return u; };
  m.bruno = f('bruno@x.it', 'Bruno Finto'); m.carla = f('carla@x.it', 'Carla Finta');
  for(const [u, r] of [[m.bruno, 'cotitolare'], [m.carla, 'cotitolare']]) db.t.pee_membri.push({id:'mm' + u.id, archivio_id:'a1', owner_id:m.cu.id, email:u.email, ruolo:r, visto_il:'2026-12-01T10:00:00Z', email_prima:null, created_at:'2026-12-01T10:00:00Z'});
  Object.assign(A1(db).data.scheda.pp, {ctxSez:'Inizio.', ctxTerr:'Inizio.'}); const b = cp(A1(db)); b.id = 'b1'; b.titolo = 'Secondo progetto'; b.data.UNIT_NAME = 'Unità B'; b.data.scheda.pp.numTot = '77'; b.data.scheda.pp.ctxTerr = 'TERRITORIO DEL SECONDO'; db.t.pee_archivi.push(b);
  // rete regolabile per pagina: rete.set(page, (r) => ({prima, dopo, cade}))   cade:'prima' = la richiesta non arriva · cade:'dopo' = arriva, ma la risposta si perde
  const reg = new Map(); m.rete = reg; const h = db.handle.bind(db); m.reg = [];
  db.handle = async (r, p) => { const g = reg.get(p), k = g ? g(r) : null; const nome = r.kind === 'query' ? r.q.op + ':' + r.q.table + (r.q.cols && /data/.test(r.q.cols) ? '(data)' : '') : r.kind + ':' + (r.name || ''); m.reg.push([Date.now(), p && p.__nome, nome]);
    if(k && k.quando) k.quando(); if(k && k.prima) await sleep(k.prima); if(k && k.cade === 'prima') return {error:{message:'TypeError: Failed to fetch'}}; const x = await h(r, p); if(k && k.poi) await k.poi(x); if(k && k.dopo) await sleep(k.dopo); if(k && k.cade === 'dopo') return {error:{message:'TypeError: Failed to fetch'}}; return x; };
  return m; }
export const eGet = r => r.kind === 'query' && r.q.table === 'pee_archivi' && r.q.op === 'select' && r.q.single && /(^|,)data/.test(r.q.cols || '');
export const eTs = r => r.kind === 'query' && r.q.table === 'pee_archivi' && r.q.op === 'select' && r.q.single && r.q.cols === 'updated_at';
export const eUpd = r => r.kind === 'query' && r.q.table === 'pee_archivi' && r.q.op === 'update';
export async function entra(m, u, id = 'a1'){ const w = await chi(m.db, u); w.P.__nome = u.meta.nome.split(' ')[0]; const mio = A1(m.db, id).user_id === u.id; await w.ev(([id, s]) => { shOpen(id, s); }, [id, !mio]).catch(() => {}); await sleep(4200); await spia(w.P); return w; }
export async function spia(P){ await P.evaluate(() => { if(window.__t) return; window.__t = []; const o = window.showToast; window.showToast = function(t){ window.__t.push(String(t)); return o.apply(this, arguments); }; }).catch(() => {}); }
export const avvisi = P => P.evaluate(() => window.__t || []).catch(() => []);
export const vai = async (P, ...a) => { await P.evaluate(a => { shSub(...a); }, a); await sleep(500); await P.evaluate(() => document.querySelectorAll('#main-app details').forEach(d => { d.open = true; })); };
export const F = k => `#main-app textarea[oninput*="'${k}'"], #main-app input[oninput*="'${k}'"]`;
export const loc = (P, k, n = -1) => { const l = P.locator(F(k)).locator('visible=true'); return n < 0 ? l.last() : l.nth(n); };
export async function scrivi(P, k, testo, {n = 0, d = 30, fine = true} = {}){ const l = loc(P, k, n); await l.click(); if(fine) await P.keyboard.press(process.platform === 'darwin' ? 'Meta+End' : 'Control+End'); await P.keyboard.type(testo, {delay:d}); }
export const stato = P => P.evaluate(() => ({s:CL.status, p:!!CL.pending, d:!!(CL.ctx && CL.ctx.dirty), b:!!CL.busy, up:((CL.ctx || {}).upaths || []).length, id:CL.ctx && CL.ctx.id}));
export const video = (P, k) => P.evaluate(k => scheda.pp[k], k);
export const aspetta = async (f, ms = 20000, passo = 100) => { const t = Date.now(); while(Date.now() - t < ms){ try{ const v = await f(); if(v) return v; }catch(e){} await sleep(passo); } return false; };
export const quieto = async (ws, ms = 40000) => (await sleep(2600), 0) || aspetta(async () => { for(const w of ws){ const s = await stato(w.P || w); if(s.p || s.b || s.s !== 'ok') return false; } return true; }, ms, 500);
export const versioni = db => db.t.pee_versioni.map(v => v.label);
export const chiudi = async (...ws) => { for(const w of ws) await w.ctx.close().catch(() => {}); };
export const esito = (difetto, atteso, ottenuto) => ({difetto, atteso, ottenuto:typeof ottenuto === 'string' ? ottenuto : JSON.stringify(ottenuto)});
export const diario = (m, da = 0) => m.reg.filter(x => x[0] >= da && /archivi|versioni/.test(x[2])).map(x => (x[0]-da) + ' ' + (x[1]||'?') + ' ' + x[2].replace('pee_','')).join(' ; ');
