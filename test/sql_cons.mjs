// Prova dell'SQL «Verbali» su Postgres vero (PGlite)
import { PGlite } from '/home/claude/work/pg/node_modules/@electric-sql/pglite/dist/index.js';
import fs from 'fs';
let oks = 0, fails = 0;
const ok = (c, m) => { if(c){ oks++; console.log('  ✓ ' + m); } else { fails++; console.log('  ✗ ' + m); } };
const db = new PGlite();
const N = ['snr2', 'comm', 'vcomm', 'pres', 'tes', 'cg', 'vcg', 'cg2', 'cgFano', 'cu', 'cu2', 'sis', 'coord', 'snr', 'volC', 'volN', 'cosV', 'norole', 'noSez', 'cuSenzaGr', 'cuFano', 'coordGr'];
const U = {}; N.forEach((k, i) => { U[k] = `${(i + 1).toString(16).padStart(2, '0').repeat(4)}-2222-1111-1111-111111111111`; });
await db.exec(`
  create role anon nologin; create role authenticated nologin; create schema auth;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  create table public.pee_profili (user_id uuid primary key references auth.users(id), nome text, ruolo text, branca text, sezione text, gruppo text, dashboard jsonb default '{}'::jsonb);
  grant all on public.pee_profili to authenticated;
  create function public.pee_norm(t text) returns text language sql immutable as $$ select translate(lower(regexp_replace(btrim(coalesce(t, '')), '\\s+', ' ', 'g')), 'àáâäèéêëìíîïòóôöùúûü', 'aaaaeeeeiiiioooouuuu') $$;`);
for(const k of N) await db.query(`insert into auth.users(id, email) values ($1, $2)`, [U[k], k.toLowerCase() + '@x.it']);
const P = (k, ruolo, sez, gr, dash) => db.query(`insert into pee_profili(user_id, nome, ruolo, sezione, gruppo, dashboard) values ($1,$2,$3,$4,$5,$6)`, [U[k], 'Nome ' + k, ruolo, sez, gr, JSON.stringify(dash || {})]);
await P('comm', 'cds', 'Pesaro', ''); await P('vcomm', 'vcds', 'Pesaro', ''); await P('pres', 'pres', ' pesaro ', ''); await P('tes', 'tes', 'Pesaro', '');
await P('cg', 'cg', 'Pesaro', 'Pesaro 1'); await P('vcg', 'vcg', 'Pesaro', 'Pesaro 1'); await P('cg2', 'cg', 'Pesaro', 'Pesaro 2'); await P('cgFano', 'cg', 'Fano', 'Fano 1');
await P('cu', 'cu', 'Pesaro', 'Pesaro 1'); await P('cu2', 'cu', 'Pesaro', 'Pesaro 2'); await P('sis', 'senior', 'Pesaro', 'Pesaro 1'); await P('coord', 'coords', 'Pesaro', '');
await P('snr', 'snr', 'Pesaro', ''); await P('volC', 'volontario', 'Pesaro', 'Pesaro 1', {cos:{membro:true}}); await P('volN', 'volontario', 'Pesaro', 'Pesaro 1');
await P('cosV', 'cos', 'Pesaro', ''); await P('norole', null, 'Pesaro', ''); await P('noSez', 'cg', '', 'X'); await P('cuSenzaGr', 'cu', 'Pesaro', ''); await P('cuFano', 'cu', 'Fano', 'Fano 1');
await db.exec(`
  create table public.pee_piani (id uuid primary key default gen_random_uuid(), owner_id uuid, tipo text, data jsonb default '{}'::jsonb);
  create table public.pee_piani_membri (id uuid primary key default gen_random_uuid(), piano_id uuid, email text, ruolo text);`);
const run = async f => { try { await db.exec(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')); return null; } catch(e){ return e; } };
let e = await run('supabase_aggiornamento_28novembre_verbali.sql'); ok(!e, 'script verbali' + (e ? ': ' + e.message : ''));
e = await run('supabase_aggiornamento_28novembre_verbali_2.sql'); ok(!e, 'script verbali_2' + (e ? ': ' + e.message : ''));
e = await run('supabase_aggiornamento_28novembre_cos_da_tabella.sql'); ok(!e, 'script COS da tabella' + (e ? ': ' + e.message : ''));
e = await run('supabase_aggiornamento_29novembre_consiglio_di_clan_e_riaperture.sql'); ok(!e, 'script Consiglio di Clan' + (e ? ': ' + e.message : ''));
e = await run('supabase_aggiornamento_29novembre_consiglio_di_clan_e_riaperture.sql'); ok(!e, 'si può rieseguire' + (e ? ': ' + e.message : ''));
async function as(who, q, p = []){
  await db.exec(`set role ${who === 'anon' ? 'anon' : 'authenticated'}`); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [who === 'anon' ? '' : U[who]]);
  try { return {rows: (await db.query(q, p)).rows}; } catch(e){ return {err: e.message}; } finally { await db.exec(`reset role`); }
}
await P('snr2', 'snr', 'Pesaro', '');
const ins = (who, tipo, extra) => { const x = Object.assign({tipo, titolo:'V ' + tipo + ' ' + who, data:'2027-03-10', stato:'condiviso'}, extra || {}); const k = Object.keys(x);
  return as(who, `insert into pee_verbali(${k.join(',')}) values (${k.map((_, i) => '$' + (i + 1)).join(',')}) returning id`, k.map(c => x[c])); };
const lista = async w => { const r = await as(w, `select * from pee_verbali_lista()`); return r.err ? {err: r.err} : r.rows.map(x => x.titolo).sort(); };
// scrivere il Consiglio di Clan: solo il Coordinatore Senior
for(const [chi, atteso] of [['coord', true], ['comm', false], ['pres', false], ['cg', false], ['cu', false], ['snr', false]]){
  const r = await ins(chi, 'clan', {titolo:'Clan ' + chi}); ok(atteso ? !!(r.rows && r.rows.length) : !!r.err, chi + (atteso ? ': scrive' : ': NON scrive') + ' il Consiglio di Clan' + (r.err ? ' · ' + r.err : ''));
}
await ins('coord', 'clan', {titolo:'Clan riservato', riservato:true}); await ins('coord', 'clan', {titolo:'Clan bozza', stato:'bozza'});
await ins('coord', 'cdg', {titolo:'cdg del coord'});   // non permesso: nessun effetto
const L = async c => JSON.stringify(await lista(c));
for(const c of ['snr', 'snr2']) ok(await L(c) === JSON.stringify(['Clan coord']), c + ': il Senior legge il Consiglio di Clan non riservato, non la bozza, non il riservato · ' + await L(c));
for(const c of ['coord']) ok((await lista(c)).length === 3, c + ': l’autore vede tutto il suo (3)');
for(const c of ['comm', 'vcomm', 'pres']) ok(JSON.stringify(await lista(c)) === JSON.stringify(['Clan coord', 'Clan riservato']), c + ': legge anche il riservato, non la bozza · ' + await L(c));
for(const c of ['cg', 'cu', 'sis', 'tes', 'volN', 'cgFano']) ok((await lista(c)).filter(t => /Clan/.test(t)).length === 0, c + ': non legge il Consiglio di Clan');
// un Senior di un'altra Sezione non lo legge
await db.query(`update pee_profili set sezione = 'Fano' where user_id = $1`, [U.snr2]);
ok((await lista('snr2')).length === 0, 'Senior di un’altra Sezione: niente'); await db.query(`update pee_profili set sezione = 'Pesaro' where user_id = $1`, [U.snr2]);
// «riservato» conta solo per il Consiglio di Clan
const r1 = await ins('comm', 'cosez', {titolo:'cosez riserv', riservato:true}); const rr = await as('comm', `select riservato from pee_verbali where id = $1`, [r1.rows[0].id]); ok(rr.rows[0].riservato === false, '«riservato» ignorato sugli altri tipi');
// traccia di riapertura
const a = await ins('coord', 'clan', {titolo:'Da riaprire', stato:'approvato', approvato_il:'2027-03-12'}); const id = a.rows[0].id;
let q = await as('coord', `select riaperture from pee_verbali where id = $1`, [id]); ok(q.rows[0].riaperture.length === 0, 'nessuna riapertura all’inizio');
await as('coord', `update pee_verbali set stato = 'condiviso' where id = $1`, [id]);
q = await as('coord', `select riaperture, approvato_il from pee_verbali where id = $1`, [id]);
ok(q.rows[0].riaperture.length === 1 && q.rows[0].riaperture[0].appr === '2027-03-12' && /^\d{4}-\d{2}-\d{2}$/.test(q.rows[0].riaperture[0].il) && q.rows[0].approvato_il === null, 'riaperto: una traccia con il giorno di approvazione di prima · ' + JSON.stringify(q.rows[0].riaperture));
await as('coord', `update pee_verbali set titolo = 'Da riaprire 2' where id = $1`, [id]);
q = await as('coord', `select riaperture from pee_verbali where id = $1`, [id]); ok(q.rows[0].riaperture.length === 1, 'una semplice modifica non aggiunge tracce');
await as('coord', `update pee_verbali set riaperture = '[]'::jsonb where id = $1`, [id]);
q = await as('coord', `select riaperture from pee_verbali where id = $1`, [id]); ok(q.rows[0].riaperture.length === 1, 'l’app non può cancellare la traccia');
await as('coord', `update pee_verbali set stato = 'approvato', approvato_il = '2027-04-01' where id = $1`, [id]); await as('coord', `update pee_verbali set stato = 'bozza' where id = $1`, [id]);
q = await as('coord', `select riaperture from pee_verbali where id = $1`, [id]); ok(q.rows[0].riaperture.length === 2 && q.rows[0].riaperture[1].appr === '2027-04-01', 'seconda riapertura: due tracce');
const l = await as('coord', `select riaperture, riservato from pee_verbali_lista() where id = $1`, [id]); ok(Array.isArray(l.rows[0].riaperture) && l.rows[0].riaperture.length === 2, 'la lista restituisce la traccia');
// i verbali «staff» di prima restano com'erano
const s = await ins('coord', 'staff', {titolo:'Staff del Clan vecchio'}); ok(!!(s.rows && s.rows.length), 'il Coordinatore può ancora scrivere/aggiornare «staff» (compatibilità)');
ok(JSON.stringify(await lista('comm')).includes('Staff del Clan vecchio'), 'il Commissario legge ancora lo staff del Clan di prima');
console.log('\n' + oks + ' ok, ' + fails + ' falliti'); process.exit(fails ? 1 : 0);
