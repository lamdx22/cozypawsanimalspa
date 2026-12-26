// H-07: a save from before M10 keeps its stars and its garden, and is led to the levels that are new. In the garden: only pets the player has met, each once.
// Usage: redo.mjs <w>x<h> [garden]     garden: that part alone
import { connect, serve, sleep, Report, LEVELS } from './lib.mjs';
import { KNOWN } from './r9lib.mjs';
const [size = '390x844', part] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('redo ' + size);
const old = (stars, more = {}) => ({ stars, slots: Array.from({ length: 12 }, (_, i) => (stars[i + 5] ? i + 5 : null)), nextSlot: 0, lessons: KNOWN, letters: [0, 1, 2, 3, 4], ...more }), n = (k, v = 3) => Array.from({ length: 30 }, (_, i) => (i < k ? v : 0)), from7 = (k) => Array.from({ length: k - 6 }, (_, i) => i + 6);
// the save, the level the shell asks for, the level that opens, `redo` after it
const CASES = {
  all30: [old(n(30)), 30, 7, from7(30)], upto17: [old(n(17, 2)), 18, 7, from7(17)], six: [old(n(6)), 7, 7, []], three: [old(n(3)), 4, 4, []], fresh: [{}, 1, 1, []],
  played: [old(n(20), { set: 10 }), 21, 21, []], broken: [{ stars: [3, 9, -2, 'x', null, 2.7, 'a', 2, 8, {}, 3], slots: 'x', redo: 7, set: 'old', lessons: 4, letters: { a: 1 } }, 2, 8, [7, 8, 10]], strange: [{ stars: n(12), set: 10, redo: [7, 7, 40, -1, 'a', 20, 8.5, null, 11] }, 3, 3, [7, 11]],
};
if (part !== 'garden') for (const [name, [save, asked, opens, redo]] of Object.entries(CASES)) {
  const g = await c.page(`${srv.url}?mock=1&level=${asked}`, w, h, { init: `if (!sessionStorage.qa) { sessionStorage.qa = 1; localStorage.dev_save = ${JSON.stringify(JSON.stringify(save))}; }` }), kept = async () => JSON.parse((await g.ev('localStorage.dev_save')) ?? '{}');
  await g.care(); await sleep(400); let s = await kept(); r.ok(`${name}: opens level ${opens}`, (await g.st()).level === opens, { asked, level: (await g.st()).level });
  const same = Array.isArray(save.stars) ? save.stars.map((v) => (typeof v === 'number' ? Math.max(0, Math.min(3, Math.floor(v))) : 0)) : n(0);
  r.ok(`${name}: keeps stars and garden`, !s.stars || (same.every((v, i) => s.stars[i] === v) && (!Array.isArray(save.slots) || save.slots.every((v, i) => s.slots[i] === v))), { stars: s.stars?.join(''), slots: s.slots, set: s.set });
  if (name === 'strange') { await g.ev('__FALCON_GAME__.debug.win()'); await sleep(1500); s = await kept(); } // it is written clean with the next star
  r.ok(`${name}: redo`, (s.redo ?? []).join() === redo.join(), (s.redo ?? []).join());
  // only once: the second start opens what the shell asks for
  await g.ev('location.reload()'); await sleep(1500); await g.care(); await sleep(400); r.ok(`${name}: the second start opens level ${asked}`, (await g.st()).level === asked, (await g.st()).level);
  if (name === 'all30' || name === 'upto17') {
    await g.start(7); await sleep(600); await g.ev('__FALCON_GAME__.debug.win()');
    const t0 = Date.now(); while (!(await g.center('[data-ui=next]')) && Date.now() - t0 < 15000) await sleep(300);
    s = await kept(); r.ok(`${name}: winning 7 takes it off the list`, !s.redo.includes(6) && s.redo.length === redo.length - 1, { redo: s.redo.join(), first: await g.ev('!!document.querySelector(".new")') });
    await g.press('next', 12000); await sleep(1500); await g.shot(`redo_${name}_next`); await g.press('help', 12000).catch(() => {}); await g.care(); r.ok(`${name}: Next leads to 8`, (await g.st()).level === 8, (await g.st()).level);
    await g.toGarden(); await sleep(2000); await g.press('play'); await sleep(1200); await g.press('help', 12000).catch(() => {}); await g.care(); r.ok(`${name}: Play leads to 8`, (await g.st()).level === 8, (await g.st()).level);
  }
  if (name === 'all30') for (const again of [false, true]) { // the end of a chapter has new friends on it: once more, then never again
    await g.start(12); await sleep(600); await g.ev('__FALCON_GAME__.debug.win()'); await g.press('next', 15000); await sleep(2600); const page = (await g.center('[data-ui=reunion-next]')) !== null;
    r.ok(`${name}: chapter page after 12, ${again ? 'second' : 'first'} time`, page !== again, page); if (page) { await g.shot('redo_page12'); await g.press('reunion-next', 12000); } await sleep(800);
  }
  r.ok(`${name}: no errors`, !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
// The garden as build 12 filled it: one seat after the other, from the first again after twelve.
const seats = (k) => { const out = Array(12).fill(null); for (let i = 0; i < k; i++) out[i % 12] = i; return out; };
/** Taps all over the garden and reads the card of whoever answers: the level (as the player counts) for every name, `!` when the words are not the ending of that level. */
async function met(g) {
  const found = new Map();
  for (let y = 0.2; y < 0.8; y += w > h ? 0.05 : 0.025) for (let x = 0.03; x < 0.99; x += w > h ? 0.025 : 0.055) {
    if (!(await g.ev(`document.elementFromPoint(${x} * innerWidth, ${y} * innerHeight)?.id === 'game'`))) continue;
    await g.tap(x, y, 20); const said = await g.ev(`[...document.querySelectorAll('.card.friend > :is(h2, p)')].map((e) => e.textContent)`); if (!said.length) continue;
    const i = LEVELS.findIndex((l) => l.name === said[0]); found.set(i + 1 + (LEVELS[i]?.story.ending === said[1] ? '' : '!'), true); await g.tap(0.5, 0.05, 20); await sleep(40);
  }
  return [...found.keys()].sort((a, b) => parseInt(a) - parseInt(b)).join();
}
for (const k of [3, 9, 17, 18, 30]) for (const set of k === 18 ? [0, 10] : [0]) { // the same garden of a player of today stays as it is
  const save = { stars: n(k), slots: seats(k), nextSlot: k % 12, lessons: KNOWN, letters: [0, 1, 2, 3, 4], ...(set && { set }) }, tag = `garden after ${k} levels${set ? ' of today' : ''}`, first = Math.min(k, 6);
  const want = set ? save.slots.map((i) => i + 1).sort((a, b) => a - b) : Array.from({ length: first }, (_, i) => i + 1);
  const g = await c.page(`${srv.url}?mock=1&level=1`, w, h, { init: `if (!sessionStorage.qa) { sessionStorage.qa = 1; localStorage.dev_save = ${JSON.stringify(JSON.stringify(save))}; }` }), kept = async () => JSON.parse(await g.ev('localStorage.dev_save'));
  await g.care(); await g.toGarden(); await sleep(2500); await g.shot(`redo_garden_${k}${set ? '_today' : ''}_${w}`);
  const count = (await g.st()).guests, who = await met(g); r.ok(`${tag}: ${want.length} pets, all of levels it has played, each once`, count === want.length && who === want.join(), { count, levels: who });
  r.ok(`${tag}: the save is as it was`, (await kept()).slots.join() === save.slots.join() && (await kept()).stars.join() === save.stars.join(), (await kept()).slots);
  if (k > 6 && !set) {
    await g.start(7); await sleep(600); await g.ev('__FALCON_GAME__.debug.win()'); await g.press('garden', 15000); await g.until('__COZY__.state().phase === "garden"'); await sleep(3500); await g.shot(`redo_garden_${k}_after7_${w}`);
    const now = (await g.st()).guests, all = await met(g); r.ok(`${tag}: level 7 won again, its pet comes in`, now === 7 && all === '1,2,3,4,5,6,7' && (await kept()).slots.includes(6), { now, levels: all, slots: (await kept()).slots });
  }
  r.ok(`${tag}: no errors`, !g.errors.length, g.errors.slice(0, 2)); await g.done();
}
r.end(); srv.close(); c.close();
