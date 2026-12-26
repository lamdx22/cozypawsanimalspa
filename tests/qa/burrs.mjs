// K-07 (R9b-1): with the vines still on, tweezers on a burr or a stinger take nothing, cost nothing and never count as a wrong vine, wherever the finger goes from there.
// The end of a vine right beside it still answers, also to a finger that comes down between the two but nearer to the end. Usage: burrs.mjs <w>x<h> [level ...]
import { connect, serve, sleep, Report } from './lib.mjs'; import { known, n3, on } from './r9lib.mjs';
const [size = '390x844', ...only] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('burrs ' + size), far = (a, b) => Math.hypot((a[0] - b[0]) * w, (a[1] - b[1]) * h);
for (const n of only.length ? only.map(Number) : [18, 24, 9]) {
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) }); await g.care(15000); await sleep(1500); await g.tool('tweezers');
  const s = await g.st(), things = s.ailments.filter((a) => ['burr', 'sting', 'flea', 'leaf', 'thorn'].includes(a.type) && !a.done && a.screen), rows = []; let bad = 0;
  for (const a of things) {
    const ends = (await g.st()).puzzle.options, near = ends.map((o) => [o, far(o.screen, (a.screen))]).sort((x, y) => x[1] - y[1])[0], ways = [[-0.2, 0], [0.2, 0], [0, -0.12], [0, 0.12]].map(([x, y]) => [on(a.screen[0] + x), on(a.screen[1] + y)]);
    ways.push([on(a.screen[0] + (near[0].screen[0] - a.screen[0]) * 2.2), on(a.screen[1] + (near[0].screen[1] - a.screen[1]) * 2.2)]); // over the end of the nearest vine and on
    for (const to of ways) {
      const before = await g.st();
      // a flea may hop away while the finger is still on its way down: such a touch is not on it, the next one is
      for (let i = 0; i < 6; i++) { const p = (await g.a(a.id)).screen ?? a.screen; await g.down(...p); if (a.type !== 'flea' || far((await g.a(a.id)).screen ?? p, p) < 10) break; await g.up(); await sleep(500); }
      await g.go([to], 420); await g.up(); await sleep(350); const now = await g.st();
      const wrong = now.puzzle.wrongs - before.puzzle.wrongs, cost = n3(before.comfort - now.comfort), left = now.puzzle.options.length === before.puzzle.options.length, open = !now.ailments.find((x) => x.id === a.id).done;
      if (wrong || cost > 0.012 || !left || !open) bad++; rows.push([a.type + a.id, Math.round(near[1]), wrong, cost, left ? '' : 'a vine went', open ? '' : 'taken']);
    }
  }
  r.ok(`L${n} ${things.length} things with vines on, ${rows.length} pulls: none taken, none wrong, nothing off`, rows.length > 0 && !bad, rows.filter((x) => x[2] || x[3] > 0.012 || x[4] || x[5]).concat([['nearest end px', ...new Set(rows.map((x) => x[1]))]]));
  // the end that is next, taken a little off its middle, on the side of the nearest burr
  const q = (await g.st()).puzzle, next = q.options.find((o) => o.id === q.next), b = things.map((a) => a.screen).sort((x, y) => far(x, next.screen) - far(y, next.screen))[0], d = far(b, next.screen), k = Math.min(0.4, 22 / d), at = [next.screen[0] + (b[0] - next.screen[0]) * k, next.screen[1] + (b[1] - next.screen[1]) * k], side = next.screen[0] < 0.5 ? -1 : 1;
  await g.down(...at); await g.go([[on(at[0] + (side * 75 * g.k) / w), at[1] + (20 * g.k) / h]], 450); await sleep(80); await g.up(); await sleep(700); const after = await g.st();
  r.ok(`L${n} the end beside it still slips out`, after.puzzle.options.length === q.options.length - 1 && after.puzzle.wrongs === q.wrongs, { from: `${Math.round(d * k)} px off, burr ${Math.round(d)} px away`, left: after.puzzle.options.length });
  r.ok(`L${n} no errors`, !g.errors.length, g.errors); await g.done();
}
r.end(); srv.close(); c.close();
