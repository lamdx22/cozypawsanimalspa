// Films what a job uncovers: the bucket of L29 coming off (bump and coughs behind it), the bucket of L14 (sand on the head, J-03), the ice of L27, the vines of L24. Every frame near the end.
// Usage: reveal9.mjs <w>x<h> [level ...]     Pictures: reveal/<size>_<level>_<ms>.jpg, and the state every ~50 ms in the log
import fs from 'node:fs'; import path from 'node:path'; import { connect, serve, sleep, Report, SHOTS } from './lib.mjs'; import { known, toJob } from './r9lib.mjs'; import { FILM, roll, cut, clock } from './film.mjs';
fs.mkdirSync(path.join(SHOTS, 'reveal'), { recursive: true });
const [size = '390x844', ...only] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('reveal9 ' + size);
for (const [n, type, after] of [[14, 'stuck', 'rinse'], [29, 'stuck', 'cough'], [27, 'ice', null], [28, 'burr', null], [8, 'burr', null]]) {
  if (only.length && !only.includes(String(n))) continue; const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) + FILM });
  try {
    await g.care(15000); let a = await toJob(g, type); if (type === 'burr') { const all = (await g.st()).ailments.filter((x) => x.type === 'burr' && !x.done); for (const x of all.slice(0, -1)) await g.job(x.id); a = await toJob(g, type); }
    await g.shot(`reveal/${size}_${n}_0before`); await roll(g, { every: 60, box: w > h ? [0.2, 0, 0.8, 1] : [0, 0.12, 1, 0.78], w: 300 });
    await g.ev(`(() => { const L = window.__log = [], t0 = __film.on.t0; let was = ''; const f = () => { if (!__film.on) return; const s = __COZY__.state(), x = JSON.stringify({ a: s.ailments.filter((q) => q.visit === s.visit).map((q) => q.type + q.id + ':' + q.stage + (q.screen ? '' : '(no spot)')), q: (s.quests ?? []).length, peek: (s.peek ?? []).filter((p) => p.shown > 0.02).map((p) => p.type + p.id + ' ' + p.shown.toFixed(1)), v: s.visit, bubble: document.querySelector('[data-ui=speech]')?.textContent?.slice(0, 60) ?? '' }); if (x !== was) { was = x; L.push([Math.round(performance.now() - t0), x]); } requestAnimationFrame(f); }; f(); return 1; })()`);
    await g.job(a.id); const done = await clock(g); await sleep(4200); const log = await g.ev('__log'), pics = await cut(g, `reveal/${size}_${n}`);
    r.note(`L${n} ${type} job returned at ${done} ms, ${pics.length} pictures`, ''); for (const [t, x] of log) r.note('   ' + t, x); await g.shot(`reveal/${size}_${n}_9after`); r.ok(`L${n} no errors`, !g.errors.length, g.errors);
  } catch (e) { r.ok(`L${n} crashed`, false, String(e.stack ?? e).slice(0, 300)); }
  await g.done();
}
r.end(); srv.close(); c.close();
