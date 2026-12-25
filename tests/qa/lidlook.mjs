// The eye for Q3-3: where are the eyelids in a picture, and do they have the colour of the fur beside them? Not a test by itself; lids.mjs uses it.
/** `open`, `shut`: pictures (RGBA, W x H) with the eyes open and with the eyes shut; `mouth` in px, `u` = picture px in one k px. The eyes are the two big dark
 * places above the mouth that are light in the pictures with shut eyes. For each: [x, y, r (px), colour of the lid, colour of the fur beside and above it]. */
export function lidLook(open, shut, W, H, mouth, u) {
  const lum = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  const x0 = Math.max(0, Math.round(mouth[0] - 80 * u)), x1 = Math.min(W - 1, Math.round(mouth[0] + 80 * u)), y0 = Math.max(0, Math.round(mouth[1] - 100 * u)), y1 = Math.min(H - 1, Math.round(mouth[1]));
  const px = (x, y) => { const i = (y * W + x) * 4; return [0, 1, 2].map((c) => mid(shut.map((d) => d[i + c]))); }; // drops and the shower head pass by: the middle one of all pictures
  const dark = new Uint8Array(W * H);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * W + x) * 4, a = Math.min(...open.map((d) => lum(d, i))); if (a < 62 && mid(shut.map((d) => lum(d, i))) > a + 38) dark[y * W + x] = 1; }
  const blobs = [];
  for (let i = 0; i < W * H; i++) if (dark[i] === 1) {
    const st = [i]; dark[i] = 2; let n = 0, X = 0, Y = 0;
    while (st.length) { const p = st.pop(); n++; X += p % W; Y += (p / W) | 0; for (const q of [p - 1, p + 1, p - W, p + W]) if (dark[q] === 1) { dark[q] = 2; st.push(q); } }
    blobs.push([X / n, Y / n, n]);
  }
  blobs.sort((a, b) => b[2] - a[2]); const a = blobs[0], b = a && blobs.find((v) => Math.abs(v[0] - a[0]) > 14 * u && Math.abs(v[1] - a[1]) < 14 * u && v[2] > a[2] * 0.3);
  if (!b || a[2] < 40 * u * u) return [];
  const R = Math.sqrt(Math.max(a[2], b[2]) / Math.PI), across = (a[0] + b[0]) / 2;
  return [a, b].sort((p, q) => p[0] - q[0]).map(([cx, cy]) => {
    const lid = [], fur = [], out = cx < across ? -1 : 1;
    for (let y = Math.max(0, Math.floor(cy - 3 * R)); y <= Math.min(H - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - 3 * R)); x <= Math.min(W - 1, cx + 3 * R); x++) {
      const dx = x - cx, dy = y - (cy - 0.15 * R), d = Math.hypot(dx, dy) / R;
      if (d < 0.6) lid.push(px(x, y)); else if (d > 1.75 && d < 2.35 && dy < 0 && dx * out > -0.2 * R) fur.push(px(x, y)); // above and outside: no nose, no cheek, no other eye
    }
    return { x: cx, y: cy, r: R, lid: [0, 1, 2].map((c) => mid(lid.map((v) => v[c]))), fur: [0, 1, 2].map((c) => mid(fur.map((v) => v[c]))) };
  });
}
