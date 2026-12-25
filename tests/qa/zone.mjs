// R-13 (c) and "the whole body has to be washed": rubs ONE place only, back and forth without lifting, and writes down whether the step ends by itself.
// From build 08 on: 25 s on the belly end no step at all (the shortcut opens only when the head and the feet were done too). After that the rest of the body is
// washed as usual, and the seconds it takes are written down: a hand that did miss nothing must not be kept waiting either.
// Usage: zone.mjs <level> <w>x<h> <half width px> [seconds 25] [steps sponge,shower,dryer] [y shift px, or several: 0,-150 = belly and head in turn] [speed px/s 400]
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const [level = '14', size = '540x960', half = '43', secs = '25', steps = 'sponge,shower,dryer', dy = '0', speed = '400'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), HALF = Number(half), SEC = Number(secs), V = Number(speed), YS = dy.split(',').map(Number);
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'treat'], OF = { sponge: 'dirty', shower: 'soapy', dryer: 'wet' };
const c = await connect(), srv = await serve(), r = new Report(`zone L${level} ${size} ±${half}px dy${dy} ${SEC}s`), dir = path.join(SHOTS, 'zone'); fs.mkdirSync(dir, { recursive: true });
const g = await c.page(srv.url + '?mock=1&level=' + level, w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care(); await g.toBath();
const bath = async () => (await g.st()).ailments.find((a) => a.type === 'bath');
{ const s = await g.st(); for (const a of s.ailments.filter((x) => x.visit === s.visit && ['leaf', 'thorn', 'burr', 'mud'].includes(x.type))) await g.job(a.id); }
for (const tool of ['sponge', 'shower', 'dryer']) {
  const stage = OF[tool]; await sleep(900);
  if (steps.split(',').includes(tool)) {
    await g.tool(tool); await sleep(500); const b0 = await bath(), [cx, cy0] = b0.screen, tag = `${level}_${w}_${half}_${dy.replace(/,/g, '~')}_${tool}`, spots = await g.overAll(YS.flatMap((y) => [1, -1].map((q) => [cx + (q * HALF) / w, cy0 + y / h]))), spot = (i) => spots[i % spots.length]; await g.shot(`zone/${tag}_0before`);
    let live = true, done = null, at14 = null, at16 = null, prev = null, lastPic = null; const curve = [], t0 = Date.now(), t = () => (Date.now() - t0) / 1000;
    await g.down(...spots[1]);
    const watch = (async () => { let k = 0; while (live) { const s = await g.st(), b = s.ailments.find((a) => a.type === 'bath'), now = t(), over = b.done || b.stage !== stage || b.progress >= 1; if (over && done === null) { done = +now.toFixed(1); live = false; break; } if (now >= 14 && at14 === null) at14 = b.progress; if (now >= 16 && at16 === null) at16 = b.progress; if (k++ % 4 === 0) curve.push(`${now.toFixed(1)}s ${b.progress.toFixed(2)}`); prev = b.progress; const p = (await g.s('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).data; lastPic = [p, now, b.progress]; await sleep(60); } })();
    for (let i = 0; live && t() < SEC; i++) { const p = spot(i), q = g.touches.get(0); await g.go([p], (Math.hypot((p[0] - q[0]) * w, (p[1] - q[1]) * h) / V) * 1000); } live = false; await watch; await g.up();
    if (lastPic) fs.writeFileSync(path.join(dir, `${tag}_1last_t${lastPic[1].toFixed(1)}_p${lastPic[2].toFixed(2)}.jpg`), Buffer.from(lastPic[0], 'base64')); await sleep(700); await g.shot(`zone/${tag}_2after`);
    r.ok(`${tool}: one place alone never ends the step`, done === null, { endedAfterSec: done, progressBefore: prev, at14s: at14, at16s: at16, atEnd: done === null ? prev : 'over', comfort: (await g.st()).comfort, curve: curve.join(' | ') });
  }
  const y0 = await bath(), rest = y0.stage === stage && y0.progress < 1 ? await g.sweep(tool) : 0, z = await bath(); if (steps.split(',').includes(tool)) r.ok(`${tool}: then the whole body, and the step ends`, z.done || z.stage !== stage || z.progress >= 1, { secondsForTheRest: +rest.toFixed(1), now: `${z.stage} ${z.progress}` }); if (tool === 'sponge') { const s = await g.st(); for (const a of s.ailments.filter((x) => x.visit === s.visit && x.type === 'grime' && !x.done)) await g.job(a.id); }
}
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); await g.done(); r.end(); srv.close(); c.close();
