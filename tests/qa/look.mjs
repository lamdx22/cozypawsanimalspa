// Pictures for the regression cases R-02 to R-05, R-07 and R-10 (docs/TEST_PLAN.md), all reached by hand. Usage: look.mjs <case> <w>x<h> [level ...]
//   wounds  every place on the pet before and after its cure, and 0.25 s after it (R-02, R-03)      foam   all soap on (R-04)      open   the opening (R-03, R-05)
//   limb    which limb hurts (R-10)      hud   the home button, the tray, its gaps, a minute of random taps along the top (R-07)
// Shots are named <case>_<w>_<level>_...; positions go to <case>_<w>.json.
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const [what = 'open', size = '390x844', ...rest] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const DEF = { wounds: [2, 5, 15, 22, 27, 30, 6, 9, 18, 19, 23, 26], foam: [1, 19, 23, 26, 30, 11, 14], open: [6, 12, 14, 16, 19, 21, 23, 24, 26, 28, 9, 18], limb: [8, 17, 27, 21], hud: [5, 7, 23] };
const levels = rest.length ? rest.map(Number) : DEF[what], ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`look ${what} ${size}`), out = {}, file = path.join(SHOTS, `${what}_${w}.json`);
const g = await c.page(srv.url + '?mock=1', w, h, { scale: what === 'hud' ? 1 : 2, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
const N = (L, t) => `${what}_${w}_${L}_${t}`, folded = () => g.until(`!document.querySelector('.quest.peek')`, 14000), keep = () => fs.writeFileSync(file, JSON.stringify(out));
const vitals = async () => { const s = await g.st(); return { visit: s.visit, stage: Object.fromEntries(s.ailments.map((a) => [a.id, a.stage])), at: s.ailments.filter((a) => a.visit === s.visit && a.type !== 'bath' && a.screen).map((a) => [a.id, a.type, a.part, a.screen, a.stage, a.limb]) }; };
const heavy = async () => { for (const a of (await g.st()).ailments) if (['mud', 'grime'].includes(a.type) && !a.done && a.visit === (await g.st()).visit) await g.job(a.id); };
const home = () => g.ev(`(() => { const e = document.querySelector('[data-ui="home"]'); return !!e && e.getBoundingClientRect().width > 0; })()`);
for (const L of levels) try {
  await g.start(L); const o = (out[L] = {});
  if (what === 'open') { await folded(); await sleep(150); await g.shot(N(L, 'a')); o.a = await vitals(); o.quests = (await g.st()).quests.map((q) => q.text); r.note(`L${L}`, o.quests); keep(); continue; }
  if (what === 'foam') {
    const goThere = async () => { while ((await g.st()).visit < ((await g.st()).ailments.find((a) => a.type === 'bath')?.visit ?? 0)) { const s = await g.st(); if (s.phase !== 'care') { await sleep(80); continue; } const n = s.ailments.find((a) => !a.done && a.visit === s.visit); if (n) await g.job(n.id); else await sleep(80); } };
    await goThere(); await g.care(); await g.sweep('sponge'); await sleep(700); await g.shot(N(L, 'left')); o.left = await vitals(); await heavy(); await g.until(`__COZY__.state().ailments.find((a) => a.type === 'bath').stage === 'soapy'`, 5000); await sleep(600); await g.shot(N(L, 'soapy')); o.soapy = await vitals(); r.ok(`L${L} soapy`, true, o.soapy.at.map((a) => `${a[1]}#${a[0]}:${a[4]}`)); keep(); continue;
  }
  if (what === 'wounds') {
    await folded(); let seen = null, turn = 0; const from = {};
    for (;;) {
      const s = await g.st(); if (s.phase === 'treat' || s.phase === 'won') break; if (s.phase !== 'care') { await sleep(60); continue; }
      const todo = s.ailments.filter((a) => !a.done && a.visit === s.visit), bath = todo.find((a) => a.type === 'bath'), next = todo.find((a) => a.type !== 'bath' && a.stage !== 'covered');
      const key = `${s.visit}/${s.ailments.length}/${!!bath}`; if (key !== seen) { seen = key; await sleep(1700); await folded(); const v = await vitals(); if (!bath || !turn) { const t = `t${turn++}`; await g.shot(N(L, t)); o[t] = v; } continue; }
      if (bath && bath.stage === 'dirty' && bath.progress < 1) { await g.sweep('sponge'); continue; }
      if (next) { const v = await vitals(), me = v.at.find((a) => a[0] === next.id); if (me) from[next.id] = me; if (!(await g.job(next.id))) throw new Error('job failed ' + next.type + next.stage); const a = await g.a(next.id); if (a?.done) { await g.shot(N(L, `d${next.id}m`)); o[`d${next.id}m`] = from[next.id]; } continue; }
      if (bath) { await g.sweep(bath.stage === 'soapy' ? 'shower' : 'dryer'); await sleep(150); continue; }
      await sleep(60);
    }
    await sleep(1500); await g.shot(N(L, 'end')); o.end = Object.values(from); r.ok(`L${L}`, true, Object.keys(o)); keep(); continue;
  }
  if (what === 'limb') {
    const go = async (t) => { for (let i = 0; i < 6; i++) { await g.shot(N(L, `${t}${i}`)); await sleep(760); } o[t] = await vitals(); };
    if (L === 21) { await folded(); await go('spa'); while ((await g.st()).visit === 0) { const s = await g.st(); if (s.phase !== 'care') { await sleep(60); continue; } const t = s.ailments.filter((a) => !a.done && a.visit === 0), b = t.find((a) => a.type === 'bath'), n = t.find((a) => a.type !== 'bath' && a.stage !== 'covered'); if (b?.stage === 'dirty' && b.progress < 1) await g.sweep('sponge'); else if (n) await g.job(n.id); else if (b) { await g.sweep(b.stage === 'soapy' ? 'shower' : 'dryer'); await sleep(150); } else await sleep(60); } await g.care(); await sleep(600); }
    const f = (await g.st()).ailments.find((a) => a.type === 'fracture'); await go('hurt'); await g.job(f.id); await sleep(900); await go('cracked'); for (let i = 0; i < 2; i++) await g.job(f.id); await sleep(1500); await g.shot(N(L, 'cast')); r.ok(`L${L}`, (await g.a(f.id)).done, [f.part, f.limb]); keep(); continue;
  }
  if (what === 'hud') {
    const tray = () => g.ev(`(() => { const t = document.querySelector('[data-tool]').parentElement, q = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => +v.toFixed(1)); }; return { tray: q(t), b: [...document.querySelectorAll('[data-tool]')].filter((e) => e.getBoundingClientRect().width).map((e) => [e.dataset.tool, ...q(e)]) }; })()`);
    const t = await tray(), small = Math.min(...t.b.map((b) => Math.min(b[3] - b[1], b[4] - b[2])));
    r.ok(`L${L} ${size} no home button in care`, !(await home())); r.ok(`L${L} ${size} the tray fits, buttons from 48 px`, t.tray[0] >= 2 && t.tray[2] <= w - 2 && t.tray[3] <= h && small >= 47.9, { tray: t.tray, small, n: t.b.length });
    // the gap between two buttons, and the rim of the tray
    const spots = []; for (let i = 0; i + 1 < t.b.length; i++) { const a = t.b[i], b = t.b[i + 1]; if (Math.abs(a[2] - b[2]) < 3 && b[1] > a[3]) spots.push([(a[3] * 0.65 + b[1] * 0.35), (a[2] + a[4]) / 2, a[0], `gap ${a[0]}|${b[0]}`]); }
    const f = t.b[0], z = t.b.at(-1); spots.push([(t.tray[0] + f[1]) / 2, (f[2] + f[4]) / 2, f[0], 'left rim'], [(t.tray[2] + z[3]) / 2, (z[2] + z[4]) / 2, z[0], 'right rim'], [(f[1] + f[3]) / 2, (t.tray[1] + f[2]) / 2, f[0], 'top rim'], [(z[1] + z[3]) / 2, (t.tray[3] + z[4]) / 2, z[0], 'bottom rim']);
    const wrong = []; for (const [x, y, tool, name] of spots) { const other = t.b.find((b) => b[0] !== tool)[0]; await g.tool(other); const c0 = (await g.st()).comfort; await g.tap(x / w, y / h); await sleep(70); const s = await g.st(); if (s.tool !== tool) wrong.push([name, 'wanted', tool, 'got', s.tool]); if (s.comfort < c0 - 0.03) wrong.push([name, 'comfort', c0, s.comfort]); }
    r.ok(`L${L} ${size} a touch in a gap or on the rim takes the nearest tool`, !wrong.length, wrong.length ? wrong : spots.length + ' spots'); if (L === 7) { let seenHome = false, phases = new Set(), stop = false; const eye = (async () => { while (!stop) { try { const s = await g.st(); phases.add(s.phase); if (s.phase !== 'won' && (await home())) seenHome = s.phase; } catch {} await sleep(60); } })(); await g.play(); stop = true; await eye; await sleep(2600); r.ok(`L7 ${size} no home button in care, move, treat`, !seenHome, [[...phases], 'card has home: ' + (await home())]); }
    if (L === levels[0]) { // a minute of taps along the top
      await g.start(L); const t0 = Date.now(); let n = 0, seed = 11, left = false, cards = 0; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), ev0 = (await g.events()).length;
      while (Date.now() - t0 < 60000) { await g.tap(rnd(), (rnd() * (w > h ? 0.22 : 0.17)), 25); n++; if (n % 6 === 0) { const s = await g.st(); if (s.phase === 'garden') { left = true; break; } if (s.paused) { cards++; await g.press('resume').catch(() => {}); await sleep(250); } } }
      r.ok(`L${L} ${size} 60 s of taps along the top never leave the level`, !left && (await g.st()).level === L && (await g.events()).length === ev0, { taps: n, pauseCards: cards });
    }
  }
} catch (e) { r.ok(`L${L} ran to the end`, false, String(e).slice(0, 240)); }
r.ok('no errors', !g.errors.length, g.errors.slice(0, 4)); keep(); await g.done(); r.end(); srv.close(); c.close();
