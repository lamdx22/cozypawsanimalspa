// How the comfort falls when nobody touches the screen (F-04, F-12, F-13, F-14 of docs/M10_TESTS.md): 8 seconds after the last finger it stops; a finger resting on the wall does not count as leaving.
// Usage: idle9.mjs <w>x<h>      About five minutes.
import { connect, serve, sleep, Report, LEVELS } from './lib.mjs';
import { known, n3 } from './r9lib.mjs';
const size = process.argv[2] ?? '390x844', [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report(`idle9 ${size}`);
const open = async (n) => { const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) }); await g.care(15000); return g; };
/** A place where nothing is: high on the wall beside the pet. */
const WALL = w > h ? [0.3, 0.3] : [0.5, 0.2], near = (v, want, tol = 0.008) => Math.abs(v - want) <= tol;
const comfort = async (g) => (await g.st()).comfort;
for (const n of [1, 4, 9, 12, 26]) {
  const g = await open(n), d = LEVELS[n - 1].drain;
  try {
    const c0 = await comfort(g); await sleep(8000); const c8 = await comfort(g); await sleep(7000); const c15 = await comfort(g); await sleep(10000); const c25 = await comfort(g);
    r.ok(`L${n} nobody touches: falls for 8 s and stops`, near(c0 - c25, d * 8, 0.012) && near(c15, c25, 0.002), { want: n3(d * 8), 'at 8 s': n3(c0 - c8), 'at 15 s': n3(c0 - c15), 'at 25 s': n3(c0 - c25) });
    await g.tap(...WALL, 100); const t0 = await comfort(g); await sleep(15000); const t1 = await comfort(g);
    r.ok(`L${n} one tap on the wall: 8 s more and stops again`, near(t0 - t1, d * 8, 0.012), { want: n3(d * 8), got: n3(t0 - t1), errors: g.errors });
  } catch (e) { r.ok(`L${n} crashed`, false, String(e.message ?? e)); }
  await g.done();
}
{ const g = await open(4), d = LEVELS[3].drain, c0 = await comfort(g); await g.hold(...WALL, 20000); const c1 = await comfort(g); r.ok('L4 a finger rests on the wall for 20 s: falls all the time', near(c0 - c1, d * 20, 0.015), { want: n3(d * 20), got: n3(c0 - c1) });
  await sleep(9000); await g.press('pause'); await sleep(400); const p0 = await comfort(g); await sleep(10000); const p1 = await comfort(g); await g.press('resume'); await sleep(12000); const p2 = await comfort(g); r.ok('L4 ten seconds in the pause menu cost nothing', near(p0, p1, 0.001), { p0: n3(p0), p1: n3(p1), 'after resume, 12 s': n3(p1 - p2), 'one more 8 s': n3(d * 8) }); await g.done(); }
{ const g = await open(9), c0 = await comfort(g); await sleep(120000); const s = await g.st(); r.ok('L9 put away for 120 s: not lost', s.phase === 'care' && s.comfort > 0.4, { from: n3(c0), to: n3(s.comfort), phase: s.phase });
  const t0 = Date.now(); await g.down(...WALL); let e; do { await sleep(200); e = await g.st(); } while (e.phase === 'care' && Date.now() - t0 < 90000); r.ok('L9 a finger resting on the wall can still lose', e.phase === 'lost', { sec: Math.round((Date.now() - t0) / 1000), ev: await g.events(), errors: g.errors }); await g.up(); await g.done(); }
r.end(); srv.close(); c.close();
