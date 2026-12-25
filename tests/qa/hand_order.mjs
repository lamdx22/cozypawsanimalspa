// G-04 as it reads since the leaves go first: levels 6, 8 (and 14, 11), what the hand shows while leaves and thorns are left, and after. Usage: hand_order.mjs <w>x<h> [level ...]
import { connect, serve, sleep, Report } from './lib.mjs';
const [size = '540x960', ...rest] = process.argv.slice(2), [w, h] = size.split('x').map(Number), levels = rest.length ? rest.map(Number) : [6, 8, 14, 11];
const BASE = ['tweezers', 'bandage'], WASH = ['sponge', 'scrubber', 'shower', 'dryer', 'tweezers', 'bandage', 'cotton', 'ointment', 'icepack', 'thermometer', 'syrup', 'brush', 'xray', 'wrap', 'flea', 'magnifier', 'treat'], NEW = { 6: ['brush', 'brush'], 8: ['xray', 'xray'], 14: ['scrubber', 'grime'], 11: ['shower', 'goo'] };
const c = await connect(), srv = await serve(), r = new Report('hand order ' + size);
const hand = (g) => g.ev(`(() => { const h = document.querySelector('[data-ui=hand]'); if (!h || h.hidden || getComputedStyle(h).display === 'none' || +getComputedStyle(h).opacity < 0.1) return null; return h.dataset.tool || h.dataset.kind || '?'; })()`);
const watch = async (g, ms) => { const o = new Map(), t0 = Date.now(); let first = null; while (Date.now() - t0 < ms) { const v = await hand(g); if (v) { first ??= Date.now() - t0; o.set(v, (o.get(v) ?? 0) + 1); } await sleep(60); } return { first, shows: [...o.keys()].join() }; };
for (const L of levels) for (const lessons of L < 10 ? [[], BASE] : [WASH]) {
  const g = await c.page(`${srv.url}?mock=1&level=${L}`, w, h, { init: `if (!sessionStorage.qa) { sessionStorage.qa = 1; localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons }))}; }` }); await g.care(); const N = lessons.length ? (L < 10 ? 'knows tweezers, bandage' : 'knows all but the new one') : 'empty save';
  const a = await watch(g, 6000); await g.shot(`hand_${w}_${L}_${lessons.length}_a`); const pulls = (await g.st()).ailments.filter((x) => ['leaf', 'thorn', 'burr'].includes(x.type) && !x.done && x.visit === 0);
  if (pulls.length) { for (const p of pulls) await g.job(p.id); const b = await watch(g, 7000); await g.shot(`hand_${w}_${L}_${lessons.length}_b`); const next = L === 14 ? 'sponge' : NEW[L][0]; r.ok(`L${L} (${N}): tweezers while there is something to pull, then ${next}`, (a.shows === 'tweezers' || (lessons.length && a.shows === '')) && b.shows === next, { before: a, after: b }); }
  else r.note(`L${L} (${N})`, a);
  if (L >= 10) { const soap = (await g.st()).ailments.find((x) => x.type === 'bath'); if (soap) { await g.sweep('sponge'); const d = await watch(g, 7000); await g.shot(`hand_${w}_${L}_${lessons.length}_c`); r.note(`L${L} all soap on`, d); if (L === 11) { for (const m of (await g.st()).ailments.filter((x) => x.type === 'mud' && !x.done && x.visit === 0)) await g.job(m.id); await g.sweep('shower'); const e = await watch(g, 7000); await g.shot(`hand_${w}_${L}_${lessons.length}_d`); r.note('L11 rinsed', { ...e, stages: (await g.st()).ailments.map((x) => x.type + ':' + x.stage) }); } } }
  r.ok(`L${L} no errors`, !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
r.end(); srv.close(); c.close();
