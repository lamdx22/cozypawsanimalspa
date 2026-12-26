// F-12: long work pays part by part: the comfort goes up while it is being done, and the whole of it is worth what it always was.
// Usage: parts.mjs <w>x<h>   Level 10 the wool, 17 the loose fur, 26 the shell, 4 the bath
import { connect, serve, sleep, Report, LEVELS } from './lib.mjs';
import { known } from './r9lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('parts ' + size);
// Reads the comfort of every frame: each jump up belongs to the job that is at work in that frame.
const WATCH = `window.__up = []; (() => { let was = null; const f = () => { const s = window.__COZY__?.state?.(); if (s?.phase === 'care' || (was && s)) { const now = { c: s.comfort, a: s.ailments.map((a) => ({ id: a.id, type: a.type, stage: a.stage, p: a.progress })) };
  if (was && now.c - was.c > 0.004) { const a = now.a.find((x) => { const o = was.a.find((y) => y.id === x.id); return o && (o.stage !== x.stage || o.p !== x.p); }); __up.push([a?.type ?? '?', was.a.find((x) => x.id === a?.id)?.stage, now.c - was.c, +(a?.p ?? 0).toFixed(2), now.c]); } was = s.phase === 'care' ? now : null; } requestAnimationFrame(f); }; f(); })();`;
for (const [n, type, parts] of [[10, 'fleece', 5], [17, 'shed', 5], [26, 'dull_shell', 5], [4, 'bath', 4]]) {
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) }); await g.care(); await g.ev(WATCH);
  const e = await g.play({ limit: 150 }), up = await g.ev('window.__up'), jobs = LEVELS[n - 1].visits.flatMap((v) => v.ailments).length, mine = up.filter((u) => u[0] === type);
  for (const stage of [...new Set(mine.map((u) => u[1]))]) { const of = mine.filter((u) => u[1] === stage), sum = of.reduce((t, u) => t + u[2], 0); r.ok(`L${n} ${type} ${stage}: ${parts} parts`, of.length === parts, { ups: of.map((u) => u[2].toFixed(3)).join(' '), sum: sum.toFixed(3), top: Math.max(...of.map((u) => u[4])).toFixed(2) }); }
  r.ok(`L${n} won`, e.phase === 'won', { stars: e.stars, comfort: e.comfort?.toFixed?.(2), ailments: jobs }); r.ok(`L${n} no errors`, !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
r.end(); srv.close(); c.close();
