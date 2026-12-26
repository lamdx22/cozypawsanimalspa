// Where does the finger first touch for every job of a level, and how far is that from the edges of the screen? On Android a swipe from the left or the right edge
// goes back, one from the bottom goes home. Plays the levels and looks at state() ten times a second while no finger is down and the camera stands still.
// Usage: edges.mjs <w>x<h> [first] [last]     Every start nearer than 40 px to an edge; FAIL below 24 px. Results: <shots>/edges_<w>.json
import fs from 'node:fs'; import path from 'node:path'; import { connect, serve, sleep, Report, SHOTS } from './lib.mjs'; import { known } from './r9lib.mjs';
const [size = '360x640', from = '1', to = '30'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('edges ' + size);
const LOOK = `window.__starts = {}; (() => { let down = 0, quiet = 0, was = {}; for (const k of ['touchstart', 'touchend', 'touchcancel']) addEventListener(k, (e) => { down = e.touches.length; quiet = performance.now() + 150; }, true);
  setInterval(() => { const g = window.__COZY__; if (!g || !document.body.classList.contains('ready')) return; const s = g.state(), now = {}; if (s.phase !== 'care' || down || performance.now() < quiet) { was = {}; return; }
    for (const a of s.ailments) { if (a.done || a.visit !== s.visit || a.stage === 'covered') continue; const p = a.job?.path[0] ?? a.finger?.[0] ?? a.limb?.[0] ?? a.screen; if (p && a.type !== 'bath') now[a.type + ':' + a.stage + '#' + a.id] = p; }
    for (const o of s.puzzle?.options ?? []) now[s.puzzle.kind + ' ' + o.id] = o.screen;
    for (const t of s.tools) now['tray ' + t.id] = t.screen;
    for (const k in now) { const p = [now[k][0] * innerWidth, now[k][1] * innerHeight], q = was[k]; now[k] = p; if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) (__starts[k] ??= []).push(p.map(Math.round)); }
    was = now; }, 100); })();`;
const rows = [];
for (let n = Number(from); n <= Number(to); n++) {
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) + LOOK });
  try {
    await g.care(15000); await sleep(1500); let visit = 0; const end = await g.play({ limit: 260, onStep: async () => { await sleep(900); const s = await g.st(); if (s.visit === visit) return; visit = s.visit; await g.care(15000).catch(() => {}); await sleep(1800); } }), all = await g.ev('__starts'), near = [];
    for (const [k, list] of Object.entries(all)) {
      const d = list.map(([x, y]) => Math.min(x, w - x, h - y)).sort((a, b) => a - b), mid = d[d.length >> 1], [x, y] = list.find(([x, y]) => Math.min(x, w - x, h - y) === mid);
      rows.push({ level: n, what: k, px: mid, least: d[0], at: [x, y], seen: d.length }); if (d[0] < 40) near.push([k, mid, 'least ' + d[0], [x, y]]);
    }
    fs.writeFileSync(path.join(SHOTS, `edges_${w}_${from}.json`), JSON.stringify(rows));
    r.ok(`L${n} ${end.phase}, ${Object.keys(all).length} starts, none nearer than 24 px`, end.phase === 'won' && near.every((x) => x[1] >= 24), near); r.ok(`L${n} no errors`, !g.errors.length, g.errors);
  } catch (e) { r.ok(`L${n} crashed`, false, String(e.stack ?? e).slice(0, 300)); }
  await g.done();
}
r.end(); srv.close(); c.close();
