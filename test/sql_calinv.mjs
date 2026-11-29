// Prova dell'SQL «inviti agli appuntamenti dei piani» su Postgres vero (PGlite)
import { PGlite } from '/home/claude/work/pg/node_modules/@electric-sql/pglite/dist/index.js';
import fs from 'fs';
let oks = 0, fails = 0;
const ok = (c, m) => { if(c){ oks++; console.log('  ✓ ' + m); } else { fails++; console.log('  ✗ ' + m); } };
const db = new PGlite();
const N = ['comm', 'pres', 'tes', 'cg', 'cgFano', 'cu', 'cuFano', 'coord', 'snr', 'sis', 'volC', 'volN', 'norole', 'noSez', 'cosV'];
const U = {}; N.forEach((k, i) => { U[k] = `${(i + 1).toString(16).padStart(2, '0').repeat(4)}-2222-1111-1111-111111111111`; });
await db.exec(`
  create role anon nologin; create role authenticated nologin; create schema auth;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  create table public.pee_profili (user_id uuid primary key references auth.users(id), nome text, ruolo text, branca text, sezione text, gruppo text, dashboard jsonb default '{}'::jsonb);
  create table public.pee_piani (id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id), tipo text, titolo text default '', anno_inizio int, durata int default 3, stato text default 'bozza', data jsonb default '{}'::jsonb);
  create table public.pee_archivi (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), anno int, titolo text, data jsonb default '{}'::jsonb, meta jsonb default '{}'::jsonb);
  grant all on public.pee_profili, public.pee_piani, public.pee_archivi to authenticated;
  create function public.pee_norm(t text) returns text language sql immutable as $$ select translate(lower(regexp_replace(btrim(coalesce(t, '')), '\\s+', ' ', 'g')), 'àáâäèéêëìíîïòóôöùúûü', 'aaaaeeeeiiiioooouuuu') $$;`);
for(const k of N) await db.query(`insert into auth.users(id, email) values ($1, $2)`, [U[k], k.toLowerCase() + '@x.it']);
const P = (k, ruolo, sez, gr, dash, br) => db.query(`insert into pee_profili(user_id, nome, ruolo, branca, sezione, gruppo, dashboard) values ($1,$2,$3,$4,$5,$6,$7)`, [U[k], k, ruolo, br === undefined ? '' : br, sez, gr, JSON.stringify(dash || {})]);
await P('comm', 'cds', 'Pesaro', ''); await P('pres', 'pres', ' pesaro ', ''); await P('tes', 'tes', 'Pesaro', ''); await P('cg', 'cg', 'Pesaro', 'Pesaro 1');
await P('cgFano', 'cg', 'Fano', 'Fano 1'); await P('cu', 'cu', 'Pesaro', 'Pesaro 1', {}, 'E'); await P('cuFano', 'cu', 'Fano', 'Fano 1', {}, 'L'); await P('coord', 'coords', 'Pesaro', '');
await P('snr', 'snr', 'Pesaro', ''); await P('sis', 'senior', 'Pesaro', 'Pesaro 1', {}, 'E'); await P('volC', 'volontario', 'Pesaro', 'Pesaro 1', {cos:{membro:true}}); await P('volN', 'volontario', 'Pesaro', 'Pesaro 1');
await P('norole', null, 'Pesaro', ''); await P('noSez', 'cg', '', 'X'); await P('cosV', 'cos', 'Pesaro', '');
const sql = fs.readFileSync(new URL('../supabase_aggiornamento_28novembre_calendario_sezione.sql', import.meta.url), 'utf8') + fs.readFileSync(new URL('../supabase_aggiornamento_29novembre_calendario_inviti.sql', import.meta.url), 'utf8');
let e1 = null, e2 = null; try { await db.exec(sql); } catch(e){ e1 = e; } ok(!e1, 'lo script gira' + (e1 ? ': ' + e1.message : ''));
try { await db.exec(fs.readFileSync(new URL('../supabase_aggiornamento_29novembre_calendario_inviti.sql', import.meta.url), 'utf8')); } catch(e){ e2 = e; } ok(!e2, 'si può rieseguire' + (e2 ? ': ' + e2.message : ''));
const piano = (own, tipo, d) => db.query(`insert into pee_piani(owner_id, tipo, titolo, anno_inizio, data) values ($1,$2,$3,2026,$4)`, [U[own], tipo, 'Piano ' + tipo + ' ' + own, JSON.stringify(d)]);
const e = (id, tipo, titolo, d1, d2, extra) => Object.assign({id, tipo, titolo, d1, d2: d2 || '', ris:false, nota:'NOTA SEGRETA', inv:['Altro Nome'], invm:[]}, extra || {});
// il Capo Unità è invitato (email cu@x.it, maiuscole e spazi ignorati) a una riunione e a un evento riservato del Gruppo; la Sezione invita il Presidente
await piano('cg', 'gruppo', {cal:[
  e('1', 'riunione', 'Consiglio di Gruppo di dicembre', '2026-12-15', '', {invm:['CU@x.it ', 'tes@x.it'], modo:'online'}),
  e('2', 'uscita', 'Uscita riservata', '2027-03-01', '', {ris:true, invm:['cu@x.it']}),
  e('3', 'campo', 'Campo senza invito', '2027-07-20', '2027-07-28', {invm:['altro@x.it']}),
  e('4', 'riunione', 'Riunione senza data', '', '', {invm:['cu@x.it']}),
  e('5', 'riunione', 'Riunione fuori anno', '2030-01-01', '', {invm:['cu@x.it']}),
  e('6', 'uscita', 'Fine prima', '2027-04-10', '2027-04-05', {invm:['cu@x.it']}),
  e('7', 'assemblea', 'Tipo strano', '2027-05-05', '', {tipo:'boh', invm:['cu@x.it']})]});
await piano('comm', 'sezione', {cal:[e('1', 'consiglio', 'Consiglio di Sezione', '2027-01-20', '', {invm:['pres@x.it']}), e('2', 'riunione', 'Riunione del COS', '2027-02-02', '', {invm:['cu@x.it', 'pres@x.it']})]});
await piano('cgFano', 'gruppo', {cal:[e('1', 'riunione', 'Riunione di Fano', '2027-01-01', '', {invm:['cu@x.it', 'cufano@x.it']})]});
await piano('comm', 'sezione', {cal:[e('1', 'riunione', 'Invito a un’altra Sezione', '2027-01-09', '', {invm:['cufano@x.it']})]});
await piano('cu', 'gruppo', {cal:[e('1', 'riunione', 'Mia riunione', '2027-01-02', '', {invm:['cu@x.it']})]});   // suo: non esce (lo legge già per intero)
await piano('coord', 'clan', {cal:'non è una lista'}); await piano('coord', 'clan', {cal:[e('1', 'altro', 'Senza invm', '2027-01-03', '', {invm:undefined}), e('2', 'altro', 'invm rotto', '2027-01-04', '', {invm:'cu@x.it'}), 'stringa', null, e('3', 'altro', 'Invitato Clan', '2027-01-05', '', {invm:[5, null, 'cu@x.it']})]});
async function as(who, q, p = []){
  await db.exec(`set role ${who === 'anon' ? 'anon' : 'authenticated'}`); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [who === 'anon' ? '' : U[who]]);
  try { return {rows: (await db.query(q, p)).rows}; } catch(e){ return {err: e.message}; } finally { await db.exec(`reset role`); }
}
const inv = async (w, anno) => { const r = await as(w, `select * from pee_cal_inviti(${anno === undefined ? '' : anno})`); return r.err ? {err: r.err} : r.rows; };
const tit = r => r.map(x => x.titolo);
const iso = v => v instanceof Date ? v.toISOString().slice(0, 10) : (v === null ? null : String(v));
const r0 = await inv('cu', 2026);
ok(Array.isArray(r0), 'il Capo Unità legge · ' + JSON.stringify(r0.err || tit(r0)));
ok(JSON.stringify(tit(r0)) === JSON.stringify(['Consiglio di Gruppo di dicembre', 'Invitato Clan', 'Riunione del COS', 'Uscita riservata', 'Fine prima', 'Tipo strano']) , 'solo gli appuntamenti con la sua email, in ordine di data · ' + JSON.stringify(tit(r0)));
const r1 = r0.find(x => x.titolo === 'Consiglio di Gruppo di dicembre');
ok(r1 && r1.tipo === 'riunione' && r1.origine === 'gruppo' && r1.modo === 'online' && r1.gruppo === 'Pesaro 1' && iso(r1.data_da) === '2026-12-15', 'la riunione esce, con tipo, origine, modalità e Gruppo · maiuscole e spazi nell’email ignorati');
ok(r0.some(x => x.titolo === 'Uscita riservata'), 'anche il «Riservato» esce, se sei invitato');
ok(!tit(r0).some(t => /senza invito|senza data|fuori anno|Fano|Mia riunione|Senza invm|invm rotto/i.test(t)), 'esclusi: non invitato, senza data, fuori anno, altra Sezione, propri piani, invm assente o rotto');
const fp = r0.find(x => x.titolo === 'Fine prima'); ok(fp && iso(fp.data_a) === null, 'data di fine prima dell’inizio: evento di un giorno');
ok(r0.find(x => x.titolo === 'Tipo strano').tipo === 'altro', 'tipo sconosciuto → «altro»');
ok(!JSON.stringify(r0).includes('NOTA SEGRETA') && !JSON.stringify(r0).includes('Altro Nome') && !JSON.stringify(Object.keys(r0[0])).match(/nota|inv|mail/), 'mai note, mai nomi degli altri invitati, mai email');
const rp = await inv('pres', 2026); ok(JSON.stringify(tit(rp)) === JSON.stringify(['Consiglio di Sezione', 'Riunione del COS']), 'il Presidente: solo i suoi inviti (Sezione) · ' + JSON.stringify(rp.err || tit(rp)));
const rt = await inv('tes', 2026); ok(JSON.stringify(tit(rt)) === JSON.stringify(['Consiglio di Gruppo di dicembre']), 'il Tesoriere: solo il suo invito');
const rf = await inv('cuFano', 2026); ok(Array.isArray(rf) && JSON.stringify(tit(rf)) === JSON.stringify(['Riunione di Fano']), 'Sezione diversa (Fano): vede solo il piano della sua Sezione, non l’invito scritto in un piano di Pesaro · ' + JSON.stringify(rf.err || tit(rf)));
const rc = await inv('comm', 2026); ok(Array.isArray(rc) && rc.length === 0, 'chi non è invitato non vede nulla (il Commissario ha scritto il piano: i suoi li legge per intero)');
const rn = await inv('norole'); ok(rn.err && /figure di Unità/.test(rn.err), 'senza ruolo: rifiutato');
const rs = await inv('noSez'); ok(rs.err && /manca la Sezione/.test(rs.err), 'senza Sezione: rifiutato');
const ra = await inv('anon'); ok(ra.err, 'senza accesso: rifiutato');
const rv = await inv('volC', 2026); ok(Array.isArray(rv), 'membro del Comitato di Sezione: può leggere');
const rvn = await inv('volN', 2026); ok(rvn.err, 'volontario senza spunta: rifiutato');
const rsn = await inv('snr', 2026); ok(Array.isArray(rsn), 'Senior: può leggere i propri inviti');
const ry = await inv('cu', 2027); ok(Array.isArray(ry) && tit(ry).length === 0, 'altro anno scout: nessun appuntamento');
const rr = await as('cu', `select * from pee_cal_inviti(2026) where false`); ok(!rr.err, 'la funzione è chiamabile da un utente autenticato');
await db.exec('set role anon'); let anonErr = null; try { await db.query(`select * from pee_cal_inviti(2026)`); } catch(er){ anonErr = er; } await db.exec('reset role'); ok(anonErr, 'anon non ha il permesso di eseguirla');
console.log('\n' + oks + ' ok, ' + fails + ' falliti'); process.exit(fails ? 1 : 0);
