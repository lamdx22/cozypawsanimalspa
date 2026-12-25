// Rough play: many fingers, wrong moments, turning the phone mid-stroke, double presses, reloads. Usage: rough.mjs [case ...]
import { connect, serve, sleep, Report, wayOf } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('rough'), U = srv.url;
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const err = (g, n) => r.ok(n + ' no errors', !g.errors.length, g.errors.slice(0, 6));
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const saved = (o = {}) => `if (!localStorage.dev_save) localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL, ...o }))};`;
const open = async (n, w = 540, h = 960, o = {}) => { const g = await c.page(U + '?mock=1&level=' + n, w, h, o); await g.care(); return g; };
const run = async (name, fn) => { if (!want(name)) return; try { await fn(); } catch (e) { r.ok(name + ' ran to the end', false, String(e).slice(0, 300)); } };
/** The game still listens: a fresh stroke with the sponge / any tool changes something. */
const alive = async (g) => { const s = await g.st(); await g.tool(s.tools[0].id); const t = (await g.st()).tool; return t === s.tools[0].id; };

await run('fingers', async () => {
  const g = await open(1); await g.tool('sponge');
  await g.down(0.3, 0.35, 0); await g.go([[0.7, 0.35]], 400, 0); const p1 = (await g.a(0)).progress;
  await g.down(0.5, 0.7, 1); await g.go([[0.3, 0.72]], 400, 1); const p2 = (await g.a(0)).progress;
  await g.tap2?.(); await g.up(0); // the first finger leaves, the second stays
  await g.go([[0.7, 0.72]], 500, 1); const p3 = (await g.a(0)).progress; await g.up(1);
  // A still finger alone goes on soaping under itself: about +0.075 in the first half second (measured without a second finger).
  r.ok('fingers: only the first one works', p1 > 0 && p2 - p1 < 0.1 && p3 - p2 < 0.03, [p1, p2, p3]);
  const sh = (await g.st()).tools.find((t) => t.id === 'shower').screen;
  await g.down(0.3, 0.5, 0); await g.down(...sh, 1); await sleep(80); const t1 = (await g.st()).tool; await g.up(1); await g.go([[0.6, 0.5]], 300, 0); await g.up(0);
  r.ok('fingers: tray under a second finger is ignored', t1 === 'sponge', t1);
  await g.down(0.3, 0.6, 0); await g.cancel(); await g.drag(0.3, 0.6, 0.7, 0.6, 500); const p4 = (await g.a(0)).progress;
  r.ok('fingers: works after touchcancel', p4 > p3, [p3, p4]);
  // five fingers at once, then a normal stroke
  for (let i = 0; i < 5; i++) await g.down(0.2 + i * 0.14, 0.45, i); await sleep(200); for (let i = 4; i >= 0; i--) await g.up(i);
  await g.sweep('sponge'); r.ok('fingers: soap can still be finished', (await g.a(0)).progress === 1);
  err(g, 'fingers'); await g.done();
});

await run('turn', async () => {
  for (const [w, h] of [[540, 960], [960, 540]]) {
    const g = await open(1, w, h); await g.tool('sponge'); let p = (await g.a(0)).todo;
    await g.down(...p[0]); await g.go(p.slice(1, 6), 1500); const a = await g.a(0);
    await g.size(h, w); await sleep(500); const b = await g.a(0); // finger still down
    await g.go([[0.45, 0.5], [0.55, 0.45]], 600); const d = await g.a(0); await g.up(); await g.shot(`turn_${w}`);
    r.ok(`turn ${w}x${h} mid-stroke keeps the cover`, b.progress >= a.progress && d.progress >= b.progress, [a.progress, b.progress, d.progress]);
    await g.sweep('sponge'); const e = await g.a(0); r.ok('turn: soap finishes after it', e.progress === 1, e.progress);
    await g.job(1); await g.size(w, h); await sleep(400); await g.sweep('shower'); await sleep(200); await g.sweep('dryer'); await sleep(300);
    r.ok('turn: bath done after turning back', ['treat', 'won'].includes((await g.st()).phase), (await g.st()).phase); err(g, 'turn ' + w); await g.done();
  }
  // turning while a wound is held, while the bubbles pass, on the end card, on the postcard
  const g = await open(12); await g.job(0); await g.job(0); await g.until('__COZY__.state().phase === "move"', 3000); await sleep(700); await g.size(960, 540); await sleep(200); await g.shot('turn_move');
  await g.care(); await sleep(500); await g.shot('turn_after_move'); const s = await g.st();
  r.ok('turn during the move', s.visit === 1 && s.station === 'spa' && s.tools.length === 5, [s.visit, s.station, s.tools.length]);
  const lf = s.ailments.find((a) => a.type === 'goo'); await g.job(lf.id); const soft = (await g.a(lf.id)); const at = soft.screen; await g.tool('tweezers'); await g.down(...at); await g.go([[at[0] + 0.05, at[1]]], 250); await g.size(540, 960); await sleep(400);
  await g.shot('turn_pull'); const still = await g.a(lf.id); await g.up(); await sleep(400); r.note('goo after turning mid-pull', [still.stage, (await g.a(lf.id)).stage]);
  if ((await g.a(lf.id)).stage !== 'done') r.ok('turn: goo comes off later', await g.job(lf.id));
  await g.ev('__FALCON_GAME__.debug.win()'); await sleep(3500); await g.size(960, 540); await sleep(600); await g.shot('turn_card_L'); await g.press('next'); await sleep(1500); await g.shot('turn_postcard_L'); await g.size(540, 960); await sleep(600); await g.shot('turn_postcard_P');
  await g.press('reunion-next'); await sleep(1500); await g.press('help'); await g.care(); err(g, 'turn 2'); await g.done(); // level 12 ends a chapter: the reunion comes first
});

await run('move', async () => {
  // A finger that went down on the tray button of visit 1 is still down when the tray is replaced.
  const g = await open(7, 540, 960, { init: saved() }); await g.sweep('sponge'); await g.job(1); await g.job(2); await sleep(200); await g.sweep('shower'); await sleep(300);
  const b = (await g.st()).tools.find((t) => t.id === 'dryer').screen; await g.down(...b);
  const t0 = Date.now(); while ((await g.st()).phase === 'care' && Date.now() - t0 < 30000) { const a = await g.a(0); if (a.stage !== 'wet') { await sleep(30); continue; } await g.go(wayOf(a).slice(0, 4), 500); }
  let s = await g.st(); const c0 = s.comfort; r.note('last stroke straight from the tray', [s.phase, s.tool]);
  const seen = new Set(); while ((s = await g.st()).phase === 'move') { seen.add(s.tool); await g.go([[0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4]], 120); }
  r.ok('move: comfort stands still, no tool', s.comfort >= c0 - 0.001 && [...seen].slice(-1)[0] === null, [c0, s.comfort, [...seen]]);
  await g.go([[0.5, 0.5], [0.4, 0.55]], 300); await g.up(); await sleep(150);
  r.ok('move: the game listens after a finger held through it', await alive(g), (await g.st()).tool);
  for (const id of [3, 4, 5]) for (let k = 0; k < 3; k++) await g.job(id); r.ok('move: visit 2 can be done', ['treat', 'won'].includes((await g.st()).phase), (await g.st()).ailments.map((a) => a.stage)); err(g, 'move'); await g.done();
  // Hammering on everything while the bubbles pass; pause in the middle of it.
  const q = await open(12, 540, 960, { init: saved() }); await q.job(0); await q.job(0); await q.until('__COZY__.state().phase === "move"', 3000);
  while ((await q.st()).phase === 'move') await q.tap(0.1 + Math.random() * 0.8, 0.2 + Math.random() * 0.75, 15);
  await sleep(200); r.ok('move: alive after hammering', await alive(q)); r.note('state', [(await q.st()).phase, (await q.st()).comfort]); 
  await q.start(12); await q.job(0); await q.job(0); await q.until('__COZY__.state().phase === "move"', 3000); await sleep(650); await q.press('pause'); await sleep(300); const p1 = await q.st(); await q.shot('move_paused'); await sleep(5000); const p2 = await q.st(); await q.press('resume'); await q.care(); const p3 = await q.st();
  r.ok('D-08 pause inside the move', p1.phase === 'move' && p2.phase === 'move' && p1.paused && p3.visit === 1 && p1.comfort === p2.comfort, [p1.phase, p2.phase, p3.visit]);
  await q.press('pause'); await sleep(200); await q.press('restart'); await sleep(300); await q.care(); const s2 = await q.st(); r.ok('D-08 restart in visit 2 goes to visit 1', s2.visit === 0 && s2.ailments[0].stage === 'achy' && Math.abs(s2.comfort - 0.5) < 0.01, [s2.visit, s2.comfort]);
  // home while the bubbles pass
  await q.job(0); await q.job(0); await q.until('__COZY__.state().phase === "move"', 3000); await sleep(900); await q.toGarden(); await sleep(2200); await q.shot('move_home'); r.ok('move: home inside it', (await q.st()).phase === 'garden', (await q.st()).phase);
  await q.start(3); await sleep(700); await q.shot('move_home_then3'); err(q, 'move 2'); await q.done();
});

await run('double', async () => {
  const g = await open(1); await g.ev('__FALCON_GAME__.debug.win()'); await sleep(3200);
  const n = await g.center('[data-ui=next]'); for (let i = 0; i < 5; i++) await g.tap(n[0], n[1], 20); await sleep(1500);
  r.ok('double: Next x5 leaves one postcard', (await g.ev(`document.querySelectorAll('[data-ui=postcard]').length`)) === 1 || (await g.st()).phase === 'care', await g.events());
  await g.until(`!!document.querySelector('[data-ui=help]') || __COZY__.state().phase === 'care'`); const p = await g.center('[data-ui=help]'); if (p) for (let i = 0; i < 5; i++) await g.tap(p[0], p[1], 20); await g.care(); await sleep(1200);
  r.ok('double: Help x5 starts once', (await g.events()).join() === 'levelStart:0,win,levelStart:1', await g.events());
  // taps in a row on a losing / winning moment
  await g.ev('__FALCON_GAME__.debug.lose()'); for (let i = 0; i < 12; i++) { await g.tap(0.3 + 0.4 * Math.random(), 0.3 + 0.5 * Math.random(), 20); await sleep(60); } await sleep(1800); const t = await g.center('[data-ui=retry]');
  if (t) for (let i = 0; i < 5; i++) await g.tap(t[0], t[1], 20); await sleep(300); await g.care(); await sleep(1000);
  r.ok('double: Try again x5 starts once', (await g.events()).slice(3).join() === 'lose,levelStart:1', await g.events());
  // startLevel storm
  await g.ev('for (let i = 0; i < 12; i++) __FALCON_GAME__.startLevel(i)'); await sleep(2500); const s = await g.st();
  r.ok('double: startLevel storm lands in the last one', s.level === 12 && s.phase === 'care' && (await g.events()).slice(5).join() === 'levelStart:11', [s.level, (await g.events()).slice(5)]);
  // pause, home, pause very quickly
  for (const ui of ['pause', 'resume', 'pause', 'garden']) await g.press(ui); await sleep(1800); r.ok('double: pause-resume-pause-garden', (await g.st()).phase === 'garden');
  err(g, 'double'); await g.done();
});

await run('reload', async () => {
  const g = await open(7, 540, 960, { init: saved() }); await g.sweep('sponge'); await g.job(1); await g.job(2); await sleep(200); await g.sweep('shower'); await sleep(200); await g.sweep('dryer'); await g.until('__COZY__.state().visit === 1 && __COZY__.state().phase === "care"', 9000); await g.job(3);
  await g.s('Page.navigate', { url: U + '?mock=1' }); await sleep(300); await g.until('!!window.__COZY__ && window.__qa && window.__qa.ev.length > 0', 30000); await sleep(500); const s = await g.st();
  r.ok('H-04 reload in visit 2: level 7 from visit 1', s.level === 7 && s.visit === 0 && s.ailments.length === 3 && Math.abs(s.comfort - 0.5) < 0.01, [s.level, s.visit, s.ailments.map((a) => a.stage), s.comfort]);
  err(g, 'reload'); await g.done();
});

await run('shell', async () => {
  const g = await open(4); await g.tool('sponge'); await g.down(0.4, 0.5); await sleep(200); await g.ev('__FALCON_GAME__.pause()'); await sleep(100); const a = await g.st(); await g.go([[0.6, 0.6]], 400); await sleep(1500); const b = await g.st(); await g.up();
  await g.ev('__FALCON_GAME__.resume()'); await sleep(300); await g.drag(0.3, 0.5, 0.7, 0.5, 500); const d = await g.st();
  r.ok('shell pause mid-stroke: still, then plays on', a.paused && b.comfort === a.comfort && b.ailments[0].progress === a.ailments[0].progress && !d.paused && d.ailments[0].progress > b.ailments[0].progress, [a.ailments[0].progress, b.ailments[0].progress, d.ailments[0].progress]);
  // menu pause, then the shell pauses and resumes: the menu must still hold the game
  await g.press('pause'); await sleep(200); await g.ev('__FALCON_GAME__.pause()'); await sleep(200); await g.ev('__FALCON_GAME__.resume()'); await sleep(400); const e = await g.st(); r.ok('shell resume does not open the pause card', e.paused && !!(await g.center('[data-ui=resume]')), e.paused);
  await g.press('resume'); await sleep(200); r.ok('and Resume does', !(await g.st()).paused);
  // pause while the end card is on its way, and at the postcard
  await g.ev('__FALCON_GAME__.debug.win()'); await sleep(500); await g.ev('__FALCON_GAME__.pause()'); await sleep(3000); const f = !!(await g.center('[data-ui=ending]')); await g.ev('__FALCON_GAME__.resume()'); await sleep(3500); r.ok('shell pause in the win scene', !f && !!(await g.center('[data-ui=ending]')), f);
  await g.press('next'); await sleep(200); await g.ev('__FALCON_GAME__.pause()'); await sleep(1200); await g.shot('shell_postcard_paused'); await g.ev('__FALCON_GAME__.resume()'); await sleep(1500); await g.press('help'); await g.care(); r.ok('shell pause on the postcard', (await g.st()).level === 5, (await g.st()).level);
  err(g, 'shell'); await g.done();
});
r.end(); srv.close(); c.close();
