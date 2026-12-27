// Materiali e spese (27/12): due persone aggiungono, tolgono, cambiano il numero o sostituiscono la cosa («Fornelletto» → «Pentole»). Nessuna riga può avere il nome di una e il numero dell'altra.
// uso: node test/unione/cose.mjs [pagina]
import { motore } from './estrai.mjs'; const M = motore(process.argv[2] || new URL('../../index.html', import.meta.url).pathname);
const J = JSON.stringify, cp = x => JSON.parse(J(x)); let ko = 0, n = 0; const ok = (c, t, x) => { n++; if(!c){ ko++; console.log('KO', t, J(x)); } };
const mer = (b, m, t, campo = 'mat') => { const W = r => campo === 'bm' ? {scheda:{uscite:{u1:{ax:{bm:{'k1':r}}}}}} : {scheda:{uscite:{u1:{ax:{[campo]:r}}}}}, G = o => campo === 'bm' ? o.scheda.uscite.u1.ax.bm.k1 : o.scheda.uscite.u1.ax[campo]; const out = {conf:[], det:[], up:['/scheda/uscite/u1/ax']}; return {r:G(M.clMerge(W(b), W(m), W(t), out)), out}; };
const F = {cosa:'Fornelletto', q:2, qm:'fissa', prov:'unita'}, P = {...F, cosa:'Pentole'}, nomi = L => L.map(r => (r.cosa || r.voce) + '×' + (r.q ?? r.importo)).sort().join(' ');
for(const c of ['mat', 'bm']){
  let x = mer([F], [P], [{...F, q:12}], c); ok(nomi(x.r) === 'Fornelletto×12 Pentole×2', c + ' nome sostituito, numero cambiato', x.r); x = mer([F], [{...F, q:12}], [P], c); ok(nomi(x.r) === 'Fornelletto×12 Pentole×2', c + ' al contrario', x.r);
  x = mer([F], [P], [F], c); ok(nomi(x.r) === 'Pentole×2', c + ' solo il nome', x.r); x = mer([F], [{...F, cosa:'Fornelletto a gas'}], [{...F, q:12}], c); ok(nomi(x.r) === 'Fornelletto a gas×12', c + ' nome completato: è la stessa cosa', x.r);
  x = mer([F], [{...F, cosa:'2 fornelletti'}], [{...F, q:12}], c); ok(nomi(x.r) === '2 fornelletti×12', c + ' nome riscritto simile', x.r);
  const R = {...F, _r:'r1'}; x = mer([R], [{...P, _r:'r1'}], [{...R, q:12}], c); ok(nomi(x.r) === 'Fornelletto×12 Pentole×2' && !x.r.some(r => r._r), c + ' con il contrassegno', x.r);
  x = mer([R], [{...P, _r:'r1'}], [{...R, cosa:'Corde'}], c); ok(nomi(x.r) === 'Corde×2 Pentole×2', c + ' due nomi diversi', x.r);
  const V = {_r:'r2', q:1}; x = mer([V], [{...V, cosa:'Pentole'}], [{...V, cosa:'Corde'}], c); ok(nomi(x.r) === 'Corde×1 Pentole×1', c + ' stessa riga vuota riempita in due', x.r);
  x = mer([], [{_r:'a', cosa:'Pen'}], [{_r:'b', cosa:'Cor'}], c); ok(x.r.length === 2 && x.r.every(r => r._r), c + ' due righe nuove', x.r); }
let x = mer([{voce:'Treno', importo:'100'}], [{voce:'Pullman', importo:'100'}], [{voce:'Treno', importo:'120'}], 'spese'); ok(nomi(x.r) === 'Pullman×100 Treno×120', 'spese', x.r);
x = mer([{id:'1', cosa:'Uno', q:1}], [{id:'1', cosa:'Pentole', q:1}], [{id:'1', cosa:'Uno', q:5}]); ok(nomi(x.r) === 'Pentole×5', 'con identificativo vero vale la voce', x.r);
let s = 11; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = L => L[Math.floor(rnd() * L.length)], COSE = ['Pentole', 'Corde', 'Teli', 'Mazzette', 'Fornelletto', 'Borracce', 'Nastro', 'Zattere', 'Gessi', 'Quaderni', 'Lanterne', 'Vernici', 'Ferri', 'Incudine', 'Drappi', 'Ombrelli', 'Uova', 'Yogurt', 'Kayak', 'Righelli']; let mesc = 0, perse = 0, seq = 0; const G = +(process.env.GIRI || 20000);
for(let g = 0; g < G; g++){ const liberi = COSE.slice().sort(() => rnd() - .5), segni = rnd() < .5, nuova = p => ({cosa:liberi.pop(), q:p + (++seq), qm:'fissa', prov:'unita', ...(segni ? {_r:p + seq} : {})}); const base = Array.from({length:Math.floor(rnd() * 5)}, () => nuova('b'));
  const fai = p => { const L = cp(base), mie = new Set(); for(let z = 1 + Math.floor(rnd() * 2); z--;){ const q = rnd(); if(q < .3 || !L.length){ L.push(nuova(p)); mie.add(L[L.length - 1]); } else { const r = pick(L); if(q < .6){ r.cosa = liberi.pop(); mie.add(r); } else if(q < .85){ r.q = p + (++seq); mie.add(r); } else { L.splice(L.indexOf(r), 1); mie.delete(r); } } } return {L, mie:[...mie]}; };
  const A = fai('m'), B = fai('t'), R = mer(base, A.L, B.L).r, k = r => r.cosa + '|' + r.q, C = new Set([...A.L, ...B.L].map(k));
  R.forEach(r => { if(!C.has(k(r))){ mesc++; if(mesc < 4) console.log('MESCOLATA', J([base, A.L, B.L, R].map(L => L.map(k)))); } });
  const N = new Set(R.map(r => r.cosa)); [...A.mie, ...B.mie].forEach(r => { if(!N.has(r.cosa)){ perse++; if(perse < 4) console.log('PERSA', k(r), J([base, A.L, B.L, R].map(L => L.map(k)))); } }); }
console.log({prove:n, ko, giri:G, mescolate:mesc, perse});
if(ko || mesc || perse) process.exit(1);
