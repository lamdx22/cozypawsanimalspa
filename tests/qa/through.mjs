// Plays the game from the first level to the last the way a person does, in one go and with one save, and times it:
// it looks for the next spot (1.5 s), changes tools (2.75 s, and 3 s more for a tool it never saw), washes in rows and not along `todo`.
// These pauses are the ones of the formula behind `drain` (tests/m10/rules.mjs), so its seconds can be set against the measured ones.
// Usage: through.mjs [<w>x<h>] [first level] [last level]   Results: <shots>/through_<w>.json, pictures of every step.
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, LEVELS, SHOTS, WATCH_FINGERS } from './lib.mjs';
import { times } from '../m10/rules.mjs';
const [size = '540x960', from = '1', to = '30'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), first = Number(from), last = Number(to);
const LOOK = 1500, SWAP = 2750, NEW = 3000, plan = times(LEVELS);
/** What the next step of a wound asks for. */
const NEED = {
  'mud:mud': 'scrubber', 'grime:caked': 'scrubber', 'goo:sticky': 'shower', 'goo:soft': 'tweezers', 'leaf:stuck': 'tweezers', 'thorn:stuck': 'tweezers', 'burr:stuck': 'tweezers', 'sting:stinger': 'tweezers', 'splinter:found': 'tweezers', 'flea:loose': 'tweezers',
  'scratch:sore': 'bandage', 'cut:creamed': 'bandage', 'tangle:tangled': 'brush', 'cut:grimy': 'cotton', 'cut:clean': 'ointment', 'sting:swollen': 'icepack', 'bump:swollen': 'icepack', 'rash:itchy': 'ointment', 'fracture:hurt': 'xray', 'fracture:cracked': 'wrap',
  'fever:hot': 'thermometer', 'fever:checked': 'syrup', 'tummy:heard': 'syrup', 'tummy:achy': 'stethoscope', 'red_eye:teary': 'eyedrops', 'splinter:hidden': 'magnifier',
  'rinse:stained': 'shower', 'rinse:wet': 'dryer', 'stuck:jammed': 'glove', 'stuck:wobbly': 'glove', 'sand_ear:sandy': 'glove', 'quill:stuck': 'tweezers', 'shed:shedding': 'brush', 'ice:frozen': 'dryer', 'cough:wheezy': 'mist', 'dull_shell:dull': 'polish',
  'film:dried': 'tweezers', 'gash:gaping': 'ribbon', 'gash:laced': 'ribbon', 'vines:tied': 'tweezers', 'fleece:shaggy': 'clipper', 'shell:broken': 'glove', 'locket:broken': 'glove', 'fracture:broken': 'glove', 'rash:unmixed': 'ointment', 'fever:germy': 'magnifier', 'tummy:germy': 'magnifier',
};
/** Seconds one looks at a puzzle before the first try. */
const THINK = { 'vines:tied': 4, 'shell:broken': 4, 'locket:broken': 4, 'fracture:broken': 4, 'rash:unmixed': 4, 'fever:germy': 3, 'tummy:germy': 3 };
/** Off before the soap: whatever sticks out, then the mud. */
const EARLY = ['leaf', 'thorn', 'burr', 'mud'];
const CLOCK = `window.__clock = { care: 0, last: performance.now() }; setInterval(() => { const n = performance.now(), g = window.__COZY__?.state(), c = window.__clock; if (g && g.phase === 'care' && !g.paused) c.care += n - c.last; c.last = n; }, 50);`;

const c = await connect(), srv = await serve(), r = new Report(`through ${size}`), rows = [], known = new Set(LEVELS.slice(0, first - 1).flatMap((L) => L.visits.flatMap((v) => v.tray))); // a player who comes to a later level has seen the tools of the others
const g = await c.page(srv.url + '?mock=1&level=' + first, w, h, { init: CLOCK + WATCH_FINGERS });
const pick = async (tool) => { if ((await g.st()).tool === tool) return; await sleep(SWAP + (known.has(tool) ? 0 : NEW)); known.add(tool); await g.tool(tool); };
/** The pet on the screen from the top of the head to the feet. Ears come after, one by one. */
const box = (s) => (w > h ? { x0: 0.36, x1: 0.655, y0: s.petMouth[1] - 0.25, y1: 0.92 } : { x0: 0.2, x1: 0.8, y0: s.petMouth[1] - 0.15, y1: 0.69 });
/** Washes in rows across the whole pet, lifting the finger every third; then one goes and looks for what is left. */
async function wash(tool, stage, reach) {
  await pick(tool);
  const P = box(await g.st()), rows = Math.ceil((P.y1 - P.y0) / reach), left = async () => { const a = (await g.st()).ailments.find((x) => x.type === 'bath' && !x.done); return a && a.stage === stage && a.progress < 1; };
  for (let i = 0; i < rows && (await left()); i++) {
    const y = P.y0 + ((P.y1 - P.y0) * (i + 0.5)) / rows, line = [[P.x0, y], [P.x1, y]]; if (i % 2) line.reverse();
    const [a, b] = await g.overAll(line);
    if (g.touches.size) await g.go([a], 90); else await g.down(...a);
    await g.go([b], ((P.x1 - P.x0) * w * 1000) / (400 * g.k));
    if (i % 3 === 2) { await g.up(); await sleep(160); }
  }
  if (g.touches.size) await g.up();
  if (await left()) await g.sweep(tool);
}
for (let n = first; n <= last; n++) {
  const L = LEVELS[n - 1], tag = `th${w}_${String(n).padStart(2, '0')}`, t0 = Date.now(), steps = []; let i = 0, stuck = 0;
  try {
    await g.until(`__COZY__.state().level === ${n} && __COZY__.state().phase === "care"`, 15000); await g.ev('__clock.care = 0'); await sleep(900); await g.shot(`${tag}_00`);
    for (;;) {
      const s = await g.st(); if (s.phase === 'won' || s.phase === 'lost') break; if (Date.now() - t0 > 240e3) throw new Error('out of time');
      if (s.phase === 'treat') { await sleep(LOOK); await g.feed(); await g.until('["won","lost"].includes(__COZY__.state().phase)', 6000).catch(() => {}); continue; }
      if (s.phase !== 'care') { await sleep(60); continue; }
      const open = s.ailments.filter((a) => !a.done && a.visit === s.visit && a.stage !== 'covered'), bath = open.find((a) => a.type === 'bath'), c0 = await g.ev('__clock.care');
      const dirty = bath && bath.stage === 'dirty' && bath.progress < 1, jobs = open.filter((a) => a.type !== 'bath' && (!dirty || EARLY.includes(a.type)));
      // The tool in hand is used up first, then the tray goes from left to right.
      const tray = s.tools.map((t) => t.id), rank = (a) => { const t = NEED[`${a.type}:${a.stage}`]; return t === s.tool ? -1 : tray.indexOf(t); };
      const next = jobs.sort((a, b) => rank(a) - rank(b) || a.id - b.id)[0]; let what;
      if (next) { what = `${next.type}:${next.stage}`; await sleep(LOOK + (THINK[what] ?? 0) * 1000); await pick(NEED[what]); let half = 0; const onBit = async (x) => { if (!half++) await sleep(300); if (half === 2) await g.shot(`${tag}_${String(i + 1).padStart(2, '0')}_${what.replace(/\W+/g, '-')}_half`); }; if (next.stage === 'hidden') await g.wipe([[0.3, 0.45], [0.7, 0.5], [0.35, 0.58]], 1800); if (!(await g.job(next.id, { onBit })) && ++stuck > 2) throw new Error('stuck at ' + what); }
      else if (bath) { what = `bath:${bath.stage}`; await sleep(LOOK); await wash({ dirty: 'sponge', soapy: 'shower', wet: 'dryer' }[bath.stage], bath.stage, bath.stage === 'dirty' ? 0.05 : 0.07); await sleep(120); }
      else { await sleep(60); continue; }
      steps.push([what, +(((await g.ev('__clock.care')) - c0) / 1000).toFixed(1)]); await g.shot(`${tag}_${String(++i).padStart(2, '0')}_${what.replace(/\W+/g, '-')}`);
    }
    const end = await g.st(), care = (await g.ev('__clock.care')) / 1000, blocked = Object.entries(await g.ev('(() => { const f = __fingers; __fingers = {}; return f; })()'));
    rows.push({ level: n, pet: L.pet, name: L.name, phase: end.phase, stars: end.stars, comfort: +end.comfort.toFixed(3), care: +care.toFixed(1), plan: +plan[n - 1].care.toFixed(1), whole: +((Date.now() - t0) / 1000).toFixed(1), drain: L.drain, steps, slips: g.log.splice(0).filter((x) => !x.endsWith('x1')) });
    fs.writeFileSync(path.join(SHOTS, `through_${w}.json`), JSON.stringify(rows));
    r.ok(`L${n} ${L.pet} ${L.name}`, end.phase === 'won' && end.stars === 3, { stars: end.stars, comfort: end.comfort.toFixed(2), care: care.toFixed(1), plan: plan[n - 1].care.toFixed(1), slips: rows.at(-1).slips });
    r.ok(`L${n} no finger under a button`, !blocked.length, blocked.map(([k, v]) => `${k}: ${v.join(' ')}`));
    r.ok(`L${n} no errors`, !g.errors.length, g.errors.splice(0).slice(0, 3));
    await sleep(4200); await g.shot(`${tag}_zz_card`);
    if (n === last) { await g.press('garden'); await sleep(3000); await g.shot(`${tag}_zz_garden`); break; }
    await g.press('next'); await sleep(1700); if (await g.center('[data-ui=reunion]')) { await sleep(1500); await g.shot(`${tag}_zz_reunion`); await g.press('reunion-next'); await sleep(1700); }
    await g.shot(`${tag}_zz_next`); await g.press('help');
  } catch (e) { r.ok(`L${n}`, false, String(e).slice(0, 300)); await g.shot(`${tag}_crash`); if (n === last) break; await g.cancel(); await g.start(n + 1); }
}
const starts = (await g.events()).filter((e) => e.startsWith('levelStart')); r.ok('one levelStart for every level', starts.length === last - first + 1, starts.length);
await g.done(); r.end(); srv.close(); c.close();
