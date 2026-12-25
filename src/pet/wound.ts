// Scrapes, claw marks and rashes live in the coat: every wound is a small map of what the skin and the hair look like there,
// painted once when the level opens and laid over the skin by the fur shader. What the player wipes off or calms is a
// second, coarse map that only says how much is left where.
import { BufferAttribute, type BufferGeometry, ClampToEdgeWrapping, DataArrayTexture, LinearFilter, type Matrix4, RedFormat, RGBAFormat, UnsignedByteType, Vector3, Vector4 } from 'three';

/** As many as the busiest level has, with some to spare. */
export const MAX_WOUNDS = 6;
/** Half the width of a map on the skin, before a thin leg shrinks it. */
export const REACH = 0.17;
const SIZE = 160, CELLS = 20;
/** Channels: red marks, sore skin, thin hair, grit. */
const RED = 0, SORE = 1, BARE = 2, GRIT = 3;
/** In the grit channel smears stay below this and grains rise above it. */
const GRAIN = 0.5;

export type Flat = readonly [x: number, z: number];

/** A crumb of earth on a scrape. */
export interface Grain { x: number; z: number; r: number; big: boolean }

const D = new Vector3();
const Z = new Vector3();

export type WoundKind = 'cut' | 'scratch' | 'rash';

/** One stroke of the claw or the stone: a path on the skin, half its width in the middle, how red, and how often it breaks off.
 * The smaller `blunt`, the longer it keeps its width: one that is widest in the middle looks like a deep slit. */
interface Stroke { path: Flat[]; wide: number; red: number; torn: number; blunt?: number }

const smooth = (lo: number, hi: number, x: number): number => {
  const k = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return k * k * (3 - 2 * k);
};

/** The same wound looks the same every time the level is played. */
function dice(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soft random curve over 0..1, itself 0..1. */
function wave(rnd: () => number, knots: number): (s: number) => number {
  const v = Array.from({ length: knots + 2 }, rnd);
  return (s) => {
    const x = Math.max(0, Math.min(0.9999, s)) * knots, i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f);
    return v[i] + (v[i + 1] - v[i]) * k;
  };
}

/** Paints one map. All sizes are lengths on the skin of a wound that did not have to shrink. */
class Painter {
  readonly out = new Uint8Array(SIZE * SIZE * 4);
  private readonly rnd: () => number;
  /** Lines and grains keep more of their width than the wound of its size: thin ones would be lost on a phone. */
  private readonly bold: number;

  constructor(rnd: () => number, fit: number) {
    this.rnd = rnd;
    this.bold = 1 / Math.sqrt(fit);
  }

  private each(cx: number, cz: number, r: number, fn: (x: number, z: number, o: number) => void): void {
    const px = (v: number): number => ((v / REACH) * 0.5 + 0.5) * SIZE - 0.5, step = (2 * REACH) / SIZE;
    for (let j = Math.max(1, Math.ceil(px(cz - r))); j <= Math.min(SIZE - 2, px(cz + r)); j++) {
      for (let i = Math.max(1, Math.ceil(px(cx - r))); i <= Math.min(SIZE - 2, px(cx + r)); i++) fn((i + 0.5) * step - REACH, (j + 0.5) * step - REACH, (j * SIZE + i) * 4);
    }
  }

  private raise(o: number, channel: number, v: number): void {
    const b = Math.round(Math.max(0, Math.min(1, v)) * 255);
    if (b > this.out[o + channel]) this.out[o + channel] = b;
  }

  /** `sore` and `bare` are how far the red skin and the thin hair reach out from the stroke. */
  stroke({ path, wide, red, torn, blunt = 0.7 }: Stroke, sore: number, bare: number): void {
    const { rnd } = this, w0 = wide * this.bold, breaks = wave(rnd, 9), swell = wave(rnd, 6), far = Math.max(sore * 2.2, bare * 1.6) + w0;
    const long = [0];
    for (let i = 1; i < path.length; i++) long.push(long[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = long[long.length - 1], xs = path.map((p) => p[0]), zs = path.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    this.each(cx, cz, Math.max(Math.max(...xs) - cx, Math.max(...zs) - cz) + far, (x, z, o) => {
      let best = Infinity, s = 0;
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1], dx = path[i][0] - ax, dz = path[i][1] - az, l2 = dx * dx + dz * dz;
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - dx * k, z - az - dz * k);
        if (d < best) {
          best = d;
          s = (long[i - 1] + k * (long[i] - long[i - 1])) / total;
        }
      }
      if (best > far) return;
      // Thin at both ends, a little thicker here and there.
      const taper = Math.pow(Math.max(0, Math.sin(Math.PI * (0.02 + 0.96 * s))), blunt), w = w0 * taper * (0.72 + 0.56 * swell(s));
      const whole = 1 - torn * smooth(0.5, 0.72, breaks(s));
      this.raise(o, RED, red * whole * smooth(w * 1.25, w * 0.35, best) * smooth(0, 0.12, taper));
      const g = best / sore, b = best / bare;
      this.raise(o, SORE, Math.exp(-g * g) * (0.45 + 0.55 * taper));
      this.raise(o, BARE, Math.exp(-b * b * b) * (0.35 + 0.65 * taper));
    });
  }

  /** A swollen dot with a soft edge. */
  dot(x: number, z: number, r: number, red: number): void {
    const R = r * this.bold;
    this.each(x, z, R * 3.4, (px, pz, o) => {
      const d = Math.hypot(px - x, pz - z) / R;
      this.raise(o, RED, red * smooth(1.25, 0.25, d));
      this.raise(o, BARE, 0.92 * Math.exp(-Math.pow(d / 1.7, 3)));
    });
  }

  /** Sore skin without a mark on it, in a blot with an uneven outline. */
  blot(x: number, z: number, r: number, sore: number, bare: number): void {
    const edge = wave(this.rnd, 7), first = edge(0);
    this.each(x, z, r * 1.5, (px, pz, o) => {
      const turn = Math.atan2(pz - z, px - x) / (2 * Math.PI) + 0.5, seam = smooth(0.86, 1, turn);
      const d = Math.hypot(px - x, pz - z) / (r * (0.7 + 0.6 * (edge(turn) * (1 - seam) + first * seam))), k = Math.exp(-d * d * d);
      this.raise(o, SORE, sore * k);
      this.raise(o, BARE, bare * k);
    });
  }

  /** Grazed skin: one wide, even patch. The middle is whole, the outer part thins out bit by bit. */
  graze(rx: number, rz: number): void {
    const edge = wave(this.rnd, 9), first = edge(0);
    this.each(0, 0, Math.max(rx, rz) * 1.3, (px, pz, o) => {
      const turn = Math.atan2(pz / rz, px / rx) / (2 * Math.PI) + 0.5, seam = smooth(0.86, 1, turn);
      const d = Math.hypot(px / rx, pz / rz) / (0.86 + 0.28 * (edge(turn) * (1 - seam) + first * seam));
      this.raise(o, SORE, smooth(1.12, 0.4, d));
      this.raise(o, BARE, smooth(1, 0.46, d));
    });
  }

  /** A tear with toothed edges that would fit together again, like the seam of a plush toy; a smooth one looks like a mouth.
   * `rx` half its length, `tooth` how far its line jumps up and down, `gap` half of how far it stands open. */
  tear(rx: number, tooth: number, teeth: number, gap: number, sore: number): void {
    const jump = Array.from({ length: teeth + 1 }, (_, i) => (i % 2 ? 1 : -1) * tooth * (0.7 + 0.6 * this.rnd())), edge = wave(this.rnd, 12);
    this.each(0, 0, rx + sore, (px, pz, o) => {
      const s = Math.max(-1, Math.min(1, px / rx)), at = (s * 0.5 + 0.5) * (teeth - 0.001), i = Math.floor(at), line = jump[i] + (jump[i + 1] - jump[i]) * (at - i);
      const out = Math.max(0, Math.abs(px) - rx), full = Math.sqrt(1 - s * s), soft = Math.hypot(out, pz - line * 0.45) / (sore * (0.55 + 0.45 * full) * (0.85 + 0.3 * edge(s * 0.5 + 0.5)));
      this.raise(o, SORE, smooth(1.25, 0.45, soft));
      this.raise(o, BARE, smooth(1.1, 0.6, soft));
      if (!out) this.raise(o, RED, 0.8 * smooth(1.15, 0.8, Math.abs(pz - line) / (gap * full + 0.001)));
    });
  }

  /** No stroke and no other grain within `r` of this place. */
  clear(x: number, z: number, r: number): boolean {
    let free = true;
    this.each(x, z, r, (px, pz, o) => {
      if ((this.out[o + RED] > 20 || this.out[o + GRIT] > GRAIN * 255) && Math.hypot(px - x, pz - z) < r) free = false;
    });
    return free;
  }

  /** A crumb with an uneven outline, longer one way than the other: a round one is a hole or a scab. */
  grain(x: number, z: number, r: number): void {
    const edge = wave(this.rnd, 6), first = edge(0), turn = this.rnd() * Math.PI, c = Math.cos(turn), s = Math.sin(turn);
    this.each(x, z, r * 1.25, (px, pz, o) => {
      const u = (px - x) * c + (pz - z) * s, v = ((pz - z) * c - (px - x) * s) * 1.25, way = Math.atan2(v, u) / (2 * Math.PI) + 0.5, seam = smooth(0.8, 1, way);
      const d = Math.hypot(u, v) / (r * (0.8 + 0.4 * (edge(way) * (1 - seam) + first * seam)));
      if (d < 1) this.raise(o, GRIT, GRAIN + (1 - GRAIN) * (1 - d * d));
    });
  }

  /** A blurred streak of dirt. */
  smear(x: number, z: number, long: number, wide: number, turn: number): void {
    const c = Math.cos(turn), s = Math.sin(turn);
    this.each(x, z, long * 1.6, (px, pz, o) => {
      const u = ((px - x) * c + (pz - z) * s) / long, v = ((pz - z) * c - (px - x) * s) / wide;
      this.raise(o, GRIT, (GRAIN - 0.05) * Math.exp(-u * u * u * u - v * v));
    });
  }
}

/** A path between two points that sags to one side. */
function arc(x0: number, z0: number, x1: number, z1: number, sag: number): Flat[] {
  const n = 7, nx = z0 - z1, nz = x1 - x0, l = Math.hypot(nx, nz) || 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, b = 4 * k * (1 - k) * sag;
    return [x0 + (x1 - x0) * k + (nx / l) * b, z0 + (z1 - z0) * k + (nz / l) * b] as const;
  });
}

/** The strokes of a scrape beside the long one: how far below it, how long, how far to the side. */
const BESIDE: readonly (readonly [z: number, long: number, x: number])[] = [[0.037, 0.098, 0.03], [-0.036, 0.082, -0.032]];
/** On a thin leg three strokes would run into one. */
const NARROW = 0.75;
/** Few crumbs, and only on the bare skin: on the hair they would be drawn out into dark splinters, or lost on a brown coat.
 * The big ones lie in the middle and stay to the end, the small ones around them. On a paw they are fewer. */
const CRUMBS = { big: 4, small: 6, bigOnPaw: 3, smallOnPaw: 4 };
/** Streaks of dirt out by the rim: where, how long, how wide, which way. */
const SMEARS: readonly (readonly [x: number, z: number, long: number, wide: number, turn: number])[] = [
  [-0.07, 0.034, 0.044, 0.018, 0.3], [0.074, -0.034, 0.04, 0.017, 0.2], [0.024, 0.062, 0.036, 0.012, -0.12],
];

/** Skidded over the ground: a wide patch of pink skin with one long stroke right where the cream goes, a short pale one on
 * either side, and a little earth. A claw mark is the other way round: clear strokes, hardly any patch.
 * `seen` turns a way along the skin into a place on the map, null where a toe, a chin or the turn of the limb hides it. */
export function scrape(seed: number, fit: number, line: readonly Flat[], seen: (x: number, z: number) => Flat | null): { art: Uint8Array; grains: Grain[] } {
  const rnd = dice(seed + 11), p = new Painter(rnd, fit), first = line[0], last = line[line.length - 1];
  const lead = (a: Flat, b: Flat): Flat => [a[0] + (a[0] - b[0]) * 0.45, a[1] + (a[1] - b[1]) * 0.45];
  const path = [lead(first, line[1]), ...line, lead(last, line[line.length - 2])].map(([x, z]): Flat => [x, z + (rnd() - 0.5) * 0.004]);
  p.graze(0.132, 0.094);
  p.stroke({ path, wide: 0.0068, red: 0.94, torn: 0.3, blunt: 0.4 }, 0.02, 0.02);
  for (const [z, long, x] of BESIDE.slice(0, fit < NARROW ? 1 : 2)) {
    const lean = (rnd() - 0.5) * 0.01;
    p.stroke({ path: arc(x - long / 2, z - lean, x + long / 2, z + lean, (rnd() - 0.5) * 0.01), wide: 0.0054, red: 0.6, torn: 0.3, blunt: 0.4 }, 0.02, 0.02);
  }
  for (const [x, z, long, wide, turn] of SMEARS) p.smear(x + (rnd() - 0.5) * 0.02, z + (rnd() - 0.5) * 0.012, long, wide, turn + (rnd() - 0.5) * 0.3);
  const grains: Grain[] = [], paw = fit < NARROW, bold = 1 / Math.sqrt(fit);
  const strew = (many: number, big: boolean, out: number): void => {
    for (let i = 0, n = 0; i < 240 && n < many; i++) {
      // After a long search a smaller crumb will do.
      const r = (big ? 0.015 - 0.0011 * n : 0.0062 + rnd() * 0.0024) * bold * (1 - 0.35 * Math.max(0, i / 240 - 0.3));
      const way = rnd() * 2 * Math.PI, far = Math.sqrt(rnd()) * out, x = Math.cos(way) * 0.128 * far, z = Math.sin(way) * 0.09 * far;
      // Big ones lie apart, in turn above and below the long stroke: three in a row look like toes.
      if (big && ((i < 120 && z > 0 !== (n % 2 === 1)) || grains.some((g) => Math.hypot(g.x - x, g.z - z) < 0.062 - i * 0.00013))) continue;
      if (!p.clear(x, z, r * 1.12 + 0.002)) continue;
      const at = seen(x, z);
      if (!at || !p.clear(at[0], at[1], r * 1.12 + 0.002)) continue;
      p.grain(at[0], at[1], r);
      grains.push({ x: at[0], z: at[1], r, big });
      n++;
    }
  };
  strew(paw ? CRUMBS.bigOnPaw : CRUMBS.big, true, 0.62);
  strew(paw ? CRUMBS.smallOnPaw : CRUMBS.small, false, 0.74);
  return { art: p.out, grains };
}

/** Three claws: three bent strokes side by side, clear cut, hardly any sore skin around them. */
export function claws(seed: number, fit: number): Uint8Array {
  const rnd = dice(seed + 37), p = new Painter(rnd, fit);
  for (const [k, long] of [[-1, 0.132], [0, 0.164], [1, 0.142]] as const) {
    const x = k * 0.012 + (rnd() - 0.5) * 0.008, z = k * 0.036;
    p.stroke({ path: arc(x - long / 2, z, x + long / 2, z + 0.004 * k, 0.017), wide: k ? 0.0078 : 0.0088, red: 1, torn: 0.1 }, 0.019, 0.026);
  }
  return p.out;
}

/** A long rip across the coat, before the ribbon draws it together. To the shader it is a graze. */
export function rip(seed: number, fit: number): Uint8Array {
  const p = new Painter(dice(seed + 91), fit);
  p.tear(0.142, 0.017, 7, 0.0135, 0.036);
  return p.out;
}

/** Itchy dots among the hair on skin that is sore in blots: as many as there are dollops of cream to give, no more. */
export function dots(seed: number, fit: number, at: readonly Flat[]): Uint8Array {
  const rnd = dice(seed + 73), p = new Painter(rnd, fit);
  p.blot(0, 0, 0.092, 0.8, 0.5);
  at.forEach(([x, z], i) => {
    p.blot(x, z, 0.034 + rnd() * 0.016, 0.85, 0.55);
    p.dot(x, z, i === 0 ? 0.0172 : 0.0098 + ((i * 5) % 7) * 0.0011, 1);
  });
  return p.out;
}

/** The maps of all wounds of a pet, one layer each. */
export class WoundSheet {
  map = sheet(new Uint8Array(4), 1, 1, 4);
  left = sheet(new Uint8Array(1), 1, 1, 1);
  count = 0;
  /** For every corner of the coat the wound nearest to it, -1 where there is none: worked out here once and not for every
   * shell in every frame. */
  readonly near: BufferAttribute;
  private readonly fur: BufferGeometry;
  private readonly far: Float32Array;

  constructor(fur: BufferGeometry) {
    const n = fur.getAttribute('position').count;
    this.fur = fur;
    this.near = new BufferAttribute(new Float32Array(n).fill(-1), 1);
    this.far = new Float32Array(n).fill(Infinity);
  }

  /** The skin of one part around a place belongs to wound `no`; a triangle more than its map covers. */
  claim(no: number, bone: number, at: Vector3, fit: number): void {
    const pos = this.fur.getAttribute('position'), tag = this.fur.getAttribute('aBone'), most = REACH * fit * 1.5 + 0.1;
    for (let v = 0; v < pos.count; v++) {
      if (tag.getX(v) !== bone) continue;
      const d = D.fromBufferAttribute(pos, v).distanceTo(at);
      if (d >= most || d >= this.far[v]) continue;
      this.far[v] = d;
      this.near.setX(v, no);
    }
    this.near.needsUpdate = true;
  }

  /** Grows by one layer. Only while the level is being built. */
  add(art: Uint8Array): void {
    const n = this.count++, map = new Uint8Array(art.length * (n + 1)), left = new Uint8Array(CELLS * CELLS * (n + 1)).fill(255);
    if (n) map.set(this.map.image.data as Uint8Array);
    map.set(art, art.length * n);
    this.dispose();
    this.map = sheet(map, SIZE, n + 1, 4);
    this.left = sheet(left, CELLS, n + 1, 1);
  }

  dispose(): void {
    this.map.dispose();
    this.left.dispose();
  }
}

function sheet(data: Uint8Array, size: number, layers: number, channels: 1 | 4): DataArrayTexture {
  const t = new DataArrayTexture(data as Uint8Array<ArrayBuffer>, size, size, layers);
  t.format = channels === 1 ? RedFormat : RGBAFormat;
  t.type = UnsignedByteType;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** A cell with no grain in it, only smears. */
const LOOSE = 255;
/** The smears are gone when this much of the cotton's work is done. */
const SMEARS_GONE = 0.5;
/** So many grains wait for the very last stroke: as long as there is work left, there is dirt to see. */
const LAST = 2;

/** Middle of a cell on the skin. */
const place = (cell: number): number => ((cell + 0.5) / CELLS) * 2 * REACH - REACH;

/** Half sizes of what is painted on a map, 1 for all of it: the shader looks no further. */
function extent(art: Uint8Array): [wide: number, high: number] {
  let x = 0, z = 0;
  for (let i = 0; i < SIZE * SIZE; i++) {
    const o = i * 4;
    if (Math.max(art[o], art[o + 1], art[o + 2], art[o + 3]) < 3) continue;
    x = Math.max(x, Math.abs((i % SIZE) + 0.5 - SIZE / 2));
    z = Math.max(z, Math.abs(Math.floor(i / SIZE) + 0.5 - SIZE / 2));
  }
  return [Math.min(1, (x + 1) / (SIZE / 2)), Math.min(1, (z + 1) / (SIZE / 2))];
}

/** Where a wound is and how much of it shows, as the shader reads it. */
export interface WoundUniforms {
  uWoundAt: { value: Vector4[] };
  uWoundX: { value: Vector4[] };
  uWoundN: { value: Vector4[] };
  uWoundIs: { value: Vector4[] };
  /** The axis in the world; w is the bone, for turnWounds() alone. */
  uWoundW: { value: Vector4[] };
  uWoundMap: { value: DataArrayTexture };
  uWoundLeft: { value: DataArrayTexture };
}

/** Where a rest-pose point lies on the map of a wound, seen straight from outside; in lengths before a thin leg shrank it. */
export function flatOn(at: Vector3, middle: Vector3, normal: Vector3, axis: Vector3, fit: number): Flat {
  D.subVectors(at, middle);
  return [D.dot(axis) / fit, D.dot(Z.crossVectors(axis, normal)) / fit];
}

/** Every frame, once the bones have moved. */
export function turnWounds(u: WoundUniforms, bones: readonly Matrix4[], count: number): void {
  for (let i = 0; i < count; i++) {
    const { x, y, z } = u.uWoundX.value[i], w = u.uWoundW.value[i], m = bones[w.w].elements;
    w.set(m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z, w.w);
  }
}

export class Wound {
  private readonly u: WoundUniforms;
  private readonly sheet: WoundSheet;
  private readonly no: number;
  private readonly unit: number;
  private readonly point: Vector3;
  private readonly normal: Vector3;
  private readonly axis: Vector3;
  private readonly fit: number;
  /** How much of the grit lies in each cell, and how much of that is left. */
  private readonly load = new Float32Array(CELLS * CELLS);
  private readonly rest = new Float32Array(CELLS * CELLS).fill(1);
  /** The place or the grain a cell belongs to. */
  private readonly near = new Uint8Array(CELLS * CELLS).fill(LOOSE);
  private grains: readonly Grain[] = [];
  /** How much of every grain is left. */
  private size = new Float32Array(0);
  /** All the grit in the smears. */
  private smears = 0;

  constructor(u: WoundUniforms, all: WoundSheet, bone: number, point: Vector3, normal: Vector3, axis: Vector3, fit: number, kind: WoundKind, art: Uint8Array) {
    this.u = u;
    this.sheet = all;
    this.no = all.count;
    this.unit = 1 / (REACH * fit);
    this.point = point;
    this.normal = normal;
    this.axis = axis;
    this.fit = fit;
    all.add(art);
    all.claim(this.no, bone, point, fit);
    u.uWoundMap.value = all.map;
    u.uWoundLeft.value = all.left;
    const [wide, high] = extent(art);
    u.uWoundAt.value[this.no].set(point.x, point.y, point.z, high);
    u.uWoundX.value[this.no].set(axis.x, axis.y, axis.z, this.unit);
    u.uWoundN.value[this.no].set(normal.x, normal.y, normal.z, 0);
    u.uWoundW.value[this.no].set(axis.x, axis.y, axis.z, bone);
    u.uWoundIs.value[this.no].set(kind === 'rash' ? 1 : 0, 0, kind === 'cut' ? 1 : 0, wide);
    const per = SIZE / CELLS;
    for (let i = 0; i < SIZE * SIZE; i++) this.load[Math.floor(Math.floor(i / SIZE) / per) * CELLS + Math.floor((i % SIZE) / per)] += art[i * 4 + GRIT] / 255;
  }

  /** Tells the crumbs of a scrape apart, so that each one goes as a whole. */
  scatter(grains: readonly Grain[]): void {
    this.grains = grains;
    this.size = new Float32Array(grains.length).fill(1);
    const cell = (2 * REACH) / CELLS;
    for (let j = 0, i = 0; j < CELLS; j++) for (let k = 0; k < CELLS; k++, i++) {
      let least = Infinity;
      grains.forEach((g, n) => {
        const d = Math.hypot(place(k) - g.x, place(j) - g.z);
        if (d >= least || d > g.r + cell) return;
        least = d;
        this.near[i] = n;
      });
      if (this.near[i] === LOOSE) this.smears += this.load[i];
    }
  }

  /** `on` how much of it shows, `size` swells it for a moment, `clean` 0..1 brightens it once the grit is off. */
  show(on: number, size = 1, clean = 0): void {
    const { u, no } = this;
    u.uWoundN.value[no].w = on;
    u.uWoundX.value[no].w = this.unit / size;
    u.uWoundIs.value[no].y = clean;
  }

  /** Draws it together until it is so many times narrower. The map is laid out along the normal's own length. */
  close(tight: number): void {
    const { normal: n } = this, u = this.u.uWoundN.value[this.no];
    u.set(n.x * tight, n.y * tight, n.z * tight, u.w);
  }

  /** Takes off what `done` 0..1 of the cotton's work is worth: the smears first, then one grain after the other, the small
   * ones as they lie nearest to the cotton, then the big ones by size. */
  wipe(done: number, at: Vector3): void {
    const to = flatOn(at, this.point, this.normal, this.axis, this.fit), { grains, size, near, rest } = this;
    this.smudge(Math.max(0, 1 - done / SMEARS_GONE), to);
    const last = Math.min(LAST, grains.length);
    let over = -last - (grains.length - last) * (1 - done);
    for (const s of size) over += s;
    while (over > 1e-4) {
      let next = -1, best = Infinity;
      for (let i = 0; i < grains.length; i++) {
        // What has been started goes first.
        const g = grains[i], d = (g.big ? 2 + g.r : Math.hypot(g.x - to[0], g.z - to[1])) - (size[i] < 1 ? 1 : 0);
        if (size[i] <= 0 || d >= best) continue;
        best = d;
        next = i;
      }
      if (next < 0) break;
      const bite = Math.min(over, size[next]);
      size[next] -= bite;
      over -= bite;
    }
    for (let i = 0; i < near.length; i++) if (near[i] !== LOOSE) rest[i] = size[near[i]];
    this.send(rest);
  }

  /** Wipes the smears until only `share` of them is left. */
  private smudge(share: number, to: Flat): void {
    const { load, rest, near } = this;
    let over = -this.smears * share;
    for (let i = 0; i < load.length; i++) if (near[i] === LOOSE) over += load[i] * rest[i];
    for (let r = 0.04; over > this.smears * 0.002 && r < 1; r += 0.03) {
      for (let j = 0, i = 0; j < CELLS; j++) for (let k = 0; k < CELLS; k++, i++) {
        if (over <= 0 || near[i] !== LOOSE || rest[i] <= 0 || load[i] <= 0 || Math.hypot(place(k) - to[0], place(j) - to[1]) > r) continue;
        const bite = Math.min(rest[i], 0.34, over / load[i]);
        rest[i] -= bite;
        over -= bite * load[i];
      }
    }
  }

  /** The work is done: no more than this is left anywhere. */
  fade(most: number): void {
    for (let i = 0; i < this.rest.length; i++) this.rest[i] = Math.min(this.rest[i], most);
    this.send(this.rest);
  }

  /** Deals the skin out to these places, every bit of it to the nearest. */
  share(places: readonly Flat[]): void {
    for (let j = 0, i = 0; j < CELLS; j++) for (let k = 0; k < CELLS; k++, i++) {
      let least = Infinity;
      places.forEach(([x, z], n) => {
        const d = Math.hypot(place(k) - x, place(j) - z);
        if (d >= least) return;
        least = d;
        this.near[i] = n;
      });
    }
  }

  /** How sore the skin around each of those places still is, 0..1. */
  calm(sore: (place: number) => number): void {
    for (let i = 0; i < this.rest.length; i++) this.rest[i] = sore(this.near[i]);
    this.send(this.rest);
  }

  private send(v: Float32Array): void {
    const t = this.sheet.left, data = t.image.data as Uint8Array, from = this.no * CELLS * CELLS;
    for (let i = 0; i < v.length; i++) data[from + i] = Math.round(Math.max(0, Math.min(1, v[i])) * 255);
    t.needsUpdate = true;
  }
}
