// A shell that has lost its shine, plate by plate: which corner of the model lies on which plate, and how dull each of them is.
// The plates are told apart by the seams between them, which are dark in the model.
import type { BufferAttribute, BufferGeometry } from 'three';
import { Vector3 } from 'three';
import { clamp } from '../core/tween';
import { BONES } from './model';
import { sightOf } from './sight';

/** Below this shade it is a seam. */
const SEAM = 0.8;
/** The player sees this many of them; everything else on the shell goes with the nearest. */
const PLATES = 5;
/** A plate that is not finished never gets brighter than this: half done must not pass for done. */
const LEAST = 0.36;

const P = new Vector3();

interface Still {
  at: Int32Array;
  plate: Uint8Array;
  /** Of every plate: a corner in the middle of what shows of it. */
  middle: number[];
}

const cache = new WeakMap<BufferGeometry, Still>();

export class Shine {
  private readonly attr: BufferAttribute;
  private readonly pos: ArrayLike<number>;
  private readonly still: Still;
  private readonly dull: Float32Array;
  /** Of every plate: 0 not done, then seconds since. */
  private readonly bright: number[];
  private stale = true;

  constructor(fur: BufferGeometry, attr: BufferAttribute) {
    let still = cache.get(fur);
    if (!still) cache.set(fur, (still = study(fur)));
    this.still = still;
    this.attr = attr;
    this.pos = fur.getAttribute('position').array;
    this.dull = new Float32Array(still.at.length).fill(1);
    this.bright = still.middle.map(() => 0);
  }

  get count(): number {
    return this.still.middle.length;
  }

  /** The middle of a plate in the rest pose. */
  middle(plate: number, out: Vector3): Vector3 {
    return out.fromArray(this.pos as number[], this.still.middle[plate] * 3);
  }

  private gap(k: number, to: Vector3): number {
    const o = this.still.at[k] * 3, p = this.pos;
    return Math.hypot(p[o] - to.x, p[o + 1] - to.y, p[o + 2] - to.z);
  }

  /** The plate under the pad at a rest-pose point, -1 when that is not on the shell. One that is not finished comes first, also
   * when only the rim of the pad is on it: a small plate half behind the head would be hard to hit otherwise. */
  under(to: Vector3, reach: number): number {
    const { still, bright } = this, p = this.pos;
    let best = -1, near = 9;
    for (let k = 0; k < this.dull.length; k++) {
      const o = still.at[k] * 3, plate = still.plate[k];
      // Mostly as the player sees it: the head stands well in front of the shell.
      const d = Math.hypot(p[o] - to.x, p[o + 1] - to.y, (p[o + 2] - to.z) * 0.35);
      if (d >= reach) continue;
      const v = d + (bright[plate] > 0 ? 1 : 0);
      if (v < near) {
        near = v;
        best = plate;
      }
    }
    return best;
  }

  /** The pad went over `to`: what lies under it brightens by `amount`, on that plate only. */
  rub(plate: number, to: Vector3, radius: number, amount: number): void {
    const { dull, still } = this;
    for (let k = 0; k < dull.length; k++) {
      if (still.plate[k] !== plate || dull[k] <= LEAST) continue;
      const w = amount * clamp((radius - this.gap(k, to)) / (radius * 0.5));
      if (w > 0) dull[k] = Math.max(LEAST, dull[k] - w);
    }
    this.stale = true;
  }

  finish(plate: number): void {
    if (this.bright[plate] === 0) this.bright[plate] = 1e-3;
  }

  update(dt: number): void {
    const { dull, bright, still, attr } = this;
    for (let n = 0; n < bright.length; n++) {
      if (bright[n] <= 0 || bright[n] > 1) continue;
      bright[n] += dt;
      this.stale = true;
      const last = bright[n] > 1;
      for (let k = 0; k < dull.length; k++) if (still.plate[k] === n) dull[k] = last ? 0 : Math.max(0, dull[k] - dt * 3);
    }
    if (!this.stale) return;
    this.stale = false;
    const out = attr.array as Uint8Array;
    for (let k = 0; k < dull.length; k++) out[still.at[k] * 4 + 3] = dull[k] * 255;
    attr.needsUpdate = true;
  }
}

function study(fur: BufferGeometry): Still {
  const pos = fur.getAttribute('position'), mask = fur.getAttribute('aMask'), tag = fur.getAttribute('aBone'), index = fur.index!.array, { seen, facing } = sightOf(fur);
  const own = BONES.indexOf('body'), n = pos.count, shell = (i: number): boolean => tag.getX(i) === own && mask.getX(i) > 0.5, clear = (i: number): boolean => shell(i) && mask.getZ(i) > SEAM;
  // Corners that touch across a clear face are on one plate. The same place may be there twice, once for each side of a crease.
  const first = new Map<string, number>(), up = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const key = `${pos.getX(i).toFixed(3)} ${pos.getY(i).toFixed(3)} ${pos.getZ(i).toFixed(3)}`, same = first.get(key);
    if (same === undefined) first.set(key, i);
    up[i] = same ?? i;
  }
  const top = (i: number): number => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let f = 0; f < index.length; f += 3) {
    for (let e = 0; e < 3; e++) {
      const a = index[f + e], b = index[f + ((e + 1) % 3)];
      if (clear(a) && clear(b)) up[top(a)] = top(b);
    }
  }
  const shows = new Map<number, number>();
  for (let i = 0; i < n; i++) if (clear(i) && seen[i] && facing[i] > 0.2) shows.set(top(i), (shows.get(top(i)) ?? 0) + 1);
  const plates = [...shows].sort((a, b) => b[1] - a[1]).slice(0, PLATES).map(([root]) => root);
  const at: number[] = [], plate: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!shell(i)) continue;
    at.push(i);
    plate.push(clear(i) ? plates.indexOf(top(i)) : -1);
  }
  const sure = at.map((v, k) => [v, plate[k]] as const).filter(([, p]) => p >= 0);
  for (let k = 0; k < at.length; k++) {
    if (plate[k] >= 0) continue;
    P.fromBufferAttribute(pos, at[k]);
    let near = Infinity;
    for (const [v, p] of sure) {
      const d = (pos.getX(v) - P.x) ** 2 + (pos.getY(v) - P.y) ** 2 + (pos.getZ(v) - P.z) ** 2;
      if (d < near) {
        near = d;
        plate[k] = p;
      }
    }
  }
  const middle = plates.map((_, p) => {
    const mine = at.filter((v, k) => plate[k] === p && clear(v) && seen[v] && facing[v] > 0.2), c = new Vector3();
    for (const v of mine) c.add(P.fromBufferAttribute(pos, v));
    c.divideScalar(mine.length);
    return mine.reduce((a, b) => (P.fromBufferAttribute(pos, b).distanceTo(c) < P.fromBufferAttribute(pos, a).distanceTo(c) ? b : a));
  });
  return { at: Int32Array.from(at), plate: Uint8Array.from(plate), middle };
}
