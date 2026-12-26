// Does Quack's bubble ever stand over the bottles or the pieces a puzzle lays out? Plays levels fast and looks at every frame while he talks; nobody touches anything during his hello.
// Usage: talk.mjs <w>x<h> [level ...]    (default: every level with a puzzle). A picture of the first time it happens goes to talk/<level>_<size>.png
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, LEVELS, SHOTS } from './lib.mjs';
const [size = '390x844', ...rest] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('talk ' + size); fs.mkdirSync(path.join(SHOTS, 'talk'), { recursive: true });
const list = rest.length ? rest.map(Number) : LEVELS.flatMap((L, i) => (L.visits.some((v) => v.ailments.some((a) => a.puzzle)) ? [i + 1] : []));
const REC = `(() => { const R = window.requestAnimationFrame.bind(window), T = (window.__talk = { frames: 0, bad: [], said: [], board: null, start: 0 }); let line = '', t0 = 0; const f = () => { R(f); const q = document.querySelector('[data-ui=quack]'); if (!q || !window.__COZY__) return; const s = __COZY__.state(); if (s.phase !== 'care' && !T.start) return; T.start ||= performance.now();
  const opt = (s.puzzle?.options ?? []).filter((o) => o.area); if (opt.length && T.board === null) T.board = Math.round(performance.now() - T.start);
  if (q.hidden || !q.dataset.line) { if (line) T.said.push([line, Math.round(performance.now() - t0)]); line = ''; return; } const words = q.querySelector('p').textContent; if (words !== line) { line = words; t0 = performance.now(); } T.frames++;
  const b = q.querySelector('.q-bubble').getBoundingClientRect(), d = q.querySelector('.q-duck').getBoundingClientRect(); for (const o of opt) for (const e of [b, d]) { const x0 = Math.max(e.left, o.area[0][0] * innerWidth), x1 = Math.min(e.right, o.area[1][0] * innerWidth), y0 = Math.max(e.top, o.area[0][1] * innerHeight), y1 = Math.min(e.bottom, o.area[1][1] * innerHeight); if (x1 - x0 > 2 && y1 - y0 > 2) T.bad.push([Math.round(performance.now() - T.start), o.id, Math.round(x1 - x0), Math.round(y1 - y0), line]); } }; R(f); })();`;
for (const L of list) { const g = await c.page(`${srv.url}?mock=1&level=${L}`, w, h, { init: REC }); try {
  await g.care(); let over = false; const watch = (async () => { while (!over) { if (await g.ev('__talk.bad.length')) { await g.shot(`talk/${L}_${size}`); return; } await sleep(50); } })();
  await sleep(4500); await g.play({ limit: 90 }); over = true; await watch; const T = await g.ev('__talk'), bad = T.bad;
  r.ok(`L${L} the bubble stays off the board`, !bad.length, { boardSeenMs: T.board, said: T.said.map(([a, ms]) => `${a} ${ms} ms`), ...(bad.length && { frames: bad.length, fromMs: bad[0][0], toMs: bad.at(-1)[0], first: bad[0], most: bad.reduce((m, q) => (q[2] * q[3] > m[2] * m[3] ? q : m)) }) }); r.ok(`L${L} no errors`, !g.errors.length, g.errors.slice(0, 3));
} catch (e) { r.ok(`L${L}`, false, String(e.stack ?? e).slice(0, 300)); } await g.done(); }
r.end(); srv.close(); c.close(); process.exit(0);
