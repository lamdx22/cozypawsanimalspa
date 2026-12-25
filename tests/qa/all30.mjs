// A-03 (+ A-04, E-01, E-05): every level as it opens, checked against docs/LEVELS.md. Usage: all30.mjs [portrait|landscape] [shots]
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, ROOT } from './lib.mjs';
const md = fs.readFileSync(path.join(ROOT, 'docs/LEVELS.md'), 'utf8');
const at = md.indexOf('export const LEVELS'), body = md.slice(md.indexOf('= [', at) + 2, md.indexOf('\n];', at) + 2);
const LEVELS = new Function('return ' + body)();
const land = process.argv[2] === 'landscape', [w, h] = land ? [960, 540] : [540, 960];
const c = await connect(), srv = await serve(), r = new Report('all30 ' + w + 'x' + h);
const g = await c.page(srv.url + '?mock=1', w, h);
await g.care();
let closest = [9e9, ''];
for (let i = 0; i < 30; i++) {
  const L = LEVELS[i], t0 = Date.now();
  await g.start(i + 1);
  const ms = Date.now() - t0;
  const quack = await g.ev(`(() => { const q = document.querySelector('[data-ui=quack]'); return { hidden: q.hidden, line: q.dataset.line, text: q.innerText }; })()`);
  await sleep(150);
  const s = await g.st(), bad = [];
  let id = 0; const want = [], text = [];
  L.visits.forEach((v, vi) => v.ailments.forEach((a) => { want.push({ id: id++, visit: vi, ...a, bath: v.ailments.some((x) => x.type === 'bath') }); }));
  const seen = want.filter((a) => a.appears === undefined);
  if (s.ailments.map((a) => a.id).join() !== seen.map((a) => a.id).join()) bad.push('ids ' + s.ailments.map((a) => a.id));
  for (const a of seen) {
    const b = s.ailments.find((x) => x.id === a.id); if (!b) continue;
    if (b.type !== a.type || b.visit !== a.visit) bad.push(`#${a.id} ${b.type}`);
    if (b.part !== a.part) bad.push(`#${a.id} part ${b.part} want ${a.part}`);
    if (['scratch', 'tangle'].includes(a.type) && a.bath && b.stage !== 'covered') bad.push(`#${a.id} not covered`);
    if (!b.screen) bad.push(`#${a.id} ${a.type} screen null`);
    else if (b.screen.some((v) => v <= 0 || v >= 1)) bad.push(`#${a.id} off screen`);
  }
  if (s.station !== L.visits[0].station || s.tools.map((t) => t.id).join() !== L.visits[0].tray.join()) bad.push('tray ' + s.tools.map((t) => t.id));
  const quests = L.quests.filter((q) => q.ids.some((n) => want[n].appears === undefined));
  if (s.quests.map((q) => q.text).join('|') !== quests.map((q) => q.text).join('|')) bad.push('quests ' + s.quests.map((q) => q.text).join('|'));
  if (quack.line !== 'hello' || !L.story.hello.startsWith(quack.text.split('\n').pop().trim().slice(0, 4))) bad.push('quack ' + JSON.stringify(quack));
  if (await g.center('[data-ui=postcard]')) bad.push('postcard on startLevel');
  if (ms > 3000) bad.push('slow start ' + ms);
  // A-04: how far apart the wounds are, in px * k
  const pts = s.ailments.filter((a) => !['bath', 'flea'].includes(a.type) && a.screen && a.visit === 0), floor = land ? 30 : 44;
  for (let p = 0; p < pts.length; p++) for (let q = p + 1; q < pts.length; q++) {
    const d = Math.hypot((pts[p].screen[0] - pts[q].screen[0]) * w, (pts[p].screen[1] - pts[q].screen[1]) * h) / g.k;
    if (d < closest[0]) closest = [d, `L${i + 1} #${pts[p].id}-#${pts[q].id}`];
    if (d < floor && i === 5) r.note('A-04 known, level 6 (borrowed model)', `#${pts[p].id}-#${pts[q].id} ${d.toFixed(0)}k px`);
    else if (d < floor) bad.push(`A-04 #${pts[p].id}-#${pts[q].id} ${d.toFixed(0)}k px`);
  }
  // E-05: nothing on the page gives a hidden quest away, the pause card included; and no quest names a tool
  const secret = L.quests.filter((q) => q.ids.every((n) => want[n].appears !== undefined)).map((q) => q.text);
  await g.press('pause'); await sleep(120); const page = await g.ev('document.body.innerText.replace(/\\s+/g, " ")'); await g.press('resume'); await sleep(80);
  for (const t of secret) if (page.includes(t)) bad.push('E-05 secret shown: ' + t);
  for (const q of quests) if (!page.includes(q.text)) bad.push('E-05 not on the pause card: ' + q.text);
  for (const q of L.quests) { if (/sponge|scrub|brush|shower|dryer|tweezer|bandage|cotton|cream|ointment|ice|x-ray|wrap|thermo|syrup|spoon|stetho|drops|magnif/i.test(q.text)) bad.push('E-05 names a tool: ' + q.text); }
  r.ok(`L${i + 1} ${L.name} ${ms} ms calls ${s.drawCalls}`, bad.length === 0, bad);
  if (process.argv[3]) { await sleep(500); await g.shot(`all_${land ? 'L' : 'P'}_${String(i + 1).padStart(2, '0')}`); }
}
r.note('closest pair (k px)', closest);
const ev = await g.events();
r.ok('one levelStart each', ev.length === 31 && ev.every((e, i) => e === `levelStart:${i ? i - 1 : 0}`), ev.length);
r.ok('no errors', g.errors.length === 0, g.errors.slice(0, 5));
r.end(); srv.close(); c.close();
