// Group 2, the bath: B-01 B-02 B-04 B-05 B-09 B-13 B-14 B-16 (docs/TEST_PLAN.md).
import { connect, serve, sleep, Report, wayOf } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('group2'), U = srv.url;
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const near = (a, b, t = 0.011) => Math.abs(a - b) <= t;
const thought = (g) => g.ev(`(() => { const t = document.querySelector('[data-ui=thought]'); return t.hidden ? null : t.dataset.tool; })()`);
/** The standard gesture of the plan: rows across the whole pet, each one there and back. */
const rows = async (g, y0, y1, n, ms, back = true) => {
  for (let i = 0; i < n; i++) {
    const y = y0 + ((y1 - y0) * i) / (n - 1);
    await g.drag(0.15, y, 0.85, y, ms);
    if (back) await g.drag(0.85, y, 0.15, y, ms);
  }
};
for (const [code, w, h] of [['B-01', 540, 960], ['B-02', 960, 540]]) {
  if (!want(code)) continue;
  const g = await c.page(U + '?mock=1&level=1', w, h);
  await g.care();
  const stages = [], comfort = [];
  const watch = setInterval(async () => { try { const s = await g.st(); const b = s.ailments.find((a) => a.id === 0)?.stage, m = s.ailments.find((a) => a.id === 1)?.stage; const key = `${b}/${m}/${s.phase}`; if (stages.at(-1) !== key) { stages.push(key); comfort.push(+s.comfort.toFixed(3)); } } catch {} }, 60);
  const n = w > h ? 'L' : 'P', secs = {};
  secs.soap = await g.sweep('sponge');
  let a = await g.a(0);
  r.ok(code + ' soap covers, mud holds the bath', a.stage === 'dirty' && a.progress === 1 && (await g.a(1)).progress < 0.5, { progress: a.progress, stage: a.stage, mud: (await g.a(1)).progress });
  await sleep(700); await g.shot(`B01_${n}_soaped`);
  await g.job(1); await sleep(900); await g.shot(`B01_${n}_soapy`);
  // halfway through the rinse
  await g.tool('shower'); { const p = wayOf(await g.a(0)); await g.down(...p[0]); for (let i = 0; i < 30 && (await g.a(0)).progress < 0.5; i++) await g.go(wayOf(await g.a(0)).slice(0, 2), 250); await g.shot(`B01_${n}_rinse_half`); await g.up(); }
  secs.rinse = await g.sweep('shower'); await sleep(900); await g.shot(`B01_${n}_wet`);
  await g.tool('dryer'); { const p = wayOf(await g.a(0)); await g.down(...p[0]); for (let i = 0; i < 30 && (await g.a(0)).progress < 0.5; i++) await g.go(wayOf(await g.a(0)).slice(0, 2), 250); await g.shot(`B01_${n}_dry_half`); await g.up(); }
  secs.dry = await g.sweep('dryer'); await sleep(900);
  const last = (await g.st()).phase; r.ok(code + ' the last job opens the treat, or wins when that step is off', last === 'treat' || last === 'won', last); // TREAT_STEP
  await g.shot(`B01_${n}_treat`);
  if (last === 'treat') { await sleep(1000); await g.feed(); await sleep(900); } await g.shot(`B01_${n}_won1`);
  await sleep(2600); await g.shot(`B01_${n}_card`);
  clearInterval(watch); await sleep(100);
  const s = await g.st();
  r.ok(code + ' won, 3 stars', s.phase === 'won' && s.stars === 3, { phase: s.phase, stars: s.stars, comfort: s.comfort });
  r.ok(code + ' stages', stages.join(' ').includes('dirty/mud/care') && /soapy.*wet.*done\/done\/(treat.*)?won/.test(stages.join(' ')), stages);
  r.ok(code + ' comfort +0.15 each', [0.5, 0.65, 0.8, 0.95, 1].every((v, i, l) => comfort.some((x) => near(x, v)) || (i && i < 3 && comfort.some((x) => near(x, l[i + 1])))), comfort);
  r.note('seconds (soap, rinse, dry: the second half only for the last two)', secs);
  r.ok(code + ' events', (await g.events()).join() === 'levelStart:0,win' && (await g.logLevel()).join() === 'Start:1,Pass:1', [await g.events(), await g.logLevel()]);
  r.ok(code + ' no errors', g.errors.length === 0, g.errors.slice(0, 5));
  await g.done();
}
if (want('B-04')) {
  const g = await c.page(U + '?mock=1&level=1'); await g.care(); const both = async () => { const x = await g.st(); return [x.ailments[0], x.ailments[1], x.comfort]; };
  const wig = () => g.ev(`(() => ({ wig: [...document.querySelectorAll('.wig')].map((b) => b.dataset.tool), tick: [...document.querySelectorAll('[data-tool].ok')].map((b) => b.dataset.tool) }))()`);
  await g.tool('sponge'); const t0 = Date.now(); await rows(g, 0.24, 0.76, 9, 700);
  let [a, m, c1] = await both(); const w0 = await wig(); await sleep(900); const w1 = await wig(); await g.shot('B04_before');
  r.ok('B-04a 9 rows: full cover, mud untouched, comfort 0.5', a.stage === 'dirty' && a.progress === 1 && m.progress === 0 && m.stage === 'mud' && near(c1, 0.5), { bath: a.progress, mud: m.progress, comfort: c1, sec: (Date.now() - t0) / 1000 });
  r.ok('B-04a scrubber hops within 1 s, sponge is ticked', JSON.stringify(w1.wig).includes('scrubber'), [w0, w1]);
  let th = null; const t1 = Date.now(); await g.down(...m.screen); while (Date.now() - t1 < 5000) { await g.go([[m.screen[0] + 0.06, m.screen[1]], [m.screen[0] - 0.06, m.screen[1]]], 300); const x = await thought(g); if (x && !th) th = [x, Date.now() - t1]; } await g.up();
  [a, m, c1] = await both(); r.ok('B-04a 5 s of sponge on the mud: mud and comfort stay, thought scrubber', m.progress === 0 && near(c1, 0.5) && th?.[0] === 'scrubber', { mud: m.progress, comfort: c1, thought: th });
  await sleep(500); await g.shot('B04_sponged'); const steps = []; await g.tool('scrubber'); let both1 = null;
  for (let i = 0; i < 5; i++) { const d = i % 2 ? -1 : 1; await g.drag(m.screen[0] - 0.15 * d, m.screen[1], m.screen[0] + 0.15 * d, m.screen[1], 300); const x = await both(); steps.push(x[1].done ? 'done' : +x[1].progress.toFixed(3)); await g.shot('B04_stroke' + (i + 1)); if (x[1].done) { both1 ??= x[0].stage; break; } }
  r.ok('B-04b every stroke counts, 3 to 5 of them, then soapy at once', steps.at(-1) === 'done' && steps.length >= 3 && both1 === 'soapy' && steps.slice(0, -1).every((v, i) => v > (steps[i - 1] ?? 0)), [steps, both1]);
  await g.start(1); await g.tool('scrubber'); m = await g.a(1); const dry = [];
  for (let i = 0; i < 5; i++) { const d = i % 2 ? -1 : 1; await g.drag(m.screen[0] - 0.15 * d, m.screen[1], m.screen[0] + 0.15 * d, m.screen[1], 300); const x = await both(); dry.push(x[1].done ? 'done' : +x[1].progress.toFixed(3)); if (x[1].done) break; }
  [a, m, c1] = await both(); await g.shot('B04_dry'); await g.sweep('sponge'); await sleep(60); const z = await both();
  r.ok('B-04c mud goes without soap, unpunished; full soap then goes straight to soapy', dry.at(-1) === 'done' && c1 > 0.6 && z[0].stage === 'soapy', [dry, c1, z[0].stage, z[2]]);
  r.ok('B-04 no errors', !g.errors.length, g.errors); await g.done();
}
if (want('B-05')) {
  const g = await c.page(U + '?mock=1&level=1'); await g.care();
  // (a)
  await g.tool('sponge'); await g.drag(0.3, 0.35, 0.7, 0.35, 500);
  let p0 = (await g.a(0)).progress, c0 = (await g.st()).comfort;
  await g.tool('shower'); await g.hold(...(await g.over(0.35, 0.62)), 1000); await sleep(100);
  let s = await g.st();
  r.ok('B-05a shower on dirty: -0.05, thought sponge', near(s.comfort, c0 - 0.05) && (await thought(g)) === 'sponge' && s.ailments[0].progress >= p0, { from: c0, to: s.comfort, thought: await thought(g), cover: [p0, s.ailments[0].progress] });
  await g.shot('B05_thought');
  // (b)
  await g.start(1); await g.sweep('sponge'); c0 = (await g.st()).comfort; const mud = await g.a(1);
  await g.tool('shower'); await g.hold(...(await g.over(...mud.screen)), 1000); await sleep(100); s = await g.st();
  r.ok('B-05b soap full, mud left, shower: -0.05, scrubber', near(s.comfort, c0 - 0.05) && (await thought(g)) === 'scrubber' && s.ailments[0].progress === 1, { from: c0, to: s.comfort, thought: await thought(g), cover: s.ailments[0].progress });
  // (c)
  await g.job(1); await sleep(200); s = await g.st(); c0 = s.comfort;
  r.note('stage before c', s.ailments[0].stage);
  await g.tool('dryer'); await g.hold(...(await g.over(0.5, 0.35)), 1000); await sleep(100); s = await g.st();
  r.ok('B-05c dryer on soapy: -0.05, shower', near(s.comfort, c0 - 0.05) && (await thought(g)) === 'shower', { from: c0, to: s.comfort, thought: await thought(g) });
  // (d)
  c0 = s.comfort; await g.tool('sponge'); await g.hold(0.5, 0.35, 1500); s = await g.st();
  r.ok('B-05d sponge on soapy: nothing', near(s.comfort, c0, 0.001), { from: c0, to: s.comfort });
  r.ok('B-05 no errors', !g.errors.length, g.errors); await g.done();
}
if (want('B-09')) {
  const g = await c.page(U + '?mock=1&level=4'); await g.care(); await g.tool('tweezers');
  const c0 = (await g.st()).comfort, t0 = Date.now();
  let a = await g.a(2); const res = {};
  await g.drag(a.screen[0], a.screen[1], a.screen[0] - 0.06, a.screen[1], 400); await sleep(400);
  res.leafShort = (await g.a(2)).stage; a = await g.a(2);
  await g.drag(a.screen[0], a.screen[1], a.screen[0] - 0.14, a.screen[1], 400); await sleep(200); res.leafLong = (await g.a(2)).stage;
  await sleep(700); a = await g.a(4);
  await g.drag(a.screen[0], a.screen[1], a.screen[0] + 0.1, a.screen[1], 400); await sleep(400); res.thornShort = (await g.a(4)).stage; a = await g.a(4);
  await g.drag(a.screen[0], a.screen[1], Math.min(0.99, a.screen[0] + 0.18), a.screen[1], 400); await sleep(200); res.thornLong = (await g.a(4)).stage;
  res.bath = (await g.a(0)).stage;
  const s = await g.st(), exp = c0 + (0.6 / 8) * 2 - (0.0029 * (Date.now() - t0)) / 1000;
  r.ok('B-09 short pulls spring back, long pulls free it', JSON.stringify(res) === '{"leafShort":"stuck","leafLong":"done","thornShort":"stuck","thornLong":"done","bath":"dirty"}', res);
  r.ok('B-09 comfort never punished', near(s.comfort, exp), { is: s.comfort, expected: exp });
  r.ok('B-09 no errors', !g.errors.length, g.errors); await g.done();
}
if (want('B-13')) {
  const g = await c.page(U + '?mock=1&level=11'); await g.care();
  let a = await g.a(1), s = await g.st(), c0 = s.comfort;
  await g.tool('tweezers'); await g.down(...a.screen); await sleep(1000); await g.go([[a.screen[0] + 0.3, a.screen[1]]], 500); await g.up(); await sleep(80);
  s = await g.st();
  r.ok('B-13 dry pull: sticky, -0.05, thought shower', s.ailments[1].stage === 'sticky' && near(s.comfort, c0 - 0.05, 0.012) && (await thought(g)) === 'shower', { stage: s.ailments[1].stage, from: c0, to: s.comfort, thought: await thought(g) });
  await sleep(600); a = await g.a(1); c0 = (await g.st()).comfort;
  await g.tool('shower'); await g.hold(...(await g.over(...a.screen)), 1500); s = await g.st();
  r.ok('B-13 rinse on dirty: soft, no punishment', s.ailments[1].stage === 'soft' && s.comfort > c0 + 0.03 && s.ailments[0].stage === 'dirty', { stage: s.ailments[1].stage, from: c0, to: s.comfort });
  await sleep(500); a = await g.a(1); await g.shot('B13_soft');
  await g.tool('tweezers'); await g.down(...a.screen); await g.go([[a.screen[0] + 0.15, a.screen[1]]], 500); await g.shot('B13_stretch'); await g.up(); await sleep(500);
  const mid = (await g.a(1)).stage; await g.shot('B13_back'); a = await g.a(1);
  await g.down(...a.screen); await g.go([[a.screen[0] + 0.24, a.screen[1]]], 500); await g.shot('B13_long'); await g.go([[a.screen[0] + 0.3, a.screen[1]]], 150); await g.up(); await sleep(150);
  r.ok('B-13 short pull goes back, long pull snaps', mid === 'soft' && (await g.a(1)).stage === 'done', [mid, (await g.a(1)).stage]);
  await g.shot('B13_done');
  r.ok('B-13 no errors', !g.errors.length, g.errors); await g.done();
}
if (want('B-14')) {
  const g = await c.page(U + '?mock=1&level=14'); await g.care();
  let a = await g.a(1), s = await g.st(); const c0 = s.comfort, t0 = Date.now(); let saw = null;
  const scrub = async () => { a = await g.a(1); for (let i = 0; i < 12; i++) { const d = i % 2 ? -1 : 1; await g.drag(a.screen[0] - 0.08 * d, a.screen[1], a.screen[0] + 0.08 * d, a.screen[1], 200); saw ??= await thought(g); } };
  await g.tool('scrubber'); await scrub(); s = await g.st();
  r.ok('B-14 dry scrub: caked, comfort unchanged but for time, thought sponge', s.ailments[1].stage === 'caked' && near(s.comfort, c0 - (0.0036 * (Date.now() - t0)) / 1000) && saw === 'sponge', { stage: s.ailments[1].stage, progress: s.ailments[1].progress, from: c0, to: s.comfort, saw });
  await g.tool('sponge'); await g.hold(...a.screen, 1500); await g.tool('scrubber'); await scrub(); await sleep(150);
  r.ok('B-14 with soap: done', (await g.a(1)).stage === 'done', { stage: (await g.a(1)).stage, progress: (await g.a(1)).progress });
  r.ok('B-14 no errors', !g.errors.length, g.errors); await g.done();
}
if (want('B-16')) {
  const g = await c.page(U + '?mock=1&level=14'); await g.care();
  let a = await g.a(5), s = await g.st(); const c0 = s.comfort;
  await g.tool('bandage'); await g.hold(...a.screen, 1000); await sleep(80); s = await g.st();
  r.ok('B-16 bandage on covered: -0.05, sponge', a.stage === 'covered' && near(s.comfort, c0 - 0.05, 0.012) && (await thought(g)) === 'sponge', { stage: a.stage, from: c0, to: s.comfort, thought: await thought(g) });
  await g.sweep('sponge'); await g.shot('B16_soaped'); await g.job(1); await g.job(2); await sleep(300); await g.sweep('shower'); await sleep(300); await g.sweep('dryer'); await sleep(700);
  a = await g.a(5); r.ok('B-16 after the bath: sore', a.stage === 'sore', a.stage);
  await g.shot('B16_sore');
  await g.tool('bandage'); await g.tap(...a.screen); await sleep(500);
  r.ok('B-16 bandage sticks', (await g.a(5)).stage === 'done'); await g.shot('B16_done');
  r.ok('B-16 no errors', !g.errors.length, g.errors); await g.done();
}
r.end(); srv.close(); c.close();
