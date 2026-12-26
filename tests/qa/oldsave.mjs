// A save of the build before (B12_FILE) opened in this one: nobody loses a star, nothing breaks, garden and names belong to the levels of today.
// Usage: B12_FILE=<old build> oldsave.mjs <w>x<h>      Pictures: oldsave/
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, LEVELS, SHOTS } from './lib.mjs';
import { n3 } from './r9lib.mjs';
const [size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), old = await serve(process.env.B12_FILE), r = new Report('old save ' + size); fs.mkdirSync(path.join(SHOTS, 'oldsave'), { recursive: true });
const text = (g) => g.ev('document.body.innerText.replace(/\\s+/g, " ").slice(0, 400)');
// What the old build itself writes: level 1 won in it by hand, with progress from before.
const OLD = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const made = {};
for (const [name, seed] of Object.entries({ all30: { stars: Array(30).fill(3), slots: Array.from({ length: 12 }, (_, i) => 18 + i), nextSlot: 6, lessons: OLD, letters: [0, 1, 2, 3, 4] }, upto17: { stars: Array.from({ length: 30 }, (_, i) => (i < 17 ? 1 + (i % 3) : 0)), slots: Array.from({ length: 12 }, (_, i) => i + 5), nextSlot: 5, lessons: OLD, letters: [0, 1] } })) {
  const g = await c.page(old.url + '?mock=1&level=1', w, h, { init: `if (!sessionStorage.qa) { sessionStorage.qa = 1; localStorage.dev_save = ${JSON.stringify(JSON.stringify(seed))}; }` }); await g.care(); const t0 = Date.now();
  while (!['won'].includes((await g.st()).phase) && Date.now() - t0 < 120000) { await g.play({ limit: 100, before: (s) => s.phase === 'treat' }); if ((await g.st()).phase === 'treat') await g.feed(); await sleep(400); }
  await sleep(1500); made[name] = await g.ev('localStorage.dev_save'); if (name === 'all30') { await g.toGarden().catch(async () => { await g.press('garden', 12000); }); await sleep(2500); await g.shot('oldsave/b12_garden'); } r.note(`${name}: written by the old build`, made[name].slice(0, 260)); await g.done();
}
made.odd = JSON.stringify({ stars: [3, 9, -2, 'x', null, 2.7, ...Array(40).fill(3)], slots: [0, 29, 30, 99, -1, 'a', null, 7], nextSlot: 77, lessons: ['flea', 4, null], letters: [0, 9, 'b'], sound: 0, music: 0 });
made.lessonsOnly = JSON.stringify({ lessons: OLD });
for (const [name, save] of Object.entries(made)) {
  const s0 = JSON.parse(save), pick = async (level, q = '') => c.page(srv.url + '?mock=1' + (level ? '&level=' + level : '') + q, w, h, { init: `if (!sessionStorage.qa) { sessionStorage.qa = 1; localStorage.dev_save = ${JSON.stringify(save)}; }` });
  const g = await pick(9); await g.care(); await sleep(500); const sOf = async () => JSON.parse(await g.ev('localStorage.dev_save'));
  const want = (s0.stars ?? []).some((v, i) => i > 5 && v > 0) ? 7 : 9; r.ok(`${name}: level ${want} opens (the first with a new pet)`, (await g.st()).level === want && !g.errors.length, { errors: g.errors.slice(0, 2), quests: (await g.st()).quests?.map?.((q) => q.text ?? q).slice(0, 3) });
  await g.toGarden(); await sleep(2600); await g.shot(`oldsave/${name}_garden`); const s = await g.st(); r.ok(`${name}: garden`, !g.errors.length, { guests: s.guests, slots: JSON.parse(save).slots, errors: g.errors.slice(0, 2), text: await text(g), next: s.level });
  // ask every friend that can be tapped for its name
  const names = new Set(); for (let y = 0.3; y < 0.88; y += 0.07) for (let x = 0.08; x < 0.96; x += 0.12) { await g.tap(x, y); await sleep(170); if ((await g.st()).phase !== 'garden') break; const t = await g.ev(`(() => { const e = [...document.querySelectorAll('.card')].find((x) => x.getBoundingClientRect().width); return e ? e.innerText.replace(/\\s+/g, ' ') + ' stars ' + e.querySelectorAll('[data-ui=stars] .on, [data-ui=stars] .lit').length : null; })()`); if (t) { names.add(t); if (names.size === 2) await g.shot(`oldsave/${name}_friend`); await g.tap(0.5, 0.05); await sleep(200); } }
  const known = LEVELS.map((L, i) => [i + 1, L.name]); r.ok(`${name}: friends have the names of today`, [...names].every((t) => /Play/.test(t) || known.some(([n, m]) => t.includes(m))), [...names].slice(0, 14)); await sleep(300);
  if (await g.center('[data-ui=play]')) { await g.press('play'); await sleep(1500); await g.shot(`oldsave/${name}_play`); r.note(`${name}: Play in the garden leads to`, await text(g)); }
  await g.start(9); const e = await g.play({ limit: 120 }); await sleep(3500); await g.shot(`oldsave/${name}_won9`); const now = await sOf(); r.ok(`${name}: level 9 won, stars kept`, e.phase === 'won' && now.stars.length === 30 && now.stars.every((v, i) => v >= Math.max(0, Math.min(3, Math.floor(typeof s0.stars?.[i] === 'number' ? s0.stars[i] : 0)))), { stars: now.stars.join(''), set: now.set, slots: now.slots, card: (await text(g)).slice(0, 200) });
  await g.press('next', 12000).catch(() => {}); await sleep(1800); await g.shot(`oldsave/${name}_next`); r.note(`${name}: Next leads to`, (await text(g)).slice(0, 200)); r.ok(`${name}: no errors`, !g.errors.length, g.errors.slice(0, 3)); await g.done();
}
r.end(); srv.close(); old.close(); c.close();
