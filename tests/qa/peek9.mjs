// L-02: wounds under the wool come up only as the blades pass, never in a jump, and are clear before Quack speaks. L-09: frames and draw calls at rest and while cutting, also with ?q=low.
// Usage: peek9.mjs <w>x<h> [level ...]     Pictures: peek/
import fs from 'node:fs'; import path from 'node:path'; import { connect, serve, sleep, Report, SHOTS } from './lib.mjs'; import { known, toJob, n3 } from './r9lib.mjs';
fs.mkdirSync(path.join(SHOTS, 'peek'), { recursive: true });
const [size = '390x844', ...only] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('peek9 ' + size);
const REC = `(() => { const L = window.__p = { rows: [], on: true, t0: performance.now(), frames: 0, draws: 0, said: null }; const f = () => { if (!L.on) return; const s = __COZY__.state(); L.frames++; L.draws = Math.max(L.draws, s.drawCalls ?? 0); L.rows.push([Math.round(performance.now() - L.t0), s.peek.map((p) => p.shown), s.ailments.map((a) => a.type + a.id + ':' + a.stage).join(' '), document.querySelectorAll('[data-ui=quest]').length, (document.querySelector('[data-ui=quack]')?.textContent ?? '').slice(0, 50)]); requestAnimationFrame(f); }; f(); return 1; })()`;
const rate = async (g, ms, f) => { await g.ev(`(() => { const L = window.__r = { on: true, n: 0, d: 0, worst: 0, t0: performance.now(), last: performance.now() }; const f = () => { if (!L.on) return; const t = performance.now(); L.worst = Math.max(L.worst, t - L.last); L.last = t; L.n++; L.d = Math.max(L.d, __COZY__.state().drawCalls ?? 0); requestAnimationFrame(f); }; requestAnimationFrame(f); return 1; })()`); if (f) await f(); else await sleep(ms); return g.ev('(__r.on = false, { fps: +(__r.n * 1000 / (performance.now() - __r.t0)).toFixed(1), draws: __r.d, worst: Math.round(__r.worst) })'); };
for (const n of [10, 25].filter((x) => !only.length || only.includes(String(x)))) for (const q of ['', 'low']) {
  const g = await c.page(srv.url + `?mock=1&level=${n}${q && '&q=' + q}`, w, h, { init: known(n) }), tag = `L${n}${q && ' q=low'}`;
  try {
    await g.care(15000); const a = await toJob(g, 'fleece'); await sleep(1500); const still = await rate(g, 3000), hidden = (await g.st()).peek;
    if (!q) await g.ev(REC); let cut; const t0 = Date.now(); cut = await rate(g, 0, () => g.job(a.id)); const sec = n3((Date.now() - t0) / 1000); await sleep(q ? 200 : 3200); await g.shot(`peek/${size}_${n}${q}_shorn`);
    r.ok(`${tag} draw calls under 120, cutting costs at most 20% of the frames`, still.draws < 120 && cut.draws < 120 && cut.fps > still.fps * 0.8, { still, cut, sec });
    if (!q) {
      const rows = await g.ev('(__p.on = false, __p.rows)'), k = hidden.length, bad = []; let jump = 0, full = [], first = [], fell = 0;
      for (let i = 1; i < rows.length; i++) for (let j = 0; j < k; j++) { const d = (rows[i][1][j] ?? 1) - (rows[i - 1][1][j] ?? 1), dt = rows[i][0] - rows[i - 1][0]; if (dt < 40) jump = Math.max(jump, d); if (d < -0.002) fell++; if (d > 0.15) bad.push([rows[i][0], j, n3(d), dt]); if (rows[i][1][j] > 0.02 && first[j] == null) first[j] = rows[i][0]; if (rows[i][1][j] >= 0.99 && full[j] == null) full[j] = rows[i][0]; }
      const done = rows.find((x) => /fleece\d+:done/.test(x[2]) || !/fleece\d+:shaggy/.test(x[2]))?.[0], in0 = rows[0][2], inAt = rows.find((x) => x[2].split(' ').length > in0.split(' ').length)?.[0], quack = rows.find((x) => x[4] && x[0] >= (done ?? 0))?.slice(0, 5);
      r.ok(`${tag} what is under the wool only comes up, never by more than 0.15 a frame`, !fell && !bad.length, { wounds: hidden, 'first seen': first, 'all seen': full, 'biggest step': n3(jump), fell, jumps: bad.slice(0, 5) }); r.note('fleece done at, wounds in the list at, Quack', [done, inAt, quack?.[0], quack?.[4]]); r.note('list before / after', [in0, rows.at(-1)[2]]);
      r.ok(`${tag} all seen before Quack speaks`, full.length === k && full.every((t) => t != null && (!quack || t <= quack[0] + 20)), { full, quack: quack?.[0] });
    }
    r.ok(`${tag} no errors`, !g.errors.length, g.errors);
  } catch (e) { r.ok(`${tag} crashed`, false, String(e.stack ?? e).slice(0, 300)); }
  await g.done();
}
r.end(); srv.close(); c.close();
