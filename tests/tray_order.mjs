// The order of the tools on a tray: the way the work is done, read from left to right.
//
// The quests of the visit in the order the player sees them, inside a quest the steps of each ailment. A spare tool goes next to
// the tool it is easiest to mistake it for. Vines that hold everything come off first, then what sticks in the coat is pulled out,
// then wet mud is brushed off, then comes the soap; baked-on dirt (`grime`) needs the soap first. The rules are trayOrder and
// questOrder in m10/rules.mjs, and check_levels.mjs asks them too; this writes the order into a file with levels:
//
//   node tests/tray_order.mjs docs/M10_LEVELS.md [--dry]     then node tests/m10/copy.mjs for the game
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { questOrder, trayOrder } from './m10/rules.mjs';

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { run } = await import('./m10/load.mjs');
  const dry = process.argv.includes('--dry');
  for (const file of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
    const text = fs.readFileSync(file, 'utf8');
    const own = await run(file.endsWith('.md') ? [...text.matchAll(/```ts\r?\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n') : text);
    const LEVELS = own.FINAL ? [...own.FINAL, ...(own.EARLIER ?? []).map((e) => e.def)] : own.LEVELS; // as they stand in the text
    const quests = LEVELS.map(questOrder);
    const orders = LEVELS.map((L, i) => ({ ...L, quests: quests[i] })).flatMap((L, i) => L.visits.map((v, n) => ({ i, n, station: v.station, was: v.tray, now: trayOrder(L, n) })));
    let k = 0, changed = 0, row = 0, moved = 0;
    const sorted = text.replace(/(quests: \[\r?\n)([\s\S]*?)(\r?\n {4,6}\],)/g, (whole, head, body, tail) => {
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
        console.log(`${LEVELS[o.i].name}, visit ${o.n + 1}: ${o.was.join(', ')}  ->  ${o.now.join(', ')}`);
      }
      return `${head}${o.now.map((t) => `'${t}'`).join(', ')}]`;
    });
    if (k !== orders.length) throw new Error(`${file}: ${k} trays in the text, ${orders.length} in the data`);
    if (!dry) fs.writeFileSync(file, next);
    console.log(`${file}: ${changed} of ${orders.length} trays and ${moved} quest lists ${dry ? 'would change' : 'changed'}`);
  }
}
