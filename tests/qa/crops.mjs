// One close picture of every kind of wound at the start of its level, as the player first sees it, with the quest icon beside it. Usage: crops.mjs [level ...]
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const levels = process.argv.slice(2).map(Number), c = await connect(), srv = await serve(), r = new Report('crops'), dir = path.join(SHOTS, 'crops'); fs.mkdirSync(dir, { recursive: true });
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const g = await c.page(srv.url + '?mock=1', 390, 844, { scale: 3, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care(); const seen = new Set();
for (const L of levels.length ? levels : [2, 3, 4, 5, 6, 8, 11, 12, 13, 14, 15, 16, 17, 18, 19, 22, 23, 24, 26, 28, 9]) { await g.start(L); await sleep(1800); const s = await g.st(), q = {};
  for (const e of await g.ev(`[...document.querySelectorAll('.quest')].map((e) => { const i = e.querySelector('img,svg,.icon') ?? e, b = i.getBoundingClientRect(); return [e.dataset.index, b.left, b.top, b.width, b.height]; })`)) q[e[0]] = e;
  const shot = async (n, clip) => { const { data } = await g.s('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 } }); fs.writeFileSync(path.join(dir, n + '.png'), Buffer.from(data, 'base64')); };
  for (const a of s.ailments.filter((x) => x.visit === s.visit && x.screen && x.type !== 'bath')) { const key = a.type + (a.type === 'grime' || a.type === 'goo' || a.type === 'mud' ? L : ''); if (seen.has(key)) continue; seen.add(key); await shot(`${String(L).padStart(2, '0')}_${a.type}`, { x: a.screen[0] * 390 - 52, y: a.screen[1] * 844 - 52, width: 104, height: 104 }); }
  for (const [i, b] of Object.entries(q)) await shot(`icon_${String(L).padStart(2, '0')}_${i}`, { x: b[1], y: b[2], width: b[3], height: b[4] }); r.note(`L${L}`, [s.ailments.filter((x) => x.visit === s.visit).map((a) => a.type), s.quests.map((x) => x.text)]); }
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); await g.done(); r.end(); srv.close(); c.close();
