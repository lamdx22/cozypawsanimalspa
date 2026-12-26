// The place under the finger, for a tool held by its handle: how long does ONE touch take that never lifts, still or in quick strokes? Usage: under.mjs <w>x<h> [level:type:tool]...
// The same with QA_FPS=30 and QA_FPS=20: a slow phone plays a frame in several steps (`trace` in level.ts), the seconds must stay the same.
import { connect, serve, sleep, Report } from './lib.mjs';
const [size = '390x844', ...list] = process.argv.slice(2), jobs = list.length ? list : ['11:goo:shower', '27:ice:dryer', '26:rinse:shower', '21:rinse:shower'], [w, h] = size.split('x').map(Number);
const srv = await serve(), b = await connect(), R = new Report(`under ${size} at ${process.env.QA_FPS ?? 60} fps`);
const REC = (id) => `(() => { const l = (window.__up = []), f = () => { const a = __COZY__.state().ailments.find((x) => x.id === ${id}); if (!a) return; l.push([performance.now(), a.progress, a.stage, a.done]); if (l.length < 4000) requestAnimationFrame(f); }; f(); return performance.now(); })()`;
for (const j of jobs) for (const how of ['still', 'quick']) {
  const [L, type, tool] = j.split(':'), g = await b.page(`${srv.url}?mock=1&level=${L}`, w, h); await g.care(); await sleep(900);
  try {
    for (const a of (await g.st()).ailments.filter((x) => x.type !== type && !x.done && ['leaf', 'burr', 'mud', 'tummy'].includes(x.type))) await g.job(a.id);
    await sleep(1500); const s = await g.st(), a = s.ailments.find((x) => x.type === type && !x.done); await g.tool(tool); await sleep(300);
    const [x, y] = (await g.a(a.id)).screen, d = (24 * g.k) / w; await g.ev(REC(a.id)); await g.down(x, y); const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < 9000) { const n = await g.a(a.id); if (n.done || n.stage !== a.stage) break; if (how === 'quick') { k++; await g.go([[x + (k % 2 ? d : -d), y]], 50); } else await sleep(50); }
    await g.up(); const l = await g.ev('__up'), go = l.findIndex((q) => q[1] > l[0][1] + 0.004), end = l.findIndex((q) => q[3] || q[2] !== a.stage), sec = (i) => (i < 0 ? '-' : ((l[i][0] - l[0][0]) / 1000).toFixed(2)), half = l.findIndex((q) => q[1] >= 0.3);
    const gaps = l.slice(1).map((q, i) => q[0] - l[i][0]).sort((p, q) => p - q); R.note(`L${L} ${type} ${how}`, `starts ${sec(go)} s, 30 % ${sec(half)} s, ends ${sec(end)} s, at last ${l.at(-1)[1]}, a frame ${Math.round(gaps[gaps.length >> 1])} ms`);
  } catch (e) { R.ok(`L${L} ${type} ${how}`, false, String(e).slice(0, 200)); }
  R.ok(`L${L} ${how}: no errors`, !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
R.end(); srv.close(); b.close(); process.exit(0);
