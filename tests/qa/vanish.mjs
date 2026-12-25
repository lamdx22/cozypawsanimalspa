// R-09, work left is work seen: does each wound bit by bit, lifts the finger after every bit, and takes a close picture beside the progress.
// Usage: vanish.mjs [P|L] [normal|small|fast|slow] [case ...]; then vanish.py compares every picture with the one taken once it was done.
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS, touchAt } from './lib.mjs';
const [way = 'P', style = 'normal', ...only] = process.argv.slice(2), [w, h] = way === 'L' ? [844, 390] : [390, 844];
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`vanish ${way} ${style}`), dir = path.join(SHOTS, 'vanish'); fs.mkdirSync(dir, { recursive: true });
const g = await c.page(srv.url + '?mock=1', w, h, { scale: 2, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
const k = g.k, X = (n) => (n * k) / w, Y = (n) => (n * k) / h, M = { normal: 1, small: 0.45, fast: 1, slow: 1 }[style], T = { normal: 1, small: 0.8, fast: 0.45, slow: 2.2 }[style];
const line = (tool, half, ms) => async (a, i) => { const d = i % 2 ? -1 : 1, [x, y] = touchAt(a); await g.tool(tool); await g.drag(x - X(half) * M * d, y - Y(3) * d, x + X(half) * M * d, y + Y(3) * d, ms * T * (style === 'small' ? 0.6 : 1)); };
const rest = (tool, ms) => async (a) => { await g.tool(tool); await g.hold(...touchAt(a), ms * T); };
const soak = async () => { await g.sweep('sponge'); }, bath = async () => { await g.sweep('sponge'); for (const a of (await g.st()).ailments) if (['mud', 'grime'].includes(a.type) && a.visit === 0) await g.job(a.id); await sleep(300); await g.sweep('shower'); await sleep(300); await g.sweep('dryer'); await sleep(900); };
// name: [level, id, what to do first, one bit of work, most bits, radius of the picture in k px]
const CASES = {
  mud: [1, 1, null, line('scrubber', 50, 260), 14, 46], mudFoam: [1, 1, soak, line('scrubber', 50, 260), 14, 46], grime: [14, 1, soak, line('scrubber', 30, 120), 30, 42], grimeLeg: [14, 2, soak, line('scrubber', 26, 120), 30, 36],
  gooSticky: [11, 1, null, rest('shower', 260), 12, 46], tangleBody: [6, 0, null, line('brush', 26, 240), 24, 40], tangleLeg: [6, 2, null, line('brush', 24, 240), 24, 34], tangleHead: [9, 1, null, line('brush', 26, 240), 24, 40],
  cutGrimy: [2, 0, null, line('cotton', 20, 300), 24, 34], cutClean: [2, 0, () => g.job(0), async (a, i) => { await g.tool('ointment'); const s = [-34, -14, 6, 24, -24, 0, 30][i % 7], [x, y] = touchAt(a); await g.drag(x + X(s - 9), y, x + X(s + 9), y, 200 * T); }, 16, 34],
  cutGrimyLeg: [2, 1, null, line('cotton', 20, 300), 24, 34], cutGrimyHead: [2, 2, null, line('cotton', 20, 300), 24, 34], cutBody: [15, 2, null, line('cotton', 20, 300), 24, 34],
  sting: [3, 2, () => g.job(2), rest('icepack', 420), 12, 34], bump: [15, 0, null, rest('icepack', 420), 12, 40], bumpArm: [15, 1, null, rest('icepack', 420), 12, 38],
  // the cream also takes a finger that comes down right on a dot, so these taps go where the dots are seen
  rash: [22, 2, async () => { await g.job(0); await g.job(0); await sleep(1500); }, async (a, i) => { await g.tool('ointment'); const p = [[0, 0], [18, 0], [9, 16], [-9, 16], [-18, 0], [-9, -16], [9, -16]][i % 7]; await g.tap(a.screen[0] + X(p[0]), a.screen[1] + Y(p[1]), 110); }, 21, 36],
  redEye: [13, 0, null, rest('eyedrops', 900), 12, 34], xray: [8, 0, null, async (a, i) => { await g.tool('xray'); const [p, q] = a.finger ?? a.limb, t0 = (i % 4) / 4, t1 = t0 + 0.27, m = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; await g.drag(...m(t0), ...m(Math.min(1, t1)), 620 * T); }, 16, 46],
  wrap: [8, 0, () => g.job(0), async (a, i) => { await g.tool('wrap'); const [p, q] = a.limb, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = i % 2 ? -1 : 1; await g.drag(m[0] - X(36) * M * d, m[1], m[0] + X(36) * M * d, m[1], 330 * T); }, 24, 50],
  feverHot: [5, 0, null, rest('thermometer', 2600 / T), 3, 60], tummyHeard: [12, 0, () => g.job(0), async () => { await g.tool('syrup'); await g.hold(...(await g.mouth()), 800); }, 2, 60], feverChecked: [5, 0, () => g.job(0), async () => { await g.tool('syrup'); await g.hold(...(await g.mouth()), 800); }, 2, 70],
  scratch: [8, 4, null, async (a) => { await g.tool('bandage'); await g.tap(...a.screen, 90); }, 3, 34], cutCreamed: [2, 0, async () => { await g.job(0); await g.job(0); }, async (a) => { await g.tool('bandage'); await g.tap(...a.screen, 90); }, 3, 34],
};
for (const [name, [level, id, first, bit, most, R]] of Object.entries(CASES)) {
  if (only.length && !only.includes(name)) continue;
  try {
    await g.start(level); await sleep(500); await first?.(); await sleep(900);
    const pics = [], look = async (tag, a) => { const at = a.screen ?? pics.at(-1)?.at; const clip = { x: at[0] * w - R * k, y: at[1] * h - R * k, width: 2 * R * k, height: 2 * R * k, scale: 1 }; const { data } = await g.s('Page.captureScreenshot', { format: 'png', clip }); const f = `${way}_${style}_${name}_${tag}.png`; fs.writeFileSync(path.join(dir, f), Buffer.from(data, 'base64')); return { f, at, progress: +(a.progress ?? 0).toFixed(3), stage: a.stage }; };
    let a = await g.a(id); const was = a.stage; pics.push(await look('00', a)); let i = 0, sec = 0; const falls = [];
    for (; i < most; i++) {
      const p0 = a.progress ?? 0, t0 = Date.now(); await bit(a, i); sec += (Date.now() - t0) / 1000; await sleep(420); a = await g.a(id); if (a.stage !== was) { i++; break; }
      for (let q = 0; q < 8 && !a.screen; q++) { await sleep(250); a = await g.a(id); }
      if ((a.progress ?? 0) < p0 - 0.02) falls.push([p0, a.progress]); pics.push(await look(String(i + 1).padStart(2, '0'), a));
    }
    await sleep(1900); a = await g.a(id); pics.push(await look('zz', a));
    fs.writeFileSync(path.join(dir, `${way}_${style}_${name}.json`), JSON.stringify({ name, level, id, R, k, pics }));
    r.ok(`${name} (L${level} #${id} ${was}) ends`, a.stage !== was, { bits: i, sec: +sec.toFixed(1), progress: pics.slice(0, -1).map((p) => p.progress).join(' '), ...(falls.length && { falls }) });
  } catch (e) { r.ok(name, false, String(e).slice(0, 200)); }
}
r.ok('no errors', !g.errors.length, g.errors.slice(0, 4)); await g.done(); r.end(); srv.close(); c.close();
