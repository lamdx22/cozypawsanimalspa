// What the round 9 scripts share: a save that knows everything, and the way to the moment when one job of a level is the next to do.
import { sleep, LEVELS, touchAt } from './lib.mjs';
export const KNOWN = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat', 'glove', 'mist', 'polish', 'clipper', 'ribbon',
  'stuck', 'sand_ear', 'quill', 'shed', 'ice', 'rinse', 'cough', 'dull_shell', 'film', 'gash', 'vines', 'shell', 'locket', 'mix', 'germ', 'bones'];
export const known = (n, more = {}) => `if (!sessionStorage.qa) { sessionStorage.qa = 1; localStorage.dev_save = ${JSON.stringify(JSON.stringify({ stars: LEVELS.map((_, i) => (i < n - 1 ? 3 : 0)), lessons: KNOWN, set: 10, ...more }))}; }`;
export const n3 = (v) => +(+v).toFixed(3);
/** The first level and the stage where each of them is the question. */
export const PUZZLES = { vines: [9, 'vines', 'tied'], germ: [12, 'tummy', 'germy'], shell: [15, 'shell', 'broken'], bones: [21, 'fracture', 'broken'], mix: [22, 'rash', 'unmixed'], locket: [30, 'locket', null] };
/** Plays like the driver does until this wound is the next one to do. Returns it. */
export async function toJob(g, type, stage, ms = 120000) {
  const due = (s) => { const open = s.ailments.filter((a) => !a.done && a.visit === s.visit && a.stage !== 'covered'), bath = open.find((a) => a.type === 'bath'); if (bath && bath.stage === 'dirty' && bath.progress < 1) return null; const n = open.find((a) => a.type !== 'bath'); return n && n.type === type && (!stage || n.stage === stage) ? n : null; };
  const t0 = Date.now();
  for (;;) {
    const s = await g.st(); if (Date.now() - t0 > ms) throw new Error('never came to ' + type);
    if (s.phase !== 'care') { await sleep(80); continue; }
    const a = due(s); if (a) return a;
    // one bit of work, then look again; `germy` and `broken` come out of a step of care that `job` ends with
    const open = s.ailments.filter((x) => !x.done && x.visit === s.visit && x.stage !== 'covered'), bath = open.find((x) => x.type === 'bath');
    if (bath && bath.stage === 'dirty' && bath.progress < 1) { await g.sweep('sponge'); continue; }
    const next = open.find((x) => x.type !== 'bath');
    if (next) await g.job(next.id); else if (bath) await g.sweep({ soapy: 'shower', wet: 'dryer' }[bath.stage] ?? 'sponge');
    await sleep(120);
  }
}
/** Until the things to choose from are there and lie still. */
export async function asked(g, a, ms = 15000) {
  const t0 = Date.now();
  for (;;) {
    const s = await g.st();
    if (s.puzzle?.options.length) { await sleep(1100); return (await g.st()).puzzle; }
    if (Date.now() - t0 > ms) return null;
    if (a.type === 'locket') { await g.tool('glove'); await sleep(500); }
    else if (a.stage === 'germy') { await g.tool('magnifier'); await g.hold(...touchAt(await g.seen(a.id)), 1100); await sleep(400); }
    else await sleep(200);
  }
}
export const on = (v) => Math.min(0.985, Math.max(0.015, v));
/** Where the finger goes for a gap: the piece is held over it. */
export const gapFor = (g, to) => [to[0], to[1] + (44 * g.k) / g.h];
