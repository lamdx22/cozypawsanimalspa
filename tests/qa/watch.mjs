// F-15: while the teaching hand shows, comfort does not fall; a finger on the screen lets it fall again. Level 5, nothing learnt yet.
// Usage: watch.mjs [<w>x<h>]
import { connect, serve, sleep, Report } from './lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('watch ' + size), DRAIN = 0.0055;
const g = await c.page(srv.url + '?mock=1&level=5', w, h, { init: 'localStorage.dev_save = "{}";' }); await g.care();
const hand = () => g.ev(`(() => { const e = document.querySelector('[data-ui=hand]'); return !!e && !e.hidden; })()`), C = async () => (await g.st()).comfort, n4 = (v) => Math.round(v * 1e4) / 1e4;
await g.until(`(() => { const e = document.querySelector('[data-ui=hand]'); return !!e && !e.hidden; })()`, 5000);
const a = await C(); await sleep(6000); r.ok('the hand shows for 6 s: comfort stays', (await hand()) && (await C()) === a, n4(a - (await C())));
const b = await C(), t0 = Date.now(); await g.down(0.04, 0.45); await sleep(4000); const gone = !(await hand()), sec = (Date.now() - t0) / 1000, lost = b - (await C()); await g.up();
r.ok('a finger down for 4 s: no hand, and it falls', gone && Math.abs(lost - DRAIN * sec) < 0.004, { lost: n4(lost), want: n4(DRAIN * sec) });
await sleep(1600); const d = await C(); await sleep(4000); r.ok('the hand is back: comfort stays again', (await hand()) && (await C()) === d, n4(d - (await C())));
r.ok('no errors', !g.errors.length, g.errors); await g.done(); r.end(); srv.close(); c.close();
