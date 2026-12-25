// Plays the bath the way people do, without reading `todo`, and films it, so that what the eye still sees can be set against what the
// game still counts (seen.py). Usage: human.mjs <level> <w>x<h> <style ...>
//   wide   rows across the pet, 400 px/s, the finger lifts every third row      fast  the same at 1100 px/s      slow  the same at 160 px/s
//   soapfirst   R-08, second run: the sponge before the scrubber, then 6 s more with the sponge on the mud
//   down   columns from the top down      dabs  short strokes of 60 px here and there      middle  scribbles over the middle and only then the rest
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const [level = '1', size = '390x844', ...styles] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`human L${level} ${size}`);
let seed = 5; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (const style of styles.length ? styles : ['wide']) {
  const g = await c.page(srv.url + '?mock=1&level=' + level, w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` });
  await g.care(); await sleep(400);
  const dir = path.join(SHOTS, `human_${level}_${w}_${style}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  // The box a player sees the pet in: ears to feet. Taken once from the picture, by the middle of the head and the paws the state gives.
  const s0 = await g.st(), P = w > h ? { x0: 0.36, x1: 0.655, y0: 0.235, y1: 0.92 } : { x0: 0.15, x1: 0.85, y0: 0.285, y1: level === '1' ? 0.695 : 0.73 };
  if (process.env.BOX) Object.assign(P, JSON.parse(process.env.BOX));
  const film = []; let live = true, n = 0; const t0 = Date.now(), clock = () => (Date.now() - t0) / 1000;
  const camera = (async () => { while (live) { const t = clock(); try { const [s, p] = await Promise.all([g.st(), g.s('Page.captureScreenshot', { format: 'jpeg', quality: 92 })]); const f = String(n++).padStart(4, '0') + '.jpg'; fs.writeFileSync(path.join(dir, f), Buffer.from(p.data, 'base64')); film.push({ f, t: +t.toFixed(2), phase: s.phase, tool: s.tool, comfort: +s.comfort.toFixed(3), a: s.ailments.map((a) => [a.id, a.type, a.stage, +(a.progress ?? 0).toFixed(3), a.screen]) }); } catch {} await sleep(110); } })();
  const px = (n) => n / w, len = (a, b) => Math.hypot((a[0] - b[0]) * w, (a[1] - b[1]) * h);
  const speed = { wide: 400, fast: 1100, slow: 160, down: 400, dabs: 300, middle: 500, soapfirst: 400 }[style] * (style === 'slow' ? 1 : 1);
  function* strokes(R) { // one stroke after the other, for ever; R = how far the tool reaches, as a share of the height
    for (let round = 0; ; round++) {
      if (style === 'down') { const cols = 7; for (let i = 0; i < cols; i++) { const x = P.x0 + ((P.x1 - P.x0) * (i + 0.5 + (round % 2) * 0.5)) / cols; yield i % 2 ? [[x, P.y1], [x, P.y0]] : [[x, P.y0], [x, P.y1]]; } continue; }
      if (style === 'dabs') { const x = P.x0 + rnd() * (P.x1 - P.x0), y = P.y0 + rnd() * (P.y1 - P.y0), a = rnd() * 6.28; yield [[x, y], [x + (Math.cos(a) * 60) / w, y + (Math.sin(a) * 60) / h]]; continue; }
      if (style === 'middle' && round < 2) { const mx = (P.x0 + P.x1) / 2, my = (P.y0 + P.y1) / 2, q = []; for (let i = 0; i < 40; i++) q.push([mx + Math.cos(i * 0.9) * (P.x1 - P.x0) * 0.3 * ((i % 7) / 7 + 0.3), my + Math.sin(i * 1.1) * (P.y1 - P.y0) * 0.33 * ((i % 5) / 5 + 0.3)]); yield q; continue; }
      const rows = Math.ceil((P.y1 - P.y0) / R); for (let i = 0; i < rows; i++) { const y = P.y0 + ((P.y1 - P.y0) * (i + 0.5 + (round % 2 ? -0.5 : 0))) / rows; yield (i + round) % 2 ? [[P.x1, y], [P.x0, y]] : [[P.x0, y], [P.x1, y]]; }
    }
  }
  const step = async (tool, stage, R, limit) => { // strokes until the step is over, lifting every third
    await g.tool(tool); const a0 = clock(); let k = 0;
    for (const line of strokes(R)) {
      const a = await g.a(0); if (a.stage !== stage || a.progress >= 1 || clock() - a0 > limit) break;
      const s = await g.overAll(line); if (!g.touches.size) await g.down(...s[0]); else await g.go([s[0]], Math.max(60, (len(g.touches.get(0), s[0]) / speed) * 1000));
      let d = 0; for (let i = 1; i < s.length; i++) d += len(s[i - 1], s[i]); await g.go(s.slice(1), (d / speed) * 1000);
      if (++k % 3 === 0 || style === 'dabs') { await g.up(); await sleep(style === 'dabs' ? 60 : 160); }
    }
    if (g.touches.size) await g.up(); return { sec: +(clock() - a0).toFixed(1), strokes: k };
  };
  const heavy = async () => { // rub over each heavy spot as wide as it looks
    const out = [];
    for (const { id, type } of (await g.st()).ailments.filter((a) => ['mud', 'grime'].includes(a.type) && a.visit === s0.visit)) {
      await g.tool('scrubber'); const a0 = clock(); let k = 0; const each = [];
      for (;;) { const a = await g.a(id); if (k) each.push(+(a?.progress ?? 1).toFixed(2)); if (!a || a.done || clock() - a0 > 20) break; if (!a.screen) { await sleep(100); continue; } const [x, y] = a.screen, half = (style === 'dabs' ? 24 : 55) * g.k / w, dir2 = k % 2 ? -1 : 1; await g.drag(x - half * dir2, y, x + half * dir2, y, Math.max(80, (2 * half * w / (speed * g.k)) * 1000)); k++; }
      out.push({ id, type, strokes: k, each: each.join(' '), sec: +(clock() - a0).toFixed(1) });
    }
    return out;
  };
  const res = {}, soap = () => step('sponge', 'dirty', w > h ? 0.13 : 0.066, 60), wig = (id) => g.ev(`document.querySelector('[data-tool=${id}]').className.includes('wig')`);
  if (style !== 'soapfirst') { res.pulls = 0; for (const a of (await g.st()).ailments.filter((x) => ['leaf', 'thorn', 'burr'].includes(x.type) && x.visit === s0.visit)) { await g.job(a.id); res.pulls++; } res.mud = await heavy(); await sleep(400); res.soap = await soap(); await sleep(500); const g2 = await heavy(); if (g2.length) res.grime = g2; }
  else {
    res.soap = await soap(); const t1 = Date.now(); let hop = null; while (Date.now() - t1 < 1500 && hop === null) { if (await wig('scrubber')) hop = Date.now() - t1; else await sleep(30); } res.hopAfterMs = hop;
    const m = (await g.st()).ailments.find((a) => a.type === 'mud'), c0 = (await g.st()).comfort; await g.shot(`human_soapfirst_${w}_1full`); await g.rub(m.screen, (50 * g.k) / w, 300, 20, 0.01); const m2 = await g.a(m.id), b2 = await g.a(0);
    res.sixSecondsOfSponge = { mud: m2.progress, stage: b2.stage, bath: b2.progress, comfort: [c0, (await g.st()).comfort], thought: await g.ev(`document.querySelector('[data-ui=thought]')?.dataset.tool ?? null`) }; await g.shot(`human_soapfirst_${w}_2rubbed`); res.mud = await heavy();
  }
  await sleep(500); res.rinse = await step('shower', 'soapy', w > h ? 0.17 : 0.085, 60); await sleep(500); res.dry = await step('dryer', 'wet', w > h ? 0.17 : 0.085, 60);
  if (process.env.WIN !== '0' && (await g.st()).ailments.filter((a) => !a.done).length === 0) { await g.until('["treat","won"].includes(__COZY__.state().phase)', 8000); if ((await g.st()).phase === 'treat') { await sleep(500); await g.feed(); } await g.until('["won","lost"].includes(__COZY__.state().phase)', 6000).catch(() => {}); res.total = +clock().toFixed(1); } await sleep(600);
  const end = await g.st(); live = false; await camera; fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({ level, w, h, P, style, film }));
  r.ok(`${style}: the bath gets done`, end.ailments[0].done === true || end.ailments[0].stage === 'done', { ...res, stars: end.stars, comfort: +end.comfort.toFixed(3), phase: end.phase, frames: n });
  r.ok(`${style}: no errors`, !g.errors.length, g.errors.slice(0, 3)); await g.done();
}
r.end(); srv.close(); c.close();
