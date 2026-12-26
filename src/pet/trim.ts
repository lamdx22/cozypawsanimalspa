// Hair that has been cut: 0..1 per corner of the coat, painted around the clippers the way pet/bath.ts paints soap. The fur
// shader makes the hair that much shorter. The locks a long coat hangs over its eyes go one by one, each as a whole. Wool goes
// lane by lane: see pet/fleece.ts, which also says where it calls for the blade.
import { BufferAttribute, type BufferGeometry, DynamicDrawUsage, type Vector3 } from 'three';
import { locksOf } from './hide';
import { coated } from './model';

/** Shorter than this and there is nothing to cut. */
const WORTH = 0.35;
/** The clippers cut at full depth up to this share of their radius. */
const FLAT = 0.7;

export class Trim {
  readonly attr: BufferAttribute;
  private readonly pos: ArrayLike<number>;
  private readonly cuts: Float32Array;
  /** Corners with hair long enough to cut. */
  private readonly long: Uint8Array;
  /** Which lock over the eyes a corner is in, 0 for all other hair. */
  private readonly lock: Uint8Array | null;
  private readonly felt = new Float32Array(17);

  constructor(fur: BufferGeometry) {
    this.pos = fur.getAttribute('position').array;
    const n = this.pos.length / 3, mask = fur.getAttribute('aMask'), hair = coated(fur);
    this.cuts = new Float32Array(n);
    const lock = (this.lock = locksOf(fur));
    this.long = Uint8Array.from({ length: n }, (_, i) => (lock?.[i] || (hair(i) && mask.getW(i) >= WORTH) ? 1 : 0));
    this.attr = new BufferAttribute(new Uint8Array(n * 4), 4, true).setUsage(DynamicDrawUsage) as BufferAttribute;
  }

  /** The clippers go over a rest-pose point; 1 is all of it. */
  cut(at: Vector3, radius: number, amount: number): void {
    const { pos, cuts, long, lock, felt } = this, out = this.attr.array as Uint8Array;
    felt.fill(0);
    for (let i = 0, o = 0; i < cuts.length; i++, o += 3) {
      if (!long[i]) continue;
      const d = Math.hypot(pos[o] - at.x, pos[o + 1] - at.y, pos[o + 2] - at.z);
      if (d >= radius) continue;
      const bite = amount * Math.min(1, (radius - d) / (radius * (1 - FLAT)));
      if (lock?.[i]) felt[lock[i]] = Math.max(felt[lock[i]], bite);
      else out[i * 4] = Math.round((cuts[i] = Math.min(1, cuts[i] + bite)) * 255);
    }
    if (lock) for (let i = 0; i < cuts.length; i++) {
      if (lock[i] && felt[lock[i]]) out[i * 4] = Math.round((cuts[i] = Math.min(1, cuts[i] + felt[lock[i]])) * 255);
    }
    this.attr.needsUpdate = true;
  }

  /** How much of one corner is cut and how brightly it calls, 0..1 each. `sent` after the last one. */
  set(vertex: number, cut: number, call: number): void {
    const out = this.attr.array as Uint8Array, o = vertex * 4;
    this.cuts[vertex] = cut;
    out[o] = Math.round(cut * 255);
    out[o + 1] = Math.round(call * 255);
  }

  sent(): void {
    this.attr.needsUpdate = true;
  }

  at(vertex: number): number {
    return this.cuts[vertex];
  }

  /** Mean cut of these corners, those with short hair left out. */
  share(corners: ArrayLike<number>): number {
    let sum = 0, n = 0;
    for (let k = 0; k < corners.length; k++) {
      if (!this.long[corners[k]]) continue;
      sum += this.cuts[corners[k]];
      n++;
    }
    return n ? sum / n : 0;
  }

  /** It has all grown back. */
  reset(): void {
    this.cuts.fill(0);
    (this.attr.array as Uint8Array).fill(0);
    this.attr.needsUpdate = true;
  }
}
