// The bar stops at 0.97 while the head or the feet were forgotten: does the player SEE what is missing, and how long does it take from there?
// A hand washes everything BUT one part, in broad strokes; when the bar stands still (or after 25 s) it lifts and only looks for 3 s; then it wipes that part.
// Usage: stop97.mjs <level 1|4|12|14|19|23|28> <390x844|844x390> <feet|head|ears|foot|arm_L|arm_R|arms> [speed 700]
//   ears: both ears, only on level 23 (the rabbit, whose ears stand above the head). feet, head, foot (ONE hind leg): R-13 (c), the step must NOT end while the part is left out (build 09 asks for the crown, the ears and each hind leg by itself).
//   arm_L, arm_R, arms: one or both FRONT legs (arm_L is on the right of the screen). (On level 23 the rows are others: the ears make the box taller.) Asked for since build 10, each by itself: the step must NOT end either. The belly strokes
//   run around the middle of the SCREEN, where every pet sits; around the middle of BOXES they come within 9 px of arm_L on level 14 and wash it.
// Pictures: <QA_SHOTS>/stop97/<level>_<w>_<part>_<step>_{rub,look1..,after}.jpg
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const [level = '14', size = '390x844', part = 'feet', speed = '700'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), V = Number(speed);
// the pet's box on the screen, as in looker.mjs
const BOXES = { p1: [0.11, 0.89, 0.285, 0.69], p4: [0.16, 0.83, 0.285, 0.705], p14: [0.18, 0.9, 0.285, 0.73], p23: [0.16, 0.84, 0.225, 0.79], p28: [0.16, 0.84, 0.285, 0.705], l1: [0.355, 0.645, 0.235, 0.91], l4: [0.38, 0.615, 0.25, 0.915], l14: [0.393, 0.635, 0.265, 0.93], l23: [0.405, 0.59, 0.26, 0.93], l28: [0.38, 0.615, 0.25, 0.92] }; for (const n of [12, 19]) for (const q of ['p', 'l']) BOXES[q + n] = BOXES[q + 14]; // a kitten as well
const [x0, x1, y0, y1] = BOXES[(w > h ? 'l' : 'p') + level], Y = (f) => y0 + (y1 - y0) * f, REST = { ears: [0.37, 0.93, 0.44, 0.84, 0.52, 0.66, 0.75, 0.6], feet: [0.1, 0.36, 0.22, 0.5, 0.68, 0.6], head: [0.7, 0.93, 0.8, 0.66], foot: [0.1, 0.93, 0.36, 0.22, 0.84, 0.5, 0.66, 0.6], arm: level === '23' ? [0.1, 0.97, 0.36, 0.22, 0.5, 0.7, 0.96, 0.8] : [0.1, 0.95, 0.36, 0.22, 0.58, 0.88, 0.66, 0.74] }[part.startsWith('arm') ? 'arm' : part], MISSED = { ears: [0.12, 0.2, 0.06], feet: [0.93, 0.84], head: [0.35, 0.12, 0.5, 0.22], foot: [0.93, 0.84], arm: level === '23' ? [0.74, 0.82] : [0.6, 0.7] }[part.startsWith('arm') ? 'arm' : part], ONE = part === 'foot', ARM = part.startsWith('arm');
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`stop97 L${level} ${size} without the ${part}`), dir = path.join(SHOTS, 'stop97'); fs.mkdirSync(dir, { recursive: true });
const g = await c.page(srv.url + '?mock=1&level=' + level, w, h, { scale: w > h ? 2 : 1, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care(); await g.toBath(); await sleep(400); const VISIT = (await g.st()).visit;
const bath = async () => (await g.st()).ailments.find((a) => a.type === 'bath'), pic = async (name) => fs.writeFileSync(path.join(dir, `${level}_${w}_${part}_${name}.jpg`), Buffer.from((await g.s('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).data, 'base64'));
for (const a of (await g.st()).ailments.filter((x) => x.visit === VISIT && ['leaf', 'thorn', 'burr', 'mud'].includes(x.type))) await g.job(a.id);
for (const [stage, tool] of [['dirty', 'sponge'], ['soapy', 'shower'], ['wet', 'dryer']]) {
  await sleep(900); await g.tool(tool); const over = (b) => b.done || b.stage !== stage || b.progress >= 1, t0 = Date.now(), ms = (((x1 - x0) * w) / V) * 1000;
  let b = await bath(), still = 0, i = 0; const curve = [];
  const stroke = async (y, all) => { const d = i++ % 2, mid = ARM ? 0.5 : (x0 + x1) / 2, side = (x1 - x0) * 0.1, belly = ARM && !all && y > (level === '23' ? 0.55 : 0.45) && y < (level === '23' ? 0.93 : 0.8), a = ONE && !all && y > 0.64 ? mid + (x1 - x0) * 0.09 : belly && part !== 'arm_L' ? mid - side : x0, z = belly && part !== 'arm_R' ? mid + side : x1; await g.wipe([[d ? z : a, Y(y)], [d ? a : z, Y(y)]], (ms * (z - a)) / (x1 - x0)); };
  for (; Date.now() - t0 < 25000 && !over(b) && still < 5; ) { const p = b.progress; await pic(`${tool}_before`); await stroke(REST[i % REST.length]); b = await bath(); curve.push(b.progress.toFixed(2)); still = b.progress <= p + 0.002 && b.progress > 0.5 ? still + 1 : 0; }
  const sec = (Date.now() - t0) / 1000, ended = over(b), at = b.progress, first = i;
  if (ended) { r.ok(`${tool}: the step does not end without the ${ONE ? 'one leg' : part}`, false, { afterSec: +sec.toFixed(1), strokes: first, curve: curve.join(' ') }); await sleep(500); await pic(`${tool}_ended`); }
  else {
    for (let q = 1; q <= 6; q++) { await sleep(420); await pic(`${tool}_look${q}`); }
    const t1 = Date.now(), n0 = i; let n = 0; while (!over(b) && n < 24) { await stroke(MISSED[n++ % MISSED.length], true); b = await bath(); }
    r.ok(`${tool}: stands still without the ${part}, then ends with it`, over(b), { stopsAt: at, afterSec: +sec.toFixed(1), strokes: first, thenStrokes: i - n0, thenSec: +((Date.now() - t1) / 1000).toFixed(1), curve: curve.join(' ') }); await sleep(300); await pic(`${tool}_after`);
    if (!over(b)) await g.sweep(tool);
  }
  if (tool === 'sponge') for (const a of (await g.st()).ailments.filter((x) => x.visit === VISIT && x.type === 'grime' && !x.done)) await g.job(a.id);
}
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); await g.done(); r.end(); srv.close(); c.close();
