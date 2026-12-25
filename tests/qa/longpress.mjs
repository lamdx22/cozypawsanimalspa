// How long may a finger rest on a button? As long as it likes, and it is one press. Once as this browser does it (a click after any press), once as
// Android does it (no click after a long one). Then a finger that slides off a button: no press.
// Usage: longpress.mjs [<w>x<h>]
import { connect, serve, sleep, Report } from './lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('long press ' + size);
const ANDROID = `(() => { let t = 0; window.addEventListener('pointerdown', () => { t = performance.now(); }, true); window.addEventListener('click', (e) => { if (performance.now() - t > 400) e.stopImmediatePropagation(); }, true); })();`;
/** Every button that is pressed says so once: the sound of a click would not do, some have none. */
const rest = async (g, ui) => { let last = null; for (let i = 0; i < 80; i++) { const at = await g.center(`[data-ui="${ui}"]`); if (at && last && Math.hypot(at[0] - last[0], at[1] - last[1]) < 0.002) return at; last = at; await sleep(70); } throw new Error('no ' + ui); };
for (const [name, init] of [['click after any press', ''], ['no click after a long press', ANDROID]]) {
  const g = await c.page(srv.url + '?mock=1&level=2', w, h, { init }); await g.care();
  for (const ms of [60, 300, 500, 900, 2500]) { const out = []; for (const [ui, want] of [['pause', true], ['resume', false]]) { const [x, y] = await rest(g, ui); await g.hold(x, y, ms); await sleep(450); out.push((await g.st()).paused === want); } r.ok(`${name}: ${ms} ms pauses and goes on`, out.every(Boolean), out); if (!out.every(Boolean)) { await g.ev('__FALCON_GAME__.resume()'); await sleep(400); } }
  { const [x, y, bw] = await rest(g, 'pause'); await g.down(x, y); await sleep(300); await g.go([[x + (bw * 2) / w, y + (bw * 1.5) / h]], 300); await sleep(200); await g.up(); await sleep(400); r.ok(`${name}: a finger that slides off presses nothing`, !(await g.st()).paused); }
  // Through a whole chain of pages with slow presses: each one opens one page, never two.
  await g.play({ limit: 90 }); await sleep(3500); const seen = []; for (const ui of ['next', 'help']) { const [x, y] = await rest(g, ui); await g.hold(x, y, 900); await sleep(1500); const s = await g.st(); seen.push([ui, s.level, s.phase]); } r.ok(`${name}: next, then help, 900 ms each`, seen[0][2] !== 'care' && seen[1][1] === 3 && ['intro', 'care'].includes(seen[1][2]), seen);
  const starts = (await g.events()).filter((e) => e.startsWith('levelStart')).length; r.ok(`${name}: two levels were started`, starts === 2, starts); r.ok(`${name}: no errors`, !g.errors.length, g.errors); await g.done();
}
r.end(); srv.close(); c.close();
