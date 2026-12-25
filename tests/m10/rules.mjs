// Order of trays and quests, seconds, drain: M10_LEVELS.md sections 3 and 6. Seconds of new jobs and of puzzles are ESTIMATES until QA has timed them:
// put the measured ones into WORK and THINK here, then run `node tests/m10/tables.mjs --write`.
export const STEPS = {
  bath: ['sponge', 'shower', 'dryer'], mud: ['scrubber'], grime: ['sponge', 'scrubber', 'shower'], goo: ['shower', 'tweezers'], tangle: ['brush'], leaf: ['tweezers'], thorn: ['tweezers'], burr: ['tweezers'], flea: ['tweezers'], scratch: ['bandage'],
  cut: ['cotton', 'ointment', 'bandage'], sting: ['tweezers', 'icepack'], bump: ['icepack'], rash: ['ointment'], fracture: ['xray', 'wrap'], fever: ['thermometer', 'syrup'], tummy: ['stethoscope', 'syrup'], red_eye: ['eyedrops'], splinter: ['magnifier', 'tweezers'],
  rinse: ['shower', 'dryer'], stuck: ['glove'], sand_ear: ['glove'], quill: ['tweezers'], shed: ['brush'], ice: ['dryer'], cough: ['mist'], dull_shell: ['polish'], vines: ['tweezers'], fleece: ['clipper'], shell: ['glove'], locket: ['glove'], film: ['tweezers'], gash: ['ribbon'],
};
const PUZZLE_TOOL = { germ: 'magnifier', bones: 'glove' };
export const SKIN = ['turtle'];
/** The steps of one ailment on this pet. */
export function stepsOf(a, pet) {
  let s = STEPS[a.type];
  if (a.type === 'splinter' && a.found) s = ['tweezers'];
  if (a.type === 'rinse' && SKIN.includes(pet)) s = ['shower'];
  const t = PUZZLE_TOOL[a.puzzle?.kind];
  return t ? [s[0], t, ...s.slice(1)] : s;
}
/** What has to be in the tray for it. */
export const needsOf = (a, pet) => (a.type === 'grime' ? ['scrubber'] : stepsOf(a, pet));
export const PULL = ['leaf', 'thorn', 'burr', 'flea', 'sting', 'splinter', 'quill'];
const NEAR = { wrap: 'bandage', bandage: 'ointment', cotton: 'ointment', shower: 'brush', scrubber: 'sponge' };

export function trayOrder(level, visit) {
  const v = level.visits[visit], from = level.visits.slice(0, visit).reduce((n, x) => n + x.ailments.length, 0), own = (id) => v.ailments[id - from];
  const quests = level.quests.map((q) => q.ids.filter((id) => own(id))).filter((ids) => ids.length), late = (ids) => ids.every((id) => own(id).appears !== undefined);
  const seen = [...quests.filter((q) => !late(q)), ...quests.filter(late)].flat(), is = (id, ...types) => types.includes(own(id).type) && own(id).appears === undefined;
  const tied = seen.filter((id) => is(id, 'vines')), pull = [...tied, ...seen.filter((id) => is(id, ...PULL))], mud = seen.filter((id) => is(id, 'mud'));
  const rest = seen.filter((id) => !pull.includes(id) && !mud.includes(id)), bath = rest.findIndex((id) => own(id).type === 'bath');
  const ids = [...pull, ...rest.slice(0, Math.max(0, bath)), ...mud, ...rest.slice(Math.max(0, bath))];
  const steps = (id) => {
    const a = own(id), { type } = a;
    if (type === 'grime' && mud.length) return ['scrubber', 'shower'];
    if (type === 'splinter' && !a.found && pull.length && a.appears !== undefined) return ['magnifier'];
    return type === 'goo' && pull.length ? ['shower'] : stepsOf(a, level.pet);
  };
  const out = [];
  for (const id of ids) for (const tool of steps(id)) if (v.tray.includes(tool) && !out.includes(tool)) out.push(tool);
  for (let pass = 0; pass < 8; pass++) {
    let moved = false;
    for (const id of ids) {
      const chain = steps(id).filter((t) => out.includes(t));
      for (let k = 1; k < chain.length; k++) {
        const a = out.indexOf(chain[k - 1]), b = out.indexOf(chain[k]);
        if (a < b) continue;
        out.splice(a, 1); out.splice(b, 0, chain[k - 1]); moved = true;
      }
    }
    if (!moved) break;
  }
  for (const spare of v.tray.filter((t) => !out.includes(t))) {
    const next = out.indexOf(NEAR[spare]);
    out.splice(Math.max(1, next < 0 ? Math.floor(out.length / 2) : next), 0, spare);
  }
  return out;
}
export function questOrder(level) {
  const all = level.visits.flatMap((v, visit) => v.ailments.map((a) => ({ ...a, visit })));
  const rank = (q) => {
    const own = q.ids.map((id) => all[id]);
    if (own.every((a) => a.appears !== undefined)) return 3;
    if (own.every((a) => a.type === 'vines')) return -1;
    if (own.every((a) => PULL.includes(a.type))) return 0;
    return own.every((a) => a.type === 'mud') && all.some((a) => ['bath', 'rinse'].includes(a.type) && a.visit === own[0].visit) ? 1 : 2;
  };
  const visit = (q) => Math.min(...q.ids.map((id) => all[id].visit));
  return level.quests.map((q, k) => ({ q, k })).sort((a, b) => visit(a.q) - visit(b.q) || rank(a.q) - rank(b.q) || a.k - b.k).map(({ q }) => q);
}

/** Seconds of work, all steps of the ailment together. */
export const WORK = {
  bath: 11.5, mud: 0.9, grime: 1.6, goo: 2.4, tangle: 2.4, leaf: 0.5, thorn: 0.7, burr: 1, flea: 4, scratch: 0.5, cut: 3, sting: 3.2, bump: 2.6, rash: 2, fracture: 4.4, fever: 3.4, tummy: 3.7, red_eye: 3, splinter: 3.1,
  rinse: 4, stuck: 5, sand_ear: 3, quill: 1, shed: 5, ice: 5, cough: 8.4, dull_shell: 6, fleece: 8, film: 2, gash: 6, vines: 0, shell: 0, locket: 0,
};
const HANDS = { gash: 2, stuck: 2 };
export const workOf = (a, pet) => {
  if (['vines', 'shell', 'locket'].includes(a.type)) return 0;
  const s = a.type === 'splinter' && a.found ? 0.6 : a.type === 'rinse' && SKIN.includes(pet) ? 2 : WORK[a.type];
  const plain = { ...a, puzzle: undefined };
  return s + 1.2 * (HANDS[a.type] ?? stepsOf(plain, pet).length - (a.type === 'grime' ? 2 : 0));
};
export const THINK = { vines: [12, 17, 22], shell: [12, 17, 22], bones: [12, 17, 22], locket: [12, 17, 22], germ: [10, 15, 20], mix: [12, 16, 22] };
export const thinkOf = (a) => (a.puzzle ? THINK[a.puzzle.kind][a.puzzle.hard - 1] : 0);
/** A puzzle that is a step more of a wound there already is. `vines`, `shell` and `locket` are the wound themselves. */
export const extraPuzzle = (a) => !!a.puzzle && a.puzzle.kind !== a.type;

/** Comfort a first-time player loses to time alone, and the shortest care time it is spread over. */
export const LOSE = { first: 0.26, later: 0.29, from: 24 };
export function times(levels) {
  const known = new Set();
  return levels.map((L, i) => {
    let work = 0, think = 0, learn = 0;
    const by = {};
    for (const v of L.visits) {
      const need = new Set(v.ailments.flatMap((a) => needsOf(a, L.pet)));
      for (const a of v.ailments) {
        const w = workOf(a, L.pet), t = thinkOf(a);
        work += w; think += t;
        by[a.type] = (by[a.type] ?? 0) + w + (extraPuzzle(a) ? 0 : t);
        if (extraPuzzle(a)) by[`?${a.puzzle.kind}`] = t;
      }
      work += 2.2 * need.size;
      for (const t of need) if (!known.has(t)) { known.add(t); learn += 3; }
    }
    const care = 1.25 * work + learn;
    const main = Object.entries(by).sort((p, q) => q[1] - p[1])[0][0];
    const lose = i < 3 ? 0 : i < 6 ? LOSE.first : LOSE.later;
    const drain = lose ? Math.round((lose / Math.max(LOSE.from, care)) * 1e4) / 1e4 : 0;
    return { care, think, total: care + think + 1.5 + (L.visits.length - 1) * 2.2, drain, main };
  });
}
