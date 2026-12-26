// Whoever has just needed the hand gets it sooner, until a step goes well without it. Level 18 (five vines, then burrs), all lessons learnt.
// Usage: lean.mjs [<w>x<h>]
import { connect, serve, sleep, Report, LEVELS } from './lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('lean ' + size);
const KNOWN = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat', 'glove', 'mist', 'polish', 'clipper', 'ribbon', 'stuck', 'sand_ear', 'quill', 'shed', 'ice', 'rinse', 'cough', 'dull_shell', 'film', 'gash', 'vines', 'shell', 'locket', 'mix', 'germ', 'bones'];
const g = await c.page(srv.url + '?mock=1&level=18', w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ stars: LEVELS.map((_, i) => (i < 17 ? 3 : 0)), lessons: KNOWN, set: 10 }))};` }); await g.care();
const hand = () => g.ev(`(() => { const e = document.querySelector('[data-ui=hand]'); return !!e && !e.hidden; })()`);
/** Seconds until the hand comes, or null after `ms`. */
const wait = async (ms = 14000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(40)) if (await hand()) return (Date.now() - t0) / 1000; return null; };
const on = (v) => Math.min(0.985, Math.max(0.015, v));
const vine = async () => { const s = await g.st(), o = s.puzzle.options.find((x) => x.id === s.puzzle.next), [x, y] = o.screen, n = s.puzzle.options.length; if (s.tool !== 'tweezers') await g.tool('tweezers'); await g.drag(x, y, on(x + ((x < 0.5 ? -1 : 1) * 48 * g.k) / w), on(y + ((y > 0.62 ? -1 : 1) * 62 * g.k) / h), 420, 60); const t = await g.st(); return !t.puzzle || t.puzzle.options.length < n; };
const near = (v, want) => v !== null && Math.abs(v - want) < 1.4, step = async (name, want) => { const v = await wait(want === null ? 9500 : 14000); r.ok(`${name}: ${want === null ? 'no hand' : `the hand after ${want} s`}`, want === null ? v === null : near(v, want), v); };
await step('vine 1, nothing done yet', 12); r.note('pulled', await vine());
await step('vine 2, the hand was needed', 4); r.note('pulled', await vine());
await step('vine 3, needed again', 4); r.note('pulled', await vine());
await sleep(600); r.note('vine 4 at once, alone', await vine());
await step('vine 5, the last one went without', 12); r.note('pulled', await vine());
await g.until('__COZY__.state().ailments[0].done', 3000);
await step('an ordinary job after a vine that needed the hand', 4); const jobs = (await g.st()).ailments.filter((a) => !a.done); await g.job(jobs[0].id);
await step('the next one, needed again', 4); await g.job(jobs[1].id); await sleep(300); await g.job((await g.st()).ailments.find((a) => !a.done).id);
if ((await g.st()).phase === 'care' && (await g.st()).ailments.some((a) => !a.done)) await step('one went without: a level without lessons shows no hand', null);
r.ok('no errors', !g.errors.length, g.errors); await g.done(); r.end(); srv.close(); c.close();
