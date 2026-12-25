// Q3-5: does what Quack says stay inside his bubble, and the bubble inside the screen? Usage:
//   bubble.mjs <w>x<h> [first 1] [last 30]          the first line of every level, then with the screen turned, then turned back
//   bubble.mjs <w>x<h> [first 1] [last 30] twist    the second line of the levels that have one: plays up to it, about 25 s a level
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, ROOT } from './lib.mjs';
const [size = '844x390', a = '1', b = '30', mode = 'hello'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), LEAST = 4; // px between the words and the edge of the bubble
const md = fs.readFileSync(path.join(ROOT, 'docs/LEVELS.md'), 'utf8'), from = md.indexOf('export const LEVELS'), LEVELS = new Function('return ' + md.slice(md.indexOf('= [', from) + 2, md.indexOf('\n];', from) + 2))();
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`bubble ${size} ${mode} ${a}-${b}`), g = await c.page(srv.url + '?mock=1', w, h, { scale: 2, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
/** Room between the letters and the paper on every side, the least of the title and the line; and between the bubble and the screen. The pop of the bubble is over by then. */
const measure = () => g.ev(`(() => { const box = document.querySelector('[data-ui=quack]'); if (!box || box.hidden) return null; const e = box.querySelector('.q-bubble').getBoundingClientRect(), o = { left: 99, right: 99, top: 99, bottom: 99 }, t = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let font = 99;
  while (t.nextNode()) { const n = t.currentNode; if (!n.data.trim()) continue; const R = document.createRange(); R.selectNodeContents(n); font = Math.min(font, parseFloat(getComputedStyle(n.parentElement).fontSize)); for (const q of R.getClientRects()) { if (!q.width) continue; o.left = Math.min(o.left, q.left - e.left); o.right = Math.min(o.right, e.right - q.right); o.top = Math.min(o.top, q.top - e.top); o.bottom = Math.min(o.bottom, e.bottom - q.bottom); } }
  for (const k in o) o[k] = +o[k].toFixed(1); return { ...o, screen: +Math.min(e.left, e.top, innerWidth - e.right, innerHeight - e.bottom).toFixed(1), font, line: box.dataset.line, text: box.querySelector('p').textContent }; })()`);
const bad = (m) => !m || Math.min(m.left, m.right) < LEAST || Math.min(m.top, m.bottom) < 0 || m.screen < 0;
const short = (m) => (m ? `right ${m.right} left ${m.left} screen ${m.screen} font ${m.font}` : 'no bubble');
for (let L = Number(a); L <= Number(b); L++) {
  const tw = LEVELS[L - 1].story?.twist; if (mode === 'twist' && !tw) continue;
  try {
    await g.start(L); let when = {};
    if (mode === 'twist') { let live = true, n = 0; const eye = (async () => { while (live && n < 3) { const m = await measure(); if (m?.line === 'twist') { n++; when.twist = m; if (n === 2) await g.shot(`twist_${w}_${L}`); } await sleep(n ? 250 : 120); } })(); await g.play({ limit: 90, onStep: async () => { if (n > 2) throw new Error('seen'); } }).catch(() => {}); live = false; await eye; when.twist ??= null; }
    else { await sleep(750); when.said = await measure(); /* he leaves after 2.8 s */ await g.size(h, w); await sleep(350); when.turned = await measure(); if (bad(when.turned)) await g.shot(`bubble_${w}_${L}_turned`); await g.size(w, h); await sleep(250); when.back = await measure(); }
    const wrong = Object.entries(when).filter(([, m]) => bad(m)); r.ok(`L${L}`, !wrong.length, wrong.length ? wrong.map(([k, m]) => `${k}: ${m ? JSON.stringify(m) : 'no bubble'}`).join(' ; ') : Object.entries(when).map(([k, m]) => `${k} ${short(m)}`).join(' | ')); if (wrong.length) await g.shot(`bubble_${w}_${L}_${mode}`);
  } catch (e) { r.ok(`L${L}`, false, String(e).slice(0, 200)); await g.size(w, h); }
}
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); await g.done(); r.end(); srv.close(); c.close();
