// Squeezes the models on their way into dist/index.html; src/core/unpack.ts, which describes the format, undoes it in the game.
// The files in src/assets stay as they are, and `npm run dev` reads them as they are.
import fs from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { accessor, PACK } from '../src/core/unpack.ts';

/** Steps to the unit a place is rounded to, at most; a room as wide as 10 units gets what still fits into 16 bits. */
const GRID = 16384;
/** Steps from the middle of the octahedron to a corner: half a step is a tenth of a degree, and four tenths for hair. */
const NORMAL = 511, GROOM = 127;
/** Of COLOR_0 in 16 bits: red, green and blue, and how long the hair is. Every twentieth of it stays exactly what it was. */
const COLOR = 255, LENGTH = 1020;
const UV = 16383;
/** The game asks whether hair is shorter than so much: no length may end up on the other side of one of these. */
const STEPS = Array.from({ length: 19 }, (_, i) => (i + 1) / 20);

/** Where a mesh stands in the model, or null when it is turned or scaled as well. */
function standing(gltf, mesh) {
  const up = new Map(), at = [0, 0, 0];
  gltf.nodes.forEach((n, i) => n.children?.forEach((c) => up.set(c, i)));
  const users = gltf.nodes.map((n, i) => (n.mesh === mesh ? i : -1)).filter((i) => i >= 0);
  if (users.length !== 1) return null;
  for (let i = users[0]; i !== undefined; i = up.get(i)) {
    const { translation: t = [0, 0, 0], rotation: r = [0, 0, 0, 1], scale: s = [1, 1, 1], matrix } = gltf.nodes[i];
    if (matrix || r.slice(0, 3).some((x) => x) || s.some((x) => x !== 1)) return null;
    t.forEach((x, c) => { at[c] += x; });
  }
  return at;
}

/** Rounds places; one that was given a step already gives it to all that lie on it, also when the last digit differs. */
function snapper(by) {
  const near = 2e-6, cell = 1e-4, seen = new Map();
  return (p) => {
    const lo = p.map((x) => Math.floor((x - near) / cell)), hi = p.map((x) => Math.floor((x + near) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const hit = seen.get(`${x} ${y} ${z}`)?.find((o) => o.p.every((v, c) => Math.abs(v - p[c]) <= near));
      if (hit) return hit.q;
    }
    const q = p.map((x) => Math.round(x * by)), key = p.map((x) => Math.floor(x / cell)).join(' ');
    if (!seen.has(key)) seen.set(key, []);
    seen.get(key).push({ p, q });
    return q;
  };
}

const octahedron = ([x, y, z], by) => {
  if (Math.hypot(x, y, z) < 1e-3) return [2 * by, 0];
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z), u = x / s, v = y / s;
  return (z < 0 ? [(1 - Math.abs(v)) * (u >= 0 ? 1 : -1), (1 - Math.abs(u)) * (v >= 0 ? 1 : -1)] : [u, v]).map((k) => Math.round(k * by));
};

const length = (a) => {
  const q = Math.round((a / 65535) * LENGTH), mul = 65535 / LENGTH, same = (k) => STEPS.every((s) => a / 65535 >= s === Math.round(k * mul) / 65535 >= s);
  return [q, q + 1, q - 1].find(same) ?? q;
};

/** @param {Uint8Array} glb @returns {Buffer} */
export function pack(glb) {
  const file = Buffer.from(glb), jsonAt = 20, json = file.subarray(jsonAt, jsonAt + file.readUInt32LE(12)), gltf = JSON.parse(json), bin = jsonAt + json.length + 8;
  const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.length), sets = new Map(), done = new Set();
  const read = (i) => {
    const { out, step, wide, count } = accessor(gltf, i, buffer, bin);
    return Array.from({ length: count }, (_, e) => Array.from(out.subarray(e * step, e * step + wide)));
  };
  /** Rows of whole numbers for a set; sets with the same `key` are one stream. */
  const put = (key, set, i, rows, at) => {
    if (!sets.has(key)) sets.set(key, { ...set, of: [], rows: [] });
    const s = sets.get(key);
    s.of.push(at ? [i, at] : [i]);
    s.rows.push(...rows);
    done.add(i);
  };

  const parts = gltf.meshes.flatMap((m, mesh) => m.primitives.map((p) => ({ mesh, ...p })));
  const places = parts.map((p) => ({ i: p.attributes.POSITION, at: standing(gltf, p.mesh) ?? [0, 0, 0] })).filter((x, k, all) => all.findIndex((o) => o.i === x.i) === k);
  const world = places.map(({ i, at }) => read(i).map((p) => p.map((x, c) => x + at[c])));
  const by = Math.min(GRID, Math.floor(32000 / world.reduce((most, w) => w.reduce((m, p) => Math.max(m, ...p.map(Math.abs)), most), 0))), snap = snapper(by);
  places.forEach(({ i, at }, k) => put('at', { as: 'grid', n: 3, by }, i, world[k].map(snap), at));

  for (const { attributes, indices } of parts) {
    for (const [name, i] of Object.entries(attributes)) {
      if (done.has(i)) continue;
      const { componentType: type, type: shape } = gltf.accessors[i], rows = read(i), wide = rows[0].length, one = Array(wide).fill(1);
      if (name === 'NORMAL' || name === '_GROOM') {
        const steps = name === 'NORMAL' ? NORMAL : GROOM;
        put(name, { as: 'unit', n: 2, by: steps }, i, rows.map((v) => octahedron(v, steps)));
      } else if (name === 'COLOR_0' && type === 5123 && wide === 4) {
        put(name, { as: 'plain', n: 4, mul: [257, 257, 257, 65535 / LENGTH] }, i, rows.map(([r, g, b, a]) => [r, g, b].map((x) => Math.round((x / 65535) * COLOR)).concat(length(a))));
      } else if (name === 'TEXCOORD_0' && type === 5123) {
        put(name, { as: 'plain', n: 2, mul: [65535 / UV, 65535 / UV] }, i, rows.map((v) => v.map((x) => Math.round((x / 65535) * UV))));
      } else if (type === 5120 || type === 5121 || type === 5122) put(name + type + shape, { as: 'plain', n: wide, mul: one }, i, rows);
    }
    if (indices !== undefined && !done.has(indices) && gltf.accessors[indices].componentType === 5123) {
      const f = read(indices).flat(), rows = [];
      if (f.some((x) => x > 32000)) continue;
      for (let t = 0; t < f.length; t += 3) {
        const before = t ? f.slice(t - 3, t) : [];
        rows.push([0, 1, 2].map((c) => {
          const same = before.indexOf(f[t + c]), step = f[t + c] - (c ? f[t + c - 1] : (before[0] ?? 0));
          return same >= 0 ? same : 3 + ((step << 1) ^ (step >> 31));
        }));
      }
      put('faces', { as: 'faces', n: 3 }, indices, rows);
    }
  }

  const streams = [...sets.values()].map(({ as, n, rows }) => {
    const m = rows.length, out = Buffer.alloc(m * n * 2);
    // The low bytes of all three corners of a face come first, then the high ones; elsewhere low and high of each component.
    for (let e = 0; e < m; e++) for (let c = 0; c < n; c++) {
      const d = as === 'faces' ? 0 : ((rows[e][c] - (e ? rows[e - 1][c] : 0)) << 16) >> 16, z = as === 'faces' ? rows[e][c] : ((d << 1) ^ (d >> 31)) & 0xffff;
      out[as === 'faces' ? e + m * c : e + m * 2 * c] = z & 255;
      out[as === 'faces' ? e + m * (c + 3) : e + m * (2 * c + 1)] = z >> 8;
    }
    return out;
  });

  const views = (keep) => gltf.bufferViews.map((v, k) => (keep(k) ? [v.byteOffset ?? 0, v.byteLength] : null)).filter(Boolean);
  const pictures = new Set((gltf.images ?? []).map((x) => x.bufferView)), packed = new Set([...done].map((i) => gltf.accessors[i].bufferView));
  const raw = views((k) => !pictures.has(k) && !packed.has(k)), tail = views((k) => pictures.has(k)), cut = ([at, n]) => file.subarray(bin + at, bin + at + n);
  const plan = Buffer.from(JSON.stringify({ json: json.length, bin: file.length - bin, sets: [...sets.values()].map(({ rows, ...set }) => set), raw, tail })), head = Buffer.alloc(4);
  head.writeUInt32LE(plan.length);
  const flat = Buffer.concat([head, plan, json, ...streams, ...raw.map(cut)]), small = deflateRawSync(flat, { level: 9, memLevel: 9 }), top = Buffer.alloc(12);
  [PACK, flat.length, small.length].forEach((x, k) => top.writeUInt32LE(x, k * 4));
  return Buffer.concat([top, small, ...tail.map(cut)]);
}

/** Vite: every model that goes into the build goes in packed. */
export function packModels() {
  return {
    name: 'pack-models',
    enforce: 'pre',
    load(id) {
      const [file, query] = id.split('?');
      if (!file.endsWith('.glb') || !query?.split('&').includes('url')) return null;
      return `export default "data:application/octet-stream;base64,${pack(fs.readFileSync(file)).toString('base64')}"`;
    },
  };
}
