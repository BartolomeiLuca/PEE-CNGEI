import { motore } from './estrai.mjs'; const M = motore(process.env.PAGINA || new URL('../../index.html', import.meta.url).pathname);
const J = JSON.stringify, cp = x => JSON.parse(J(x)); let ko = 0, n = 0; const ok = (c, t, x) => { n++; if(!c){ ko++; console.log('KO', t, J(x)); } };
const mer = (b, m, t, up, k = 'a') => { const out = {conf:[], det:[]}; if(up) out.up = up; const r = M.clMerge({[k]:b}, {[k]:m}, {[k]:t}, out); return {r:r[k], out}; };
const E = {nome:'Elena Finta'}, Lu = {ruolo:'', nome:'Luisa'}, LB = {ruolo:'', nome:'Luisa Bianchi'}, Ma = {ruolo:'', nome:'Mario Rossi', tel:'333111'};
let x = mer([E], [E, Lu], [E, Ma]); ok(J(x.r) === J([E, Ma, Lu]), 'aggiunte', x.r);
x = mer([E, Lu], [E, LB], [E, Ma, Lu]); ok(J(x.r) === J([E, Ma, LB]), 'difetto 1', x.r);
x = mer([E, Lu, Ma], [E, Ma], [E, Lu, {...Ma, tel:'444'}]); ok(J(x.r) === J([E, {...Ma, tel:'444'}]), 'tolta una, cambiata un’altra', x.r);
x = mer([E, Lu, Ma], [E, Lu], [E, Lu, {...Ma, tel:'444'}]); ok(x.r.length === 3 && x.r[2].tel === '444', 'tolta da me, lavorata dall’altra: resta', x.r);
x = mer([{}, {}, {}], [{a:'uno'}, {}, {}], [{}, {a:'due'}, {}]); ok(J(x.r) === J([{a:'uno'}, {a:'due'}, {}]), 'righe vuote', x.r);
x = mer([0, 1], [0, 2], [0, 3]); ok(J(x.r) === '[0,3,2]' && !x.out.conf.length, 'scelte', x); x = mer([0, 1, 2], [0, 2], [0, 1, 2, 3]); ok(J(x.r) === '[0,2,3]', 'scelte tolte', x.r);
x = mer([8, 5, 3], [6, 5, 3], [8, 5, 9], null, 'numAnn'); ok(J(x.r) === '[6,5,9]', 'numeri', x.r);
x = mer(['8', '', '7'], ['8', '4', '7'], ['9', '', '7']); ok(J(x.r) === '["9","4","7"]', 'numeri testo', x.r);
x = mer(['P', 'C'], ['P', 'C', 'S'], ['C']); ok(J(x.r) === '["C","S"]', 'insieme', x.r);
x = mer([E, Lu, Ma], [Ma, E, Lu], [E, Lu, Ma, LB]); ok(x.r.length === 4 && x.r[0].nome === 'Mario Rossi', 'ordine cambiato', x.r);
x = mer([{id:'1', t:'a'}, {id:'2', t:'b'}], [{id:'2', t:'b'}, {id:'1', t:'a2'}], [{id:'1', t:'a'}, {id:'2', t:'b2'}, {id:'3', t:'c'}]); ok(J(x.r) === J([{id:'2', t:'b2'}, {id:'3', t:'c'}, {id:'1', t:'a2'}]) || x.r.length === 3 && x.r.find(q => q.id === '1').t === 'a2' && x.r.find(q => q.id === '2').t === 'b2', 'identificativi', x.r);
x = mer([E], [E, Lu], [E, Lu]); ok(x.r.length === 2, 'stessa riga due volte', x.r);
x = mer([E], [E, {ruolo:''}], [E, {ruolo:''}, Ma], ['/a']); ok(x.r.length >= 3 && J(x.r).includes('Mario'), 'righe vuote mie e altrui', x.r);
x = mer([{nome:'Anna', tel:'1'}], [{nome:'Zeno', tel:'2'}], [{nome:'Anna', tel:'1', mail:'anna@x'}]); ok(!x.r.some(q => q.nome === 'Zeno' && q.mail), 'riga riscritta: niente mescolanze', x.r);
// ordine delle chiavi come nel database
const rio = v => Array.isArray(v) ? v.map(rio) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, rio(v[k])])) : v;
x = mer([E, Ma], [E], rio([E, Ma, {tel:'9', nome:'Nuova'}])); ok(x.r.length === 2 && !x.out.conf.length, 'chiavi riordinate', x);
// a caso: identità nascosta (campo «_») tolta prima di unire; ogni persona aggiunge, completa, toglie, sposta
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = L => L[Math.floor(rnd() * L.length)]; const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elsa', 'Fabio', 'Gaia', 'Hugo', 'Ida', 'Lino', 'Mara', 'Nino', 'Olga', 'Pia', 'Rino', 'Sara', 'Tea', 'Ugo', 'Vera', 'Zoe']; let seq = 0;
const nuova = p => ({_:p + (++seq), nome:pick(NOMI) + ' ' + p + seq, tel:'3' + p + seq, ruolo:pick(['cu', 'vcu', 'sis', ''])}), spoglia = L => L.map(({_, ...r}) => r);
let mesc = 0, perse = 0, doppie = 0, tornate = 0, G = 20000;
for(let g = 0; g < G; g++){ const base = Array.from({length:Math.floor(rnd() * 6)}, () => nuova('b')); const azioni = p => { const L = cp(base), fatto = {tolte:new Set(), cambiate:{}, nuove:[]}; for(let z = 1 + Math.floor(rnd() * 3); z--;){ const q = rnd(); if(q < .4 || !L.length){ const r = nuova(p); L.splice(rnd() < .7 ? L.length : Math.floor(rnd() * (L.length + 1)), 0, r); fatto.nuove.push(r); } else if(q < .8){ const r = pick(L), c = pick(['nome', 'tel']); r[c] = r[c] + (c === 'nome' ? ' ' + p + 'x' : p); if(!r._.startsWith(p)) (fatto.cambiate[r._] = fatto.cambiate[r._] || {})[c] = r[c]; } else { const i = Math.floor(rnd() * L.length); fatto.tolte.add(L[i]._); fatto.nuove = fatto.nuove.filter(n => n !== L[i]); L.splice(i, 1); } } return {L, f:fatto}; };
  const A = azioni('m'), B = azioni('t'), x = mer(spoglia(base), spoglia(A.L), spoglia(B.L), ['/a']); const R = x.r, n0 = r => (/(b|m|t)\d+/.exec(r.nome) || [''])[0], t0 = r => (/(b|m|t)\d+/.exec(r.tel) || [''])[0];
  if(R.some(r => n0(r) !== t0(r))){ mesc++; if(mesc < 4) console.log('MESCOLATA', J([spoglia(base), spoglia(A.L), spoglia(B.L), R])); }
  const id = R.map(n0); if(new Set(id).size !== id.length){ doppie++; if(doppie < 4) console.log('DOPPIA', J([spoglia(base), spoglia(A.L), spoglia(B.L), R])); }
  for(const r of [...A.f.nuove, ...B.f.nuove]) if(!id.includes(r._)){ perse++; if(perse < 4) console.log('PERSA', r._, J([spoglia(base), spoglia(A.L), spoglia(B.L), R])); }
  for(const r of base){ const via = A.f.tolte.has(r._) || B.f.tolte.has(r._), camb = A.f.cambiate[r._] || B.f.cambiate[r._]; if(!via && !id.includes(r._)){ perse++; if(perse < 4) console.log('PERSA base', r._); } if(via && !camb && id.includes(r._)) tornate++; } }
console.log({prove:n, ko, giri:G, mescolate:mesc, doppie, perse, tornate});
