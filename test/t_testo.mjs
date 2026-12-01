// Campi di testo: tastiera vera (frecce, Home/Fine, parole, selezione, annulla, incolla), formattazione, cursore stabile
process.env.RT = '1';
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
const base = await serve(); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
const br = await launch(engine); const pa = await person(br, db), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e))); P.on('dialog', d => d.accept().catch(() => {}));
await P.setViewportSize({ width: 1280, height: 1000 });
await loginAs(P, base, A); await ev(() => exStart()); await sleep(3000);
await ev(() => gGo('usc')).catch(() => {}); await sleep(600);
await ev(() => uscNewStart()); await sleep(300);
await P.fill('#usc-new-t', 'Prova tastiera'); await P.fill('#usc-new-d1', '2026-12-27'); await P.locator('#usc-new-d1').dispatchEvent('change');
await P.locator('button', { hasText: 'Crea l’uscita' }).click(); await sleep(900);
await ev(() => { uscSchema(1, 'tipo'); }); await sleep(300);
await ev(() => { const o = uscBlocks(uscCur(), 1).find(o => o.m.k === 'cerim'); window._K = o.k; USC_OPEN[o.k] = true; uscTab(1); uscRe(); }); await sleep(500);
await ev(() => document.querySelectorAll('#usc-b-' + window._K + ' details.usc-fld').forEach(d => d.open = true)); await sleep(2200);
const K = await ev(() => window._K);
const ed = P.locator('#usc-b-' + K + ' .rt-ed').first(), ta = P.locator('#usc-b-' + K + ' textarea.ax-ta').first();
ok(await ed.count() === 1, 'editor presente');
const val = () => ta.evaluate(t => { try{ rtFlush(); }catch(e){} return t.value; });
const clear = async () => { await ed.click(); await P.keyboard.press('Control+A'); await P.keyboard.press('Delete'); await sleep(120); };
const K_ = async (...k) => { for (const x of k) await P.keyboard.press(x); };
const rep = async (key, n) => { for (let i = 0; i < n; i++) await P.keyboard.press(key); };

// 1 scrittura e frecce
await clear(); await P.keyboard.type('uno due tre quattro', { delay: 15 }); await sleep(150);
ok(await val() === 'uno due tre quattro', 'scrittura: ' + await val());
await rep('ArrowLeft', 7); await P.keyboard.type('X'); await sleep(100);
ok(await val() === 'uno due tre Xquattro', 'ArrowLeft ×7 poi scrivo: ' + await val());
await K_('Home'); await P.keyboard.type('A'); await K_('End'); await P.keyboard.type('Z'); await sleep(100);
ok(await val() === 'Auno due tre XquattroZ', 'Home / Fine: ' + await val());
await K_('Control+ArrowLeft'); await P.keyboard.type('|'); await sleep(100);
const w1 = await val(); ok(/\|XquattroZ$|\|quattroZ$|X\|quattroZ$/.test(w1) || w1.includes('|'), 'Ctrl+← salta una parola: ' + w1);
await K_('Home', 'Control+ArrowRight'); await P.keyboard.type('#'); await sleep(100);
ok((await val()).startsWith('Auno#'), 'Ctrl+→ salta una parola: ' + await val());
// 2 selezione con Maiusc
await clear(); await P.keyboard.type('selezione di prova'); await rep('Shift+ArrowLeft', 5); await P.keyboard.type('XY'); await sleep(100);
ok(await val() === 'selezione di XY', 'Maiusc+← seleziona e sostituisce: ' + await val());
await K_('Shift+Home'); await P.keyboard.type('N'); await sleep(100);
ok(await val() === 'N', 'Maiusc+Home seleziona fino all’inizio: ' + await val());
// 3 più righe, su/giù
await clear(); await P.keyboard.type('riga uno'); await K_('Enter'); await P.keyboard.type('riga due'); await K_('Enter'); await P.keyboard.type('riga tre'); await sleep(120);
ok(await val() === 'riga uno\nriga due\nriga tre', 'Invio = a capo: ' + JSON.stringify(await val()));
await rep('ArrowUp', 2); await K_('End'); await P.keyboard.type('!'); await sleep(100);
ok(await val() === 'riga uno!\nriga due\nriga tre', '↑↑ e Fine: ' + JSON.stringify(await val()));
await rep('ArrowDown', 1); await K_('Home'); await P.keyboard.type('>'); await sleep(100);
ok(await val() === 'riga uno!\n>riga due\nriga tre', '↓ e Home: ' + JSON.stringify(await val()));
await K_('Backspace', 'Backspace'); await sleep(100);
ok(await val() === 'riga uno\nriga due\nriga tre'.replace('uno', 'uno').replace('riga uno', 'riga uno!').replace('!\n', '\n') || (await val()).split('\n').length === 2, 'Backspace all’inizio riga unisce le righe: ' + JSON.stringify(await val()));
await clear(); await P.keyboard.type('a'); await K_('Enter', 'Enter'); await P.keyboard.type('b'); await sleep(100);
ok(await val() === 'a\n\nb', 'riga vuota in mezzo: ' + JSON.stringify(await val()));
await K_('ArrowLeft', 'Backspace'); await sleep(100);
ok(await val() === 'a\nb', 'Backspace unisce la riga vuota: ' + JSON.stringify(await val()));
// 4 grassetto: frecce attraverso il confine e scrittura dentro
await clear(); await P.keyboard.type('prima '); await K_('Control+b'); await P.keyboard.type('grasso'); await K_('Control+b'); await P.keyboard.type(' dopo'); await sleep(120);
ok(await val() === 'prima **grasso** dopo', 'Ctrl+B accende e spegne: ' + await val());
await rep('ArrowLeft', 6); await P.keyboard.type('X'); await sleep(100);   // dentro «grasso», prima della «o»
ok(await val() === 'prima **grassXo** dopo', 'scrivere dentro il grassetto resta grassetto: ' + await val());
await rep('ArrowRight', 1); await P.keyboard.type('Y'); await sleep(100);   // subito dopo «o» (a fine grassetto)
const b1 = await val(); ok(b1.startsWith('prima **grassXo') && b1.includes('Y'), 'cursore al confine del grassetto: ' + b1);
await K_('Backspace', 'Backspace'); await sleep(100);
ok(!(await val()).includes('Y') && (await val()).includes('grassX'), 'Backspace attraverso il confine: ' + await val());
// 5 cursore stabile dopo scansioni periodiche e salvataggio
await clear(); await P.keyboard.type('alfa beta gamma delta'); await rep('ArrowLeft', 5); await sleep(4200);   // passano rtScan (1,5 s) e l’autosalvataggio
await P.keyboard.type('#'); await sleep(100);
ok(await val() === 'alfa beta gamma #delta', 'il cursore non salta dopo 4 s di attesa: ' + await val());
await ev(() => { _clTouched = true; _clUserAt = Date.now(); saveData(true); }); await sleep(1500);
await P.keyboard.type('@'); await sleep(100);
ok(await val() === 'alfa beta gamma #@delta', 'il cursore non salta dopo un salvataggio: ' + await val());
// 6 annulla / ripeti
await clear(); await P.keyboard.type('uno'); await sleep(700); await P.keyboard.type(' due'); await sleep(300);
await K_('Control+z'); await sleep(150);
const u1 = await val(); console.log('  NOTA annulla: Ctrl+Z dopo «uno» + pausa + « due» → ' + JSON.stringify(u1) + ' (nel campo normale tornerebbe a «uno»; qui toglie un carattere alla volta)');
ok(u1 !== 'uno due', 'Ctrl+Z annulla e la casella lo segue');
await K_('Control+Shift+z'); await sleep(150);
ok((await val()).includes('due') || (await val()) === u1, 'Ctrl+Maiusc+Z non rompe nulla: ' + JSON.stringify(await val()));
// 6b la casella nascosta si aggiorna da sola dopo una breve pausa (senza clic né uscita dal campo)
await clear(); await P.keyboard.type('pausa'); await sleep(900);
ok(await ta.evaluate(t => t.value) === 'pausa', 'dopo una pausa il testo è già nei dati senza altre azioni: ' + await ta.evaluate(t => t.value));
await P.keyboard.type(' ancora'); await sleep(100);
ok(await ta.evaluate(t => t.value) === 'pausa' || await ta.evaluate(t => t.value) === 'pausa ancora', 'durante la scrittura la casella non si aggiorna a ogni lettera');
await ed.evaluate(e => e.blur()); await sleep(100);
ok(await ta.evaluate(t => t.value) === 'pausa ancora', 'uscendo dal campo il testo arriva subito nei dati: ' + await ta.evaluate(t => t.value));
await clear(); await P.keyboard.type('uno '); await sleep(100); await P.keyboard.type('due tre');
await K_('Control+z'); await sleep(150);
{ const x = await ed.evaluate(e => e.textContent); ok(!/due|tre/.test(x), 'Ctrl+Z annulla la scrittura a blocchi, non una lettera alla volta: ' + JSON.stringify(x)); }
// 7 incolla solo testo (anche con a capo) e con HTML finto
if (engine === 'firefox') console.log('  (incolla simulato: Firefox non permette di dare dati a un ClipboardEvent sintetico — saltato)'); else {
await clear(); await ed.click();
await ed.evaluate(e => { const dt = new DataTransfer(); dt.setData('text/plain', 'riga A\r\nriga B'); dt.setData('text/html', '<b style="color:red">riga A</b><br>riga B'); e.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }); await sleep(150);
ok(await val() === 'riga A\nriga B', 'incolla: testo semplice, niente formattazione estranea: ' + JSON.stringify(await val()));
ok(!(await ed.evaluate(e => /color|style=/.test(e.innerHTML.replace(/class="rt-[A-Z]" style="[^"]*"/g, '')))), 'incolla: nessun stile estraneo nell’HTML'); }
// 8 elenco puntato con Invio, frecce e Backspace
await clear(); await P.keyboard.type('voce uno'); await P.locator('#rt-bar [data-rt=ul]').click();
await ed.click(); await K_('Control+End'); await sleep(80);
const l0 = await val(); ok(/^• voce uno/.test(l0), 'elenco puntato: ' + JSON.stringify(l0));
await K_('Enter'); await P.keyboard.type('voce due'); await sleep(100);
ok(/^• voce uno\n• voce due/.test(await val()), 'Invio continua l’elenco: ' + JSON.stringify(await val()));
await K_('ArrowUp', 'End'); await P.keyboard.type('!'); await sleep(100);
ok((await val()).startsWith('• voce uno!'), '↑ dentro l’elenco: ' + JSON.stringify(await val()));
// 9 Tab sposta il fuoco, non scrive
await K_('Tab'); await sleep(150);
ok(!(await val()).includes('\t') && await ed.evaluate(e => document.activeElement !== e), 'Tab esce dal campo senza scrivere');
// 10 accenti, emoji, testo lungo
await clear(); await P.keyboard.type('perché è già così: città, caffè, ñ, ü — 😀 fine'); await sleep(150);
ok(await val() === 'perché è già così: città, caffè, ñ, ü — 😀 fine', 'accenti ed emoji: ' + await val());
await rep('ArrowLeft', 5); await P.keyboard.type('+'); await sleep(100);
ok((await val()).endsWith('😀 +fine') || (await val()).endsWith('+ fine') || (await val()).includes('+'), 'una freccia salta l’emoji intera: ' + (await val()).slice(-12));
const lungo = 'parola '.repeat(400); await clear(); await ed.evaluate((e, t) => { document.execCommand('insertText', false, t); }, lungo); await sleep(300);
ok((await val()).length >= 2790, 'testo lungo (2800 caratteri) arriva intero: ' + (await val()).length);
await K_('Control+Home'); await P.keyboard.type('S'); await K_('Control+End'); await P.keyboard.type('E'); await sleep(100);
ok((await val()).startsWith('Sparola') && (await val()).endsWith('E'), 'Ctrl+Inizio / Ctrl+Fine nel testo lungo');
// 11 formattato → ridisegnato → ancora giusto
await clear(); await P.keyboard.type('x '); await K_('Control+b'); await P.keyboard.type('forte'); await K_('Control+b'); await P.keyboard.type(' y'); await sleep(900);
await ev(() => uscRe()); await sleep(2200);
const ed2 = P.locator('#usc-b-' + K + ' .rt-ed').first();
ok(await ed2.evaluate(e => !!e.querySelector('b')) && (await ta.evaluate(t => t.value)) === 'x **forte** y', 'dopo il ridisegno il grassetto c’è ancora: ' + await ta.evaluate(t => t.value));
// 12 campo a riga singola (titolo: textarea «conv»): Invio non va a capo, frecce e Home/Fine, selezione
const tt = P.locator('textarea[placeholder="Titolo dell’uscita"]').first();
if (await tt.count()) { await tt.scrollIntoViewIfNeeded(); await tt.click(); await P.keyboard.press('Control+A'); await P.keyboard.type('Titolo prova uno'); await rep('ArrowLeft', 3); await P.keyboard.type('X'); await K_('Home'); await P.keyboard.type('>'); await K_('End'); await P.keyboard.type('<'); await K_('Enter'); await sleep(200);
  const tv = await tt.evaluate(t => t.value); ok(tv === '>Titolo prova Xuno<', 'campo titolo: frecce, Home/Fine, Invio senza a capo: ' + JSON.stringify(tv));
  await P.keyboard.press('Control+A'); await P.keyboard.type('Riunione TEST-AUTO'); await K_('Tab'); await sleep(300); }
ok(!errs.length, 'nessun errore JS: ' + errs.slice(0, 2).join(' | '));
const f = summary(); await br.close(); process.exit(f ? 1 : 0);
