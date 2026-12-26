// Odd ways to do the new jobs, on purpose: they must neither cost comfort nor lose what is done, nor get stuck. Cases J-02, J-05, J-07, J-10, J-18, K-07, K-11, K-16, L-03 of docs/M10_TESTS.md.
// Usage: odd9.mjs <w>x<h> [case ...]
import { connect, serve, sleep, Report, LEVELS, touchAt } from './lib.mjs';
import { known, toJob, asked, on, n3 } from './r9lib.mjs';
const [size = '390x844', ...only] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report(`odd9 ${size}`);
const run = async (name, n, f) => {
  if (only.length && !only.includes(name)) return;
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) }), drain = LEVELS[n - 1].drain;
  /** What it costs beyond the time it took. */
  const cost = async (fn) => { const c0 = (await g.st()).comfort, t0 = Date.now(); await fn(); const c1 = (await g.st()).comfort; return n3(c0 - c1 - (drain * (Date.now() - t0)) / 1000); };
  try { await g.care(15000); await f(g, cost, (d) => `${name} L${n} ${d}`); r.ok(`${name} L${n} no errors`, !g.errors.length, g.errors.slice(0, 2)); } catch (e) { r.ok(`${name} L${n} crashed`, false, String(e.stack ?? e).slice(0, 300)); }
  await g.done();
};
const free = (v) => v < 0.006;
await run('J-02', 14, async (g, cost, say) => {
  const a = await toJob(g, 'stuck'), P = () => g.a(a.id), k = g.k; await g.tool('glove');
  const mid = async () => { const { path } = (await P()).job; return [(path[0][0] + path.at(-1)[0]) / 2, path[0][1]]; };
  const v = await cost(async () => { for (let i = 0; i < 3; i++) { const p = await mid(); await g.drag(p[0], p[1], p[0], p[1] - (150 * k) / h, 400); await sleep(700); } }); let b = await P();
  r.ok(say('(a) pulled straight up three times while it is jammed'), b.stage === 'jammed' && free(v), { stage: b.stage, progress: b.progress, cost: v });
  { const { path } = b.job; await g.down(...(await mid())); for (let i = 0; i < 3; i++) await g.go([i % 2 ? path[0] : path.at(-1)], 230); await g.up(); } const p1 = (await P()).progress; await sleep(3000); const p2 = (await P()).progress;
  r.ok(say('(b) three wiggles, let go, 3 s later still there'), p1 > 0.3 && p2 === p1, { p1, p2 });
  for (let i = 0; i < 3 && (await P()).stage === 'jammed'; i++) { const { path } = (await P()).job; await g.down(...(await mid())); for (let j = 0; j < 8; j++) { await g.go([j % 2 ? path[0] : path.at(-1)], 230); if ((await P()).stage !== 'jammed') break; } await g.up(); await sleep(300); }
  b = await P(); const st = b.stage; { const q = b.job.path[0]; await g.drag(q[0], q[1], q[0], q[1] - (60 * k) / h, 350); await sleep(1200); } b = await P();
  r.ok(say('(c) loose, lifted 60 px and dropped: still loose'), st !== 'jammed' && b.stage === st, { was: st, is: b.stage }); await g.job(a.id); b = await P(); r.ok(say('and off it comes'), !b || b.done, b?.stage);
});
await run('J-05', 13, async (g, cost, say) => {
  const a = await toJob(g, 'sand_ear'); await g.tool('glove'); const { path } = (await g.a(a.id)).job, [p, q] = [path[0], path.at(-1)], part = (f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  const v = await cost(async () => { await g.down(...p); await g.go([part(0.3)], 300); await sleep(5000); await g.up(); await sleep(500); }), few = (await g.a(a.id)).progress; r.ok(say('tilted only a little for 5 s'), free(v) && few < 0.7, { progress: few, cost: v });
  const v2 = await cost(async () => { const now = (await g.a(a.id)).job.path[0]; await g.down(...now); await g.go([[now[0] - (q[0] - p[0]) * 0.6, now[1] - (q[1] - p[1]) * 0.6]], 400); await sleep(1500); await g.up(); await sleep(500); }); r.ok(say('pulled the other way'), free(v2), { progress: (await g.a(a.id)).progress, cost: v2 });
  { const w2 = (await g.a(a.id)).job.path; await g.down(...w2[0]); await g.go(w2.slice(1), 450); for (let i = 0; i < 20 && (await g.a(a.id)).progress < 0.5; i++) await sleep(60); await g.up(); } const p1 = (await g.a(a.id)).progress; await sleep(3000); const p2 = (await g.a(a.id)).progress; r.ok(say('let go half way: what ran out stays out'), p2 >= p1 - 0.001, { p1, p2 });
});
await run('J-07', 20, async (g, cost, say) => {
  const a = await toJob(g, 'quill'); await g.tool('tweezers'); const { path } = (await g.a(a.id)).job, [p, q] = [path[0], path.at(-1)], X = (q[0] - p[0]) * w, Y = (q[1] - p[1]) * h, L = Math.hypot(X, Y), d = 66 * g.k;
  const turn = (deg) => { const t = (deg * Math.PI) / 180, x = (X * Math.cos(t) - Y * Math.sin(t)) / L, y = (X * Math.sin(t) + Y * Math.cos(t)) / L; return [on(p[0] + (x * d) / w), on(p[1] + (y * d) / h)]; };
  for (const deg of [90, -90]) { const v = await cost(async () => { await g.down(...p); await sleep(90); await g.go([turn(deg)], 420); await sleep(60); await g.up(); await sleep(700); }), s = await g.a(a.id); r.ok(say(`pulled ${deg} degrees off: stays, costs nothing`), s && !s.done && free(v), { stage: s?.stage, cost: v }); }
  await g.down(...p); await sleep(90); await g.go([turn(20)], 420); await sleep(60); await g.up(); await sleep(700); const s = await g.a(a.id); r.ok(say('20 degrees off: out it comes'), !s || s.done, s?.stage);
});
await run('J-10', 17, async (g, cost, say) => {
  const a = await toJob(g, 'shed'); await g.tool('brush'); const { path } = (await g.a(a.id)).job, [p, q] = [path[0], path.at(-1)], part = (f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  const v = await cost(async () => { await g.drag(...q, ...p, 450); await sleep(500); }); r.ok(say('(c) brushed from below to the top'), free(v), { progress: (await g.a(a.id)).progress, cost: v });
  for (let i = 0; i < 3; i++) { await g.drag(...part(i / 3), ...part((i + 1) / 3 + 0.04), 260); await sleep(500); } r.ok(say('(a) three short strokes make one'), (await g.a(a.id)).progress >= 0.19, { progress: (await g.a(a.id)).progress });
});
await run('J-18', 29, async (g, cost, say) => {
  const a = await toJob(g, 'cough'); await g.tool('mist'); const at = (await g.a(a.id)).job.path[0];
  const v2 = await cost(async () => { for (let i = 0; i < 6; i++) { await g.hold(...at, 400); await sleep(500); } }); const few = (await g.a(a.id)).progress; r.ok(say('(b) six short presses'), few === 0 && free(v2), { progress: few, cost: v2 });
  const v = await cost(async () => { await g.hold(...at, 10000); await sleep(300); }); const s = await g.a(a.id); r.ok(say('(a) held for 10 s: one breath at most'), s && s.progress <= 0.34 && free(v), { progress: s?.progress, cost: v });
  await g.job(a.id); const e = await g.a(a.id); r.ok(say('and then done right'), !e || e.done, e?.stage);
});
await run('J-18c', 29, async (g, cost, say) => {
  const a = await toJob(g, 'cough'); await g.tool('mist'); const beat = async () => { const at = (await g.a(a.id)).job.path[0]; await g.down(...at); for (let i = 0; i < 8; i++) { await sleep(215); const n = await g.a(a.id); if (!n || n.done || n.job.missing.length < miss) break; } await g.up(); await sleep(450); }; let miss = (await g.a(a.id)).job.missing.length; const all = miss;
  const v = await cost(async () => { for (let i = 0; i < 4 && miss === all; i++) { await beat(); miss = (await g.a(a.id)).job.missing.length; } }); const one = (await g.a(a.id)).progress; await g.hold(...(await g.a(a.id)).job.path[0], 400); await sleep(700); const still = (await g.a(a.id)).progress;
  r.ok(say('(c) a good breath, then a spoilt one: the good one stays'), one > 0.3 && still >= one - 0.001 && free(v), { one, still, cost: v }); await g.job(a.id); const e = await g.a(a.id); r.ok(say('(c) two more and it is done'), !e || e.done, e?.stage);
});
await run('K-07b', 24, async (g, cost, say) => {
  const s0 = await g.st(), bump = s0.ailments.find((x) => x.type === 'bump'), st = s0.ailments.filter((x) => x.type === 'sting'), n0 = s0.puzzle?.options.length; await g.tool('tweezers'); const v = await cost(async () => { for (const a of st) { const q = await g.a(a.id); if (q?.screen) { await g.drag(q.screen[0], q.screen[1], on(q.screen[0] + 0.14), q.screen[1], 380); await sleep(400); } } }), after = await g.st(); r.ok(say('tweezers on the bee stings while the vines are there'), free(v), { cost: v, stings: after.ailments.filter((x) => x.type === 'sting').map((x) => x.stage), vines: [n0, after.puzzle?.options.length] });
  await g.job(bump.id); const e = await g.a(bump.id); r.ok(say('the ice pack works while the vines are there'), !e || e.done, { stage: e?.stage, vines: (await g.st()).puzzle?.options.length });
});
await run('K-07c', 18, async (g, cost, say) => {
  const s0 = await g.st(), burr = s0.ailments.find((x) => x.type === 'burr'), tan = s0.ailments.filter((x) => x.type === 'tangle').at(-1), n0 = s0.puzzle?.options.length; await g.tool('tweezers'); const v = await cost(async () => { const q = await g.a(burr.id); if (q?.screen) { await g.drag(q.screen[0], q.screen[1], on(q.screen[0] + (q.screen[0] < 0.5 ? -0.2 : 0.2)), q.screen[1], 380); await sleep(400); } }); r.ok(say('tweezers on a burr while the vines are there'), free(v), { cost: v, burr: (await g.a(burr.id))?.stage, vines: [n0, (await g.st()).puzzle?.options.length] });
  await g.job(tan.id); const e = await g.a(tan.id); r.ok(say('the brush works while the vines are there'), !e || e.done, { stage: e?.stage, vines: (await g.st()).puzzle?.options.length });
});
await run('K-07', 9, async (g, cost, say) => {
  const s0 = await g.st(), sc = s0.ailments.find((x) => x.type === 'scratch'), fl = s0.ailments.find((x) => x.type === 'flea');
  await g.tool('tweezers'); const vine = async () => (await g.st()).puzzle?.options.length; const n0 = await vine(), v = await cost(async () => { for (let i = 0; i < 3; i++) { const f = await g.a(fl.id); if (f?.screen) await g.tap(...f.screen); await sleep(300); } }); r.ok(say('tweezers on a flea while the vines are there'), free(v), { cost: v, flea: (await g.a(fl.id))?.stage, vines: [n0, await vine()] });
  await g.job(sc.id); const e = await g.a(sc.id); r.ok(say('the bandage works while the vines are there'), !e || e.done, { stage: e?.stage, vines: await vine() });
});
await run('K-11', 12, async (g, cost, say) => {
  const a = await toJob(g, 'tummy', 'germy'); await g.tool('syrup'); const v = await cost(async () => { await g.hold(...(await g.mouth()), 1500); await sleep(300); }); let s = await g.a(a.id); r.ok(say('(a) spoon before the glass'), s.stage === 'germy' && free(v), { stage: s.stage, cost: v, thinks: await g.ev('document.querySelector("[data-ui=thought]")?.dataset.tool ?? ""') });
  await asked(g, a); await g.tool('syrup'); const v2 = await cost(async () => { await g.hold(...(await g.mouth()), 1500); await sleep(300); }); s = await g.a(a.id); r.ok(say('(b) spoon before a bottle was chosen'), s.stage === 'germy' && free(v2), { stage: s.stage, cost: v2, bottles: (await g.st()).puzzle?.options.length });
});
await run('K-16', 24, async (g, cost, say) => {
  const s0 = await g.st(), cut = s0.ailments.find((x) => x.type === 'sting'); await g.tool('icepack'); for (let i = 0; i < 14 && (await g.st()).comfort > 0.112; i++) { const q = await g.a(cut.id); await g.hold(...(await g.over(...(q.screen ?? touchAt(await g.seen(cut.id))))), 1150); await sleep(200); }
  for (let i = 0; i < 40 && (await g.st()).comfort > 0.05; i++) { if (i % 6 === 0) await g.tap(...(w > h ? [0.3, 0.3] : [0.5, 0.2]), 60); await sleep(250); }
  const low = (await g.st()).comfort; await g.untangle(s0.ailments.find((x) => x.type === 'vines').id, { wrong: 3 }); const s = await g.st(); r.ok(say('three wrong pulls at almost no comfort: not lost'), low < 0.07 && s.phase === 'care' && s.comfort > 0, { low: n3(low), after: n3(s.comfort), phase: s.phase, ev: await g.events() });
});
await run('L-03', 10, async (g, cost, say) => {
  const s = await g.st(), a = s.ailments.find((x) => x.type === 'fleece'); await g.tool('clipper'); const m = await g.over(...s.petMouth), v = await cost(async () => { await g.down(...m); for (let i = 0; i < 6; i++) await g.go([[m[0] + (i % 2 ? -0.03 : 0.03), m[1]]], 500); await g.up(); }); r.ok(say('(a) clippers on the face for 3 s'), free(v), { cost: v, progress: (await g.a(a.id)).progress });
  { const w2 = (await g.a(a.id)), way = w2.finger ?? w2.limb; await g.down(...way.at(-1)); await sleep(60); await g.go([...way].reverse().slice(1), 700); await g.up(); await sleep(600); } r.ok(say('(b) a lane from its end to its tuft'), (await g.a(a.id)).progress > 0.1, { progress: (await g.a(a.id)).progress });
  for (let i = 0; i < 5; i++) { await g.drag(0.15, 0.5 + i * 0.03, 0.85, 0.5 + i * 0.03, 700); await sleep(200); } r.ok(say('(d) across many lanes: not stuck'), (await g.a(a.id)) === undefined || (await g.a(a.id)).progress > 0.1, { progress: (await g.a(a.id))?.progress }); await g.job(a.id); const e = await g.a(a.id); r.ok(say('and then done right'), !e || e.done, e?.stage);
});
r.end(); srv.close(); c.close();
