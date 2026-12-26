import fs from 'fs'; import vm from 'vm';
export function motore(f){ const s = fs.readFileSync(f, 'utf8'); const a = s.indexOf('let _kc = null;'), b = s.indexOf('const CL_QUIET = '), c = s.indexOf('function clPezze('), d = s.indexOf('// prima di un invio: ricorda');
  const ctx = {console, scheda:{}}; vm.createContext(ctx); vm.runInContext(s.slice(a, b).replace(/^const /gm, 'var ').replace(/^let /gm, 'var ') + s.slice(c, d), ctx); return ctx; }
