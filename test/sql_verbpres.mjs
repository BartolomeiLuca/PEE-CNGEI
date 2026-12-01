// Prova dell'SQL «Verbali: li leggono anche chi c'era» su Postgres vero (PGlite), dopo gli script precedenti
import { PGlite } from '/home/claude/work/pg/node_modules/@electric-sql/pglite/dist/index.js';
import fs from 'fs';
let oks = 0, fails = 0;
const ok = (c, m) => { if(c){ oks++; console.log('  ✓ ' + m); } else { fails++; console.log('  ✗ ' + m); } };
const db = new PGlite();
const N = ['comm', 'cg', 'cu', 'cu2', 'cuFano', 'coll', 'collFuori', 'noMail', 'coord', 'snr', 'sezDiversa'];
const U = {}; N.forEach((k, i) => { U[k] = `${(i + 1).toString(16).padStart(2, '0').repeat(4)}-2222-1111-1111-111111111111`; });
await db.exec(`
  create role anon nologin; create role authenticated nologin; create schema auth;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant select on auth.users to authenticated;
  create table public.pee_profili (user_id uuid primary key references auth.users(id), nome text, ruolo text, branca text, sezione text, gruppo text, dashboard jsonb default '{}'::jsonb);
  grant all on public.pee_profili to authenticated;
  create function public.pee_norm(t text) returns text language sql immutable as $$ select translate(lower(regexp_replace(btrim(coalesce(t, '')), '\\s+', ' ', 'g')), 'àáâäèéêëìíîïòóôöùúûü', 'aaaaeeeeiiiioooouuuu') $$;
  create function public.pee_cos_da_tabella(p text) returns boolean language sql stable as $$ select false $$;
  create function public.pee_cos_tabella_esiste(p text) returns boolean language sql stable as $$ select false $$;`);
const MAIL = {comm:'Comm@x.it', cg:'cg@x.it', cu:'cu@x.it', cu2:'cu2@x.it', cuFano:'cufano@x.it', coll:'coll@x.it', collFuori:'fuori@x.it', noMail:'', coord:'coord@x.it', snr:'snr@x.it', sezDiversa:'altra@x.it'};
for(const k of N) await db.query(`insert into auth.users(id, email) values ($1, $2)`, [U[k], MAIL[k]]);
const P = (k, ruolo, sez, gr) => db.query(`insert into pee_profili(user_id, nome, ruolo, sezione, gruppo) values ($1,$2,$3,$4,$5)`, [U[k], 'Nome ' + k, ruolo, sez, gr]);
await P('comm', 'cds', 'Pesaro', ''); await P('cg', 'cg', 'Pesaro', 'Pesaro 1'); await P('cu', 'cu', 'Pesaro', 'Pesaro 1'); await P('cu2', 'cu', 'Pesaro', 'Pesaro 2'); await P('cuFano', 'cu', 'Fano', 'Fano 1');
await P('coll', 'volontario', 'Pesaro', 'Pesaro 1'); await P('collFuori', 'volontario', 'Pesaro', 'Pesaro 2'); await P('noMail', 'volontario', 'Pesaro', 'Pesaro 1');
await P('coord', 'coords', 'Pesaro', ''); await P('snr', 'senior', 'Pesaro', 'Pesaro 1'); await P('sezDiversa', 'volontario', 'Fano', 'Fano 1');
for(const f of ['supabase_aggiornamento_28novembre_verbali.sql', 'supabase_aggiornamento_29novembre_consiglio_di_clan_e_riaperture.sql', 'supabase_correzione_29novembre_riunione_di_clan.sql']){
  let e = null; try { await db.exec(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')); } catch(x){ e = x; } ok(!e, 'gira ' + f + (e ? ': ' + e.message : '')); }
const sql = fs.readFileSync(new URL('../supabase_aggiornamento_1dicembre_verbali_presenti.sql', import.meta.url), 'utf8');
let e1 = null, e2 = null; try { await db.exec(sql); } catch(e){ e1 = e; } ok(!e1, 'lo script gira' + (e1 ? ': ' + e1.message : ''));
try { await db.exec(sql); } catch(e){ e2 = e; } ok(!e2, 'si può rieseguire' + (e2 ? ': ' + e2.message : ''));
async function as(who, q, p = []){
  await db.exec(`set role authenticated`); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [U[who]]);
  try { return {rows: (await db.query(q, p)).rows}; } catch(e){ return {err: e.message}; } finally { await db.exec(`reset role`); }
}
const ins = (who, tipo, extra) => { const x = Object.assign({tipo, titolo:'V ' + tipo + ' ' + who, data:'2027-03-10', stato:'condiviso'}, extra || {}); const k = Object.keys(x);
  return as(who, `insert into pee_verbali(${k.join(',')}) values (${k.map((_, i) => '$' + (i + 1) + (k[_] === 'presenti_mail' ? '::text[]' : '')).join(',')}) returning id, presenti_mail`, k.map(c => x[c])); };
const tit = async w => { const r = await as(w, `select titolo from pee_verbali_lista(2026) order by titolo`); return r.err ? r.err : r.rows.map(x => x.titolo); };

// salvataggio: le email si normalizzano
const a = await ins('cu', 'staff', {titolo:'Staff presenti', presenti_mail:[' COLL@x.it ', 'coll@x.it', '', 'senza-chiocciola', 'cu2@x.it']});
ok(a.rows && JSON.stringify(a.rows[0].presenti_mail) === JSON.stringify(['coll@x.it', 'cu2@x.it']), 'le email si salvano in minuscolo, senza doppioni né voci senza chiocciola: ' + JSON.stringify(a.rows && a.rows[0].presenti_mail || a.err));
const bz = await ins('cu', 'staff', {titolo:'Staff bozza presenti', stato:'bozza', presenti_mail:['coll@x.it']});
const sen = await ins('cu', 'staff', {titolo:'Staff senza presenti'});
const ris = await ins('coord', 'clan', {titolo:'Clan riservato', riservato:true, presenti_mail:['coll@x.it', 'snr@x.it']});
const cla = await ins('coord', 'clan', {titolo:'Clan aperto', presenti_mail:['coll@x.it']});
const fuori = await ins('cuFano', 'staff', {titolo:'Staff Fano', presenti_mail:['coll@x.it']});
const sezv = await ins('cu', 'staff', {titolo:'Staff con presente di altra Sezione', presenti_mail:['altra@x.it']});
const R = {}; for(const w of ['coll', 'cu2', 'collFuori', 'noMail', 'cg', 'comm', 'sezDiversa', 'cu']) R[w] = await tit(w);
ok(R.coll.includes('Staff presenti'), 'chi c’era (con email tra i presenti) legge il verbale condiviso: ' + R.coll);
ok(R.cu2.includes('Staff presenti'), 'anche un Capo Unità di un altro Gruppo, se è tra i presenti');
ok(!R.coll.includes('Staff bozza presenti'), 'la bozza non la legge nessun presente');
ok(!R.coll.includes('Staff senza presenti') && !R.collFuori.includes('Staff presenti') && !R.noMail.includes('Staff presenti'), 'chi non è tra i presenti non lo legge: ' + [R.collFuori, R.noMail].join(' / '));
ok(!R.coll.includes('Clan riservato'), 'il Clan «riservato» non si apre ai presenti');
ok(R.coll.includes('Clan aperto'), 'il Clan non riservato lo legge già tutta la Sezione');
ok(!R.coll.includes('Staff Fano'), 'un verbale di un’altra Sezione non si legge neanche se si è tra i presenti');
ok(!R.sezDiversa.includes('Staff con presente di altra Sezione'), 'un presente di un’altra Sezione non legge');
ok(R.comm.includes('Staff presenti') && R.cg.includes('Staff presenti') && R.cg.includes('Staff senza presenti'), 'chi sta sopra (Capo Gruppo del Gruppo, Commissario) legge come prima: ' + R.cg);
const row = await as('coll', `select * from pee_verbali_lista(2026) limit 1`); ok(row.rows && !('presenti_mail' in row.rows[0]), 'la funzione di lettura non restituisce le email');
const dir = await as('coll', `select titolo from pee_verbali`); ok(dir.rows && dir.rows.length === 0, 'la tabella resta leggibile solo da chi ha scritto: ' + JSON.stringify(dir.rows || dir.err));
const upd = await as('cu', `update pee_verbali set presenti_mail = array['cu2@x.it'] where titolo = 'Staff presenti' returning presenti_mail`);
const after = await tit('coll'); ok(!after.includes('Staff presenti'), 'se l’autore toglie una persona dai presenti, non lo legge più');
ok(R.cu.includes('Staff bozza presenti'), 'l’autore legge le sue bozze');
console.log(`\n${oks} ok, ${fails} falliti`); process.exit(fails ? 1 : 0);
