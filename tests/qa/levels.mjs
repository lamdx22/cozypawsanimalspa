// Plays whole levels by hand, then Next to the postcard that follows. Usage: levels.mjs [P|L|<w>x<h>] 3 10 14 ...   (held sideways: every lesson already learned)
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, ROOT, WATCH_FINGERS } from './lib.mjs';
const md = fs.readFileSync(path.join(ROOT, 'docs/LEVELS.md'), 'utf8');
const from = md.indexOf('export const LEVELS'), LEVELS = new Function('return ' + md.slice(md.indexOf('= [', from) + 2, md.indexOf('\n];', from) + 2))();
const [way, ...nums] = process.argv.slice(2), [w, h] = way === 'L' ? [960, 540] : way === 'P' ? [540, 960] : way.split('x').map(Number), land = w > h;
const c = await connect(), srv = await serve(), r = new Report('levels ' + way);
const LESSONS = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const init = land ? `if (!localStorage.dev_save) localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: LESSONS }))};` : '';
for (const n of nums.map(Number)) {
  const L = LEVELS[n - 1], g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { scale: 1.25, init: init + WATCH_FINGERS });
  try {
    await g.care(); await sleep(900);
    let i = 0; const tag = `lv${way}${String(n).padStart(2, '0')}`; await g.shot(`${tag}_00`);
    const res = await g.play({ onStep: async (what) => { const s = await g.st(); console.log(`     ${what}  comfort ${s.comfort.toFixed(3)} ${s.phase}`); await g.shot(`${tag}_${String(++i).padStart(2, '0')}_${what.replace(/\W+/g, '-')}`); } });
    const blocked = Object.entries(await g.ev('__fingers')); r.ok(`L${n} no place for the finger under a button or off the screen`, !blocked.length, blocked.map(([k, v]) => `${k}: ${v.join(' ')}`));
    await sleep(4200); await g.shot(`${tag}_zz_card`);
    const card = await g.ev(`document.querySelector('[data-ui=ending]')?.innerText.replace(/\\s+/g, ' ')`);
    r.ok(`L${n} won by hand`, res.phase === 'won' && res.stars >= 2, res);
    r.ok(`L${n} ending`, (card ?? '').includes(L.story.ending) && card.includes(L.name), card);
    r.ok(`L${n} events`, (await g.events()).join() === `levelStart:${n - 1},win` && (await g.logLevel()).join() === `Start:${n},Pass:${n}`, [await g.events(), await g.ev('FalconSDK.mock.sent("log_level").at(-1).data.duration')]);
    await g.press('next'); await sleep(1800); if (await g.center('[data-ui=reunion]')) { await sleep(1500); await g.shot(`${tag}_zz_reunion`); await g.press('reunion-next'); await sleep(1800); }
    const next = LEVELS[n % 30], pc = await g.ev(`document.querySelector('[data-ui=postcard]')?.innerText.replace(/\\s+/g, ' ')`);
    r.ok(`L${n} Next -> postcard of ${next.name}`, (pc ?? '').includes(next.story.call), pc); await g.shot(`${tag}_zz_next`);
    r.ok(`L${n} no errors`, !g.errors.length, g.errors.slice(0, 4));
  } catch (e) { r.ok(`L${n}`, false, String(e)); await g.shot(`lv${way}${n}_crash`); }
  await g.done();
}
r.end(); srv.close(); c.close();
