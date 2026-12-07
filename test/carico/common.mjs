// Strumenti comuni per le prove di carico sulla COPIA di PEE (mai sul database vero).
import { createClient } from '@supabase/supabase-js';

export const URL_ = process.env.PEE_URL, KEY = process.env.PEE_KEY;
if (!URL_ || !KEY) { console.error('Mancano PEE_URL / PEE_KEY'); process.exit(2); }
if (/owsqsjayevfavgkwk/.test(URL_)) { console.error('STOP: questo è il database VERO.'); process.exit(3); }

export const PW = 'ProvaPee-2026!x';
export const RUN = process.env.PEE_RUN || Date.now().toString(36);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const email = i => `pee.prova.${RUN}.${i}@example.com`;

// interruttore di stop: crea il file /tmp/STOP e tutti i lavoratori si fermano
import fs from 'node:fs';
export const stopped = () => fs.existsSync('/tmp/STOP');

export function mk() {
  return createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 50 } } });
}

// statistiche di latenza
export class Stat {
  constructor(nome) { this.nome = nome; this.t = []; this.err = {}; this.n = 0; }
  ok(ms) { this.t.push(ms); this.n++; }
  ko(c) { c = String(c || '?').slice(0, 60); this.err[c] = (this.err[c] || 0) + 1; this.n++; }
  riga() {
    const a = [...this.t].sort((x, y) => x - y), q = p => a.length ? Math.round(a[Math.min(a.length - 1, Math.floor(p * a.length))]) : 0;
    const e = Object.entries(this.err).map(([k, v]) => `${k}×${v}`).join(' ');
    return `${this.nome.padEnd(14)} n=${String(this.n).padStart(4)} ok=${String(a.length).padStart(4)} p50=${String(q(0.5)).padStart(5)}ms p95=${String(q(0.95)).padStart(5)}ms max=${String(q(1)).padStart(5)}ms ${e ? 'ERRORI: ' + e : ''}`;
  }
}

// iscrizione con ripresa in caso di limite (429)
export async function iscrivi(i, nome) {
  const sb = mk();
  for (let k = 0; k < 8; k++) {
    const t0 = performance.now();
    const { data, error } = await sb.auth.signUp({ email: email(i), password: PW, options: { data: { nome } } });
    if (!error && data.session) return { sb, user: data.user, ms: performance.now() - t0 };
    if (error && /rate|429|too many/i.test(error.message + error.status)) { await sleep(20000 * (k + 1)); continue; }
    if (error && /already/i.test(error.message)) { const r = await sb.auth.signInWithPassword({ email: email(i), password: PW }); if (!r.error) return { sb, user: r.data.user, ms: performance.now() - t0 }; }
    throw new Error('signup ' + i + ': ' + (error ? error.message : 'nessuna sessione'));
  }
  throw new Error('signup ' + i + ': troppi tentativi');
}

export async function profilo(sb, user, nome, gruppo) {
  const { error } = await sb.from('pee_profili').upsert({ user_id: user.id, nome, ruolo: 'cg', gruppo, sezione: 'Sezione Prova' });
  if (error) throw new Error('profilo: ' + error.message);
}

// contenuto di un Piano di prova: dimensione approssimata in KB
export function dati(kb, seme) {
  const o = { v: 1, prova: true, seme, aree: {} };
  const riga = 'Testo di prova per il Piano di Gruppo: continuità tra le Unità, formazione dei capi e uso del PEE. ';
  const n = Math.max(1, Math.floor(kb * 1024 / (riga.length + 40) / 6));
  for (const a of ['educativa', 'formativa', 'gestionale', 'sviluppo', 'territorio', 'extra']) o.aree[a] = Array.from({ length: n }, (_, j) => ({ id: a + j, t: riga + j }));
  return o;
}

// Piano con la struttura reale: sezioni a elenco con id, più i campi piccoli. kb ≈ peso totale.
export function datiP(kb, seme) {
  const liste = ['analisi', 'obiettivi', 'azioni', 'uniti', 'spunti', 'disp', 'spg', 'tappe', 'cal'];
  const riga = 'Testo di prova per il Piano di Gruppo: continuità tra le Unità, formazione dei capi e uso del PEE. ';
  const per = Math.max(1, Math.floor(kb * 1024 / liste.length / (riga.length + 40)));
  const o = { v: 1, swot: { s: [], w: [], o: [], t: [] }, persone: {}, delibera: { data: '', luogo: '' }, sezione: 'Sezione Prova', gruppo: 'Gruppo Prova', seme };
  for (const k of liste) o[k] = Array.from({ length: per }, (_, j) => ({ id: k + j, t: riga + j }));
  return o;
}
