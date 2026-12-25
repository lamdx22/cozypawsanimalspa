// Free play that the numbered cases leave out. Usage: free.mjs [wrong|hints|small|last|slow|many|garden|monkey|hand6|tangle|earstroke ...]
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, ROOT } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('free'), U = srv.url;
const md = fs.readFileSync(path.join(ROOT, 'docs/LEVELS.md'), 'utf8');
const from = md.indexOf('export const LEVELS'), LEVELS = new Function('return ' + md.slice(md.indexOf('= [', from) + 2, md.indexOf('\n];', from) + 2))();
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const saved = (o = {}) => `if (!localStorage.dev_save) localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL, ...o }))};`;
const run = async (name, fn) => { if (!want(name)) return; try { await fn(); } catch (e) { r.ok(name + ' ran to the end', false, String(e).slice(0, 300)); } };
const err = (g, n) => r.ok(n + ' no errors', !g.errors.length, g.errors.slice(0, 6));
const thought = (g) => g.ev(`(() => { const t = document.querySelector('[data-ui=thought]'); return t.hidden ? null : t.dataset.tool; })()`);

// ---- the wrong-tool table of the GDD, section 5
const STEP = { mud: 'scrubber', caked: 'scrubber', sticky: 'shower', soft: 'tweezers', stuck: 'tweezers', sore: 'bandage', tangled: 'brush', loose: 'tweezers', grimy: 'cotton', clean: 'ointment', creamed: 'bandage', stinger: 'tweezers', swollen: 'icepack', itchy: 'ointment', hurt: 'xray', cracked: 'wrap', hot: 'thermometer', checked: 'syrup', achy: 'stethoscope', heard: 'syrup', teary: 'eyedrops', hidden: 'magnifier', found: 'tweezers' };
const EXAM = ['xray', 'thermometer', 'stethoscope', 'magnifier'], WASH = ['sponge', 'scrubber', 'shower', 'dryer'];
const SAFE = { sticky: ['sponge', 'scrubber', 'dryer'], soft: ['sponge', 'scrubber', 'shower', 'dryer'], clean: ['cotton'], creamed: ['ointment'], swollen: ['tweezers'] };
const BATH = { dirty: ['V', '-', 'X', 'X'], soapy: ['-', '-', 'V', 'X'], wet: ['X', '-', '-', 'V'] };
const expect = (a, tool, bath) => {
  if (a.type !== 'bath' && a.stage !== 'covered' && STEP[a.stage] === tool) return 'V';
  if (EXAM.includes(tool)) return '-';
  if (WASH.includes(tool) && bath) return BATH[bath.stage][WASH.indexOf(tool)];
  if (a.stage === 'loose' || a.stage === 'hidden') return '-';
  if (tool === 'syrup' && ['fever', 'tummy'].includes(a.type)) return '-';
  return SAFE[a.stage]?.includes(tool) ? '-' : 'X';
};
await run('wrong', async () => {
  const g = await c.page(U + '?mock=1', 540, 960, { init: saved() }); await g.care();
  const seen = new Map(), odd = []; let n = 0, faults = 0;
  const probe = async (L, prep) => {
    await g.start(L); await prep?.(); await sleep(500); faults = 0;
    const s0 = await g.st();
    for (const { id } of s0.ailments.filter((a) => a.visit === s0.visit && a.type !== 'bath' && !a.done)) for (const t of s0.tools) {
      let s = await g.st(), a = s.ailments.find((x) => x.id === id); if (!a.screen) continue;
      const bath = s.ailments.find((x) => x.type === 'bath' && !x.done && x.visit === s.visit), e = expect(a, t.id, bath);
      const key = `${a.stage}${bath ? '/' + bath.stage : ''} ${t.id}`; if (e === 'V' || (seen.get(key) ?? 0) >= 2) continue; seen.set(key, (seen.get(key) ?? 0) + 1);
      if (faults > 5) { await g.start(L); await prep?.(); await sleep(400); faults = 0; s = await g.st(); a = s.ailments.find((x) => x.id === id); if (!a.screen) continue; }
      await g.tool(t.id); const c0 = (await g.st()).comfort, f0 = a.stage; const at = (await g.a(id)).screen ?? a.screen;
      await g.down(...(await g.over(...at))); await sleep(700); const th = await thought(g); const c1 = (await g.st()).comfort; await g.up(); await sleep(900);
      const drop = c0 - c1, got = drop > 0.03 ? 'X' : '-'; n++; if (got === 'X') faults++; const b = await g.a(id);
      if (got !== e || drop > 0.07 || b.stage !== f0) odd.push(`L${L} #${id} ${a.type}:${key} expected ${e} got ${got} (${(-drop).toFixed(3)}) thought ${th} ${b.stage !== f0 ? 'stage -> ' + b.stage : ''}`);
      else if (e === 'X' && !th) odd.push(`L${L} #${id} ${key}: no thought bubble`);
    }
  };
  for (const L of [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 21, 22, 23, 27]) await probe(L);
  await probe(2, async () => { await g.job(0); }); await probe(2, async () => { await g.job(0); await g.job(0); }); await probe(3, async () => { await g.job(2); }); await probe(5, async () => { await g.job(0); });
  await probe(8, async () => { await g.job(0); }); await probe(10, async () => { await g.job(0); }); await probe(12, async () => { await g.job(0); }); await probe(14, async () => { await g.sweep('sponge'); });
  r.ok(`wrong tools: ${n} touches follow the table`, !odd.length, odd); r.note('pairs', seen.size); err(g, 'wrong'); await g.done();
});

await run('hints', async () => {
  const g = await c.page(U + '?mock=1&level=15', 540, 960, { init: saved() }); await g.care(); const t0 = Date.now(); const line = []; let last = '';
  while (Date.now() - t0 < 19000) {
    const v = await g.ev(`(() => { const w = [...document.querySelectorAll('.wig')].map((b) => b.dataset.ui || b.dataset.tool || b.className), h = document.querySelector('[data-ui=hand]'); return JSON.stringify([w, !!h && !h.hidden && getComputedStyle(h).visibility !== 'hidden' && +getComputedStyle(h).opacity > 0.05]); })()`);
    if (v !== last) { line.push([((Date.now() - t0) / 1000).toFixed(1), v]); last = v; } const s = (Date.now() - t0) / 1000; for (const m of [7, 9.2, 15]) if (!line['s' + m] && s > m) { line['s' + m] = 1; await g.shot('hint_' + m); } await sleep(60);
  }
  r.note('G-05 buttons that wiggle / hand', line); err(g, 'hints'); await g.done();
});

await run('hand6', async () => {
  for (const [w, h] of [[540, 960], [960, 540]]) { const g = await c.page(U + '?mock=1&level=6', w, h); await g.care(); const t0 = Date.now(), seen = []; while (Date.now() - t0 < 9000) { const v = await g.ev(`(() => { const h = document.querySelector('[data-ui=hand]'); if (!h) return null; const r = h.getBoundingClientRect(), s = getComputedStyle(h); return [!h.hidden, +(+s.opacity).toFixed(2), Math.round(r.x), Math.round(r.y)]; })()`); seen.push([((Date.now() - t0) / 1000).toFixed(1), ...(v ?? ['none'])]); await sleep(400); } await g.shot('hand6_' + w); r.note(`level 6 ${w}x${h} hand`, seen.map((x) => x.join(' ')).join(' | ')); await g.done(); }
});

await run('small', async () => {
  for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [844, 390], [667, 375]]) {
    const g = await c.page(U + '?mock=1', w, h, { scale: w < 700 ? 2 : 1.25, init: saved() }); await g.care(); const bad = [];
    for (const L of [5, 12, 14, 19, 23, 26, 27, 30]) {
      await g.start(L); await sleep(700); if ([14, 23, 26, 30].includes(L)) await g.shot(`small_${w}_${L}_open`);
      const m = await g.ev(`(() => { const out = [], W = innerWidth, H = innerHeight, box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v)); };
        for (const e of document.querySelectorAll('button, [data-ui]')) { if (e.hidden || !e.offsetParent || getComputedStyle(e).visibility === 'hidden') continue; const b = box(e); if (b[2] - b[0] < 2) continue; if (b[0] < -1 || b[1] < -1 || b[2] > W + 1 || b[3] > H + 1) out.push([e.dataset.ui || e.className, b]); }
        const t = [...document.querySelectorAll('.tray button, [data-ui^=tool]')].filter((e) => e.offsetParent).map((e) => Math.round(Math.min(e.offsetWidth, e.offsetHeight)));
        const cut = [...document.querySelectorAll('[data-ui=quack] *, .quests *')].filter((e) => e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.children.length).map((e) => e.textContent);
        return { out, tray: [Math.min(...t), t.length], cut }; })()`);
      if (m.out.length || m.cut.length || m.tray[0] < 48) bad.push([L, m]);
    }
    r.note(`${w}x${h} outside the screen / cut / small buttons`, bad);
    await g.start(26); await g.ev('__FALCON_GAME__.debug.win()'); await sleep(4300); await g.shot(`small_${w}_card`); await g.press('next'); await sleep(1700); await g.shot(`small_${w}_postcard`); await g.press('home'); await sleep(1800); await g.shot(`small_${w}_garden`);
    await g.start(26); await g.press('pause'); await sleep(500); await g.shot(`small_${w}_pause`); await g.press('resume'); await g.ev('__FALCON_GAME__.debug.lose()'); await sleep(3500); await g.shot(`small_${w}_lose`); err(g, 'small ' + w); await g.done();
  }
});

await run('last', async () => {
  const stars = Object.fromEntries(Array.from({ length: 29 }, (_, i) => [i, 3])); const g = await c.page(U + '?mock=1&level=1', 540, 960, { init: saved(), scale: 1.25 }); await g.care();
  for (let n = 1; n <= 29; n++) { await g.start(n); await g.ev('__FALCON_GAME__.debug.win()'); await g.until('__COZY__.state().phase === "won"'); await sleep(150); }
  await g.start(30); await sleep(700); let i = 0; await g.shot('last_00'); const res = await g.play({ onStep: async (w) => g.shot(`last_${String(++i).padStart(2, '0')}_${w.replace(/\W+/g, '-')}`) });
  r.ok('H-06 level 30 by hand', res.phase === 'won' && res.sec <= 100, res); await sleep(4200); await g.shot('last_card'); await g.press('next'); await sleep(3200); await g.shot('last_reunion');
  r.note('stars, letters', await g.ev('FalconSDK.userData.get()').then((u) => [Object.keys(u.stars ?? {}).length, u.letters, Object.keys(u)])); await g.press('reunion-next'); await sleep(2500); await g.shot('last_after'); err(g, 'last');
  await g.press('home').catch(() => {}); await sleep(2200); await g.shot('last_garden'); const s = await g.st(); r.note('garden', [s.phase, s.guests, s.drawCalls, s.fps]); await g.done();
});

await run('slow', async () => {
  const g = await c.page(U + '?mock=1&level=14', 540, 960, { init: saved() }); await g.care(); const q0 = (await g.st()).quality; await g.tool('sponge'); const p = (await g.a(0)).todo; await g.down(...p[0]); await g.go(p.slice(1, 4), 900); const a = await g.a(0);
  await g.ev('(() => { window.__burn = 45; const f = () => { const t = performance.now(); while (performance.now() - t < window.__burn); if (window.__burn) requestAnimationFrame(f); }; f(); })()'); /* a busy main thread: CPU throttling does not slow this page */ const steps = []; const t0 = Date.now(); while (Date.now() - t0 < 14000) { await g.go([[0.45, 0.5], [0.55, 0.52]], 500); const s = await g.st(); steps.push([s.quality, Math.round(s.fps)]); }
  const b = await g.a(0); await g.shot('slow_low'); await g.ev('window.__burn = 0'); await g.up();
  r.ok('slow phone: cover kept through the quality step', b.progress >= a.progress, [q0, a.progress, b.progress, steps.map((x) => x.join(':')).join(' ')]); const res = await g.play(); r.ok('slow: the level can still be won', res.phase === 'won', res); await g.shot('slow_won'); err(g, 'slow'); await g.done();
});

await run('many', async () => {
  const g = await c.page(U + '?mock=1', 540, 960, { init: saved() }); await g.care(); const mem = () => g.ev('performance.memory.usedJSHeapSize / 1e6'); await g.s('HeapProfiler.enable'); const read = async () => { await g.s('HeapProfiler.collectGarbage'); return Math.round(await mem()); };
  const line = [await read()]; for (let round = 0; round < 3; round++) { for (let n = 1; n <= 30; n++) { await g.start(n); if (n % 5 === 0) { await g.ev('__FALCON_GAME__.debug.win()'); await sleep(2800); } } line.push(await read()); }
  const e = await g.events(); r.ok('90 level starts: one levelStart each', e.filter((x) => x.startsWith('levelStart')).length === 91, e.length); r.ok('memory does not climb', line[3] - line[1] < 25, line); err(g, 'many'); await g.done();
});

await run('garden', async () => {
  const g = await c.page(U + '?mock=1', 540, 960, { init: saved(), scale: 1.25 }); await g.care(); for (let n = 1; n <= 14; n++) { await g.start(n); await g.ev('__FALCON_GAME__.debug.win()'); await g.until('__COZY__.state().phase === "won"'); await sleep(120); }
  await sleep(3500); await g.press('garden'); await sleep(2500); await g.shot('garden_P'); let s = await g.st(); r.ok('H-02 garden: 12 guests, levels 3 to 14', s.guests === 12 && s.drawCalls < 120, [s.guests, s.drawCalls]);
  await g.size(960, 540); await sleep(900); await g.shot('garden_L'); await g.size(540, 960); await sleep(700); const at = (await g.st()).guests?.[0]?.screen; if (at) { await g.tap(...at); await sleep(1200); await g.shot('garden_card'); const n0 = (await g.events()).length; await g.press('care-again'); await g.care(); await sleep(500); r.ok('garden: care again starts once', (await g.events()).length === n0 + 1, (await g.events()).slice(-2)); r.ok('garden: no postcard', !(await g.center('[data-ui=postcard]'))); } err(g, 'garden'); await g.done();
});

await run('monkey', async () => {
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (const [w, h] of [[540, 960], [960, 540]]) {
    const g = await c.page(U + '?mock=1&level=2', w, h); await g.care(); const t0 = Date.now(); let n = 0; const phases = new Set(), levels = new Set();
    while (Date.now() - t0 < 60000) { n++; const k = rnd(); if (k < 0.55) await g.tap(rnd(), rnd(), 10 + rnd() * 60); else if (k < 0.9) await g.drag(rnd(), rnd(), rnd(), rnd(), 60 + rnd() * 300); else { await g.down(rnd(), rnd(), 0); await g.down(rnd(), rnd(), 1); await sleep(40); await g.up(0); await g.up(1); } if (n % 8 === 0) { const s = await g.st(); phases.add(s.phase + (s.paused ? '(paused)' : '')); levels.add(s.level); } }
    await g.shot('monkey_' + w); r.note(`monkey ${w}`, [n, [...phases], [...levels], await g.events()]); err(g, 'monkey ' + w); await g.start(9); r.ok('monkey: a level still starts', (await g.st()).level === 9); await g.done();
  }
});

await run('tangle', async () => {
  // How far does a tangle stand out? Mean colour step per pixel in a circle round it, before and after brushing; same for a scratch.
  for (const [L, w, h] of [[6, 540, 960], [9, 540, 960], [18, 540, 960]]) { const g = await c.page(U + '?mock=1&level=' + L, w, h, { init: saved(), scale: 2 }); await g.care(); await sleep(3500); const s = await g.st(); await g.shot(`tangle_${L}_before`); const list = s.ailments.filter((a) => a.type === 'tangle' && a.visit === s.visit); console.log(`     L${L} ${JSON.stringify(list.map((a) => [a.id, a.part, a.screen]))}`); for (const a of list) for (let i = 0; i < 2; i++) await g.job(a.id); await sleep(1500); await g.shot(`tangle_${L}_after`); await g.done(); }
});

await run('earstroke', async () => {
  // Level 23, rinsing: separate strokes from the tip of an ear down to the chest, the way a child would start. Then the same from the cheek.
  for (const [w, h] of [[360, 640], [390, 844], [540, 960], [768, 1024], [844, 390]]) {
    const g = await c.page(U + '?mock=1&level=23', w, h, { init: saved() }); await g.care(); await g.sweep('sponge'); for (const a of (await g.st()).ailments) if (['mud', 'grime'].includes(a.type)) await g.job(a.id); await sleep(500);
    const a = (await g.st()).ailments.find((x) => x.type === 'bath'); await g.tool('shower'); await sleep(200);
    await g.ev(`window.addEventListener('pointerdown', (e) => { window.__hit = (window.__hit || []).concat(e.target.id || e.target.className || e.target.tagName); }, true)`);
    const go = async (x, y0, y1) => { const b = (await g.a(a.id)).progress; await g.wipe([[x, y0], [x, y1]], 900); await sleep(250); return +((await g.a(a.id)).progress - b).toFixed(3); };
    const tips = (await g.a(a.id)).todo.slice().sort((p, q) => p[1] - q[1]), left = tips.find((p) => p[0] < 0.5), right = tips.find((p) => p[0] >= 0.5), rows = [];
    for (const p of [left, right, left, right].filter(Boolean)) rows.push([`y ${(p[1] * h).toFixed(0)}`, await go(p[0], p[1], 0.62)]);
    if (h === 960) await g.shot('ear_540_after4');
    const cheek = await go(0.4, 0.42, 0.62); const q = await g.ev(`(() => { const r = document.querySelector('.quests').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })()`);
    r.ok(`${w}x${h}: strokes from the ear tips rinse the coat`, rows.every((x) => x[1] > 0), { rows, cheek, hit: await g.ev('window.__hit'), quests: q }); await g.done();
  }
});
r.end(); srv.close(); c.close();
