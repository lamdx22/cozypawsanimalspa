// One dirty part of a coat that is clean elsewhere: juice on a leg, sand on a head. It is washed off and dried there and
// nowhere else. On the coat it is the same dust and the same water as in the bath (pet/bath.ts), in a colour of its own, but it
// only keeps count of the corners of its own part.
import type { BufferAttribute, BufferGeometry } from 'three';
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { clamp } from '../core/tween';
import { behindTub } from './bath';
import { BONES, type BoneId, coated, LIDS } from './model';
import { sightOf } from './sight';

/** Half the size of the patch: never wider than this. On a short leg it reaches up to this height over the foot. */
const WIDE = 0.3, THIN = 0.1, TALL = 0.19;
/** What may be left at a corner that counts as clean, as dry. The shader draws nothing of either from there on. */
const REST = { dirty: 0.16, wet: 0.3 };

const P = new Vector3();
const W = new Vector3();
const smooth = (x: number): number => (x = clamp(x)) * x * (3 - 2 * x);

export class Stain {
  /** Goes up whenever something of it goes. */
  version = 0;
  private readonly attr: BufferAttribute;
  private readonly pos: ArrayLike<number>;
  private readonly bone: ArrayLike<number>;
  /** Its corners, and of each how dirty and how wet it is and how much it stands up as it dries. */
  private readonly at: Int32Array;
  private readonly deep: Float32Array;
  private readonly dust: Float32Array;
  private readonly wet: Float32Array;
  private readonly fluff: Float32Array;
  /** 1: the player can see it, so it has to be clean and dry. 2: bare skin, which dries by itself. */
  private readonly counts: Uint8Array;
  /** 1: thick mud lies on it, no water gets there. */
  private readonly under: Uint8Array;
  private readonly far: Float32Array;
  private readonly total: readonly [dirty: number, wet: number];
  /** How far a tool reaches: further on a large patch, so that none takes much longer than another. */
  private readonly reach: number;
  private stale = true;
  /** What is over goes by itself: dust (and water comes), or water. Share per second, and how long. */
  private rinse = 0;
  private dry = 0;
  private going = 0;

  /** `from`: the middle, on the skin. A leg is dirty from top to bottom, all other parts around that point. `eyes`: how high they are. `grit`: it is
   * grains, and they get thinner over a wider rim. */
  constructor(fur: BufferGeometry, attr: BufferAttribute, part: BoneId, from: Vector3, eyes: number, grit: boolean) {
    const pos = fur.getAttribute('position'), tag = fur.getAttribute('aBone'), sight = sightOf(fur), hair = coated(fur), own = BONES.indexOf(part);
    const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9), c = new Vector3().copy(from), half = new Vector3(WIDE, WIDE, WIDE);
    for (let i = 0; i < pos.count; i++) {
      if (tag.getX(i) !== own || !sight.seen[i]) continue;
      P.fromBufferAttribute(pos, i);
      lo.min(P);
      hi.max(P);
    }
    const limb = /^(arm|leg)/.test(part) && hi.x > lo.x;
    if (limb) {
      c.copy(lo).add(hi).multiplyScalar(0.5);
      half.copy(hi).sub(lo).multiplyScalar(0.62).clampScalar(THIN, WIDE);
      if (half.y < TALL) {
        // Next to nothing but a foot: it was in up to the tummy.
        half.set(Math.max(half.x, 0.15), TALL, WIDE);
        c.y = lo.y + TALL * 0.8;
      }
    }
    const at: number[] = [], deep: number[] = [], counts: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      if (tag.getX(i) >= LIDS) continue;
      P.fromBufferAttribute(pos, i);
      const thin = !hair(i);
      if (thin && !limb && !(tag.getX(i) === own && P.y > eyes)) continue; // the short hair around the brows gets dirty too, noses and mouths do not
      // A splash, not a ball: its rim runs in and out.
      const wobble = Math.sin(P.x * 19 + Math.sin(P.y * 13 + 1) * 1.7) * Math.sin(P.y * 16 + Math.sin(P.z * 11 + P.x * 7) * 1.9);
      const d = Math.hypot((P.x - c.x) / half.x, (P.y - c.y) / half.y, (P.z - c.z) / half.z) * (1 + 0.2 * wobble), amount = grit ? smooth((1.2 - d) / 0.55) : smooth((1.08 - d) / 0.3);
      if (amount < 0.02) continue;
      at.push(i);
      deep.push(amount);
      counts.push(amount > 0.5 && sight.seen[i] && sight.facing[i] > 0.3 && !behindTub(P) && (limb || !thin) ? (thin ? 2 : 1) : 0);
    }
    this.reach = B.STAIN_RADIUS * clamp(Math.sqrt(half.x * half.y) / 0.16, 1, 1.75);
    this.attr = attr;
    this.pos = pos.array;
    this.bone = tag.array;
    this.at = Int32Array.from(at);
    this.deep = Float32Array.from(deep);
    this.dust = Float32Array.from(deep);
    this.wet = new Float32Array(at.length);
    this.fluff = new Float32Array(at.length);
    this.counts = Uint8Array.from(counts);
    this.under = new Uint8Array(at.length);
    this.far = new Float32Array(at.length);
    const all = (what: (v: number) => boolean): number => Math.max(1, counts.filter(what).length);
    this.total = [all((v) => v > 0), all((v) => v === 1)];
  }

  /** Mostly as the player sees it. A foot in front of the leg must not keep the water off what shows beside it. */
  private gap(k: number, to: Vector3): number {
    const o = this.at[k] * 3, p = this.pos;
    return Math.hypot(p[o] - to.x, p[o + 1] - to.y, (p[o + 2] - to.z) * 0.35);
  }

  /** How far a rest-pose point is from the nearest corner of it. */
  near(to: Vector3): number {
    let best = Infinity;
    for (let k = 0; k < this.at.length; k++) if (this.deep[k] > 0.4) best = Math.min(best, this.gap(k, to));
    return best;
  }

  /** Thick mud on top of it, as rest-pose points: nothing gets clean there. */
  bury(points: readonly Vector3[], radius: number): void {
    for (let k = 0; k < this.at.length; k++) this.under[k] = points.some((p) => this.gap(k, p) < radius) ? 1 : 0;
  }

  /** One frame of the shower, or of the dryer, that went from `a` to `b` in the rest pose. */
  sweep(dry: boolean, a: Vector3, b: Vector3, dt: number): void {
    const radius = this.reach, len = a.distanceTo(b), steps = len > 0.5 ? 1 : Math.max(1, Math.ceil(len / (radius / 2)));
    const amount = dt / (dry ? B.STAIN_DRY_SEC : B.STAIN_RINSE_SEC) / steps, { dust, wet, deep, under, fluff } = this;
    for (let s = 1; s <= steps; s++) {
      W.copy(a).lerp(b, s / steps);
      for (let k = 0; k < dust.length; k++) {
        const w = amount * clamp((radius - this.gap(k, W)) / (radius * (1 - B.BATH_FLAT)));
        if (w <= 0) continue;
        if (dry) {
          fluff[k] = Math.min(1, fluff[k] + Math.min(w, wet[k]) * 1.8);
          wet[k] = Math.max(0, wet[k] - w);
        } else {
          if (!under[k]) dust[k] = Math.max(0, dust[k] - w);
          wet[k] = Math.min(smooth(deep[k] * 2), wet[k] + w * 1.5);
        }
      }
    }
    this.version++;
    this.stale = true;
  }

  private open(dry: boolean, k: number): boolean {
    return dry ? this.counts[k] === 1 && this.wet[k] > REST.wet : this.counts[k] > 0 && this.dust[k] > REST.dirty;
  }

  /** Share of what can be seen of it that is still dirty, or still wet. `free`: only what no mud lies on. */
  left(dry: boolean, free = false): number {
    let n = 0;
    for (let k = 0; k < this.at.length; k++) if (this.open(dry, k) && !(free && this.under[k])) n++;
    return n / this.total[dry ? 1 : 0];
  }

  /** How far it is, 1: done. Who has been at it for `sec` gets by with less, but not while a part of it was never touched. */
  done(dry: boolean, sec: number): number {
    let missed = 0;
    if (sec > B.STAIN_SURE_SEC) {
      const { counts, dust, wet, deep } = this, had = 1 - B.BATH_TOUCHED;
      for (let k = 0; k < counts.length; k++) if (dry ? counts[k] === 1 && wet[k] > had : counts[k] > 0 && dust[k] > deep[k] * had) missed++;
    }
    const least = sec > B.STAIN_SURE_SEC && missed / this.total[dry ? 1 : 0] <= B.STAIN_MISSED;
    return clamp((1 - this.left(dry)) / (least ? B.STAIN_ENOUGH_LEAST : B.STAIN_ENOUGH));
  }

  /** The way of a tool through what is left, from `start` to the nearest bit, on to the next one and so on: corners of the coat. */
  way(dry: boolean, start: Vector3, most: number, out: number[]): void {
    out.length = 0;
    const { far, at } = this, step = this.reach * 0.8;
    for (let k = 0; k < at.length; k++) far[k] = this.open(dry, k) && !this.under[k] ? 1 : 0;
    W.copy(start);
    while (out.length < most) {
      let best = -1, near = Infinity;
      for (let k = 0; k < at.length; k++) {
        if (!far[k]) continue;
        const d = this.gap(k, W);
        if (d < near) {
          near = d;
          best = k;
        }
      }
      if (best < 0) break;
      out.push(at[best]);
      W.fromArray(this.pos as number[], at[best] * 3);
      for (let k = 0; k < at.length; k++) if (far[k] && this.gap(k, W) < step) far[k] = 0;
    }
  }

  /** A corner in the rest pose, and the bone it hangs on. */
  corner(v: number, out: Vector3): BoneId {
    out.fromArray(this.pos as number[], v * 3);
    return BONES[this.bone[v]];
  }

  /** Any corner the player sees, for a drop to fall from: -1 when it is dry there. */
  drop(): number {
    const k = Math.floor(Math.random() * this.at.length);
    return this.counts[k] && this.wet[k] > 0.6 ? this.at[k] : -1;
  }

  /** The last bits wash out by themselves, `sec` for all of it: it is clean and wet. */
  clean(sec: number): void {
    this.rinse = 1 / sec;
    this.going = sec;
  }

  /** The last water goes. */
  evaporate(sec: number): void {
    this.rinse = 0;
    this.dust.fill(0);
    this.dry = 1 / sec;
    this.going = sec;
    this.stale = true;
  }

  update(dt: number): void {
    const { at, dust, wet, fluff, deep, attr } = this, n = at.length;
    if (this.going > 0) {
      this.going -= dt;
      this.stale = true;
      const last = this.going <= 0;
      for (let k = 0; k < n; k++) {
        if (this.rinse) {
          dust[k] = last ? 0 : Math.max(0, dust[k] - dt * this.rinse);
          wet[k] = Math.min(smooth(deep[k] * 2), wet[k] + dt * this.rinse);
        } else wet[k] = last ? 0 : Math.max(0, wet[k] - dt * this.dry);
      }
    }
    if (!this.stale) return;
    const out = attr.array as Uint8Array;
    this.stale = false;
    for (let k = 0; k < n; k++) {
      const o = at[k] * 4;
      if (fluff[k] > 0) {
        fluff[k] = Math.max(0, fluff[k] - dt * 0.6);
        out[o + 3] = fluff[k] * 255;
        this.stale = true;
      }
      out[o] = dust[k] * 255;
      out[o + 2] = wet[k] * 255;
    }
    attr.needsUpdate = true;
  }
}
