// Every model of the game, packed and unpacked again, against the file it came from: node tests/pack.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pack } from '../build/pack.mjs';
import { accessor, unpack } from '../src/core/unpack.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/assets');
let bad = 0, before = 0, after = 0;
const no = (file, what, v) => { bad++; console.log('FAIL', file, what, v); };
for (const file of fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.glb')).sort()) {
  const old = fs.readFileSync(path.join(root, file)), small = pack(old), t0 = performance.now();
  const now = Buffer.from(unpack(new Uint8Array(small.buffer.slice(small.byteOffset, small.byteOffset + small.length)))), ms = performance.now() - t0;
  before += old.length;
  after += small.length;
  const n = old.readUInt32LE(12), bin = 28 + n, gltf = JSON.parse(old.subarray(20, 20 + n)), off = {};
  if (now.length !== old.length || !now.subarray(0, bin).equals(old.subarray(0, bin))) no(file, 'head or json differ', [now.length, old.length]);
  const buf = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), A = buf(old), B = buf(now);
  const most = (k, v) => { off[k] = Math.max(off[k] ?? 0, v); };
  const up = new Map(), seams = new Map();
  gltf.nodes.forEach((o, i) => o.children?.forEach((c) => up.set(c, i)));
  gltf.meshes.forEach((m, mesh) => m.primitives.forEach((p) => {
    const x = accessor(gltf, p.indices, A, bin).out, y = accessor(gltf, p.indices, B, bin).out;
    if (x.some((v, i) => v !== y[i])) no(file, 'faces', mesh);
    for (const [name, i] of Object.entries(p.attributes)) {
      const a = accessor(gltf, i, A, bin), b = accessor(gltf, i, B, bin), top = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535, 5126: 1 }[gltf.accessors[i].componentType];
      for (let e = 0; e < a.count; e++) {
        const u = Array.from(a.out.subarray(e * a.step, e * a.step + a.wide), (v) => v / top), v = Array.from(b.out.subarray(e * a.step, e * a.step + a.wide), (w) => w / top);
        if ((name === 'NORMAL' || name === '_GROOM') && Math.hypot(...u) > 1e-3) most(name + ' deg', (Math.acos(Math.min(1, u.reduce((s, w, c) => s + w * v[c], 0) / Math.hypot(...u) / Math.hypot(...v))) * 180) / Math.PI);
        else u.forEach((w, c) => most(name + (name === 'COLOR_0' && c === 3 ? '.a' : ''), Math.abs(w - v[c])));
        if (name === 'COLOR_0') for (let s = 1; s < 20; s++) if (u[3] >= s / 20 !== v[3] >= s / 20) off.crossed = (off.crossed ?? 0) + 1;
        if (name !== 'POSITION') continue;
        // Where two parts touch: the same place in the model, by the node each hangs on.
        const at = [0, 0, 0];
        let turned = false;
        for (let k = gltf.nodes.findIndex((o) => o.mesh === mesh); k !== undefined && k >= 0; k = up.get(k)) {
          (gltf.nodes[k].translation ?? [0, 0, 0]).forEach((w, c) => { at[c] += w; });
          turned ||= !!gltf.nodes[k].rotation || !!gltf.nodes[k].scale;
        }
        if (turned) continue;
        const key = u.map((w, c) => Math.round((w + at[c]) * 2e5)).join(), here = v.map((w, c) => w + at[c]), o = seams.get(key);
        if (!o) seams.set(key, { mesh, u: u.map((w, c) => w + at[c]), here });
        else if (o.mesh !== mesh && o.u.every((w, c) => Math.abs(w - u[c] - at[c]) < 1e-6)) { off.seams = (off.seams ?? 0) + 1; most('seam', Math.max(...here.map((w, c) => Math.abs(w - o.here[c])))); }
      }
    }
  }));
  for (const im of gltf.images ?? []) { const v = gltf.bufferViews[im.bufferView], s = bin + (v.byteOffset ?? 0); if (!old.subarray(s, s + v.byteLength).equals(now.subarray(s, s + v.byteLength))) no(file, 'picture', im.name); }
  // Normals kept in bytes have steps of their own.
  const bytes = gltf.meshes.some((m) => m.primitives.some((p) => gltf.accessors[p.attributes.NORMAL]?.componentType === 5120));
  if (off.crossed || off.POSITION > 2e-4 || off['NORMAL deg'] > (bytes ? 0.5 : 0.4) || off['_GROOM deg'] > 1.3 || off.COLOR_0 > 0.0021 || off['COLOR_0.a'] > 0.0011 || off.TEXCOORD_0 > 5e-5 || off.seam > 1e-6) no(file, 'too far off', '');
  console.log(file.padEnd(22), String(old.length).padStart(8), '->', String(small.length).padStart(7), `${Math.round((small.length / old.length) * 100)}%`.padStart(4), ms.toFixed(1).padStart(6) + ' ms ', Object.entries(off).map(([k, v]) => `${k} ${/seams|crossed/.test(k) ? v : v.toPrecision(2)}`).join('  '));
}
console.log(`${before} -> ${after} bytes`, bad ? `${bad} FAILED` : 'all good');
process.exit(bad ? 1 : 0);
