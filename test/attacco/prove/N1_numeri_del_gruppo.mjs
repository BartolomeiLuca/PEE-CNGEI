// N1 · «Numeri del Gruppo»: 200 Gruppi a caso, i totali e i confronti dell'app contro un conto indipendente. Poi tre casi cattivi: due Unità con lo stesso nome, un valore che scende a zero, numeri portati due volte nel PP.
import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs'; await avvia();
const carta = (nome, br, n) => ({id:nome + br, tipo:'unita', consegnato:true, autore_nome:'x', autore_branca:br, data:{v:2, unita:nome, b:{}, s:{}, r:{}, n}});
await ripeti('N1a totali e confronti a caso', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const w = await chi(db, u); const R = k => Math.floor(Math.random() * k); let brutti = [];
  for(let g = 0; g < 200; g++){ const U = Array.from({length:1 + R(6)}, (_, i) => ['Unità ' + i, ['L', 'E', 'R'][R(3)]]); const mk = p => U.filter(() => Math.random() < p).map(([n, b]) => carta(n, b, {tot:1 + R(40), m:1 + R(20), f:1 + R(20), ann:[1 + R(9), 1 + R(9), 1 + R(9), b === 'R' ? 0 : 1 + R(9)], staff:1 + R(9)}));
    const cur = mk(.9), prev = mk(.7); if(!cur.length) continue; const T = await w.ev(([a, b]) => numTutti(numCarte(a), numCarte(b)).filter(x => ['tot', 'm', 'f', 'staff', 'a0', 'pass'].includes(x.id)).map(x => [x.id, x.g, x.gp, x.d]), [cur, prev]);
    const val = {tot:c => c.data.n.tot, m:c => c.data.n.m, f:c => c.data.n.f, staff:c => c.data.n.staff, a0:c => c.data.n.ann[0], pass:c => c.autore_branca === 'R' ? null : c.data.n.ann[3]};
    for(const [id, gg, gp] of T){ const s = L => { const v = L.map(val[id]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; }; const com = cur.map(c => [c, prev.find(p => p.data.unita === c.data.unita)]).filter(([c, p]) => p && val[id](c) != null && val[id](p) != null); const ep = com.length ? com.reduce((t, [, p]) => t + val[id](p), 0) : null;
      if(String(gg) !== String(s(cur)) || String(gp ?? null) !== String(ep)) brutti.push([id, gg, s(cur), gp, ep]); } }
  await w.ctx.close(); return {atteso:'nessuna differenza', ottenuto:brutti.length + ' differenze ' + JSON.stringify(brutti.slice(0, 4)), difetto:brutti.length > 0}; });
await ripeti('N1b due Unità con lo stesso nome (es. due «Branco Fiore Rosso» scritti uguali, oppure senza nome)', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const w = await chi(db, u);
  const cur = [carta('Seeonee', 'L', {tot:20}), carta('Seeonee', 'E', {tot:30})], prev = [carta('Seeonee', 'L', {tot:18}), carta('Seeonee', 'E', {tot:33})];
  const r = await w.ev(([a, b]) => { const x = numTutti(numCarte(a), numCarte(b)).find(x => x.id === 'tot'); return {g:x.g, anno_scorso:x.gp, diff:x.d, unita:x.u}; }, [cur, prev]); await w.ctx.close();
  return {atteso:'oggi 50, anno scorso 51', ottenuto:JSON.stringify(r), difetto:String(r.anno_scorso) !== '51'}; });
await ripeti('N1c un valore che scende a zero', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const w = await chi(db, u);
  const cur = [carta('A', 'E', {tot:20, m:20, f:0}), carta('B', 'E', {tot:20, m:10, f:10})], prev = [carta('A', 'E', {tot:20, m:12, f:8}), carta('B', 'E', {tot:20, m:10, f:10})];
  const r = await w.ev(([a, b]) => { const x = numTutti(numCarte(a), numCarte(b)).find(x => x.id === 'f'); return {femmine_oggi:x.g, anno_scorso:x.gp, diff:x.d, unita:x.u.length}; }, [cur, prev]); await w.ctx.close();
  return {atteso:'femmine: oggi 10, anno scorso 18, 8 in meno', ottenuto:JSON.stringify(r), difetto:String(r.anno_scorso) !== '18'}; });
await fine();
