// The P2 cases about washing and quick strokes, one page each: B-06 (the gold band over what was missed, twice, equally bright), B-07 (seconds of each bath step along `todo` at 400 px/s),
// C-08 (an X-ray in 0.2 s shows nothing; bandaging along the leg still works). Usage: bath_p2.mjs <case> <w>x<h>
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS, wayOf } from './lib.mjs';
const [what = 'B-07', size = '540x960'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'xray', 'wrap', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`${what} ${size}`), open = async (L, scale = 1) => { const g = await c.page(`${srv.url}?mock=1&level=${L}`, w, h, { scale, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care(); return g; };
const bath = async (g) => (await g.st()).ailments.find((a) => a.type === 'bath'), len = (p, q) => Math.hypot((p[0] - q[0]) * w, (p[1] - q[1]) * h);
if (what === 'B-07') {
  const g = await open(1), out = {};
  for (const tool of ['sponge', 'shower', 'dryer']) {
    if (tool === 'shower') { const m = (await g.st()).ailments.find((a) => a.type === 'mud' && !a.done); if (m) await g.job(m.id); await sleep(400); }
    await g.tool(tool); const s0 = (await bath(g)).stage, t0 = Date.now(); let down = false, b, way = 0;
    for (;;) { b = await bath(g); if (b.done || b.stage !== s0 || b.progress >= 1 || Date.now() - t0 > 40000) break; const p = wayOf(b).slice(0, 4); if (!p.length) { await sleep(40); continue; } if (!down) { await g.down(...p[0]); down = true; } let at = g.touches.get(0), d = 0; for (const q of p) { d += len(at, q); at = q; } way += d; await g.go(p, Math.max(60, (d / 400) * 1000)); }
    if (down) await g.up(); out[tool] = +((Date.now() - t0) / 1000).toFixed(1); r.ok(`B-07 ${tool}: 14 s at most`, out[tool] <= 14, { sec: out[tool], px: Math.round(way) }); await sleep(500);
  }
  r.ok('no errors', !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
if (what === 'B-06') {
  const g = await open(1, 1), dir = path.join(SHOTS, 'b06'); fs.mkdirSync(dir, { recursive: true }); await g.tool('sponge');
  for (const goal of [0.6, 0.85]) {
    let b = await bath(g); await g.down(...wayOf(b)[0]); let n0 = 0; const seen = []; while ((b = await bath(g)).progress < goal) { if (++n0 > 150) { r.ok(`${goal} reached along todo`, false, { progress: b.progress, todo: b.todo.length, last: seen.slice(-6) }); await g.shot(`B06_${w}_stuck`); break; } seen.push([b.progress, ...b.todo[0].map((v, i) => Math.round(v * (i ? h : w)))].join('/')); await g.go([wayOf(b)[Math.min(b.todo.length - 1, seen.length > 3 && seen.at(-4).split("/")[0] === String(b.progress) ? n0 % 6 : 0)]], 160); /* the first may be behind the chin */ } await g.up(); const p = (await bath(g)).progress, t0 = Date.now(), n = [];
    while (Date.now() - t0 < 4300) { const t = Date.now() - t0, { data } = await g.s('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(dir, `${w}_${goal * 100}_${String(n.length).padStart(3, '0')}_${t}.png`), Buffer.from(data, 'base64')); n.push(t); }
    r.note(`stopped at ${p}`, { pictures: n.length, after: (await bath(g)).progress });
  }
  r.ok('no errors', !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
if (what === 'C-08') {
  const g = await open(8), f0 = (await g.st()).ailments.find((a) => a.type === 'fracture'); await g.tool('xray'); let a = await g.a(f0.id); const q = a.finger ?? a.limb;
  await g.drag(...q[0], ...q[1], 200); await sleep(200); a = await g.a(f0.id); r.ok('C-08 X-ray in 0.2 s: still hurt', a.stage === 'hurt', { stage: a.stage, progress: a.progress });
  await sleep(700); r.note('0.7 s later', (({ stage, progress }) => ({ stage, progress }))(await g.a(f0.id))); await g.job(f0.id); await sleep(400); a = await g.a(f0.id); r.ok('C-08 X-ray the right way: cracked', a.stage === 'cracked', a.stage); await g.tool('wrap'); const pr = []; let n = 0;
  for (; n < 16; n++) { a = await g.a(f0.id); if (a.done) break; const [p, z] = n % 2 ? [a.limb[1], a.limb[0]] : a.limb; await g.drag(...p, ...z, 500); await sleep(120); pr.push((await g.a(f0.id)).done ? 'done' : (await g.a(f0.id)).progress); }
  r.ok('C-08 along the leg: half after 6, done within 16', (await g.a(f0.id)).done && (pr[5] === undefined || pr[5] === 'done' || pr[5] >= 0.5), { strokes: n, pr }); r.ok('no errors', !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
r.end(); srv.close(); c.close();
