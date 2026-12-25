// Question 5 of round 3, "is the bath too easy": the fewest evenly spaced strokes right across the pet that finish a bath step. Every try starts the level again.
// Usage: fewest.mjs <level> <w>x<h> <sponge|shower|dryer> [speed px/s 400] [first try 1]
import { connect, serve, sleep, Report } from './lib.mjs';
const [level = '1', size = '390x844', tool = 'sponge', speed = '400', first = '1'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), V = Number(speed);
const BOX = { '1P': [0.11, 0.89, 0.285, 0.69], '1L': [0.355, 0.645, 0.235, 0.91], '14P': [0.18, 0.9, 0.285, 0.73], '14L': [0.393, 0.635, 0.265, 0.93], '23P': [0.16, 0.84, 0.225, 0.79], '23L': [0.405, 0.59, 0.26, 0.93] }, [x0, x1, y0, y1] = BOX[level + (w > h ? 'L' : 'P')];
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'treat'], ORDER = ['sponge', 'shower', 'dryer'], OF = { sponge: 'dirty', shower: 'soapy', dryer: 'wet' };
const c = await connect(), srv = await serve(), r = new Report(`fewest L${level} ${size} ${tool} ${V}px/s`), g = await c.page(srv.url + '?mock=1&level=' + level, w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
const bath = async () => (await g.st()).ailments.find((a) => a.type === 'bath'), tries = []; let least = null;
for (let n = Number(first); n <= 12 && !least; n++) {
  await g.start(Number(level)); await sleep(300); { const s = await g.st(); for (const a of s.ailments.filter((x) => x.visit === s.visit && ['leaf', 'thorn', 'burr', 'mud'].includes(x.type))) await g.job(a.id); }
  for (const t of ORDER) { if (t === tool) break; await g.sweep(t); if (t === 'sponge') { const s = await g.st(); for (const a of s.ailments.filter((x) => x.visit === s.visit && x.type === 'grime' && !x.done)) await g.job(a.id); } await sleep(400); }
  await sleep(700); await g.tool(tool); await sleep(400); let k = 0, t = 0, b = await bath();
  for (; k < n; k++) { const y = y0 + ((k + 0.5) / n) * (y1 - y0), d = k % 2, t0 = Date.now(); await g.wipe([[d ? x1 : x0, y], [d ? x0 : x1, y]], (((x1 - x0) * w) / V) * 1000); t += (Date.now() - t0) / 1000; await sleep(60); b = await bath(); if (b.done || b.stage !== OF[tool] || b.progress >= 1) { k++; break; } }
  const over = b.done || b.stage !== OF[tool] || b.progress >= 1; tries.push(`${n}: ${over ? `done after ${k}` : b.progress}`); if (over) least = { rows: n, used: k, sec: +t.toFixed(1) };
}
r.note('fewest strokes', least); r.note('tries', tries); r.ok('no errors', !g.errors.length, g.errors.slice(0, 2)); await g.done(); r.end(); srv.close(); c.close();
