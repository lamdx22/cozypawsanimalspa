// C-10, Q2-2 and Q3-2 by eye: are the red dots that can be SEEN the places that are COUNTED? Before every tap a new picture; the biggest red dot that was not
// tapped yet gets one tap. The places come from the picture only; `progress` is read to see whether the tap was worth something.
// Usage: dots.mjs <level 22|16> <w>x<h> [dot|tube] [tap ms 90]
//   dot    the finger comes down right on the dot, as before      tube   the tip of the tube is brought to the dot (from build 08 on it floats above the finger)
// Equal numbers are not enough: one place hidden behind a toe and one dot that is only paint make seven and seven. So every dot of the first picture has to
// earn one place, and nothing may be left when no red is left. Written for each wound:
//   seen      red dots in the first picture          counted   places the game counts (1 / what one tap adds)
//   paint     tapped, and nothing was added          faded     never tapped: gone together with a neighbour that got its cream
//   unseen    places still missing when nothing red is left    elsewhere   the tap was worth something, but its own dot is still red: another place got the cream
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
import { redDots } from './reddots.mjs';
const [level = '22', size = '540x960', how = 'dot', tapMs = '90'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), L = Number(level);
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`dots L${L} ${size} ${how}`), dir = path.join(SHOTS, 'dots'); fs.mkdirSync(dir, { recursive: true });
const HALF = 30, SAME = 4.2; // k px: half the side of a picture, and how near two dots are the same one
const eye = await c.page('about:blank', 200, 200, { skip: true });
await eye.ev(`${redDots}; window.find = async (b64, reach) => {
  const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < u8.length; i++) u8[i] = bin.charCodeAt(i);
  const im = await createImageBitmap(new Blob([u8])), W = im.width, H = im.height, cv = new OffscreenCanvas(W, H), x = cv.getContext('2d'), u = W / ${2 * HALF}; x.drawImage(im, 0, 0);
  const D = redDots(x.getImageData(0, 0, W, H).data, W, H, u, reach); x.strokeStyle = '#0060ff'; x.fillStyle = '#0060ff'; x.lineWidth = 2; x.font = '16px sans-serif';
  D.forEach(([X, Y], i) => { x.beginPath(); x.arc(X * W, Y * H, 3 * u, 0, 7); x.stroke(); x.fillText(i + 1, X * W + 3 * u, Y * H - 2 * u); });
  const b = new Uint8Array(await (await cv.convertToBlob()).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return [D, btoa(t)]; }; 1`);
const g = await c.page(`${srv.url}?mock=1&level=${L}`, w, h, { scale: 2, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
if (L === 22) { await g.job(0); await g.job(0); } else { await g.play({ limit: 90, onStep: async () => { if ((await g.st()).ailments.filter((a) => a.visit === 0 && !a.done).length === 0) throw new Error('over'); } }).catch(() => {}); await g.until('__COZY__.state().visit === 1 && __COZY__.state().phase === "care"', 15000); }
await sleep(1900); await g.tool('ointment'); const k = g.k, R = HALF * k;
/** Red dots now, in k px from the middle of the wound, so that they can be told apart while the pet moves. */
const look = async (id, tag) => {
  const at = await g.near(id), reach = (await g.a(id)).part === 'body' ? 29 : 21, clip = { x: at[0] * w - R, y: at[1] * h - R, width: 2 * R, height: 2 * R, scale: 2 }, { data } = await g.s('Page.captureScreenshot', { format: 'png', clip });
  const [D, pic] = await eye.ev(`find(${JSON.stringify(data)}, ${reach})`); if (tag) { fs.writeFileSync(path.join(dir, `${L}_${w}_${id}_${how}_${tag}.png`), Buffer.from(data, 'base64')); fs.writeFileSync(path.join(dir, `${L}_${w}_${id}_${how}_${tag}_found.png`), Buffer.from(pic, 'base64')); }
  return D.map(([x, y, n]) => ({ x: (x - 0.5) * 2 * HALF, y: (y - 0.5) * 2 * HALF, n }));
};
const same = (p, q, d = SAME) => Math.hypot(p.x - q.x, p.y - q.y) < d;
for (const id of (await g.st()).ailments.filter((a) => a.type === 'rash' && !a.done).map((a) => a.id)) {
  const first = await look(id, '00'), tapped = [], part = (await g.a(id)).part; let step = 0, D = first, elsewhere = 0;
  for (let n = 1; n < 20; n++) {
    const a = await g.a(id); if (a.done) break;
    let p = D.find((q) => !tapped.some((t) => same(t, q)));
    for (let i = 0; !p && i < 5; i++) { await sleep(600); D = await look(id, `wait${i}`); p = D.find((q) => !tapped.some((t) => same(t, q))); } /* the last one may be half behind cream; the pet moves and shows it again */
    if (!p) break;
    const at = await g.near(id), to = [at[0] + (p.x * k) / w, at[1] + (p.y * k) / h];
    await g.tap(...(how === 'tube' ? await g.over(...to) : to), Number(tapMs)); await sleep(650);
    const z = await g.a(id), gain = z.done ? 1 - a.progress : z.progress - a.progress; if (gain > 0.01 && !step) step = gain;
    D = z.done ? [] : await look(id, String(n).padStart(2, '0')); const still = D.some((q) => same(q, p)); if (gain > 0.01 && still) elsewhere++;
    tapped.push({ ...p, gain: +gain.toFixed(3), still });
  }
  await sleep(1200); const end = await g.a(id), counted = step ? Math.round(1 / step) : null, paint = tapped.filter((t) => t.gain < 0.01).length, faded = first.filter((p) => !tapped.some((t) => same(t, p, SAME + 1))).length;
  const unseen = end.done ? 0 : counted === null ? null : Math.round((1 - end.progress) * counted), info = { seen: first.length, counted, paint, faded, unseen, elsewhere, taps: tapped.map((t) => `${t.x.toFixed(0)},${t.y.toFixed(0)} area ${t.n} ${t.gain ? '+' + t.gain : 'NOTHING'}${t.still ? ' still red' : ''}`).join(' | ') };
  if (!end.done) await look(id, 'zz');
  r.ok(`L${L} id ${id} (${part}): the dots seen are the places counted`, first.length === counted && !paint && !faded && unseen === 0, info);
  r.ok(`L${L} id ${id} (${part}): tapping every red dot once finishes it`, end.done && !paint && !elsewhere, end.done ? 'done' : `stops at ${end.progress}`);
}
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); await g.done(); r.end(); srv.close(); c.close();
