// Which wounds hide behind the open quest list or Quack's bubble, at the start and at the twist, and for how long. Usage: covered.mjs [P|L] [levels ...]
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, ROOT } from './lib.mjs';
const md = fs.readFileSync(path.join(ROOT, 'docs/LEVELS.md'), 'utf8'), from = md.indexOf('export const LEVELS');
const LEVELS = new Function('return ' + md.slice(md.indexOf('= [', from) + 2, md.indexOf('\n];', from) + 2))();
const c = await connect(), srv = await serve(), r = new Report('covered');
const [way = 'P', ...nums] = process.argv.slice(2), [w, h] = way === 'L' ? [960, 540] : [540, 960];
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const init = `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};
  window.__cov = {}; setInterval(() => { const g = window.__COZY__; if (!g || !document.body.classList.contains('ready')) return; const s = g.state(); if (s.phase !== 'care') return;
    const vis = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (n.hidden || c.visibility === 'hidden' || +c.opacity < 0.5 || c.display === 'none') return false; } return true; };
    const q = document.querySelector('.quests'), rects = []; if (q && q.classList.contains('open')) for (const e of q.children) if (vis(e)) rects.push(['list', e.getBoundingClientRect()]);
    const d = document.querySelector('[data-ui=quack]'); if (d) for (const e of d.children) if (vis(e) && vis(d)) rects.push(['quack', e.getBoundingClientRect()]);
    for (const a of s.ailments) { if (a.done || a.type === 'bath' || a.visit !== s.visit || !a.screen) continue; const x = a.screen[0] * innerWidth, y = a.screen[1] * innerHeight;
      const m = 12 * Math.min(innerWidth, innerHeight) / 360; for (const [k, b] of rects) if (x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m) { const mid = x > b.left && x < b.right && y > b.top && y < b.bottom, key = s.level + ' ' + a.id + ' ' + a.type + ' ' + k + (mid ? '' : ' edge'); __cov[key] = (__cov[key] || 0) + 0.05; if (__cov[key] > 0.8) window.__covNow = key; } } }, 50);`;
const g = await c.page(srv.url + '?mock=1', w, h, { init }); await g.care();
for (const n of nums.length ? nums.map(Number) : LEVELS.map((_, i) => i + 1)) {
  const L = LEVELS[n - 1], all = L.visits.flatMap((v) => v.ailments).length, t0 = Date.now();
  try {
    await g.start(n); await sleep(3400); let shot = false;
    const twist = L.visits.some((v, i) => i === 0 && v.ailments.some((a) => a.appears !== undefined)) || (await g.st()).ailments.length < all;
    const count = (await g.st()).ailments.length;
    if (twist) while (Date.now() - t0 < 60000) { // play on until the twist
      const s = await g.st(); if (s.ailments.length > count) { await sleep(1100); if ((await g.st()).phase === 'care' && !shot) { shot = true; await g.shot(`cov${way}_${n}_twist`); } await sleep(2600); break; }
      const open = s.ailments.filter((a) => !a.done && a.visit === s.visit && a.stage !== 'covered'), bath = open.find((a) => a.type === 'bath');
      if (s.phase !== 'care') { await sleep(80); continue; }
      if (bath && bath.stage === 'dirty' && bath.progress < 1) await g.sweep('sponge'); else { const x = open.find((a) => a.type !== 'bath'); if (x) await g.job(x.id); else if (bath) await g.sweep(bath.stage === 'soapy' ? 'shower' : 'dryer'); }
    }
    const v = await g.ev(`Object.entries(__cov).filter(([k]) => k.startsWith('${n} ')).map(([k, s]) => k.split(' ').slice(1).join(' ') + ' ' + s.toFixed(1) + 's')`);
    r.ok(`L${n}${twist ? ' (twist)' : ''} no wound under the row or the bubble`, !v.some((x) => !x.includes(' edge ') && parseFloat(x.split(' ').at(-1)) > 0.1), v);
  } catch (e) { r.ok(`L${n}`, false, String(e).slice(0, 200)); }
}
r.ok('no errors', !g.errors.length, g.errors.slice(0, 4)); r.end(); srv.close(); c.close();
