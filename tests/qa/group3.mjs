// Group 3, the nine wounds of the clinic: C-01 C-03 C-05 C-07 C-09 C-10 C-11 C-12 C-16, with the plan's standard gestures.
import { connect, serve, sleep, Report, touchAt } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('group3'), U = srv.url;
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const near = (a, b, t = 0.011) => Math.abs(a - b) <= t;
const thought = (g) => g.ev(`(() => { const t = document.querySelector('[data-ui=thought]'); return t.hidden ? null : t.dataset.tool; })()`);
const open = async (level) => { const g = await c.page(U + '?mock=1&level=' + level); await g.care(); return g; };
const close = async (g, n) => { r.ok(n + ' no errors', !g.errors.length, g.errors.slice(0, 4)); await g.done(); };
const at = async (g, id) => touchAt(await g.seen(id)); // where the finger goes for the next job of this wound
if (want('C-01')) {
  const g = await open(2), seen = {};
  for (const id of [0, 1, 2]) {
    seen[id] = [(await g.a(id)).stage]; const c0 = (await g.st()).comfort;
    await g.tool('cotton'); let p = await at(g, id);
    for (let i = 0; i < 4; i++) { await g.drag(p[0] - 0.08, p[1], p[0] + 0.08, p[1], 400); if (id === 2 && i === 1) await g.shot('C01_half'); }
    await sleep(250); seen[id].push((await g.a(id)).stage); if (id === 2) await g.shot('C01_clean');
    const c1 = (await g.st()).comfort;
    await g.tool('ointment'); p = await at(g, id); await g.drag(p[0] - 0.09, p[1], p[0] + 0.09, p[1], 600); await sleep(250); seen[id].push((await g.a(id)).stage, (await g.a(id)).progress); if (id === 2) await g.shot('C01_cream');
    await g.tool('bandage'); await g.tap(...(await at(g, id))); await sleep(500); seen[id].push((await g.a(id)).stage); if (id === 2) await g.shot('C01_plaster');
    if (id === 0) r.ok('C-01 +0.067 a job', near(c1 - c0, 0.0667, 0.005), +(c1 - c0).toFixed(4));
  }
  r.ok('C-01 three cuts with one standard gesture each', Object.values(seen).every((l) => l[0] === 'grimy' && l[1] === 'clean' && l[2] === 'creamed' && l[4] === 'done'), seen);
  await close(g, 'C-01');
}
if (want('C-03')) {
  const g = await open(3), seen = {};
  for (const id of [0, 1, 2, 3]) {
    await g.tool('tweezers'); let p = await at(g, id); const d = p[0] >= 0.5 ? 1 : -1; seen[id] = [];
    await g.drag(p[0], p[1], p[0] + 0.05 * d, p[1], 300); await sleep(350); seen[id].push((await g.a(id)).stage);
    p = await at(g, id); await g.drag(p[0], p[1], p[0] + 0.15 * d, p[1], 350); await sleep(500); seen[id].push((await g.a(id)).stage);
    await g.tool('icepack'); p = await at(g, id); await g.down(...p); await sleep(1500); const half = await g.a(id); if (id === 3) await g.shot('C03_half'); await sleep(1500); await g.up(); await sleep(300); seen[id].push(+half.progress.toFixed(2), (await g.a(id)).stage);
  }
  r.ok('C-03 stinger, swollen, done', Object.values(seen).every((l) => l[0] === 'stinger' && l[1] === 'swollen' && l[2] > 0.3 && l[2] < 0.9 && l[3] === 'done'), seen);
  await close(g, 'C-03');
}
if (want('C-05')) {
  const g = await open(5);
  await g.tool('thermometer'); let p = await at(g, 0);
  await g.down(...p); await sleep(1500); const up = (await g.a(0)).progress; await g.shot('C05_measure'); await g.up(); await sleep(600); const fall = (await g.a(0)).progress; await sleep(1400);
  const zero = (await g.a(0)).progress;
  await g.hold(...p, 1500); const st1 = (await g.a(0)).stage;
  r.ok('C-05a not in one go: still hot, mercury falls', st1 === 'hot' && up > 0.5 && fall < up && zero < 0.05, { up, fall, zero, stage: st1 });
  await sleep(1500); p = await at(g, 0); await g.hold(...p, 2600); await sleep(200);
  r.ok('C-05b 2.6 s: checked', (await g.a(0)).stage === 'checked', (await g.a(0)).stage); await g.shot('C05_checked');
  await g.tool('syrup'); await g.hold(...(await g.mouth()), 800); await sleep(300);
  r.ok('C-05 syrup: done', (await g.a(0)).stage === 'done'); await sleep(500); await g.shot('C05_done');
  const s = await g.st(); r.ok('C-05 twist: two cuts appear', s.ailments.length === 3, s.ailments.map((a) => a.type));
  await close(g, 'C-05');
}
if (want('C-07')) {
  const g = await open(8); await g.shot('C07_before'); await sleep(3500); await g.shot('C07_before_calm');
  let a = await g.a(0); await g.tool('xray'); const way = a.finger ?? a.limb;
  await g.down(...way[0]); const mid = [(way[0][0] + way[1][0]) / 2, (way[0][1] + way[1][1]) / 2];
  await g.go([mid], 1250); await g.shot('C07_xray'); const half = (await g.a(0)).progress; await g.go([way[1]], 1250); await sleep(50); const inside = await g.a(0); await g.up(); await sleep(300);
  a = await g.a(0); r.ok('C-07 one xray drag of 2.5 s: cracked', a.stage === 'cracked', { half, end: inside.progress, stage: a.stage });
  if (a.stage !== 'cracked') { await g.job(0); }
  await g.shot('C07_cracked');
  await g.tool('wrap'); a = await g.a(0); const m = [(a.limb[0][0] + a.limb[1][0]) / 2, (a.limb[0][1] + a.limb[1][1]) / 2], prog = [];
  for (let i = 0; i < 6; i++) { const d = i % 2 ? -1 : 1; await g.drag(m[0] - 0.1 * d, m[1], m[0] + 0.1 * d, m[1], 350); prog.push((await g.a(0)).progress); if (i === 2) { await sleep(150); await g.shot('C07_wrap3'); } }
  await sleep(200); a = await g.a(0); r.ok('C-07 six strokes across: done', a.stage === 'done', { stage: a.stage, prog });
  await sleep(1600); await g.shot('C07_done');
  await close(g, 'C-07');
}
if (want('C-09')) {
  const g = await open(10); await sleep(3200); await g.shot('C09_hidden');
  let a = await g.a(0); const c0 = (await g.st()).comfort, t0 = Date.now(), p = a.screen;
  await g.tool('tweezers'); await g.hold(...p, 1000); let s = await g.st();
  r.ok('C-09 hidden: tweezers do nothing, no punishment', a.stage === 'hidden' && s.ailments[0].stage === 'hidden' && near(s.comfort, c0 - (0.0038 * (Date.now() - t0)) / 1000), { stage: s.ailments[0].stage, from: c0, to: s.comfort });
  await g.tool('magnifier'); await g.down(...(await at(g, 0))); await sleep(450); await g.shot('C09_glass'); await sleep(550); await g.shot('C09_glass_found'); await g.up(); await sleep(400);
  a = await g.a(0); r.ok('C-09 1 s of magnifier: found', a.stage === 'found', a.stage); await g.shot('C09_found');
  await g.tool('tweezers'); const q = await at(g, 0), d = q[0] >= 0.5 ? 1 : -1; await g.drag(q[0], q[1], q[0] + 0.12 * d, q[1], 350); await sleep(200);
  r.ok('C-09 pull 0.12: done', (await g.a(0)).stage === 'done', (await g.a(0)).stage);
  await close(g, 'C-09');
}
if (want('C-10')) {
  const g = await open(22);
  await g.job(0); await g.job(0); await sleep(900); let s = await g.st();
  r.ok('C-10 tummy done, three rashes come', s.ailments[0].done && s.ailments.filter((a) => a.type === 'rash').length === 3, [g.log, s.ailments.map((a) => a.type + ':' + a.stage)]);
  await sleep(2600); await g.shot('C10_rash');
  await g.tool('ointment'); let p = await at(g, 2);
  for (const dy of [-0.02, 0, 0.02]) await g.drag(p[0] - 0.08, p[1] + dy, p[0] + 0.08, p[1] + dy, 500);
  const pr = (await g.a(2)).progress; await sleep(200);
  r.ok('C-10 id 2: three standard strokes: done', (await g.a(2)).stage === 'done', { stage: (await g.a(2)).stage, progress: pr });
  await g.shot('C10_after2');
  p = await at(g, 3); await g.tap(...p); await sleep(150); s = await g.a(3);
  r.ok('C-10 id 3: a tap is one dot', near(s.progress, 1 / 7, 0.01) && s.stage === 'itchy', { progress: s.progress, stage: s.stage });
  await close(g, 'C-10');
}
if (want('C-11')) {
  const g = await open(12); let p = await at(g, 0); await sleep(500); await g.shot('C11_before');
  await g.tool('stethoscope'); await g.down(p[0] - 0.08, p[1]); await sleep(1500); await g.shot('C11_off'); await g.up();
  const off = await g.a(0); p = await at(g, 0);
  await g.down(...p); await sleep(700); await g.shot('C11_on'); await sleep(800); await g.up(); await sleep(150);
  const on = await g.a(0);
  r.ok('C-11 0.08 off: still achy; on it: heard', off.stage === 'achy' && on.stage === 'heard', { off: [off.stage, off.progress], on: on.stage });
  await g.tool('syrup'); await g.hold(...(await g.mouth()), 800); await sleep(200);
  r.ok('C-11 syrup: done', (await g.a(0)).stage === 'done', (await g.a(0)).stage);
  await close(g, 'C-11');
}
if (want('C-12')) {
  const g = await open(13); const o = {}; await sleep(2800); await g.shot('C12_before');
  for (const id of [0, 1]) {
    await g.tool('eyedrops'); const p = await at(g, id), other = 1 - id, before = (await g.a(other)).progress; o[id] = [];
    await g.down(...p); for (let i = 0; i < 10; i++) { await sleep(500); const a = await g.a(id); o[id].push(a.done ? 1 : +a.progress.toFixed(2)); } await g.up();
    r.ok(`C-12 eye ${id}: 5 s hold: done, other eye untouched`, (await g.a(id)).done && (await g.a(other)).progress === before, { stage: (await g.a(id)).stage, curve: o[id].join(' '), other: [before, (await g.a(other)).progress] });
    if (id === 0) { await sleep(700); await g.shot('C12_one'); }
  }
  await sleep(900); await g.shot('C12_both');
  await close(g, 'C-12');
}
if (want('C-16')) {
  const g = await open(15); let p = await at(g, 0), s = await g.st(); const c0 = s.comfort;
  await g.tool('wrap'); await g.hold(...p, 1000); await sleep(80); s = await g.st();
  r.ok('C-16 wrap on a bump: -0.05, icepack', near(s.comfort, c0 - 0.05, 0.012) && (await thought(g)) === 'icepack', { from: c0, to: s.comfort, thought: await thought(g) });
  await g.shot('C16_wrong'); await sleep(900);
  await g.tool('icepack'); p = await at(g, 0); await g.down(...p); await sleep(1500); const half = await g.a(0); await g.shot('C16_half'); await sleep(1500); await g.up(); await sleep(300);
  const a = await g.a(0); r.ok('C-16 3 s of ice: done', half.stage === 'swollen' && half.progress > 0.4 && half.progress < 0.75 && a.stage === 'done', { half: half.progress, stage: a.stage });
  await sleep(600); await g.shot('C16_done');
  await close(g, 'C-16');
}
r.end(); srv.close(); c.close();
