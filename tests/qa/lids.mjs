// Q3-3: while the head is rinsed the pet shuts its eyes: do the lids have the colour of the wet fur beside them? In build 07 they stay dry and light.
// Usage: lids.mjs <level 14|23|1|4> <w>x<h>      Pictures: <QA_SHOTS>/lids/<level>_<w>_{open,shut,found}.png; look at them too, the numbers only say "alike".
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
import { lidLook } from './lidlook.mjs';
const [level = '14', size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), S = 2, LIGHT = 0.18, FAR = 45; // how much lighter or darker, and how far in RGB, a lid may be
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`lids L${level} ${size}`), dir = path.join(SHOTS, 'lids'); fs.mkdirSync(dir, { recursive: true });
const eye = await c.page('about:blank', 200, 200, { skip: true });
await eye.ev(`${lidLook}; window.lids = async (A, B, mouth, u) => {
  const read = async (b64) => { const bin = atob(b64), q = new Uint8Array(bin.length); for (let i = 0; i < q.length; i++) q[i] = bin.charCodeAt(i); const im = await createImageBitmap(new Blob([q])), cv = new OffscreenCanvas(im.width, im.height), x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return { cv, x, W: im.width, H: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
  const a = [], b = []; for (const p of A) a.push(await read(p)); for (const p of B) b.push(await read(p));
  const o = lidLook(a.map((q) => q.d), b.map((q) => q.d), a[0].W, a[0].H, mouth, u), { cv, x } = b.at(-1); x.lineWidth = 2;
  for (const e of o) for (const [m, col] of [[0.6, '#0060ff'], [1.75, '#00c000'], [2.35, '#00c000']]) { x.strokeStyle = col; x.beginPath(); x.arc(e.x, e.y - 0.15 * e.r, m * e.r, 0, 7); x.stroke(); }
  const z = new Uint8Array(await (await cv.convertToBlob()).arrayBuffer()); let t = ''; for (let i = 0; i < z.length; i += 8192) t += String.fromCharCode(...z.subarray(i, i + 8192)); return [o, btoa(t)]; }; 1`);
const g = await c.page(srv.url + '?mock=1&level=' + level, w, h, { scale: S, init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
for (const a of (await g.st()).ailments.filter((x) => x.visit === 0 && ['leaf', 'thorn', 'burr', 'mud'].includes(x.type))) await g.job(a.id);
await g.sweep('sponge'); await sleep(900); for (const a of (await g.st()).ailments.filter((x) => x.visit === 0 && x.type === 'grime' && !x.done)) await g.job(a.id);
const pic = async () => (await g.s('Page.captureScreenshot', { format: 'png' })).data, save = (name, b64) => fs.writeFileSync(path.join(dir, `${level}_${w}_${name}.png`), Buffer.from(b64, 'base64'));
const m = (await g.st()).petMouth, X = (n) => (n * g.k) / w, Y = (n) => (n * g.k) / h, open = [], shut = [];
await g.tool('shower'); await g.down(...(await g.over(m[0] - X(50), m[1] - Y(108)))); // the whole face first, slowly enough to be wet everywhere
for (const [i, dy] of [108, 85, 62, 40, 22, 40, 62, 85].entries()) await g.go([await g.over(m[0] + (i % 2 ? -1 : 1) * X(50), m[1] - Y(dy))], 420);
await g.up(); await sleep(1100);
for (let i = 0; i < 5; i++) { open.push(await pic()); await sleep(170); } // face wet, eyes open again; a blink cannot be in all five
const ends = await g.overAll([1, -1].map((q) => [m[0] + q * X(34), m[1] - Y(88)])); await g.down(...ends[1]); let live = true;
const rub = (async () => { for (let i = 0; live; i++) await g.go([ends[i % 2]], 330); })();
await sleep(1300); for (let i = 0; i < 7; i++) { shut.push(await pic()); await sleep(110); } live = false; await rub; await g.up();
const m2 = (await g.st()).petMouth, [o, found] = await eye.ev(`lids(${JSON.stringify(open)}, ${JSON.stringify(shut)}, ${JSON.stringify([m2[0] * w * S, m2[1] * h * S])}, ${g.k * S})`);
save('open', open.at(-1)); save('shut', shut.at(-1)); save('found', found);
r.ok('both eyes found, and shut under the water', o.length === 2, o.length === 2 ? '' : 'not found: judge by the pictures (a panda has dark lids in dark patches)');
const lum = (v) => 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2];
for (const [i, e] of o.entries()) { const ratio = lum(e.lid) / lum(e.fur), far = Math.hypot(...e.lid.map((v, j) => v - e.fur[j])); r.ok(`${i ? 'right' : 'left'} lid has the colour of the wet fur beside it`, Math.abs(ratio - 1) <= LIGHT && far <= FAR, { lid: e.lid, fur: e.fur, lidToFurLight: +ratio.toFixed(2), rgbDistance: Math.round(far) }); }
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); await g.done(); r.end(); srv.close(); c.close();
