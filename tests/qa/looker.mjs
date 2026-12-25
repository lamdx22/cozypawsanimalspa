// R-13 (and R-08): a hand that only LOOKS. After every stroke it lifts, takes a picture, finds the place that still looks undone and wipes that. It never
// reads `todo` or `progress` to choose; they are written down for the report. Usage: looker.mjs <level> <w>x<h> [speed px/s] [wide|again] [limit s]
//   wide   nothing left to see: broad strokes all over      again   nothing left to see: keeps rubbing the place it took last
// The eye (new in round 3): first the level is played once by the standard hand and filmed after every step, eight pictures each, so that breathing, the
// swing of the ears and the mood are in them. The picture is cut in cells of 4x4 px (2.5x2.5 held sideways, taken at density 2 as phones do) and each takes the mean colour of 3x3 cells (a person sees a patch, not a
// hair). A cell looks undone when it is further than 28 (of 441) from all "done" pictures within 8 px and nearer to an undone one, or further than 45 from all
// done ones (the gold hint). It counts as SEEN when at least 12x12 px of such cells hang together. Round 2 asked for 35% of a box of 44x32 px and so missed
// ears, tail and arms, which are narrower than that box.
// Round 5: the eye does not look at the face (it moves) nor around caked dirt, so a wet cheek or a dry arm beside the mud was "nothing" to it while a person sees the gold band run over it.
// When it finds nothing, it now looks at the WHOLE pet for gold: yellower by 22 than every picture of the film, done or undone. That counts as seen, and the hand goes there.
// Known limit: on the rabbit (level 23) the ears swing further than the film shows, so foam or wet hair on them can still be "nothing". A red run in the style `again` is only a bug when the pictures say so: look at them.
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, SHOTS } from './lib.mjs';
const [level = '1', size = '390x844', speed = '700', style = 'wide', limit = '60'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), v = Number(speed), LIM = Number(limit);
const BOXES = { p1: [0.11, 0.89, 0.285, 0.69], p4: [0.16, 0.83, 0.285, 0.705], p14: [0.18, 0.9, 0.285, 0.73], p23: [0.16, 0.84, 0.225, 0.79], p28: [0.16, 0.84, 0.285, 0.705], l1: [0.355, 0.645, 0.235, 0.91], l4: [0.38, 0.615, 0.25, 0.915], l14: [0.393, 0.635, 0.265, 0.93], l23: [0.405, 0.59, 0.26, 0.93], l28: [0.38, 0.615, 0.25, 0.92] }; for (const n of [12, 19]) for (const q of ['p', 'l']) BOXES[q + n] = BOXES[q + 14]; // a kitten as well
const B = BOXES[(w > h ? 'l' : 'p') + level] ?? BOXES[w > h ? 'l1' : 'p1'], P = { x0: B[0], x1: B[1], y0: B[2], y1: B[3] };
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'treat'], init = `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};`;
const c = await connect(), srv = await serve(), r = new Report(`looker L${level} ${size} ${v}px/s ${style}`);
const eye = await c.page('about:blank', 200, 200, { skip: true }), S = w > h ? 2.5 : 4 /* held sideways the pet is only 200 px wide */, W = Math.floor(w / S), H = Math.floor(h / S);
await eye.ev(`(async () => {
  const W = ${W}, H = ${H}, cv = new OffscreenCanvas(W, H), cx = cv.getContext('2d', { willReadFrequently: true }), box = ${JSON.stringify(P)};
  const read = async (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i); const im = await createImageBitmap(new Blob([u]), { resizeWidth: W, resizeHeight: H, resizeQuality: 'medium' }); cx.drawImage(im, 0, 0); return cx.getImageData(0, 0, W, H).data; };
  const refs = {}; window.addRef = async (k, b) => { (refs[k] ??= []).push(await read(b)); return refs[k].length; };
  const inBox = (x, y, m = 0.01) => x > (box.x0 - m) * W && x < (box.x1 + m) * W && y > (box.y0 - m) * H && y < (box.y1 - m / 2) * H;
  window.coat = () => { // foam is white: that is the coat; what it closes in (the face) belongs to the pet, but is not looked at
    const m = new Uint8Array(W * H); for (const f of refs.soapy) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, lo = Math.min(f[i], f[i + 1], f[i + 2]), hi = Math.max(f[i], f[i + 1], f[i + 2]); if (lo > 165 && hi - lo < 48 && inBox(x, y)) m[y * W + x]++; }
    // foam and water of the tub look the same before and after; hair changes from dusty to wet or from wet to dry. White or bluish and bright while the pet is dirty = tub
    const mean = (k, q) => { const o = [0, 0, 0]; for (const f of refs[k]) for (let j = 0; j < 3; j++) o[j] += f[q * 4 + j] / refs[k].length; return o; }, far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const half = 2, coat = m.map((q, i) => { if (q < half) return 0; const a = mean('dirty', i), b = mean('wet', i), c = mean('dry', i); const lum = (a[0] + a[1] + a[2]) / 3, tub = (Math.min(...a) > 165 && Math.max(...a) - Math.min(...a) < 48) || (a[2] >= a[0] - 2 && lum > 140), low = ((i / W) | 0) > (box.y0 + (box.y1 - box.y0) * 0.72) * H; return Math.max(far(a, b), far(b, c)) > 24 && !(tub && low) ? 1 : 0; }), out = new Uint8Array(W * H), st = []; for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
    while (st.length) { const q = st.pop(); if (q < 0 || q >= W * H || out[q] || coat[q]) continue; out[q] = 1; const x = q % W; if (x) st.push(q - 1); if (x < W - 1) st.push(q + 1); st.push(q - W, q + W); }
    window.PET = out.map((q) => (q ? 0 : 1)); const face = []; for (let y = (box.y0 + (box.y1 - box.y0) * 0.2) * H | 0; y < (box.y0 + (box.y1 - box.y0) * 0.66) * H; y++) for (let x = 0; x < W; x++) if (PET[y * W + x] && !coat[y * W + x]) face.push([x, y]);
    window.M = coat.map((q, i) => (q && coat[i - 1] && coat[i + 1] && coat[i - W] && coat[i + W] ? 1 : 0)); for (const [x, y] of face) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) M[(y + j) * W + x + i] = 0;
    return [coat.reduce((a, b) => a + b, 0), PET.reduce((a, b) => a + b, 0), M.reduce((a, b) => a + b, 0)]; };
  // mean colour of 3x3 cells: a person sees a patch, not a hair
  const soft = (f) => { const o = new Float32Array(W * H * 3); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) for (let j = 0; j < 3; j++) { let t = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) t += f[((y + v) * W + x + u) * 4 + j]; o[(y * W + x) * 3 + j] = t / 9; } return o; };
  window.softRefs = () => { window.SR = {}; for (const k in refs) SR[k] = refs[k].map(soft); return 1; };
  const near = (a, q, list, R) => { const x = q % W, y = (q / W) | 0, i = q * 3; let best = 1e9; for (const f of list) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue; const j = (Y * W + X) * 3, d = (a[i] - f[j]) ** 2 + (a[i + 1] - f[j + 1]) ** 2 + (a[i + 2] - f[j + 2]) ** 2; if (d < best) best = d; } return Math.sqrt(best); };
  window.look = async (stage, b, holes, todo, banned) => { const raw = await read(b), a = soft(raw), next = { dirty: 'soapy', soapy: 'wet', wet: 'dry' }[stage], done = SR[next], und = SR[stage], u = new Uint8Array(W * H), blocked = (q) => holes.some((o) => Math.hypot(q % W - o[0], ((q / W) | 0) - o[1]) < o[2]); let n = 0, all = 0;
    for (let q = 0; q < W * H; q++) { if (!M[q] || blocked(q) || banned.some((o) => Math.hypot(q % W - o[0], ((q / W) | 0) - o[1]) < 7)) continue; { const r = raw[q * 4], g = raw[q * 4 + 1], b = raw[q * 4 + 2]; if (r > 205 && g > 105 && g < 185 && r - g > 50 && g - b > -8 && g - b < 45) continue; } all++; /* the pink wall, where an ear was a moment ago */ const d = near(a, q, done, 2); if (d <= 28 || (d <= 45 && near(a, q, und, 2) >= d)) continue; u[q] = 1; n++; }
    // opened with a 3x3 block, then the pieces that hang together
    const core = new Uint8Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += u[(y + j) * W + x + i]; if (s >= 9) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) core[(y + j) * W + x + i] = 1; }
    const seen = new Uint8Array(W * H), spots = []; for (let q = 0; q < W * H; q++) if (core[q] && !seen[q]) { const st = [q], c = []; seen[q] = 1; while (st.length) { const p = st.pop(); c.push(p); for (const o of [p - 1, p + 1, p - W, p + W]) if (core[o] && !seen[o]) { seen[o] = 1; st.push(o); } } spots.push(c); }
    spots.sort((p, q) => q.length - p.length);
    const looks = todo.map(([tx, ty]) => { const x = Math.round(tx * W), y = Math.round(ty * H); let c = 0, best = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { c += u[(y + j) * W + x + i] ?? 0; best = Math.max(best, core[(y + j) * W + x + i] ?? 0); } return best ? 2 : c >= 5 ? 1 : 0; });
    if (!spots.length) { // the gold band, on the face and beside the mud too
      const g = new Uint8Array(W * H), refs = [...done, ...und], tone = (f, i) => f[i] - f[i + 2]; for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const q = y * W + x; if (!(PET[q] || PET[q - 3] || PET[q + 3] || PET[q - 3 * W] || PET[q + 3 * W]) /* foam stands out over the fur */ || !inBox(x, y) || banned.some((o) => Math.hypot(x - o[0], y - o[1]) < 7)) continue; const t = tone(a, q * 3), lum = a[q * 3] + a[q * 3 + 1] + a[q * 3 + 2]; if (t < 40 || lum < 180 || a[q * 3] - a[q * 3 + 1] > 45 /* the pink wall beside an ear that swings, not gold */) continue; let most = -1e9; for (const f of refs) for (let v = -2; v <= 2; v++) for (let o = -2; o <= 2; o++) most = Math.max(most, tone(f, ((y + v) * W + x + o) * 3)); if (t > most + 22) g[q] = 1; }
      const seen = new Uint8Array(W * H); for (let q = 0; q < W * H; q++) if (g[q] && !seen[q]) { const st = [q], c = []; seen[q] = 1; while (st.length) { const p = st.pop(); c.push(p); for (const o of [p - 1, p + 1, p - W, p + W]) if (g[o] && !seen[o]) { seen[o] = 1; st.push(o); } } if (c.length * ${S * S} >= 144) spots.push(c); } spots.sort((p, q) => q.length - p.length); if (spots.length) looks.push('gold');
    }
    const top = spots[0]; if (!top) return { n, all, area: 0, looks };
    // the hand goes for the widest row of the biggest place
    const rows = {}; for (const p of top) (rows[(p / W) | 0] ??= []).push(p % W); const ys = Object.keys(rows).map(Number).sort((p, q) => p - q), my = ys[ys.length >> 1], band = ys.filter((y) => Math.abs(y - my) <= 2).flatMap((y) => rows[y]);
    return { n, all, area: top.length, spots: spots.length, looks, y: (my + 0.5) / H, x0: Math.min(...band) / W, x1: (Math.max(...band) + 1) / W }; };
  window.maskPic = async () => { const o = new OffscreenCanvas(W, H), x = o.getContext('2d'), d = x.createImageData(W, H), f = refs.dirty[0]; for (let q = 0; q < W * H; q++) for (let j = 0; j < 4; j++) d.data[q * 4 + j] = j === 3 ? 255 : M[q] ? (j === 1 ? 255 : f[q * 4 + j] * 0.6) : f[q * 4 + j]; x.putImageData(d, 0, 0); const b = new Uint8Array(await (await o.convertToBlob()).arrayBuffer()); let t = ''; for (const c of b) t += String.fromCharCode(c); return btoa(t); };
  window.onPet = (pts) => pts.map(([x, y]) => PET[Math.floor(y * H) * W + Math.floor(x * W)] ?? 0);
  return 1; })()`);
const HEAVY = ['mud', 'grime'], PULL = ['leaf', 'thorn', 'burr'];
/** What the tray asks for before the sponge: pull what sticks, brush the mud. */
const before = async (g) => { await g.toBath(); const s = await g.st(); for (const a of s.ailments.filter((x) => x.visit === s.visit && [...PULL, 'mud'].includes(x.type))) await g.job(a.id); await sleep(1500); };
const grime = async (g) => { const s = await g.st(); for (const a of s.ailments.filter((x) => x.visit === s.visit && x.type === 'grime' && !x.done)) await g.job(a.id); };
const jpeg = async (g) => (await g.s('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data;
{ // the film: what undone and done look like
  const g = await c.page(srv.url + '?mock=1&level=' + level, w, h, { init, scale: w > h ? 2 : 1 }); await g.care(); await before(g); await g.tool('sponge'); const film = async (k) => { for (let i = 0; i < 8; i++) { await eye.ev(`addRef(${JSON.stringify(k)}, ${JSON.stringify(await jpeg(g))})`); await sleep(230); } };
  await film('dirty'); await g.sweep('sponge'); await sleep(700); await film('soapy'); await grime(g); await sleep(700); await film('soapy'); await g.sweep('shower'); await sleep(800); await film('wet'); await g.sweep('dryer'); await sleep(1200); await film('dry'); await g.shot(`ref_${level}_${w}_dry`); await g.done();
}
r.note('coat, pet, looked at (cells)', await eye.ev('coat()')); await eye.ev('softRefs()'); fs.writeFileSync(path.join(SHOTS, `mask_${level}_${w}.png`), Buffer.from(await eye.ev('maskPic()'), 'base64'));
const g = await c.page(srv.url + '?mock=1&level=' + level, w, h, { init, scale: w > h ? 2 : 1 }); await g.care(); await before(g);
const dir = path.join(SHOTS, `look_${level}_${w}_${v}_${style}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const notes = [], out = {}; let n = 0;
for (const [stage, tool] of [['dirty', 'sponge'], ['soapy', 'shower'], ['wet', 'dryer']]) {
  { const t = Date.now(); while ((await g.st()).ailments.find((q) => q.type === 'bath').stage !== stage && Date.now() - t < 5000) await sleep(100); const z = await g.st(); if (z.ailments.find((q) => q.type === 'bath').stage !== stage) { r.ok(`${tool}: its step begins`, false, z.ailments.map((q) => `#${q.id} ${q.type} ${q.stage} ${q.done ? 'done' : q.progress} at ${q.screen}`)); await g.shot(`look_${level}_${w}_stuck`); break; } }
  await g.tool(tool); const t0 = Date.now(), sec = () => (Date.now() - t0) / 1000, rows = []; let blind = 0, longest = 0, run = 0, i = 0, rub = 0, down = 0, last = null, fell = 0, best = 0, wideFrom = null, banned = [], same = 0, lastAt = null;
  for (;;) {
    const s = await g.st(), b = s.ailments.find((a) => a.type === 'bath'); if (b.stage !== stage || b.progress >= 1 || sec() > LIM) break; if (b.progress < best - 0.005) fell++; best = Math.max(best, b.progress);
    banned = banned.filter((o) => o.until > i); const pic = await jpeg(g), holes = s.ailments.filter((a) => HEAVY.includes(a.type) && a.visit === s.visit && !a.done && a.screen) /* the other wounds are in the film too */.map((a) => [a.screen[0] * W, a.screen[1] * H, (g.k * (HEAVY.includes(a.type) ? 44 : 30)) / S]);
    const e = await eye.ev(`look(${JSON.stringify(stage)}, ${JSON.stringify(pic)}, ${JSON.stringify(holes)}, ${JSON.stringify(b.todo)}, ${JSON.stringify(banned.map((o) => o.p))})`), nothing = !e.area, t1 = sec();
    notes.push({ n, stage, t: +t1.toFixed(2), rub: +rub.toFixed(2), p: +b.progress.toFixed(4), todo: b.todo, looks: e.looks, area: Math.round(e.area * S * S), share: +(e.n / e.all).toFixed(3), at: nothing ? null : [e.x0, e.x1, e.y] });
    fs.writeFileSync(path.join(dir, `${String(n++).padStart(3, '0')}_${stage}_t${t1.toFixed(1)}_${b.progress.toFixed(2)}_${nothing ? 'NOTHING' : Math.round(e.area * S * S)}.jpg`), Buffer.from(pic, 'base64'));
    const pad = (g.k * 14) / w, min = (g.k * 60) / w; let a, z, y;
    if (!nothing) { const c = [((e.x0 + e.x1) / 2) * W, e.y * H]; same = lastAt && Math.hypot(c[0] - lastAt[0], c[1] - lastAt[1]) < 4 ? same + 1 : 0; lastAt = c; if (same >= 2) { banned.push({ p: c, until: i + 9 }); same = 0; } } /* rubbed three times and it looks the same: a person goes on elsewhere and comes back later */
    if (!nothing) { a = Math.max(P.x0, e.x0 - pad); z = Math.min(P.x1, e.x1 + pad); y = e.y; wideFrom = null; } else if (style === 'again' && last) [a, z, y] = last; else { wideFrom ??= i; const j = i - wideFrom; y = P.y0 + (P.y1 - P.y0) * (0.08 + 0.84 * ((j * 0.382) % 1)); a = P.x0; z = P.x1; }
    if (z - a < min) { const m = (a + z) / 2; a = Math.max(0.02, m - min / 2); z = Math.min(0.98, m + min / 2); }
    last = [a, z, y]; const d = i++ % 2, ms = Math.max(90, (((z - a) * w) / v) * 1000), pts = Array.from({ length: 12 }, (_, q) => [a + ((z - a) * (q + 0.5)) / 12, y]), on = (await eye.ev(`onPet(${JSON.stringify(pts)})`)).reduce((p, q) => p + q, 0) / 12;
    await g.wipe([[d ? z : a, y], [d ? a : z, y]], ms); down += ms / 1000; rub += (ms / 1000) * on; await sleep(120);
    const dt = sec() - t1; if (nothing) { blind += dt; run += dt; longest = Math.max(longest, run); } else run = 0; rows.push(`${b.progress.toFixed(2)}${nothing ? '*' : ':' + Math.round(e.area * S * S)}`);
  }
  const end = await g.a(0), over = (await g.st()).ailments.find((a) => a.type === 'bath'), done = over.stage !== stage || over.progress >= 1;
  out[stage] = { done, sec: +sec().toFixed(1), rub: +rub.toFixed(1), down: +down.toFixed(1), strokes: i, blind: +blind.toFixed(1), longest: +longest.toFixed(1), fell };
  r.ok(`${tool}: done within 14 s of rubbing, never 2 s with nothing to see, no fall`, done && rub <= 14 && longest <= 2 && !fell, out[stage]);
  // the other way round: the places the game still wants, do they look undone? 2 = clearly, 1 = a little, 0 = not at all
  const q = notes.filter((o) => o.stage === stage); r.note('progress(* nothing seen, else px² of the biggest place)', rows.join(' ')); r.note('the wanted points in the last pictures (2 clear, 1 weak, 0 not seen)', q.slice(-4).map((o) => `p${o.p}: ${o.looks.join('')}`).join(' | '));
  if (!done) break; await sleep(500); await grime(g); await sleep(900);
}
fs.writeFileSync(path.join(dir, 'notes.json'), JSON.stringify({ level, w, h, v, style, P, out, notes }));
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); await g.done(); r.end(); srv.close(); c.close();
