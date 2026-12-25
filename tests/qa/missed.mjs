// `rinse`: what if the water, and the finger, never come to one side of the spot? It must not be done by itself then. Every spot of the levels of
// today, from the sources: the tool goes over all of the spot except what lies on one side of a line, 12 ways round and 9 places of the line, for 30 s.
// Usage: missed.mjs      Prints for each spot the largest share nobody has touched when the game calls it done.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect, LEVELS, ROOT, Report } from './lib.mjs';
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await createServer({ root: ROOT, configFile: false, base: '/', logLevel: 'error', cacheDir: path.join(ROOT, 'node_modules/.vite-' + path.basename(ROOT)), server: { port: 0, host: '127.0.0.1', hmr: false, fs: { strict: false } }, optimizeDeps: { include: ['three', 'three/examples/jsm/loaders/GLTFLoader.js'] } });
await server.listen();
const spots = LEVELS.flatMap((L, i) => L.visits.flatMap((v, j) => (v.ailments.some((a) => a.type === 'rinse') ? [{ n: i + 1, visit: j, pet: L.pet, coat: L.coat }] : [])));
const qa = await connect(), r = new Report('missed'), g = await qa.page(`http://127.0.0.1:${server.httpServer.address().port}/dev/coats.html?pets=${spots.map((s) => s.pet + ':' + s.coat)}&cell=120`, 1200, 900, { skip: true, offline: false });
await g.until('!!(window.coats || window.coatsError)', 60000);
const rows = await g.ev(`(async () => {
  const [{ buildAilments }, { LEVELS }] = await Promise.all(['/src/pet/ailments.ts', '/src/data/levels.ts'].map((x) => import(x)));
  const out = [], spots = ${JSON.stringify(spots)}, DT = 1 / 30;
  for (const [i, { n, visit }] of spots.entries()) {
    const pet = coats.pets[0][i], a = buildAilments(LEVELS[n - 1].visits, visit, pet).find((x) => x.type === 'rinse');
    const fresh = () => pet.stain(a.bone, a.point, a.color), s0 = fresh(), seen = [];
    for (let k = 0; k < s0.at.length; k++) if (s0.counts[k]) seen.push([0, 1, 2].map((c) => s0.pos[s0.at[k] * 3 + c]));
    const mid = [0, 1].map((c) => seen.reduce((t, p) => t + p[c], 0) / seen.length);
    for (const dry of [false, true]) {
      if (dry && a.steps.length < 2) continue;
      let worst = { un: 0 }, done = 0, all = 0;
      for (let w = 0; w < 12; w++) for (let q = 0; q < 9; q++) {
        const dir = [Math.cos((w * Math.PI) / 6), Math.sin((w * Math.PI) / 6)], on = seen.map((p) => (p[0] - mid[0]) * dir[0] + (p[1] - mid[1]) * dir[1]), lo = Math.min(...on), hi = Math.max(...on), line = lo + ((hi - lo) * (q + 0.5)) / 9;
        const way = seen.filter((_, k) => on[k] >= line); if (!way.length) continue;
        const s = fresh(); if (dry) { s.clean(0.01); s.update(1); }
        const had = Float32Array.from(dry ? s.wet : s.dust), from = a.point.clone(), to = a.point.clone(); let t = 0, end = false; from.fromArray(way[0]);
        for (; t < 30 && !end; t += DT) { to.fromArray(way[Math.floor(Math.random() * way.length)]); s.sweep(dry, from, to, DT); from.copy(to); end = s.done(dry, t) >= 1; }
        let un = 0, total = 0; for (let k = 0; k < s.at.length; k++) if (dry ? s.counts[k] === 1 : s.counts[k]) { total++; if ((dry ? s.wet : s.dust)[k] > had[k] * 0.9) un++; }
        all++; if (!end) continue; done++;
        if (un / total > worst.un) worst = { un: +(un / total).toFixed(3), left: +s.left(dry).toFixed(3), sec: +t.toFixed(1), way: w * 30, line: q };
      }
      out.push({ n, part: a.bone, step: dry ? 'dry' : 'wash', corners: seen.length, reach: +s0.reach.toFixed(3), done: done + '/' + all, worst });
    }
  }
  return out; })()`);
for (const x of rows) r.ok(`L${x.n} ${x.part} ${x.step}: no more than a tenth untouched when it is done`, x.worst.un <= 0.1, x);
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); r.end(); await g.done(); qa.close(); await server.close();
