// K-17: level 12 with a save that knows nothing of germs: the glass has found one, and the hand points at the bottle at once. With a save that knows them it waits. Usage: jars.mjs <w>x<h>
import { connect, serve, sleep, Report, touchAt } from './lib.mjs';
import { known, toJob, KNOWN } from './r9lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('jars ' + size);
for (const [name, lessons, lo, hi] of [['first time', KNOWN.filter((k) => k !== 'germ'), 0, 2.5], ['known', KNOWN, 10, 13]]) {
  const g = await c.page(srv.url + '?mock=1&level=12', w, h, { init: known(12, { lessons }) }); await g.care(); const a = await toJob(g, 'tummy', 'germy'); await g.tool('magnifier'); await g.hold(...touchAt(await g.seen(a.id)), 1100);
  await g.until('__COZY__.state().puzzle?.options.length', 6000); const t0 = Date.now(); let at = null;
  while (Date.now() - t0 < 16000 && at === null) { if (await g.ev(`(() => { const h = document.querySelector('[data-ui=hand]'); return !!h && !h.hidden; })()`)) at = (Date.now() - t0) / 1000; else await sleep(60); }
  await sleep(700); await g.shot('jars_' + name.replace(' ', '_')); r.ok(`${name}: the hand comes`, at !== null && at >= lo && at <= hi, at); r.ok(`${name}: no errors`, !g.errors.length, g.errors); await g.done();
}
r.end(); srv.close(); c.close();
