// J-21: the wrong tool on every new small job costs 0.05 once per touch and shows the right one; looking tools never cost; a quick tap and a careless swipe with the right tool cost nothing.
// 0.7 s with the first wrong one is free, 1.2 s and 3 s are one mistake each.
// Usage: wrongtool9.mjs <w>x<h> [level ...]      Pictures: wrongtool/<size>_<level>_<type>.jpg
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, LEVELS, SHOTS, touchAt } from './lib.mjs';
import { known, toJob, n3 } from './r9lib.mjs';
const [size = '390x844', ...only] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report(`wrongtool9 ${size}`); fs.mkdirSync(path.join(SHOTS, 'wrongtool'), { recursive: true });
const JOBS = [[10, 'fleece'], [13, 'sand_ear'], [13, 'red_eye'], [14, 'stuck'], [14, 'rinse'], [17, 'shed'], [19, 'film'], [20, 'quill'], [25, 'gash'], [26, 'rinse'], [26, 'film'], [26, 'dull_shell'], [27, 'ice'], [28, 'rinse'], [29, 'cough']].filter(([n]) => !only.length || only.includes(String(n)));
const EXAM = ['xray', 'thermometer', 'stethoscope', 'magnifier', 'clipper'], RIGHT = { fleece: 'clipper', sand_ear: 'glove', red_eye: 'eyedrops', stuck: 'glove', shed: 'brush', film: 'tweezers', quill: 'tweezers', gash: 'ribbon', dull_shell: 'polish', ice: 'dryer', cough: 'mist', rinse: 'shower' };
const HARMLESS = { stained: ['sponge', 'scrubber'], shaggy: 'all' };
for (const [n, type] of JOBS) {
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) });
  try {
    await g.care(15000); const a = await toJob(g, type), drain = LEVELS[n - 1].drain, right = RIGHT[type], out = {}; await sleep(700);
    /** What one touch costs beyond the time it took. */
    const cost = async (f) => { const c0 = (await g.st()).comfort, t0 = Date.now(); await f(); const c1 = (await g.st()).comfort; return n3(Math.max(0, c0 - c1 - (drain * (Date.now() - t0)) / 1000)); };
    const here = async () => { const q = await g.seen(a.id); return q.screen ?? touchAt(q); };
    const tray = (await g.st()).tools.map((t) => t.id), bad = tray.filter((t) => t !== right && !EXAM.includes(t));
    for (const t of bad) {
      if (HARMLESS[a.stage] === 'all' || HARMLESS[a.stage]?.includes(t)) continue;
      await g.tool(t); const at = await here(), f = await g.over(...at); let seen = null;
      out[t] = await cost(async () => { await g.down(...f); await sleep(700); if (t === bad[0]) await g.s('Page.captureScreenshot', { format: 'jpeg', quality: 80 }).then(({ data }) => fs.writeFileSync(path.join(SHOTS, 'wrongtool', `${size}_${n}_${type}.jpg`), Buffer.from(data, 'base64'))); seen = await g.ev('document.querySelector("[data-ui=thought]")?.dataset.tool ?? ""'); await sleep(500); await g.up(); }); await sleep(250); out[t + ' thinks'] = seen;
      if (t === bad[0]) { out.short = await cost(() => g.hold(...f, 700)); await sleep(250); out.long = await cost(() => g.hold(...f, 3000)); await sleep(250); }
      if (Object.keys(out).length >= 8) break;
    }
    const wrong = Object.entries(out).filter(([k]) => !k.endsWith('thinks') && k !== 'short').map(([, v]) => v), short = out.short ?? 0;
    const exam = {}; for (const t of tray.filter((x) => EXAM.includes(x) && x !== right)) { await g.tool(t); const f = await g.over(...(await here())); exam[t] = await cost(() => g.hold(...f, 900)); await sleep(200); }
    await g.tool(right); const f = await g.over(...(await here())), tap = await cost(async () => { for (let i = 0; i < 4; i++) { await g.tap(...f, 40); await sleep(90); } }), swipe = await cost(async () => { for (let i = 0; i < 3; i++) await g.drag(0.12, f[1] - 0.06, 0.88, f[1] + 0.05, 160); });
    const s = await g.st(); r.ok(`L${n} ${type}:${a.stage}`, wrong.every((v) => Math.abs(v - 0.05) < 0.006) && short < 0.004 && Object.values(exam).every((v) => v < 0.004) && tap < 0.004 && swipe < 0.004 && s.phase === 'care', { wrong: out, exam, right, tap, swipe, comfort: n3(s.comfort), errors: g.errors });
  } catch (e) { r.ok(`L${n} ${type} crashed`, false, String(e.message ?? e)); }
  await g.done();
}
r.end(); srv.close(); c.close();
