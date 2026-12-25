// A piece that lies askew: a press of any length turns it, its own gap takes it as it is, another gap costs one wrong and it wags on the board.
// Plays the locket of tests/trial (level 19 there), where the glove brings the pieces at once.
// Usage: QA_FILE=<build of tests/trial> askew.mjs [<w>x<h>] [level 19]    pictures: askew/<size>_<case>_<n>.png
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const [size = '390x844', L = '19'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('askew ' + size), dir = path.join(SHOTS, 'askew'); fs.mkdirSync(dir, { recursive: true });
/** The pieces lie on the board; `turn`: and those that lay askew are straight. */
async function board(turn) {
  const g = await c.page(`${srv.url}?mock=1&level=${L}`, w, h, { scale: 2 }); await g.care(); await g.tool('glove'); await g.until('__COZY__.state().puzzle?.options.length === 6', 9000); await sleep(1300);
  if (turn) for (const o of (await g.st()).puzzle.options) if (o.ok && !o.to) { await g.tap(...o.screen); await sleep(600); }
  return g;
}
const opt = async (g, id) => (await g.st()).puzzle.options.find((o) => o.id === id), one = await board(true), gaps = Object.fromEntries((await one.st()).puzzle.options.filter((o) => o.to).map((o) => [o.id, o.to])); await one.done();
let g = await board(); const ids = (await g.st()).puzzle.options.filter((o) => o.ok && !o.to).map((o) => o.id); r.note('askew', ids); await g.done();
/** Until the first touch time goes on costing a little; a wrong one costs 0.02. The piece is held over the finger. */
const under = ([x, y]) => [x, y + (44 * g.k) / h], clip = { x: 0, y: h * (w > h ? 0 : 0.25), width: w, height: h * (w > h ? 1 : 0.7), scale: 0.5 };
const film = async (name, ms) => { const t = []; for (const t0 = Date.now(); Date.now() - t0 < ms;) { t.push(Date.now() - t0); fs.writeFileSync(path.join(dir, `${size}_${name}_${String(t.length).padStart(2, '0')}.png`), Buffer.from((await g.s('Page.captureScreenshot', { format: 'png', clip })).data, 'base64')); } return t; };
// 1. Any press turns it, also one that wanders a little; one that has gone somewhere does not.
for (const [ms, px, turns] of [[80, 0, 1], [300, 0, 1], [600, 0, 1], [1200, 0, 1], [2500, 0, 1], [600, 15, 1], [1200, 15, 1], [600, 24, 0]]) {
  g = await board(); const id = ids[0], o = await opt(g, id), c0 = (await g.st()).comfort; await g.down(...o.screen); if (px) await g.go([[o.screen[0] + (px * g.k) / w, o.screen[1]]], ms); else await sleep(ms); await g.up(); await sleep(700);
  const s = await g.st(); r.ok(`${ms} ms, ${px} px: ${turns ? 'turns' : 'does not turn'}, costs nothing`, !!s.puzzle.options.find((x) => x.id === id).to === !!turns && s.puzzle.wrongs === 0 && s.comfort > c0 - 0.002, { comfort: +(c0 - s.comfort).toFixed(4) }); await g.done();
}
// 2. Straight into its own gap, held there or let go a little beside it.
for (const [name, dx, hold] of [['own', 0, 400], ['own_beside', 38, 0]]) for (const id of ids) {
  g = await board(); const o = await opt(g, id), c0 = (await g.st()).comfort, to = under(gaps[id]); to[0] += (dx * g.k * (gaps[id][0] < 0.5 ? -1 : 1)) / w; /* away from the gap beside it */ await g.down(...o.screen); await g.go([to], 500); const f = film(name + '_' + id, 1100); await sleep(hold); await g.up(); const t = await f; await sleep(300);
  const s = await g.st(); r.ok(`${name} ${id}: it is in, costs nothing`, !s.puzzle.options.some((x) => x.id === id) && s.puzzle.options.length === 5 && s.puzzle.wrongs === 0 && s.comfort > c0 - 0.002, { left: s.puzzle.options.length, comfort: +(c0 - s.comfort).toFixed(4), frames: t.length }); await g.done();
}
// 3. Into another gap: one wrong, home again and askew as before. 4. Beside everything: nothing, home again.
for (const [name, to, wrongs] of [['other', gaps[Object.keys(gaps).find((k) => !ids.includes(k))], 1], ['nowhere', w > h ? [0.1, 0.45] : [0.12, 0.3], 0]]) {
  g = await board(); const id = ids[0], o = await opt(g, id), c0 = (await g.st()).comfort; await g.down(...o.screen); await g.go([under(to)], 500); await sleep(80); await g.up(); const t = await film(name, 1700); const s = await g.st(), p = s.puzzle.options.find((x) => x.id === id);
  r.ok(`${name}: ${wrongs} wrong, it is back and still askew`, s.puzzle.wrongs === wrongs && !!p && !p.to, { wrongs: s.puzzle.wrongs, comfort: +(c0 - s.comfort).toFixed(4), ms: t.join(' ') });
  await g.tap(...p.screen, 700); await sleep(600); r.ok(`${name}: then a slow press turns it`, !!(await opt(g, id)).to); r.ok(`${name}: no errors`, !g.errors.length, g.errors); await g.done();
}
r.end(); srv.close(); c.close();
