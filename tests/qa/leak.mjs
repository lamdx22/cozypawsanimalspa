// GPU buffers, vertex arrays and textures alive after each of six Restarts in the middle of a level: they must not grow.
// Usage: leak.mjs <level>...
import { connect, serve, sleep, Report } from './lib.mjs';
const INIT = `(() => { const n = (window.__live = { buf: 0, vao: 0, tex: 0, prog: 0 }), G = WebGL2RenderingContext.prototype;
  for (const [k, a, d] of [['buf', 'createBuffer', 'deleteBuffer'], ['vao', 'createVertexArray', 'deleteVertexArray'], ['tex', 'createTexture', 'deleteTexture'], ['prog', 'createProgram', 'deleteProgram']]) { const A = G[a], D = G[d]; G[a] = function () { n[k]++; return A.call(this); }; G[d] = function (x) { if (x) n[k]--; return D.call(this, x); }; } })();`;
const srv = await serve(), b = await connect(), R = new Report('leak');
for (const n of process.argv.slice(2)) {
  const g = await b.page(`${srv.url}?mock=1&level=${n}`, 390, 844, { init: INIT }), rows = [];
  try {
    for (let i = 0; i < 6; i++) {
      await g.care(); await sleep(700); const s = await g.st(), t = s.tools[0].id; await g.tool(t); await sleep(250);
      const a = s.ailments.find((x) => !x.done && x.visit === 0 && x.stage !== 'covered' && x.screen); if (a) { await g.tool(t); const [p] = await g.overAll([a.screen]); await g.down(...p); await g.go([[p[0] + 0.12, p[1] + 0.02]], 350); await g.up(); } await sleep(500);
      rows.push(await g.ev('({ ...__live })')); await g.press('pause'); await sleep(350); await g.press('restart'); await sleep(500);
    }
    const [f, l] = [rows[2], rows[5]]; R.ok(`L${n}: nothing piles up over three more restarts`, l.buf - f.buf <= 2 && l.vao - f.vao <= 2 && l.tex - f.tex <= 1 && !g.errors.length, rows.map((r) => `${r.buf}/${r.vao}/${r.tex}/${r.prog}`).join(' ') + ' ' + g.errors.slice(0, 2));
  } catch (e) { R.ok(`L${n}`, false, String(e).slice(0, 200)); }
  await g.done();
}
R.end(); srv.close(); b.close(); process.exit(0);
