// R-09 for the scrapes on every coat: can the dirt that is left still be seen? Plays up to each `cut`, then short strokes of cotton with a picture of the wound after each (finger up, 0.5 s).
// Usage: grit.mjs <w>x<h> [level ...]. Pictures: <shots>/grit/<w>_<level>_<id>_<nn>.png, 90 k px across, with the progress in <w>.json
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS, touchAt } from './lib.mjs';
const [size = '390x844', ...rest] = process.argv.slice(2), [w, h] = size.split('x').map(Number), levels = rest.length ? rest.map(Number) : [2, 5, 7, 13, 15, 20, 24, 27, 30], dir = path.join(SHOTS, 'grit'); fs.mkdirSync(dir, { recursive: true });
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const c = await connect(), srv = await serve(), r = new Report('grit ' + size), out = {}, g = await c.page(srv.url + '?mock=1', w, h, { scale: 2, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care(); const k = g.k;
const open = async () => { const s = await g.st(); return s.ailments.filter((a) => a.type === 'cut' && a.stage === 'grimy' && a.visit === s.visit); };
for (const L of levels) try {
  await g.start(L); await sleep(400); const seen = new Set();
  for (;;) {
    let s = await g.st(); if (['treat', 'won', 'lost'].includes(s.phase)) break; // every `cut` of docs/LEVELS.md, those of the second visit too
    const cut = s.phase === 'care' && (await open()).find((a) => !seen.has(a.id));
    if (!cut) { const at = await g.play({ limit: 120, before: (q) => q.ailments.some((a) => a.type === 'cut' && a.stage === 'grimy' && a.visit === q.visit && !seen.has(a.id)) }); if (at.phase === 'here') continue; break; }
    seen.add(cut.id); await g.tool('cotton'); const X = (n) => (n * k) / w, rows = (out[`${L}_${cut.id}`] = []);
    for (let i = 0; i < 9; i++) {
      const a = await g.seen(cut.id).catch(() => null); if (!a) break; const R = 45 * k; const { data } = await g.s('Page.captureScreenshot', { format: 'png', clip: { x: a.screen[0] * w - R, y: a.screen[1] * h - R, width: 2 * R, height: 2 * R, scale: 1 } }); fs.writeFileSync(path.join(dir, `${w}_${L}_${cut.id}_${String(i).padStart(2, '0')}.png`), Buffer.from(data, 'base64')); rows.push(a.stage === 'grimy' ? +a.progress.toFixed(2) : a.stage); if (a.stage !== 'grimy') break;
      const [x, y] = touchAt(a), d = i % 2 ? -1 : 1; await g.drag(x - X(20) * d, y, x + X(20) * d, y, 300); await sleep(500);
    }
    r.note(`L${L} #${cut.id} ${cut.part}`, rows);
  }
} catch (e) { r.ok(`L${L}`, false, String(e).slice(0, 200)); }
fs.writeFileSync(path.join(dir, `${w}.json`), JSON.stringify(out)); r.ok('no errors', !g.errors.length, g.errors.slice(0, 2)); await g.done(); r.end(); srv.close(); c.close();
