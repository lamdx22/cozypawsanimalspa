// A level with nothing new, all lessons learnt: the wound calls after 8 s, the button wiggles after 14 s, the hand comes after 20 s. The clock
// runs from the last time a job got on, also under a finger that gets nothing done; a finger on the screen takes the hand away at once.
// Usage: last_hand.mjs [<w>x<h>] [level ...]
import { connect, serve, sleep, Report, LEVELS } from './lib.mjs';
const [size = '390x844', ...rest] = process.argv.slice(2), levels = rest.length ? rest.map(Number) : [4, 7], [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('last hand ' + size);
const KNOWN = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat', 'glove', 'mist', 'polish', 'clipper', 'ribbon', 'stuck', 'sand_ear', 'quill', 'shed', 'ice', 'rinse', 'cough', 'dull_shell', 'film', 'gash', 'vines', 'shell', 'locket', 'mix', 'germ', 'bones'];
const near = (v, want, e = 1) => v !== null && Math.abs(v - want) < e;
for (const n of levels) for (const busy of [false, true]) {
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ stars: LEVELS.map((_, i) => (i < n - 1 ? 3 : 0)), lessons: KNOWN, set: 10 }))};` }); await g.care();
  const see = () => g.ev(`(() => { const e = document.querySelector('[data-ui=hand]'); return { hand: !!e && !e.hidden, wig: document.querySelector('.wig')?.dataset.tool ?? null }; })()`), name = `L${n} ${busy ? 'stroking the pet all the time' : 'left alone'}`;
  const s0 = await g.st(), t0 = Date.now(), at = () => (Date.now() - t0) / 1000; let wig = null, hand = null, down = 0;
  while (at() < 26 && hand === null) { const s = await see(); if (s.wig && wig === null) wig = at(); if (s.hand) { hand = at(); break; } if (busy && !down) { await g.down(0.5, 0.5); down = at(); } else if (busy && at() - down > 3) { await g.up(); down = 0; await sleep(700); continue; } if (busy) await g.go([[0.42, 0.5], [0.58, 0.5]], 180); await sleep(40); }
  if (down) await g.up();
  r.ok(`${name}: ${busy ? '' : 'the button after 14 s, '}the hand after 20 s`, (busy || near(wig, 14)) && (busy ? hand >= 19.5 && hand < 24.5 : near(hand, 20)), { wig, hand });
  const c1 = (await g.st()).comfort; await sleep(2000); r.ok(`${name}: comfort waits`, (await g.st()).comfort === c1, [s0.comfort, c1]);
  await g.down(0.04, 0.45); await sleep(60); const off = !(await see()).hand; await g.up(); r.ok(`${name}: a finger takes it away at once`, off); await sleep(900); r.ok(`${name}: and it comes back`, (await see()).hand);
  if (!busy) { const a = (await g.st()).ailments.find((x) => !x.done && x.visit === 0 && x.type !== 'bath'); await g.job(a.id); const t1 = Date.now(); let v = null; while (Date.now() - t1 < 9000) { if ((await see()).hand) { v = (Date.now() - t1) / 1000; break; } await sleep(50); } r.ok(`${name}: the next step after 4 s`, near(v, 4, 1.3), v); }
  r.ok(`${name}: no errors`, !g.errors.length, g.errors); await g.done();
}
r.end(); srv.close(); c.close();
