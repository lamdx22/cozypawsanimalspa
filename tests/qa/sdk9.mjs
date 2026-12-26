// The contract from every place the game can be in: `startLevel(n)` lands in level n, one `levelStart` for it, never a `win` or `lose` too many; `?level=N`; lost and tried again. Everything won and lost by hand.
// Usage: sdk9.mjs <w>x<h>
import { connect, serve, sleep, Report, LEVELS } from './lib.mjs';
import { known, n3, toJob } from './r9lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('contract ' + size);
const g = await c.page(srv.url + '?mock=1&level=8', w, h, { init: known(31) }); await g.care(); await sleep(400);
r.ok('?level=8', (await g.st()).level === 8 && (await g.events()).join() === 'levelStart:7', await g.events());
let seen = 1;
/** From here to level n: what came of it. */
async function to(n, from, before = []) {
  const e0 = (await g.events()).slice(seen); await g.ev(`__FALCON_GAME__.startLevel(${n - 1}), 1`); const t0 = Date.now(); let ok = true; await sleep(60); await g.until(`__COZY__.state().level === ${Math.min(30, Math.max(1, n))} && __COZY__.state().phase === "care"`, 9000).catch(() => { ok = false; }); const ms = Date.now() - t0; await sleep(700);
  const s = await g.st(), ev = (await g.events()).slice(seen), log = await g.logLevel(), want = [...before, `levelStart:${Math.min(30, Math.max(1, n)) - 1}`], left = await g.ev(`['ending','postcard','reunion','retry','resume','letter'].filter((u) => { const e = document.querySelector('[data-ui=' + u + ']'); return e && e.getBoundingClientRect().width && getComputedStyle(e).opacity > 0.05; })`); seen += ev.length;
  r.ok(`from ${from} to level ${n}`, ok && ev.join() === want.join() && !left.length && s.comfort > 0.47 && s.tools.length > 0 && !s.paused && !g.errors.length, { ms, ev, before: e0, left, comfort: n3(s.comfort), paused: s.paused, last: log.slice(-3), errors: g.errors.slice(0, 2) });
}
const lvl = async (n) => { await g.start(n); await sleep(500); seen = (await g.events()).length; };
await to(21, 'care');
await g.press('pause'); await sleep(400); await to(22, 'the pause menu');
await g.ev('__FALCON_GAME__.pause(), 1'); await sleep(300); await to(12, 'a game the shell has paused'); await g.ev('__FALCON_GAME__.resume(), 1');
await g.ev('__FALCON_GAME__.pause(), 1'); await g.press('pause').catch(() => {}); await g.ev('__FALCON_GAME__.resume(), 1'); await sleep(200); await to(8, 'pause and resume');
for (const a of (await g.st()).ailments.filter((x) => x.visit === 0)) await g.job(a.id); await g.until('__COZY__.state().phase === "move"', 6000).catch(() => {}); const mv = (await g.st()).phase; await sleep(500); await to(14, `the way from one room to the other (${mv})`);
await to(99, 'care'); await to(-3, 'care');
// won, at three moments
const win = async (n) => { await lvl(n); const e = await g.play({ limit: 150 }); return e.phase; };
await win(30); await sleep(250); await to(30, 'the very moment of the win of 30', ['win']);
await win(8); await g.until('!!document.querySelector("[data-ui=next]")?.getBoundingClientRect().width', 12000); await sleep(700); await to(9, 'the card of a won level', ['win']);
await win(8); await g.press('next', 15000); await sleep(1300); await to(15, 'the next postcard', ['win']);
await win(18); await g.press('next', 15000); await sleep(1500); await to(19, 'the page of a finished chapter', ['win']);
await win(30); await g.press('next', 15000); await sleep(1500); await to(1, 'the last page of all', ['win']);
// lost by wrong tools
const lose = async (n) => { await lvl(n); for (let i = 0; i < 60; i++) { const s = await g.st(); if (s.phase === 'lost') return i; const a = s.ailments.find((x) => !x.done && x.screen && x.visit === s.visit && x.type === { 22: 'rash', 30: 'mud' }[n]) ?? s.ailments.find((x) => !x.done && x.screen); const t = s.tools.find((x) => x.id === { 22: 'bandage', 30: 'dryer' }[n]) ?? s.tools.at(-1); await g.tool(t.id); await g.hold(...(await g.over(...a.screen)), 1050); await sleep(300); } return -1; };
const falls = await lose(22); r.ok('level 22 lost by the bandage in the tray that is of no use', falls > 0 && (await g.st()).phase === 'lost', { touches: falls }); await sleep(2600); await g.press('retry'); await g.care(9000); await sleep(400); const ev = (await g.events()).slice(seen); r.ok('Try again: lost once, started once', ev.join() === 'lose,levelStart:21', [ev, (await g.logLevel()).slice(-4)]); seen += ev.length;
const e22 = await g.play({ limit: 150 }); r.ok('and won after that', e22.phase === 'won' && e22.stars === 3 && (await g.events()).slice(seen).join() === 'win', [e22.stars, (await g.logLevel()).slice(-4)]);
await lose(30); await sleep(150); await to(30, 'the very moment of a loss', ['lose']); await lose(30); await sleep(2600); await to(24, 'the card of a lost level', ['lose']);
// garden
await g.toGarden(); await sleep(1500); await to(17, 'the garden'); await g.toGarden(); await sleep(900); if (await g.center('[data-ui=play]')) { await g.press('play'); await sleep(900); } await to(10, 'the postcard in the garden');
// storm
seen = (await g.events()).length; await g.ev('for (let i = 0; i < 30; i++) __FALCON_GAME__.startLevel(i); 1'); await sleep(2500); await g.care(9000); const st = (await g.events()).slice(seen); r.ok('all thirty at once: the last one, once', (await g.st()).level === 30 && st.join() === 'levelStart:29' && !g.errors.length, st);
const log = await g.logLevel(), odd = []; let open = null; for (const x of log) { const [k, n] = x.split(':'); if (/start/i.test(k)) { open = n; } else { if (open !== n) odd.push(x); open = null; } } r.ok('log_level: every end belongs to a start of the same level', !odd.length, { entries: log.length, odd: odd.slice(0, 5), kinds: [...new Set(log.map((x) => x.split(':')[0]))] });
await g.done();
for (const n of [1, 9, 15, 22, 30]) { const p = await c.page(srv.url + '?mock=1&level=' + n, w, h); await p.care(); await sleep(400); r.ok(`?level=${n} with an empty save`, (await p.st()).level === n && (await p.events()).join() === `levelStart:${n - 1}` && !p.errors.length, [await p.events(), p.errors.slice(0, 2)]); await p.done(); }
r.end(); srv.close(); c.close();
