// A player who changes tools all the time: half a step, another tool, back again. Progress must never fall, no foul for a short try, the level must still end. Usage: switch.mjs [level ...]
import { connect, serve, sleep, Report } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('switch');
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
for (const L of (process.argv.slice(2).length ? process.argv.slice(2) : [1, 14, 23]).map(Number)) for (const [w, h] of [[390, 844], [844, 390]]) {
  const g = await c.page(`${srv.url}?mock=1&level=${L}`, w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care(); const tag = `L${L} ${w}x${h}`;
  const X = (n) => (n * g.k) / w, Y = (n) => (n * g.k) / h, rows = [], fell = [];
  const bath = (s) => s.ailments.find((a) => a.type === 'bath'), step = (b) => ['dirty', 'soapy', 'wet', 'done'].indexOf(b.done ? 'done' : b.stage) + Math.min(0.999, b.progress ?? 0);
  let best = 0, last = null; const note = async (what) => { const s = await g.st(), b = bath(s); if (!b) return s; const v = step(b); if (v < best - 0.02 && !b.done) fell.push([what, best, v]); best = Math.max(best, v); if (!last || Math.abs(v - last) > 0.12 || /wrong/.test(what)) rows.push(`${what}:${v.toFixed(2)}/${s.comfort.toFixed(2)}`); last = v; return s; };
  const wipe = async (tool, n) => { await g.tool(tool); for (let i = 0; i < n; i++) { const s = await g.st(), b = bath(s); if (!b || b.done || s.phase !== 'care') return; const p = b.todo?.[0] ?? b.screen ?? [0.5, 0.5], d = i % 2 ? -1 : 1; await g.wipe([[p[0] - X(40) * d, p[1]], [p[0] + X(40) * d, p[1] + Y(8)]], 260); await note(tool); } };
  const NEXT = { dirty: 'sponge', soapy: 'shower', wet: 'dryer' }, OTHER = { dirty: ['scrubber', 'dryer', 'shower'], soapy: ['sponge', 'dryer', 'scrubber'], wet: ['shower', 'sponge', 'scrubber'] }; let turn = 0; const t0 = Date.now();
  while (Date.now() - t0 < 80000) { const s = await g.st(), b = bath(s); if (!b || b.done || s.phase !== 'care' || s.visit !== b.visit) break; const st = b.stage;
    await wipe(NEXT[st], 4); const now = bath(await g.st()); if (!now || now.done) break;
    const o = OTHER[now.stage][turn++ % 3], c0 = (await g.st()).comfort; if (!(await g.st()).tools.some((t) => t.id === o)) continue; await g.tool(o); const p = now.todo?.[0] ?? [0.5, 0.45]; await g.wipe([[p[0] - X(30), p[1]], [p[0] + X(30), p[1]]], 220); const s1 = await note(`wrong ${o}`); if (s1.comfort < c0 - 0.04) rows.push(`FOUL ${o} on ${now.stage}`); await g.shot(`switch_${L}_${w}_${turn}`);
    const heavy = s1.ailments.find((a) => ['mud', 'grime'].includes(a.type) && !a.done && a.visit === s1.visit); if (heavy && turn > 2) await g.job(heavy.id); }
  const s = await g.st(), b = bath(s); r.ok(`${tag} the bath ends although the tool changes every 4 strokes`, !b || b.done, { sec: (Date.now() - t0) / 1000, comfort: s.comfort, rows: rows.join(' ') }); r.ok(`${tag} progress never falls`, !fell.length, fell);
  const res = await g.play({ limit: 60 }).catch((e) => ({ phase: String(e).slice(0, 80) })); r.ok(`${tag} won`, res.phase === 'won', res); r.ok(`${tag} no errors`, !g.errors.length, g.errors); await g.done();
}
r.end(); srv.close(); c.close();
