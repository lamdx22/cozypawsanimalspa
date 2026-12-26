// Broken off half way: the finger is in the middle of the gesture of a job (a piece in the hand, wool half cut, a bottle on its way, a film half peeled ...) when something else happens. Nothing may be lost, cost comfort, hang or stay behind.
// Then Restart with the finger still down, and `startLevel` of another level and back. Usage: stops.mjs <w>x<h> <level> ...     Pictures: stops/<size>_<level>_{half,<what>,again}
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, LEVELS, SHOTS, touchAt, wayOf } from './lib.mjs';
import { known, n3, toJob, asked, gapFor } from './r9lib.mjs';
const [size, ...levels] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('stops ' + size); fs.mkdirSync(path.join(SHOTS, 'stops'), { recursive: true });
const JOB = { 9: ['vines'], 10: ['fleece'], 12: ['tummy', 'germy'], 13: ['sand_ear'], 14: ['stuck'], 15: ['shell'], 16: ['bath'], 17: ['shed'], 18: ['vines'], 19: ['film'], 20: ['quill'], 21: ['fracture', 'broken'], 22: ['rash', 'unmixed'], 24: ['vines'], 25: ['gash'], 26: ['dull_shell'], 27: ['ice'], 28: ['rinse'], 29: ['cough'], 30: ['locket'] };
const TOOLS = { vines: 'tweezers', fleece: 'clipper', stuck: 'glove', sand_ear: 'glove', quill: 'tweezers', shed: 'brush', ice: 'dryer', cough: 'mist', dull_shell: 'polish', film: 'tweezers', gash: 'ribbon', rinse: 'shower', bath: 'sponge' };
const LOOPS = `(() => { const S = AudioParam.prototype.setTargetAtTime, all = window.__loops = []; AudioParam.prototype.setTargetAtTime = function (v, t, k) { if (k === 0.03) { if (!this.__id) { this.__id = all.length + 1; all.push(0); } all[this.__id - 1] = +v; } return S.call(this, v, t, k); }; window.__hide = (on) => { for (const [k, v] of [['hidden', on], ['visibilityState', on ? 'hidden' : 'visible']]) Object.defineProperty(document, k, { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }; })();`;
/** The finger goes down and does the first half of what the job asks for, and stays down. */
async function half(g, id) {
  let s = await g.st(), a = s.ailments.find((x) => x.id === id); if (!a || a.done) return false;
  const q = s.puzzle;
  if (q && !q.solved && (a.stage === 'broken' || a.type === 'shell' || a.type === 'locket')) {
    for (let i = 0; i < 6; i++) { const o = (await g.st()).puzzle?.options.find((x) => x.to); if (o) { const [x, y] = gapFor(g, o.to); await g.down(...o.screen); await sleep(80); await g.go([[(o.screen[0] + x) / 2, (o.screen[1] + y) / 2]], 260); return true; } const t = (await g.st()).puzzle?.options.find((x) => !x.to && x.ok); if (t) await g.tap(...t.screen); else if (a.type === 'locket') await g.tool('glove'); await sleep(500); }
    return false;
  }
  if (['shell', 'locket'].includes(a.type) || a.stage === 'broken') return false; // all pieces are in, it only mends
  if (a.stage === 'unmixed') { const o = (await g.st()).puzzle?.options.find((x) => x.ok) ?? (await g.st()).puzzle?.options[0]; if (!o) return false; await g.down(...o.screen); await sleep(220); return true; }
  if (a.stage === 'germy') { const o = (await g.st()).puzzle?.options.find((x) => !x.ok); if (o) { await g.down(...o.screen); await sleep(150); return true; } await g.tool('magnifier'); await g.down(...touchAt(await g.seen(id))); await sleep(350); return true; }
  await g.tool(a.type === 'rinse' && a.stage === 'wet' ? 'dryer' : a.type === 'bath' ? { dirty: 'sponge', soapy: 'shower', wet: 'dryer' }[a.stage] : TOOLS[a.type]); await sleep(120); s = await g.st(); a = s.ailments.find((x) => x.id === id);
  if (a.type === 'vines') { const o = s.puzzle.options.find((x) => x.ok), [x, y] = o.screen; await g.down(x, y); await sleep(70); await g.go([[x + ((x < 0.5 ? -1 : 1) * 20 * g.k) / w, y + (28 * g.k) / h]], 200); return true; }
  if (a.type === 'fleece' || a.type === 'bath') { const p = wayOf(a); if (p.length < 2) return false; await g.down(...p[0]); await sleep(60); await g.go(p.slice(1, Math.max(2, Math.ceil(p.length / 2))), 380); return true; }
  const { do: how, path: p } = a.job, e = p.at(-1), mid = [(p[0][0] + e[0]) / 2, (p[0][1] + e[1]) / 2];
  await g.down(...(how === 'wiggle' ? [mid[0], p[0][1]] : p[0])); await sleep(90);
  if (how === 'hold' || how === 'breathe') await sleep(420); else if (how === 'circle') { for (let i = 0; i < 7; i++) await g.go([[p[0][0] + (Math.cos(i * 0.7) * 22 * g.k) / w, p[0][1] + (Math.sin(i * 0.7) * 22 * g.k) / h]], 50); } else if (how === 'wiggle') await g.go([e, p[0]], 300); else await g.go(how === 'sweep' ? p.slice(1, Math.max(2, Math.ceil(p.length / 2))) : [mid], 260);
  return true;
}
const WAYS = { // each ends with no finger on the screen
  'finger taken away by the phone': async (g) => { await g.cancel(); },
  'second finger takes another tool': async (g) => { const s = await g.st(), t = s.tools.find((x) => x.id !== s.tool); if (t) { await g.down(...t.screen, 1); await sleep(60); await g.up(1); await sleep(250); } await g.up(0); await sleep(150); const t2 = (await g.st()).tools.find((x) => x.id !== s.tool); if (t2) await g.tap(...t2.screen); },
  'paused by the app, finger moves on': async (g) => { await g.ev('__FALCON_GAME__.pause()'); await sleep(400); const [x, y] = g.touches.get(0); await g.go([[x < 0.5 ? x + 0.2 : x - 0.2, y]], 200); await sleep(300); await g.up(); await sleep(300); await g.ev('__FALCON_GAME__.resume()'); },
  'pause button with a second finger': async (g) => { const p = await g.center('[data-ui=pause]'); await g.down(p[0], p[1], 1); await sleep(60); await g.up(1); await sleep(600); await g.up(0); await sleep(300); if (await g.center('[data-ui=resume]')) { await g.press('resume'); } else { await g.press('pause'); await sleep(400); await g.press('resume'); } },
  'phone turned': async (g) => { await g.size(h, w); await sleep(500); await g.up(); await sleep(700); await g.size(w, h); await sleep(400); },
  'tab hidden': async (g) => { await g.ev('__hide(true), 1'); await sleep(1500); await g.ev('__hide(false), 1'); await sleep(200); await g.up(); },
};
for (const n of levels.map(Number)) {
  const [type, stage] = JOB[n], g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) + LOOPS }), pic = (s) => g.shot(`stops/${size}_${String(n).padStart(2, '0')}_${s}`), tag = `L${n} ${type}`;
  try {
    await g.care(); let id = (await toJob(g, type, stage)).id; if (type === 'locket' || LEVELS[n - 1].visits.some((v) => v.ailments[0]?.puzzle && type === v.ailments[0].type)) await asked(g, await g.a(id)).catch(() => {}); await sleep(900);
    let first = true, kinds = 0;
    for (const [what, act] of Object.entries(WAYS)) {
      let a = await g.a(id); if (!a || a.done || (stage && a.stage !== stage)) { const o = (await g.st()).ailments.find((x) => x.type === type && !x.done && x.stage !== 'covered' && (!stage || x.stage === stage)); if (!o) break; id = o.id; a = o; }
      const s0 = await g.st(); if (!(await half(g, id))) { r.note(`${tag}: ${what}: could not begin`); if (g.touches.size) await g.up(); continue; } if (first) await pic('half'); first = false; kinds++;
      await act(g); await sleep(700); if (g.touches.size) await g.cancel(); const s1 = await g.st(), b = s1.ailments.find((x) => x.id === id); await pic(what.split(' ').slice(0, 3).join('-'));
      await sleep(600); const loops = await g.ev('__loops.filter((v) => v > 0).length'), n0 = s0.puzzle?.options.length ?? 0, n1 = (await g.st()).puzzle?.options.length ?? 0;
      r.ok(`${tag}: ${what}`, s1.phase !== 'lost' && s0.comfort - s1.comfort < 0.05 && (b.done || b.stage !== a.stage || b.progress >= a.progress - 0.01) && !loops && (n0 === 0 || b.done || n1 >= n0 - 1 || s1.puzzle?.solved) && !g.errors.length, { comfort: [n3(s0.comfort), n3(s1.comfort)], was: `${a.stage} ${n3(a.progress ?? 0)}`, is: `${b.stage} ${n3(b.progress ?? 0)}`, options: n0 || n1 ? [n0, n1] : undefined, wrongs: s1.puzzle?.wrongs, loops, tool: s1.tool, errors: g.errors.slice(0, 1) });
    }
    const e = await g.play({ limit: 170 }); r.ok(`${tag}: then it is won`, e.phase === 'won' && e.stars >= 2, { stars: e.stars, comfort: n3(e.comfort ?? 0), at: e.at, log: e.log, broken: kinds }); await sleep(500); const ev = await g.events(); r.ok(`${tag}: one start, one win`, ev.join() === `levelStart:${n - 1},win`, ev);
    // Restart while the finger holds on.
    await g.start(n); const fresh = (await g.st()).ailments.map((a) => a.type + a.stage + n3(a.progress ?? 0)).join(); id = (await toJob(g, type, stage)).id; await sleep(1200); await asked(g, await g.a(id), 2500).catch(() => {}); const held = await half(g, id); await sleep(60); const k0 = (await g.events()).length; await g.ev(`__FALCON_GAME__.startLevel(${n - 1}), 1`); await sleep(500); if (g.touches.size) { await g.go([[0.5, 0.45]], 200); await g.up(); } await g.care(); await sleep(900); const s2 = await g.st(); await pic('again');
    r.ok(`${tag}: started anew with the finger down`, s2.ailments.map((a) => a.type + a.stage + n3(a.progress ?? 0)).join() === fresh && s2.comfort > 0.46 && !s2.tool && (await g.events()).slice(k0).join() === `levelStart:${n - 1}` && !g.errors.length, { held, comfort: n3(s2.comfort), tool: s2.tool, ev: (await g.events()).slice(k0), errors: g.errors.slice(0, 2) });
    const m = n === 30 ? 9 : n + 1; await g.ev(`__FALCON_GAME__.startLevel(${m - 1}), __FALCON_GAME__.startLevel(${n - 1}), 1`); await sleep(1500); await g.care(); const s3 = await g.st(), tail = (await g.events()).slice(k0 + 1); r.ok(`${tag}: another level and back at once`, s3.level === n && tail.at(-1) === `levelStart:${n - 1}` && !g.errors.length, { level: s3.level, tail });
    const e2 = await g.play({ limit: 170 }); r.ok(`${tag}: and won again`, e2.phase === 'won' && !g.errors.length, { stars: e2.stars, comfort: n3(e2.comfort ?? 0), at: e2.at, log: e2.log, errors: g.errors.slice(0, 2), sent: await g.logLevel() });
  } catch (e) { r.ok(tag, false, String(e.stack ?? e).slice(0, 400)); await pic('broke').catch(() => {}); }
  await g.done();
}
r.end(); srv.close(); c.close();
