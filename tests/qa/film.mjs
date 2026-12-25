// Films the pet inside the page: a copy of the canvas right after the game drew it, so nothing is missed and no picture is late. Not a test by itself.
//   page(..., { init: FILM })      await roll(g, { every: 100, box: [x0, y0, x1, y1], w: 260 })      ... play ...      await cut(g, 'folder/name')
// `every` 0 keeps every frame. The HUD is not on the canvas, so it is not in the film. Files: <name>_<ms since roll>.jpg
import fs from 'node:fs'; import path from 'node:path';
import { SHOTS } from './lib.mjs';
export const FILM = `(() => { const R = window.requestAnimationFrame, F = window.__film = { on: null, pics: [], marks: [] }; let lt = 0; window.requestAnimationFrame = (f) => R.call(window, (t) => { f(t); const o = F.on; if (!o || t === lt) return; lt = t; const now = performance.now() - o.t0; if (now < o.next || F.pics.length > 700) return; o.next = o.every ? Math.max(o.next + o.every, now) : 0;
 const s = document.querySelector('canvas#game') ?? document.querySelector('canvas'), [a, b, c, d] = o.box, W = s.width, H = s.height, cv = document.createElement('canvas'); cv.width = o.w; cv.height = Math.round(o.w * ((d - b) * H) / ((c - a) * W)); const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, a * W, b * H, (c - a) * W, (d - b) * H, 0, 0, cv.width, cv.height); F.pics.push([Math.round(now), cv]); }); })();`;
export const roll = (g, { every = 100, box = [0, 0, 1, 1], w = 260 } = {}) => g.ev(`(() => { __film.pics = []; __film.on = { t0: performance.now(), next: 0, every: ${every}, box: ${JSON.stringify(box)}, w: ${w} }; return 1; })()`);
export const clock = (g) => g.ev('Math.round(performance.now() - __film.on.t0)');
export async function cut(g, name) {
  const n = await g.ev('__film.on = null, __film.pics.length'), out = []; fs.mkdirSync(path.dirname(path.join(SHOTS, name)), { recursive: true });
  for (let i = 0; i < n; i += 20) for (const [t, u] of await g.ev(`__film.pics.slice(${i}, ${i + 20}).map(([t, c]) => [t, c.toDataURL('image/jpeg', 0.9)])`)) { const f = path.join(SHOTS, `${name}_${String(t).padStart(5, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); out.push([t, f]); }
  return out;
}
