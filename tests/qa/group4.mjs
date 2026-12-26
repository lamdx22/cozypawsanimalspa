// Groups 4 to 6: D-01 D-03, E-01 E-02 E-03 E-09 E-10, F-05 F-08 (docs/TEST_PLAN.md).
import { connect, serve, sleep, Report } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('group4-6'), U = srv.url;
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const near = (a, b, t = 0.011) => Math.abs(a - b) <= t;
const quack = (g) => g.ev(`(() => { const q = document.querySelector('[data-ui=quack]'); return { hidden: q.hidden, line: q.dataset.line, text: q.querySelector('p')?.innerText }; })()`);
const list = (g) => g.ev(`(() => { const b = document.querySelector('.quests'); return { open: b.classList.contains('open'), rows: [...b.querySelectorAll('[data-ui=quest]')].map((e) => [e.dataset.index, e.dataset.done, Math.round(e.getBoundingClientRect().y), e.innerText.trim()]) }; })()`);
const err = (g, n) => r.ok(n + ' no errors', !g.errors.length, g.errors.slice(0, 4));
if (want('D-01')) {
  const g = await c.page(U + '?mock=1&level=7'); await g.care();
  const seen = []; let live = true;
  const watch = (async () => { while (live) { try { const s = await g.st(); const key = `${s.phase}/v${s.visit}/${s.station}/${s.tools.map((t) => t.id).join('+')}`; if (seen.at(-1) !== key) seen.push(key); } catch {} await sleep(50); } })();
  let s = await g.st(), q = await list(g);
  r.ok('D-03 start: 3 wounds, 2 quests', s.ailments.length === 3 && s.quests.length === 2, [s.ailments.map((a) => a.id), s.quests]);
  await g.sweep('sponge'); await g.job(1); await g.job(2); await sleep(200); await g.sweep('shower'); await sleep(200);
  await g.sweep('dryer'); const t0 = Date.now();
  await g.until('__COZY__.state().ailments.length === 6', 4000); const tShow = Date.now() - t0;
  const row = () => g.ev(`(() => { const q = document.querySelector('.quests'), r = q.getBoundingClientRect(), k = document.querySelector('[data-ui=quack]'), kb = k.getBoundingClientRect(); return { h: Math.round(r.height), top: Math.round(r.top), peek: [...q.querySelectorAll('.quest.peek')].map((e) => [+e.dataset.index, e.dataset.done, getComputedStyle(e.querySelector('span,b,p,em') ?? e).textDecorationLine, e.innerText.trim()]), quack: k.hidden ? null : [k.dataset.line, k.innerText.replace(/\\s+/g, ' ').trim(), Math.round(kb.top), Math.round(kb.bottom)], rows: new Set([...q.querySelectorAll('.quest')].map((e) => Math.round(e.getBoundingClientRect().top / 20))).size }; })()`), log = [], tq = Date.now(); let n = 0;
  while (Date.now() - tq < 6000) { const o = await row(); const st = await g.st(); log.push({ t: Date.now() - tq, ...o, phase: st.phase }); if (n % 4 === 0) await g.shot(`D03_${String(n / 4).padStart(2, '0')}`); n++; await sleep(90); }
  s = await g.st(); r.ok('D-03 after the bath: 6 wounds, 3 quests, ids go on', s.ailments.map((a) => a.id).join() === '0,1,2,3,4,5' && s.quests.length === 3, [s.ailments.map((a) => a.id), s.quests, tShow + ' ms']);
  r.ok('D-03 quack says the twist', log.some((o) => o.quack?.[0] === 'twist'), log.find((o) => o.quack)?.quack);
  r.ok('D-03 always one row of the same height, never two pills', log.every((o) => o.rows <= 1 && o.h === log[0].h && o.peek.length <= 1), [...new Set(log.map((o) => `${o.h}/${o.rows}/${o.peek.length}`))]);
  { const o = []; for (const x of log) { const key = x.peek.map((p) => p.join(':')).join() || '-'; if (o.at(-1)?.[1] !== key) o.push([x.t, key]); } const olds = o.find((x) => x[1].includes(':true')), news = o.find((x) => x[1].startsWith('2:false')); r.ok('D-03 the finished quest first, struck; then the new one', !!olds && !!news && news[0] > olds[0], o); }
  await g.until('__COZY__.state().phase === "care" && __COZY__.state().visit === 1', 8000); await sleep(400); await g.shot('D01_clinic');
  const res = await g.play(); await sleep(2700); await g.shot('D01_card'); live = false; await watch;
  r.ok('D-01 won', res.phase === 'won', res);
  r.ok('D-01 phases', seen.map((x) => x.split('/')[0]).filter((x, i, l) => x !== l[i - 1]).join().replace(',treat', '') === 'care,move,care,won', seen);
  r.ok('D-01 one levelStart, one win', (await g.events()).join() === 'levelStart:6,win' && (await g.logLevel()).join() === 'Start:7,Pass:7', [await g.events(), await g.logLevel()]);
  err(g, 'D-01'); await g.done();
}
if (want('E-01')) {
  const g = await c.page(U + '?mock=1'); await g.care(); const hello = { 1: "Hi, I'm Quack! Biscuit needs a big bath.", 7: 'Found you, Peanut! Bath time.', 13: 'Blink, blink! So much sand.', 19: 'Oh, Luna! Paint makes eyes cry.', 25: 'Brrr! That was a bumpy ride.' };
  for (const n of [1, 7, 13, 19, 25]) {
    const before = (await g.events()).length, t0 = Date.now(); let card = false;
    await g.ev(`__FALCON_GAME__.startLevel(${n - 1})`);
    while ((await g.events()).length === before && Date.now() - t0 < 5000) { card ||= !!(await g.center('[data-ui=postcard]')); await sleep(30); }
    const ms = Date.now() - t0; await sleep(900); card ||= !!(await g.center('[data-ui=postcard]')); const k = await quack(g);
    r.ok(`E-01 L${n}`, !card && ms < 3000 && k.line === 'hello' && k.text.replace(/\s+/g, ' ').includes(hello[n]), { card, ms, k });
  }
  err(g, 'E-01'); await g.done();
}
if (want('E-02')) {
  const g = await c.page(U + '?mock=1'); await g.care();
  const res = await g.play(); await sleep(2700); await g.shot('E09_card');
  r.ok('E-09 played for real', res.phase === 'won' && res.stars === 3, res);
  const e = await g.ev(`(() => { const e = document.querySelector('[data-ui=ending]'); return { text: e.innerText.replace(/\\s+/g, ' '), pics: [...e.querySelectorAll('img,canvas')].map((i) => [i.tagName, i.naturalWidth || i.width, i.naturalHeight || i.height]) }; })()`);
  r.ok('E-09 ending text', e.text.includes('All clean! But where is Mango? She went out to find him.'), e);
  await g.press('next'); await sleep(3000); await g.shot('E02_postcard');
  const p = await g.ev(`(() => { const p = document.querySelector('[data-ui=postcard]'); return p && { chapter: p.dataset.chapter, text: p.innerText.replace(/\\s+/g, ' '), pics: [...p.querySelectorAll('img,canvas')].map((i) => [i.tagName, i.naturalWidth || i.width]) }; })()`);
  r.ok('E-02 postcard of level 2, no levelStart yet', !!p && p.chapter === '0' && p.text.includes('Mango climbed the garden wall') && (await g.events()).length === 2, [p, await g.events()]);
  await g.press('help'); await g.care();
  r.ok('E-02 help starts level 2', (await g.events()).join() === 'levelStart:0,win,levelStart:1', await g.events());
  // E-03
  const count = async (what, act) => {
    const before = await g.events(); let card = false; const t0 = Date.now(); await act();
    while (Date.now() - t0 < 2600) { card ||= !!(await g.center('[data-ui=postcard]')); await sleep(60); if ((await g.events()).length > before.length && Date.now() - t0 > 1500) break; }
    const s = await g.st(), k = await quack(g), after = (await g.events()).slice(before.length);
    r.ok('E-03 ' + what, !card && after.length === 1 && after[0].startsWith('levelStart') && k.line === 'hello', { after, card, phase: s.phase, level: s.level, k });
  };
  await count('restart', async () => { await g.press('pause'); await sleep(300); await g.shot('E03_paused'); await g.press('restart'); });
  await g.ev('__FALCON_GAME__.debug.lose()'); await sleep(2500); await count('retry', () => g.press('retry'));
  await g.toGarden(); await sleep(2500); await g.shot('E03_garden');
  // find Biscuit in the garden by tapping around
  let found = null; for (let y = 0.3; y < 0.8 && !found; y += 0.05) for (let x = 0.15; x < 0.9 && !found; x += 0.08) { await g.tap(x, y, 30); await sleep(40); if (await g.center('[data-ui=care-again]')) found = [x, y]; }
  r.note('Biscuit sits at', found); await sleep(400); await g.shot('E03_friend');
  if (found) await count('care-again', () => g.press('care-again'));
  { const s = await g.st(); r.ok('E-03 care-again is level 1', s.level === 1, s.level); }
  const ls = await g.ev('JSON.stringify(Object.entries(localStorage).map(([k, v]) => [k, v.slice(0, 160)]))'); r.note('localStorage', ls);
  await g.s('Page.reload'); await g.until('!!window.__COZY__ && document.body.classList.contains("ready") && window.__qa.ev.length > 0', 30000); await sleep(900);
  r.ok('E-03 reload: straight in', (await g.events()).join() === 'levelStart:0' && !(await g.center('[data-ui=postcard]')) && (await quack(g)).line === 'hello', [await g.events(), await quack(g)]);
  await g.toGarden(); await sleep(1500); await g.press('play'); await sleep(1500);
  r.ok('E-03 play opens the postcard', !!(await g.center('[data-ui=postcard]')) && (await g.events()).length === 1); await g.shot('E03_play_postcard');
  err(g, 'E-02/E-03/E-09'); await g.done();
}
if (want('E-10')) {
  const g = await c.page(U + '?mock=1'); await g.care();
  for (let n = 1; n <= 6; n++) { await g.start(n); await sleep(150); await g.ev('__FALCON_GAME__.debug.win()'); await sleep(2700); if (n < 6) { r.note(`L${n} card`, String(!!(await g.center('[data-ui=ending]')))); } }
  const letters = () => g.ev('JSON.stringify(FalconSDK.userData.get().letters ?? null)');
  await g.press('next'); await sleep(1100); await g.shot('E10_reunion_1s'); await sleep(1900); await g.shot('E10_reunion');
  const p = await g.ev(`(() => { const p = document.querySelector('[data-ui=reunion]'); return p && { chapter: p.dataset.chapter, text: p.innerText.replace(/\\s+/g, ' '), letter: !!p.querySelector('[data-ui=letter]') || !!document.querySelector('[data-ui=letter]'), pics: [...p.querySelectorAll('img,canvas')].map((i) => { const r = i.getBoundingClientRect(); return [i.className, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }) }; })()`);
  r.ok('E-10 reunion page', !!p && p.chapter === '0' && p.letter && (await letters()) === '[0]', [p, await letters()]);
  await g.press('reunion-next'); await sleep(1500); const pc = await g.ev(`document.querySelector('[data-ui=postcard]')?.innerText.replace(/\\s+/g, ' ')`);
  r.ok('E-10 then the postcard of level 7', (pc ?? '').includes('Peanut hid in a ditch'), pc); await g.shot('E10_postcard7');
  await g.s('Page.reload'); await g.until('!!window.__COZY__ && document.body.classList.contains("ready") && window.__qa.ev.length > 0', 30000);
  r.note('after reload starts', await g.events());
  await g.start(6); await g.ev('__FALCON_GAME__.debug.win()'); await sleep(2700); await g.press('next'); await sleep(1500);
  r.ok('E-10 second time: straight to the postcard', !(await g.center('[data-ui=reunion]')) && !!(await g.center('[data-ui=postcard]')), await letters());
  err(g, 'E-10'); await g.done();
}
if (want('F-05')) {
  const g = await c.page(U + '?mock=1'); await g.care(); await g.tool('dryer'); const cs = [];
  for (let i = 0; i < 10; i++) { await g.hold(...(await g.over(0.35, 0.62)), 1000); cs.push(+(await g.st()).comfort.toFixed(3)); if (i === 5) await g.shot('F05_6wrong'); }
  await sleep(300); const ph = (await g.st()).phase;
  r.ok('F-05 lost on the 10th', ph === 'lost' && (await g.events()).join() === 'levelStart:0,lose' && (await g.logLevel()).join() === 'Start:1,Fail:1', [cs, ph, await g.events(), await g.logLevel()]);
  await sleep(2600); await g.shot('F05_lost'); const t = await g.ev(`document.querySelector('.card')?.innerText.replace(/\\s+/g, ' ')`);
  r.ok('F-05 rest card', (t ?? '').includes('needs a little rest'), t);
  await g.press('retry'); await g.care(); const s = await g.st();
  r.ok('F-05 retry: fresh', near(s.comfort, 0.5) && (await g.events()).join() === 'levelStart:0,lose,levelStart:0' && s.level === 1, [s.comfort, await g.events()]);
  err(g, 'F-05'); await g.done();
}
if (want('F-08')) {
  const g = await c.page(U + '?mock=1&level=4'); await g.care(); await g.tool('sponge'); await sleep(500);
  await g.press('pause'); await sleep(200); const a = await g.st(); await g.shot('F08_paused');
  await g.drag(0.05, 0.3, 0.05, 0.6, 500); await g.drag(0.3, 0.17, 0.7, 0.17, 400); await g.drag(0.03, 0.45, 0.97, 0.46, 600); await sleep(8500); const b = await g.st();
  r.ok('F-08 10 s pause: nothing moves', a.paused && b.paused && Math.abs(a.comfort - b.comfort) < 1e-9 && b.ailments[0].progress === a.ailments[0].progress, [a.comfort, b.comfort, b.ailments[0].progress]);
  await g.press('resume'); await sleep(200); await g.drag(0.3, 0.3, 0.7, 0.3, 600); const d = await g.st();
  r.ok('F-08 plays on', !d.paused && d.ailments[0].progress > 0 && d.comfort < b.comfort, [d.comfort, d.ailments[0].progress, d.tool]);
  err(g, 'F-08'); await g.done();
}
r.end(); srv.close(); c.close();
