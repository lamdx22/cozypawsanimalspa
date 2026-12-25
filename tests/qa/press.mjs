// Usage: press.mjs <w>x<h> <level:type:tool>... : the finger itself ON the wound with a tool that is held by its handle: rubbing it, or pressing 0.5 s and lifting. Is it done within 20 s?
import { connect, serve, sleep, Report } from './lib.mjs';
const [size, ...jobs] = process.argv.slice(2), [w, h] = size.split('x').map(Number), srv = await serve(), b = await connect(), R = new Report('press ' + size);
for (const j of jobs) for (const how of ['rub', 'press']) {
  const [L, type, tool] = j.split(':'), g = await b.page(`${srv.url}?mock=1&level=${L}`, w, h); await g.care(); await sleep(900);
  try {
    let a; for (let i = 0; i < 20; i++) { const s = await g.st(); a = s.ailments.find((x) => x.type === type && !x.done && x.visit === s.visit && x.stage !== 'covered'); if (a) break; const bath = s.ailments.find((x) => x.type === 'bath' && !x.done); if (bath) await g.sweep('sponge'); await sleep(300); }
    const stage = a.stage, id = a.id; await g.tool(tool); const t0 = Date.now(), curve = []; let n = 0, at = a.screen; // `screen` is null while a neighbour stands in front of it (ice)
   
    for (;;) { a = await g.a(id); curve.push(+(a.progress ?? 0).toFixed(2)); if (a.done || a.stage !== stage || Date.now() - t0 > 20e3) break; at = a.screen ?? at; const [x, y] = at, d = (16 * g.k) / w; n++; await g.down(x - (how === 'rub' ? d : 0), y); if (how === 'rub') for (let k = 0; k < 6; k++) await g.go([[x + (k % 2 ? -d : d), y]], 160); else await sleep(500); await g.up(); await sleep(200); }
    R.ok(`L${L} ${type} ${how}`, a.done || a.stage !== stage, `${((Date.now() - t0) / 1000).toFixed(1)} s, ${n} touches, ${curve.filter((_, i) => i % 3 === 0).join(' ')}`);
  } catch (e) { R.ok(`L${L} ${type} ${how}`, false, String(e).slice(0, 200)); }
  await g.done();
}
R.end(); srv.close(); b.close(); process.exit(0);
