// The models inside dist/index.html are squeezed by build/pack.mjs. This makes the .glb out of it again, in memory: the same
// JSON, the same layout, the same number types, only the values are rounded. So whoever reads a model need not know.
// Plain JavaScript on purpose: a WebView in a shell app may have neither WebAssembly nor DecompressionStream.
import { inflateSync } from 'three/examples/jsm/libs/fflate.module.js';

/** Numbers of one kind, accessor after accessor. Each is the step from the one before it, folded to be positive, and all low
 * bytes of a component come before all high ones: that is what deflate likes best. Sums wrap around at 16 bits. */
export interface PackedSet {
  /** grid: a place, `by` steps to the unit, minus `at`   unit: a direction on an unfolded octahedron, `by` steps from its middle to
   * a corner, 2 `by` for none at all   plain: times `mul`   faces: corners of triangles, see below */
  as: 'grid' | 'unit' | 'plain' | 'faces';
  /** Components in the stream; a direction has two. */
  n: number;
  by?: number;
  mul?: number[];
  /** Accessor, and for a grid where its node stands: rounded there, two parts that touch still touch. */
  of: [accessor: number, at?: number[]][];
}

/** What comes first in the squeezed part: `json` is the length of the glTF text, `bin` that of the buffer. `raw` are pieces of the
 * buffer as they are, inside the squeezed part; `tail` those behind it (pictures, which nothing makes smaller). */
export interface PackPlan {
  json: number;
  bin: number;
  sets: PackedSet[];
  raw: [offset: number, length: number][];
  tail: [offset: number, length: number][];
}

export const PACK = 0x4b435043; // "CPCK"

type Numbers = Float32Array | Uint16Array | Int16Array | Uint8Array | Int8Array | Uint32Array;
const TYPES: Record<number, new (b: ArrayBuffer, at: number, n: number) => Numbers> = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const WIDE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

interface Gltf {
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[];
  bufferViews: { byteOffset?: number; byteStride?: number }[];
}

/** The numbers of an accessor, and how many lie between one element and the next. */
export function accessor(gltf: Gltf, i: number, buffer: ArrayBuffer, bin: number): { out: Numbers; step: number; wide: number; count: number } {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView], T = TYPES[a.componentType], wide = WIDE[a.type];
  const size = (T as unknown as { BYTES_PER_ELEMENT: number }).BYTES_PER_ELEMENT, step = (v.byteStride ?? wide * size) / size;
  return { out: new T(buffer, bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), (a.count - 1) * step + wide), step, wide, count: a.count };
}

const unfold = (z: number): number => (z & 1 ? -((z + 1) >> 1) : z >> 1);

/** A .glb as GLTFLoader wants it. What is not packed comes back as it is. */
export function unpack(data: Uint8Array<ArrayBuffer>): ArrayBuffer {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (view.getUint32(0, true) !== PACK) return data.buffer;
  const flat = inflateSync(data.subarray(12, 12 + view.getUint32(8, true)), { out: new Uint8Array(view.getUint32(4, true)) });
  const text = (from: number, n: number): string => new TextDecoder().decode(flat.subarray(from, from + n));
  const head = new DataView(flat.buffer, flat.byteOffset).getUint32(0, true), plan = JSON.parse(text(4, head)) as PackPlan;
  let p = 4 + head;
  const json = flat.subarray(p, (p += plan.json)), gltf = JSON.parse(text(p - plan.json, plan.json)) as Gltf;

  const bin = 28 + plan.json, glb = new ArrayBuffer(bin + plan.bin), all = new Uint8Array(glb), h = new DataView(glb);
  [0x46546c67, 2, glb.byteLength, plan.json, 0x4e4f534a].forEach((x, i) => h.setUint32(i * 4, x, true));
  all.set(json, 20);
  h.setUint32(bin - 8, plan.bin, true);
  h.setUint32(bin - 4, 0x004e4942, true);

  for (const { as, n, by = 1, mul, of } of plan.sets) {
    const items = of.map(([i, at]) => ({ ...accessor(gltf, i, glb, bin), at })), total = items.reduce((s, x) => s + (as === 'faces' ? x.count / 3 : x.count), 0);
    let first = 0;
    if (as === 'faces') { // 0, 1, 2: that corner of the triangle before it. Else 3 and more: the step from the corner before it.
      for (const { out, count } of items) {
        for (let i = 0, o = p + first; i < count; i += 3, o++) for (let c = 0; c < 3; c++) {
          const z = flat[o + total * c] | (flat[o + total * (c + 3)] << 8);
          out[i + c] = z < 3 ? out[i - 3 + z] : (c ? out[i + c - 1] : i ? out[i - 3] : 0) + unfold(z - 3);
        }
        first += count / 3;
      }
      p += total * 6;
      continue;
    }
    const last = [0, 0, 0, 0];
    for (const { out, step, count, at } of items) {
      const tiny = out instanceof Int8Array ? 127 : 0;
      for (let i = 0; i < count; i++) {
        for (let c = 0, o = p + first + i; c < n; c++, o += total * 2) last[c] = ((last[c] + unfold(flat[o] | (flat[o + total] << 8))) << 16) >> 16;
        const q = i * step;
        if (as === 'grid') for (let c = 0; c < n; c++) out[q + c] = last[c] / by - at![c];
        else if (as === 'plain') for (let c = 0; c < n; c++) out[q + c] = Math.round(last[c] * mul![c]);
        else {
          let x = last[0] / by, y = last[1] / by;
          if (x > 1) continue;
          const z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0), l = 1 / Math.hypot((x += x >= 0 ? -t : t), (y += y >= 0 ? -t : t), z);
          out[q] = tiny ? Math.round(x * l * tiny) : x * l;
          out[q + 1] = tiny ? Math.round(y * l * tiny) : y * l;
          out[q + 2] = tiny ? Math.round(z * l * tiny) : z * l;
        }
      }
      first += count;
    }
    p += total * 2 * n;
  }
  for (const [at, n] of plan.raw) all.set(flat.subarray(p, (p += n)), bin + at);
  p = 12 + view.getUint32(8, true);
  for (const [at, n] of plan.tail) all.set(data.subarray(p, (p += n)), bin + at);
  return glb;
}
