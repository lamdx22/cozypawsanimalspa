// The face while the eyes are shut tight in real levels: water on the head, breathing out into the mask, asleep on a lost level; pet: the smile under a hand. Look at the pictures, there is no verdict.
// Usage: shut.mjs <rinse|breathe|lose|pet> <tag> <w>x<h> <levels>     Pictures: <QA_SHOTS>/<tag>_<level>_<w>_<nn>.png
import fs from 'node:fs'; import path from 'node:path'; import { connect, serve, sleep, SHOTS } from './lib.mjs'; import { known, toJob } from './r9lib.mjs';
const [how, tag, size, ...ls] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(); fs.mkdirSync(SHOTS, { recursive: true });
for (const n of ls.map(Number)) {
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n), scale: 2 }); await g.care(15000); await sleep(600);
  await g.ev(`void document.head.insertAdjacentHTML('beforeend', '<style>[data-ui=hand]{display:none!important}</style>')`);
  const u = Math.min(w, h) / 360, T = []; let k = 0;
  const film = async (count, gap, clip) => { const got = []; for (let i = 0; i < count; i++) { const t = Date.now(); T.push(t); got.push((await g.s('Page.captureScreenshot', { format: 'png', clip })).data); await sleep(Math.max(0, gap - (Date.now() - t))); } got.forEach((b) => fs.writeFileSync(path.join(SHOTS, `${tag}_${n}_${w}_${String(k++).padStart(2, '0')}.png`), Buffer.from(b, 'base64'))); };
  const face = async () => { const m = (await g.st()).petMouth; return { x: Math.max(0, m[0] * w - 115 * u), y: Math.max(0, m[1] * h - 135 * u), width: 230 * u, height: 175 * u, scale: 1 }; };
  if (how === 'rinse') {
    const bath = async () => (await g.st()).ailments.find((a) => a.type === 'bath' && !a.done);
    if (!(await bath())) await toJob(g, 'rinse'); else for (let i = 0; i < 12 && (await bath())?.stage === 'dirty'; i++) { const b = await bath(); if (b.progress < 1) await g.sweep('sponge'); else { const j = (await g.st()).ailments.find((a) => a.type !== 'bath' && !a.done && a.stage !== 'covered'); if (!j) break; await g.job(j.id); } await sleep(150); }
    const b = await bath(); if (b && b.stage !== 'soapy') { console.log(n, 'not soapy', JSON.stringify(b)); await g.done(); continue; }
    await sleep(400); await g.tool('shower'); const m = (await g.st()).petMouth, clip = await face(), at = await g.over(m[0], m[1] - (95 * u) / h);
    const roll = film(26, 90, clip); await sleep(150); await g.down(...at); for (let i = 0; i < 22; i++) { await g.move(at[0] + (Math.sin(i * 0.9) * 22 * u) / w, at[1] + (Math.cos(i * 0.7) * 8 * u) / h); await sleep(70); } await g.up(); await roll;
  } else if (how === 'breathe') {
    const a = await toJob(g, 'cough'); await sleep(500); const clip = await face(), doing = g.job(a.id); await film(Number(process.env.N ?? 80), 80, clip); await Promise.race([doing, sleep(3000)]);
  } else if (how === 'pet') {
    const m = (await g.st()).petMouth, y = m[1] - (100 * u) / h, clip = await face(), roll = film(24, 100, clip); await sleep(200); await g.down(m[0], y); for (let i = 0; i < 30; i++) { await g.move(m[0] + (Math.sin(i * 0.8) * 30 * u) / w, y); await sleep(60); } await g.up(); await roll;
  } else {
    let wrong = null; const t0 = Date.now(); let roll = null;
    while ((await g.st()).phase === 'care' && Date.now() - t0 < 80000) { const s = await g.st(), open = s.ailments.filter((a) => !a.done && a.screen && a.stage !== 'covered'), tries = wrong ? [wrong] : open.flatMap((a) => s.tools.map((t) => [a.id, t.id])); for (const [id, tool] of tries) { if ((await g.st()).phase !== 'care') break; const a = await g.a(id); if (!a?.screen) { wrong = null; continue; } const c0 = (await g.st()).comfort; await g.tool(tool); await g.hold(...(await g.over(...a.screen)), 900); await sleep(250); if (c0 - (await g.st()).comfort > 0.04) { wrong = [id, tool]; break; } } }
    const s = await g.st(); console.log(n, s.phase); for (let i = 0; i < 6; i++) await film(5, 120, await face());
    await g.shot(`${tag}_${n}_${w}_whole`);
  }
  console.log(n, k, g.errors); await g.done();
}
srv.close(); c.close(); process.exit(0);
