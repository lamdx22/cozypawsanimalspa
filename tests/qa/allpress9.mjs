// Every button of the game, held for 0.6 and 1.2 s, in a browser that sends no click after 400 ms (Android) and in one that does: each press does its one thing, once.
// Usage: allpress9.mjs <w>x<h>       Pictures: allpress/
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
import { known } from './r9lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('every button held ' + size); fs.mkdirSync(path.join(SHOTS, 'allpress'), { recursive: true });
const ANDROID = `window.__stopped = 0; (() => { let t = 0; window.addEventListener('pointerdown', () => { t = performance.now(); }, true); window.addEventListener('click', (e) => { if (performance.now() - t > 400) { window.__stopped++; e.stopImmediatePropagation(); e.preventDefault(); } }, true); })();`;
const rest = async (g, ui, ms = 12000) => { let last = null; const t = Date.now(); while (Date.now() - t < ms) { const at = await g.center(`[data-ui="${ui}"]`); if (at && last && at[1] < 1 && Math.hypot(at[0] - last[0], at[1] - last[1]) < 0.002) return at; last = at; await sleep(70); } throw new Error('no button ' + ui); };
for (const [kind, init] of [['no click after 0.4 s', ANDROID], ['with clicks', '']]) for (const ms of [600, 1200]) {
  const g = await c.page(srv.url + '?mock=1&level=2', w, h, { init: known(6, { slots: [0, 1, 2, 3, 4] }) + init }), out = [], starts = async () => (await g.events()).filter((e) => e.startsWith('levelStart')).length, set = async () => JSON.parse(await g.ev('localStorage.dev_save'));
  const press = async (ui) => { const [x, y] = await rest(g, ui); await g.hold(x, y, ms); await sleep(700); }, want = (what, pass, is) => { out.push(`${what}: ${pass ? 'ok' : 'NOT ' + JSON.stringify(is)}`); if (!pass) g.shot(`allpress/${size}_${ms}_${what.replace(/\W+/g, '_')}`).catch(() => {}); };
  try {
    await g.care(15000);
    { const t = (await g.st()).tools.at(-1); await g.hold(...t.screen, ms); await sleep(200); const s = await g.st(); want('a tool of the tray', s.tool === t.id, s.tool); }
    await press('pause'); want('pause', (await g.st()).paused, false);
    for (const ui of ['sound', 'music']) { const on = async () => g.ev(`document.querySelector('[data-ui=${ui}]').getAttribute('aria-pressed')`), a = await on(); await press(ui); const b = await on(); want(ui + ' turned once', a !== b, [a, b]); await press(ui); want(ui + ' turned back', (await on()) === a, await on()); }
    await press('resume'); want('resume', !(await g.st()).paused, true);
    let n = await starts(); await press('pause'); await press('restart'); await g.care(15000); await sleep(400); want('restart, one start', (await starts()) === n + 1 && !(await g.st()).paused, (await starts()) - n);
    await press('pause'); await press('garden'); await g.until('__COZY__.state().phase === "garden"'); await sleep(2500); want('garden from the pause card', true);
    { let card = false; for (let y = 0.42; y < 0.75 && !card; y += 0.05) for (let x = 0.15; x < 0.9 && !card; x += 0.1) { await g.tap(x, y); await sleep(220); card = !!(await g.center('[data-ui=care-again]')); } n = await starts(); if (card) { await press('care-again'); await g.care(15000); await sleep(300); want('Care again, one start', (await starts()) === n + 1, (await starts()) - n); await press('pause'); await press('garden'); await g.until('__COZY__.state().phase === "garden"'); await sleep(2500); } else want('a friend to tap', false, 'none found'); }
    n = await starts(); await press('play'); want('Play shows the postcard, starts nothing', !!(await g.center('[data-ui=help]')) && (await starts()) === n, await g.st().then((s) => [s.level, s.phase])); await press('home'); await sleep(900); want('the house on the postcard', !(await g.center('[data-ui=help]')) && !!(await g.center('[data-ui=play]')), 'still there');
    await press('play'); await press('help'); await g.care(15000); await sleep(400); want('Help!, one start', (await starts()) === n + 1, (await starts()) - n); const L = (await g.st()).level;
    await g.ev('__FALCON_GAME__.debug.win()'); await press('next'); await sleep(1800); { const s = await g.st(); const page = !!(await g.center('[data-ui=reunion-next]')); want(`Next after level ${L}, one page`, page || !!(await g.center('[data-ui=help]')), s.phase); if (page) { await press('reunion-next'); await sleep(1500); want('Next on the chapter page', !!(await g.center('[data-ui=help]')) && !(await g.center('[data-ui=reunion-next]')), 'no'); } }
    n = await starts(); await press('help'); await g.care(15000); await sleep(400); want(`Help! to level ${(await g.st()).level}`, (await g.st()).level === L + 1 && (await starts()) === n + 1, [(await g.st()).level, L]);
    await g.ev('__FALCON_GAME__.debug.lose()'); await sleep(600); n = await starts(); await press('retry'); await g.care(15000); await sleep(400); want('Try again, one start', (await starts()) === n + 1, (await starts()) - n);
    await g.ev('__FALCON_GAME__.debug.lose()'); await sleep(600); await press('garden'); await g.until('__COZY__.state().phase === "garden"'); want('garden from the card of a lost level', true); await sleep(1500); await press('play'); await press('help'); await g.care(15000);
    await g.ev('__FALCON_GAME__.debug.win()'); await press('garden'); await g.until('__COZY__.state().phase === "garden"'); want('garden from the card of a won level', true);
  } catch (e) { out.push('NOT finished: ' + String(e.message ?? e).slice(0, 200)); await g.shot(`allpress/${size}_${ms}_crash`).catch(() => {}); }
  r.ok(`${kind}, ${ms} ms`, !out.some((x) => /NOT/.test(x)) && !g.errors.length, { out, 'clicks held back': init ? await g.ev('window.__stopped') : '-', errors: g.errors.slice(0, 2) }); await g.done();
}
r.end(); srv.close(); c.close();
