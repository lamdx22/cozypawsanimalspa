// The order of the tools on a tray: the way the work is done, read from left to right.
//
// The quests of the visit in the order the player sees them, inside a quest the steps of each ailment. A spare tool goes next to
// the tool it is easiest to mistake it for. What sticks in the coat is
// pulled out before anything else, then wet mud is brushed off, then comes the soap; baked-on dirt (`grime`) needs the soap first. Shared by check_levels.mjs; run it alone to write the order into a levels file:
//
//   node tests/tray_order.mjs docs/LEVELS.md src/data/levels.ts
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const STEPS = {
  bath: ['sponge', 'shower', 'dryer'], mud: ['scrubber'], grime: ['sponge', 'scrubber', 'shower'], goo: ['shower', 'tweezers'], tangle: ['brush'],
  leaf: ['tweezers'], thorn: ['tweezers'], burr: ['tweezers'], flea: ['tweezers'], scratch: ['bandage'],
  cut: ['cotton', 'ointment', 'bandage'], sting: ['tweezers', 'icepack'], bump: ['icepack'], rash: ['ointment'], fracture: ['xray', 'wrap'],
  fever: ['thermometer', 'syrup'], tummy: ['stethoscope', 'syrup'], red_eye: ['eyedrops'], splinter: ['magnifier', 'tweezers'], vines: ['tweezers'], fleece: ['clipper'], shell: ['glove'], locket: ['glove'],
};
/** One more step before these tools. */
const EXTRA = { germ: ['magnifier', 'syrup', 'ointment'], bones: ['glove', 'wrap'] };
const stepsOf = (a) => {
  const [tool, ...before] = EXTRA[a.puzzle?.kind] ?? [];
  return a.found ? ['tweezers'] : STEPS[a.type].flatMap((t) => (before.includes(t) ? [tool, t] : [t]));
};
/** Pulled out first of all, unless it only turns up later. `goo` is not one of them: it has to be softened under the shower. */
export const PULL = ['leaf', 'thorn', 'burr', 'flea', 'sting', 'splinter'];
const NEAR = { wrap: 'bandage', bandage: 'ointment', cotton: 'ointment', shower: 'brush', scrubber: 'sponge' };

export function trayOrder(level, visit) {
  const v = level.visits[visit], from = level.visits.slice(0, visit).reduce((n, x) => n + x.ailments.length, 0);
  const own = (id) => v.ailments[id - from];
  // What the player sees first comes first; what turns up later is worked on later.
  const quests = level.quests.map((q) => q.ids.filter((id) => own(id))).filter((ids) => ids.length);
  const late = (ids) => ids.every((id) => own(id).appears !== undefined);
  const seen = [...quests.filter((q) => !late(q)), ...quests.filter(late)].flat();
  const is = (id, ...types) => types.includes(own(id).type) && own(id).appears === undefined;
  // Vines hold everything else: they come off first.
  const tied = seen.filter((id) => is(id, 'vines'));
  const pull = [...tied, ...seen.filter((id) => is(id, ...PULL))], mud = seen.filter((id) => is(id, 'mud'));
  const rest = seen.filter((id) => !pull.includes(id) && !mud.includes(id)), bath = rest.findIndex((id) => own(id).type === 'bath');
  const ids = [...pull, ...rest.slice(0, Math.max(0, bath)), ...mud, ...rest.slice(Math.max(0, bath))];
  // A tool that is already out for an earlier job stays where it is.
  const steps = (id) => {
    const { type } = own(id);
    if (type === 'grime' && mud.length) return ['scrubber', 'shower'];
    if (type === 'splinter' && !own(id).found && pull.length && own(id).appears !== undefined) return ['magnifier'];
    return type === 'goo' && pull.length ? ['shower'] : stepsOf(own(id));
  };
  const out = [];
  for (const id of ids) for (const tool of steps(id)) if (v.tray.includes(tool) && !out.includes(tool)) out.push(tool);
  // One tool can end one ailment and start another: keep every chain in its own order.
  for (let pass = 0; pass < 8; pass++) {
    let moved = false;
    for (const id of ids) {
      const chain = steps(id).filter((t) => out.includes(t));
      for (let k = 1; k < chain.length; k++) {
        const a = out.indexOf(chain[k - 1]), b = out.indexOf(chain[k]);
        if (a < b) continue;
        out.splice(a, 1);
        out.splice(b, 0, chain[k - 1]);
        moved = true;
      }
    }
    if (!moved) break;
  }
  for (const spare of v.tray.filter((t) => !out.includes(t))) {
    const next = out.indexOf(NEAR[spare]);
    out.splice(Math.max(1, next < 0 ? Math.floor(out.length / 2) : next), 0, spare); // never the first thing on the tray
  }
  return out;
}

/** The quests in the same order as the work: pulling out, mud, the rest as written, what turns up later at the end. */
export function questOrder(level) {
  const all = level.visits.flatMap((v, visit) => v.ailments.map((a) => ({ ...a, visit })));
  const rank = (q) => {
    const own = q.ids.map((id) => all[id]);
    if (own.every((a) => a.appears !== undefined)) return 3;
    if (own.every((a) => a.type === 'vines')) return -1;
    if (own.every((a) => PULL.includes(a.type))) return 0;
    return own.every((a) => a.type === 'mud') && all.some((a) => a.type === 'bath' && a.visit === own[0].visit) ? 1 : 2;
  };
  const visit = (q) => Math.min(...q.ids.map((id) => all[id].visit));
  return level.quests.map((q, k) => ({ q, k })).sort((a, b) => visit(a.q) - visit(b.q) || rank(a.q) - rank(b.q) || a.k - b.k).map(({ q }) => q);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { default: ts } = await import('typescript');
  const dry = process.argv.includes('--dry');
  for (const file of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
    const text = fs.readFileSync(file, 'utf8');
    let src = file.endsWith('.md') ? [...text.matchAll(/```ts\r?\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n') : text;
    src = src.replace(/^import type .*$/gm, '');
    const js = ts.transpileModule(src, { compilerOptions: { target: 'es2022', module: 'esnext' } }).outputText;
    const { LEVELS } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
    const quests = LEVELS.map(questOrder);
    const orders = LEVELS.map((L, i) => ({ ...L, quests: quests[i] })).flatMap((L, i) => L.visits.map((v, n) => ({ i, n, station: v.station, was: v.tray, now: trayOrder(L, n) })));
    let k = 0, changed = 0, row = 0, moved = 0;
    const sorted = text.replace(/(quests: \[\r?\n)([\s\S]*?)(\r?\n {4}\],)/g, (whole, head, body, tail) => {
      const lines = body.split(/\r?\n/), was = LEVELS[row]?.quests, now = quests[row++];
      if (!was || lines.length !== was.length || lines.some((l, n) => !l.includes(was[n].text.replace(/'/g, "\\'")))) throw new Error(`${file}: quests ${row} do not match the data`);
      if (now.every((q, n) => q === was[n])) return whole;
      moved++;
      return head + now.map((q) => lines[was.indexOf(q)]).join(head.includes('\r') ? '\r\n' : '\n') + tail;
    });
    if (row !== LEVELS.length) throw new Error(`${file}: ${row} quest lists in the text, ${LEVELS.length} levels`);
    const next = sorted.replace(/(station: '(\w+)', tray: \[)([^\]]*)\]/g, (whole, head, station, list) => {
      const o = orders[k++];
      const was = list.replace(/['\s]/g, '');
      if (!o || o.station !== station || o.was.join() !== was) throw new Error(`${file}: tray ${k} does not match the data`);
      if (o.was.join() !== o.now.join()) {
        changed++;
        console.log(`${String(o.i + 1).padStart(2)}.${o.n + 1} ${o.was.join(', ')}  ->  ${o.now.join(', ')}`);
      }
      return `${head}${o.now.map((t) => `'${t}'`).join(', ')}]`;
    });
    if (k !== orders.length) throw new Error(`${file}: ${k} trays in the text, ${orders.length} in the data`);
    if (!dry) fs.writeFileSync(file, next);
    console.log(`${file}: ${changed} of ${orders.length} trays and ${moved} quest lists ${dry ? 'would change' : 'changed'}`);
  }
}
