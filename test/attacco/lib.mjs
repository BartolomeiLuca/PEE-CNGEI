// Libreria comune delle prove del revisore. Solo dati finti, finto Supabase del repo (test/harness.mjs), nessuna rete vera.
import { FakeDB, serve, launch, person, loginAs, sleep } from '/home/claude/work/harness.mjs';
import { devices } from '/home/claude/work/node_modules/playwright/index.mjs';
export { FakeDB, loginAs, sleep };
export const VER = process.argv[2] || 'nuova';            // nuova = anteprima/index.html · uso = index.html
export const ENG = process.argv[3] || 'chromium';         // chromium | webkit | firefox
export const DEVN = process.argv[4] || '';                // es. «iPhone 13», «Pixel 7»
export const N = +(process.env.VOLTE || 3);
let _br, _root;
export async function avvia(){ _root = await serve(); _br = await launch(ENG); return base(); }
export const base = v => _root + ((v || VER) === 'nuova' ? 'anteprima/' : '');
export async function chi(db, u, v){ const o = {ctx:{}}; if(DEVN){ o.ctx = Object.assign({}, devices[DEVN]); delete o.ctx.defaultBrowserType; if(ENG === 'firefox') delete o.ctx.isMobile; }
  const pa = await person(_br, db, o); await loginAs(pa.page, base(v), u); await sleep(1500); return {pa, P:pa.page, u, ctx:pa.ctx, ev:(f, a) => pa.page.evaluate(f, a)}; }
export function utente(db, mail, nome, ruolo, branca = null, extra = {}){ const u = db.addUser(mail, 'password123', nome); db.t.pee_profili.push(Object.assign({user_id:u.id, nome, ruolo, branca, sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}}, extra)); return u; }
export function piano(db, u, o = {}){ const now = new Date().toISOString(); const p = Object.assign({id:'p1', owner_id:u.id, owner_email:u.email, tipo:'gruppo', titolo:'Piano di Gruppo finto', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:{v:1, titolareNome:u.meta.nome, analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], disp:[], spg:[], tappe:[], cal:[], persone:{}, delibera:{data:'', luogo:''}, sezione:'Pesaro', gruppo:'1'}}, o); db.t.pee_piani.push(p); return p; }
export function membro(db, p, u, ruolo){ db.t.pee_piani_membri.push({id:'m-' + p.id + u.id, piano_id:p.id, invitato_da:p.owner_id, email:u.email, ruolo, etichetta:'', nome:u.meta.nome, visto_il:'2026-12-01T10:00:00Z', created_at:'2026-12-01T10:00:00Z'}); }
export const testoP = (db, id = 'p1') => JSON.stringify((db.t.pee_piani.find(p => p.id === id) || {}).data || null);
// esegue la prova N volte: fn → {atteso, ottenuto, difetto:true|false}
export async function ripeti(titolo, fn){ let n = 0; const righe = []; for(let i = 1; i <= N; i++){ let r; try{ r = await fn(i); }catch(e){ r = {difetto:null, ottenuto:'ERRORE DELLA PROVA: ' + String(e && e.stack || e).slice(0, 500)}; } if(r.difetto) n++; righe.push(r); console.log(`[${VER}/${ENG}${DEVN ? '/' + DEVN : ''}] ${titolo} · prova ${i}: ${r.difetto === null ? 'NON VALIDA' : r.difetto ? 'DIFETTO' : 'regge'}\n   atteso:   ${r.atteso || ''}\n   ottenuto: ${r.ottenuto}`); }
  if(n || righe.some(x => x && x.difetto == null)) globalThis.__rotto = 1; console.log(`== ${titolo} [${VER}/${ENG}${DEVN ? '/' + DEVN : ''}]: difetto ${n} volte su ${N}\n`); return righe; }
export async function fine(){ try{ await _br.close(); }catch(e){} process.exit(globalThis.__rotto ? 1 : 0); }
// mondo «Carta di Unità»: Capo Gruppo (Anna) titolare del Piano, Capo Unità (Elena) con la programmazione del Reparto
export function mondoCarta(o = {}){ const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true; const cg = utente(db, 'anna@x.it', 'Anna Finta', 'cg'), cu = utente(db, 'elena@x.it', 'Elena Finta', 'cu', 'E');
  const p = piano(db, cg, {titolo:'Piano finto'}); membro(db, p, cu, 'lettore');
  db.t.pee_archivi.push({id:'a1', user_id:cu.id, anno:2026, titolo:'Programmazione 2026-27', meta:{mode:'giovani', fascia:'E', tipo:'AN', nome:'Reparto Finto'}, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z',
    data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto Finto', obs:{}, pris:{}, scheda:Object.assign({tipoProgetto:'AN', _userEditedA:{P_pos:true, P_neg:true}, osservazione:{P:{positivi:'', necessita:'', singoli:''}, C:{positivi:'', necessita:'', singoli:''}, S:{positivi:'', necessita:'', singoli:''}}, percorsiExtra:[], uscite:{}, annoScout:'2026-27', priorita:[],
      pp:{numTot:'22', numM:'10', numF:'12', numAnn:['8', '6', '5', '3'], staffTab:[{ruolo:'CU', nome:'Elena Finta', mail:'elena@x.it'}]}}, o.scheda || {})}});
  db.t.pee_piani_giri.push({id:'g1', piano_id:'p1', n:1, stato:'aperto', ritmo:'standard', fase:'giro1', scadenza:null, aperto_da:cg.id, aperto_il:'2026-12-01T10:00:00Z', created_at:'2026-12-01T10:00:00Z', chiuso_il:null, chiusura_tipo:null});
  return {db, cg, cu, p}; }
export const carta = db => (db.t.pee_piani_contributi.find(c => c.tipo === 'unita') || {}).data || null;
