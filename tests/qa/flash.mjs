// R-15: every single frame of the first seconds of play on a page that was opened just now. A frame that differs from BOTH its neighbours over more than 5% of the
// screen is something that flashed up for one frame. Usage: flash.mjs <level> [runs 1] [seconds of play 12]
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const [level = '1', runs = '1', secs = '12'] = process.argv.slice(2), c = await connect(), srv = await serve(), r = new Report('flash L' + level), FW = 108, FH = 192;
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'treat'];
const init = `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))}; (() => { const R = window.requestAnimationFrame; window.__fl = { frames: 0, top: [], hits: [], err: null, gaps: 0 }; let x, prev = null, last = null, pics = [null, null], lt = 0;
 window.requestAnimationFrame = (f) => R.call(window, (t) => { f(t); try { const s = document.querySelector('canvas'); if (!s || !s.width || t === lt) return; if (t - lt > 60) __fl.gaps++; lt = t; if (!x) { const cv = document.createElement('canvas'); cv.width = ${FW}; cv.height = ${FH}; x = cv.getContext('2d', { willReadFrequently: true }); } x.drawImage(s, 0, 0, ${FW}, ${FH}); const cur = x.getImageData(0, 0, ${FW}, ${FH}).data.slice(); __fl.frames++;
   if (prev && last) { let n = 0; for (let i = 0; i < cur.length; i += 4) { const a = Math.abs(last[i] - prev[i]) + Math.abs(last[i + 1] - prev[i + 1]) + Math.abs(last[i + 2] - prev[i + 2]), b = Math.abs(last[i] - cur[i]) + Math.abs(last[i + 1] - cur[i + 1]) + Math.abs(last[i + 2] - cur[i + 2]), z = Math.abs(prev[i] - cur[i]) + Math.abs(prev[i + 1] - cur[i + 1]) + Math.abs(prev[i + 2] - cur[i + 2]); if (a > 45 && b > 45 && z < 0.6 * Math.min(a, b)) n++; } const share = n / ${FW * FH}; __fl.top.push(share); const st = window.__COZY__ && __COZY__.state(); if (!st || st.phase !== 'care') __fl.top.pop(); else if (share > 0.012 && __fl.hits.length < 8) { __fl.hits.push([+(share * 100).toFixed(2), __fl.frames, st.phase, st.tool, ...pics]); } }
   const big = document.createElement('canvas'); big.width = 180; big.height = 320; big.getContext('2d').drawImage(s, 0, 0, 180, 320); pics = [pics[1], big]; prev = last; last = cur; } catch (e) { __fl.err = String(e); } }); })();`;
for (let k = 0; k < Number(runs); k++) {
  const g = await c.page(srv.url + '?mock=1&level=' + level, 540, 960, { init }); await g.care(); const t0 = Date.now(), left = () => Number(secs) * 1000 - (Date.now() - t0), did = []; await sleep(1500);
  const step = async (n, f) => { if (left() > 0) { did.push(n); await f(); } }, L = Number(level), of = async (ty) => (await g.st()).ailments.filter((a) => a.type === ty && !a.done);
  if (L === 1) { await step('scrub', async () => g.job(1)); await step('soap', async () => g.sweep('sponge')); await sleep(200); await step('rinse', async () => g.sweep('shower')); await sleep(200); await step('dry', async () => g.sweep('dryer')); }
  if (L === 11) { await step('soap', async () => g.sweep('sponge')); for (const a of await of('goo')) { await step('shower on the candy', async () => g.job(a.id)); await step('pull', async () => g.job(a.id)); } await step('rinse', async () => g.sweep('shower')); }
  if (L === 14) { await step('soap', async () => g.sweep('sponge')); for (const a of await of('grime')) await step('chips', async () => g.job(a.id)); await step('rinse', async () => g.sweep('shower')); }
  if (L === 6) for (const a of [...(await of('tangle')), ...(await of('leaf'))]) await step(a.type, async () => g.job(a.id));
  const f = await g.ev(`({ frames: __fl.frames, err: __fl.err, gaps: __fl.gaps, top: [...__fl.top].sort((a, b) => b - a).slice(0, 3).map((v) => +(v * 100).toFixed(2)), hits: __fl.hits.map((h) => h.slice(0, 4)), pics: __fl.hits.flatMap((h) => h.slice(4).map((p) => p && p.toDataURL('image/jpeg', 0.8))) })`);
  f.pics.forEach((p, i) => { if (p) fs.writeFileSync(path.join(SHOTS, `flash_L${level}_${k}_${i >> 1}_${i % 2 ? 'it' : 'before'}.jpg`), Buffer.from(p.split(',')[1], 'base64')); });
  r.ok(`L${level} run ${k + 1}: no single frame unlike both its neighbours over 5%`, f.top[0] <= 5 && f.frames > 200 && !f.err, { sec: Math.round((Date.now() - t0) / 1000), frames: f.frames, gapsOver60ms: f.gaps, biggest: f.top.map((v) => v + '%').join(' '), over1: f.hits, did: did.join(', '), err: f.err }); r.ok('no errors', !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
r.end(); srv.close(); c.close();
