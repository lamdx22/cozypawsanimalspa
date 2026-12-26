// A piece that lies askew is turned by a tap. How long and how unsteady may that tap be? The guiding hand presses for as long as `hand` says. Usage: slowtap.mjs <w>x<h>
import { connect, serve, sleep, Report } from './lib.mjs';
import { known, toJob, asked } from './r9lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('slow taps ' + size);
const g = await c.page(srv.url + '?mock=1&level=30', w, h, { init: known(30) }); await g.care(); const a = await toJob(g, 'locket', null); await asked(g, a); await g.shot('slowtap_' + size);
const ways = [[80, 0], [200, 0], [300, 0], [380, 0], [450, 0], [600, 0], [900, 0], [200, 6], [200, 9], [200, 14]], rows = [];
for (const [ms, px] of ways) { let o = null; for (let i = 0; i < 20 && !o; i++) { o = (await g.st()).puzzle?.options.find((x) => !x.to && x.ok !== false); if (!o) { await g.press('pause'); await sleep(300); await g.press('restart'); await g.care(); const b = await toJob(g, 'locket', null); await asked(g, b); } }
  const c0 = (await g.st()).comfort, t0 = o.turn; await g.down(...o.screen); if (px) await g.go([[o.screen[0] + (px * g.k) / w, o.screen[1]]], ms); else await sleep(ms); await g.up(); await sleep(700); const p = (await g.st()).puzzle.options.find((x) => x.id === o.id), turned = !!p.to || p.turn !== t0; rows.push(`${ms} ms, ${px} px: ${turned ? 'turned' : 'NOT turned'}`); r.note(rows.at(-1), { id: o.id, was: t0, is: p.turn, to: !!p.to, comfort: +(c0 - (await g.st()).comfort).toFixed(3) }); }
r.ok('a press of up to 0.6 s, as long as the hand shows it, turns the piece', rows.filter((x) => /^(80|200|300|380|450|600) ms, 0/.test(x)).every((x) => !/NOT/.test(x)), rows); await g.done(); r.end(); srv.close(); c.close();
