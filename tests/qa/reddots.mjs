// The eye for rashes (C-10, Q3-2): the red dots a player can see in a picture. Not a test by itself; dots.mjs and rashdots.mjs use it.
/** `d` RGBA of W x H, `u` = picture px in one k px (k = short side / 360, as everywhere here). Red dots within `reach` k px of the middle (21 on paws and ears; 29 on a belly, where the ring is seen from the front), the biggest first:
 * [x, y (0..1), area in k px²]. The toes and the sore skin are pink (green over 0.55 of red), a dot is red (under 0.52), in the old look and in the new one. */
export function redDots(d, W, H, u, reach = 21) {
  const r = Math.max(1, Math.round(u * 0.4)), sum = [0, 1, 2].map(() => new Float64Array((W + 1) * (H + 1)));
  for (let c = 0; c < 3; c++) for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += d[(y * W + x) * 4 + c]; sum[c][(y + 1) * (W + 1) + x + 1] = sum[c][y * (W + 1) + x + 1] + row; } }
  const mean = (c, x, y) => { const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1), s = sum[c], w = W + 1; return (s[y1 * w + x1] - s[y0 * w + x1] - s[y1 * w + x0] + s[y0 * w + x0]) / ((x1 - x0) * (y1 - y0)); };
  const red = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (Math.hypot(x - W / 2, y - H / 2) > reach * u) continue;
    const R = mean(0, x, y), G = mean(1, x, y), B = mean(2, x, y);
    if (R > 130 && G < R * 0.52 && B < R * 0.62) red[y * W + x] = 1;
  }
  const out = [];
  for (let i = 0; i < W * H; i++) if (red[i] === 1) {
    const st = [i]; red[i] = 2; let n = 0, X = 0, Y = 0;
    while (st.length) { const p = st.pop(); n++; X += p % W; Y += (p / W) | 0; for (const q of [p % W ? p - 1 : -1, (p + 1) % W ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < W * H && red[q] === 1) { red[q] = 2; st.push(q); } }
    out.push([X / n, Y / n, n]);
  }
  // hair across a dot cuts it in pieces
  for (let i = 0; i < out.length; i++) for (let j = out.length - 1; j > i; j--) if (Math.hypot(out[i][0] - out[j][0], out[i][1] - out[j][1]) < 4.2 * u) { const [a, b] = [out[i], out[j]], n = a[2] + b[2]; out[i] = [(a[0] * a[2] + b[0] * b[2]) / n, (a[1] * a[2] + b[1] * b[2]) / n, n]; out.splice(j, 1); j = out.length; }
  return out.map(([x, y, n]) => [x / W, y / H, +(n / (u * u)).toFixed(1)]).filter((v) => v[2] >= 1.2).sort((a, b) => b[2] - a[2]);
}
