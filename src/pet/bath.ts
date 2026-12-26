// The coat during a bath: how dusty, soapy, wet and fluffy every vertex is. The CPU paints around the finger and sends
// four bytes per vertex to the fur shader. Progress is read off some 300 points spread over what the camera can see.
import { BufferAttribute, DynamicDrawUsage, Vector3 } from 'three';
import type { BufferGeometry, Matrix4 } from 'three';
import { BALANCE as B } from '../data/balance';
import { clamp } from '../core/tween';
import { BONES, coated, type BoneId } from './model';
import type { Nap } from './nap';
import { EYE, seenNow, sightOf } from './sight';

export type BathStage = 'dirty' | 'soapy' | 'wet';

type Least = Readonly<Record<BathStage, { touched: number; share: number }>>;
/** The same in every step: a stroke in passing is enough. */
function brushed(share: number): Least {
  const l = { touched: B.BATH_TOUCHED, share };
  return { dirty: l, soapy: l, wet: l };
}

/** Parts nobody may leave out, however much of the rest is done. Of the head it is what lies above the eyes: chin and cheeks
 * are none of them, a stroke across the belly brushes those as well. Both ears are one part, every leg and every arm is its own.
 * `least` says what share of its points the tool has to have been on, and how much at each; a part that shows fewer than `from`
 * is not asked for. */
const PARTS: readonly { bones: readonly BoneId[]; least: Least; from: number }[] = [
  { bones: ['head'], least: brushed(B.BATH_PARTS.crown), from: 3 },
  { bones: ['ear_L', 'ear_R'], least: brushed(B.BATH_PARTS.ears), from: B.BATH_EARS_FROM },
  { bones: ['leg_L'], least: brushed(B.BATH_PARTS.leg), from: 3 },
  { bones: ['leg_R'], least: brushed(B.BATH_PARTS.leg), from: 3 },
  { bones: ['arm_L'], least: B.BATH_ARM, from: 3 },
  { bones: ['arm_R'], least: B.BATH_ARM, from: 3 },
];
const HEAD = 0;
/** By bone: which of them it belongs to, -1 for none. */
const PART_OF = BONES.map((b) => PARTS.findIndex((p) => p.bones.includes(b)));

/** The front rim of the tub the camera looks over, with some room for the foam and the splashes on it. */
const RIM = { y: 0.23, z: 0.64 };
/** Hair this low touches the water: it stays wet whatever anyone does. */
const SHORE = 0.2;
/** What may be left at a point that counts as finished. The fur shader draws its line at the same place (MISS in
 * pet/fur.ts): a point that is not finished looks clearly undone, one that is finished looks done. */
const REST: Record<BathStage, number> = { dirty: 0.5, soapy: 0.22, wet: 0.4 };
/** What the sponge leaves of the dust: the soap carries it until the rinse. */
const HELD = 0.22;
/** How wet soap makes the hair. More than that comes from the shower itself, not from water that ran down. */
const LATHERED = 0.47;
/** Water runs down the coat this far under the shower and thins the soap there, but never washes it off for good. */
const RUN = { length: 0.5, width: 0.11, leaves: 0.42 };
const REACH: Record<BathStage, { radius: number; sec: number }> = {
  dirty: { radius: B.SOAP_RADIUS, sec: B.SOAP_SEC },
  soapy: { radius: B.RINSE_RADIUS, sec: B.RINSE_SEC },
  wet: { radius: B.DRY_RADIUS, sec: B.DRY_SEC },
};

/** At a place on the coat foam hides everything from the first of these on and nothing under the second; hair looks soaked from
 * the first of the others on and dry under the second. In step with what pet/fur.ts draws. */
const FOAM = { thick: 0.5, gone: 0.15 }, WATER = { soaked: 0.9, gone: 0.3 };

/** The front of the tub hides a rest-pose point from the camera. */
export function behindTub(p: Vector3): boolean {
  return p.z < RIM.z && p.y + ((EYE.y - p.y) * (RIM.z - p.z)) / (EYE.z - p.z) < RIM.y;
}

/** The attribute the fur shader reads. Every pet has its own, all zero while it is clean and dry. */
export function bathAttribute(fur: BufferGeometry): BufferAttribute {
  return new BufferAttribute(new Uint8Array(fur.getAttribute('position').count * 4), 4, true).setUsage(DynamicDrawUsage) as BufferAttribute;
}

const covers = new WeakMap<BufferGeometry, Int32Array>();
const P = new Vector3();

export class BathField {
  /** dust, soap, wet, fluff. */
  readonly attr: BufferAttribute;
  /** Vertices spread evenly over what the camera can see. */
  readonly points: Int32Array;
  /** Those of them whose cover is counted. A pet that hangs its ears or its head hides some; nobody has to wash those. */
  counted: Int32Array;
  private readonly fur: BufferGeometry;
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly bone: ArrayLike<number>;
  private readonly dust: Float32Array;
  private readonly soap: Float32Array;
  private readonly wet: Float32Array;
  private readonly fluff: Float32Array;
  /** Around thick mud the soap keeps its brown. */
  private readonly stains: Float32Array;
  /** Foam stays low around things that must be seen. */
  private readonly thin: Float32Array;
  private readonly nap: Nap;
  private readonly n: number;
  /** Height of the eyes in the rest pose. */
  readonly eyes: number;
  /** Per part: how many of its counted points the tool has been on, and how many there are. */
  private readonly had = new Uint16Array(PARTS.length);
  private readonly all = new Uint16Array(PARTS.length);
  /** The step `had` and `all` were counted for. */
  private at: BathStage = 'dirty';
  private stale = false;
  private airy = false;
  private wave = 0;
  private readonly waveAt = new Vector3();

  constructor(fur: BufferGeometry, attr: BufferAttribute, nap: Nap, eyes: number) {
    this.attr = attr;
    this.eyes = eyes;
    this.nap = nap;
    this.fur = fur;
    this.pos = fur.getAttribute('position').array as Float32Array;
    this.nor = fur.getAttribute('normal').array as Float32Array;
    this.bone = fur.getAttribute('aBone').array;
    const n = (this.n = this.pos.length / 3);
    this.dust = new Float32Array(n);
    this.soap = new Float32Array(n);
    this.wet = new Float32Array(n);
    this.fluff = new Float32Array(n);
    this.stains = new Float32Array(n);
    this.thin = new Float32Array(n).fill(1);
    let points = covers.get(fur);
    if (!points) covers.set(fur, (points = coverPoints(fur)));
    this.points = this.counted = points;
  }

  /** Leaves out what the pet hides the way it sits right now. */
  recount(bones: readonly Matrix4[]): void {
    const seen = seenNow(this.fur, bones, B.BATH_FACING * 0.8);
    this.counted = this.points.filter((v) => seen[v] === 1);
  }

  boneAt(v: number): BoneId {
    return BONES[this.bone[v]];
  }

  pointAt(v: number, out: Vector3): Vector3 {
    return out.fromArray(this.pos, v * 3);
  }

  normalAt(v: number, out: Vector3): Vector3 {
    return out.fromArray(this.nor, v * 3);
  }

  soapAt(v: number): number {
    return this.soap[v];
  }

  wetAt(v: number): number {
    return this.wet[v];
  }

  /** Mean soap of the counted points around a rest-pose point, or of the nearest one when none is that close. */
  soapAround(at: Vector3, radius: number): number {
    let sum = 0, n = 0, best = Infinity, near = 0;
    for (const v of this.points) {
      const d = this.pointAt(v, P).distanceTo(at);
      if (d < radius) {
        sum += this.soap[v];
        n++;
      }
      if (d < best) {
        best = d;
        near = v;
      }
    }
    return n ? sum / n : this.soap[near];
  }

  /** The most soap among these hairs. */
  soapOver(hairs: readonly number[]): number {
    let most = 0;
    for (const v of hairs) most = Math.max(most, this.soap[v]);
    return most;
  }

  /** The counted points at a rest-pose place: those of the same part within `radius`, or of any part, or else the nearest one. */
  around(at: Vector3, bone: BoneId, radius: number): Int32Array {
    const near = this.counted.filter((v) => this.gap(v, at) < radius), own = near.filter((v) => this.boneAt(v) === bone);
    if (near.length) return own.length ? own : near;
    let best = -1;
    for (const v of this.counted) if (best < 0 || this.gap(v, at) < this.gap(best, at)) best = v;
    return best < 0 ? near : Int32Array.of(best);
  }

  /** How much of the skin at these points has come to light on the screen, 0..1: none under dust and foam, `half` of it under
   * soaked hair, all of it under dry hair. */
  light(points: Int32Array, stage: BathStage, half: number): number {
    if (stage === 'dirty') return 0;
    // When a step ends the numbers are ahead of the picture, where the rest follows as a wave: the later of the two counts.
    const out = this.attr.array as Uint8Array;
    let sum = 0;
    for (const v of points) {
      const soap = Math.max(this.soap[v], out[v * 4 + 1] / 255), wet = Math.max(this.wet[v], out[v * 4 + 2] / 255);
      const bare = clamp((FOAM.thick - soap) / (FOAM.thick - FOAM.gone)), dry = stage === 'wet' ? clamp((WATER.soaked - wet) / (WATER.soaked - WATER.gone)) : 0;
      sum += bare * (half + (1 - half) * dry);
    }
    return points.length ? sum / points.length : 0;
  }

  // ---- whole-coat states ---------------------------------------------------------------------------------------

  /** Dull and dusty all over, still dry. */
  soil(): void {
    this.dust.fill(1);
    this.stale = true;
  }

  /** Into the water: the coat gets damp, the feet soaked. */
  soak(): void {
    for (let i = 0; i < this.n; i++) this.wet[i] = Math.max(this.wet[i], this.pos[i * 3 + 1] < 0.16 ? 1 : 0.39);
    this.spread(P.set(0, 0, 0.4));
  }

  stain(at: Vector3, radius: number): void {
    for (let i = 0; i < this.n; i++) this.stains[i] = Math.max(this.stains[i], clamp((1 - this.gap(i, at) / radius) * 1.8));
  }

  /** A film of foam around these points, thick foam everywhere else. */
  keepClear(points: readonly Vector3[]): void {
    this.thin.fill(1);
    for (const at of points) {
      for (let i = 0; i < this.n; i++) {
        const d = this.gap(i, at);
        if (d < B.FOAM_CLEAR * 1.25) this.thin[i] = Math.min(this.thin[i], clamp((d / B.FOAM_CLEAR - 0.55) * 1.6));
      }
    }
    this.nap.lower(this.thin);
  }

  private gap(i: number, at: Vector3): number {
    return Math.hypot(this.pos[i * 3] - at.x, this.pos[i * 3 + 1] - at.y, this.pos[i * 3 + 2] - at.z);
  }

  /** Clean, dry and combed. */
  reset(): void {
    this.dust.fill(0);
    this.soap.fill(0);
    this.wet.fill(0);
    this.wave = 0;
    this.stale = true;
  }

  // ---- strokes, all in the rest pose --------------------------------------------------------------------------

  /** One frame of a tool that went from `a` to `b`. */
  sweep(stage: BathStage, a: Vector3, b: Vector3, dt: number): void {
    const { radius, sec } = REACH[stage];
    const len = a.distanceTo(b);
    // A jump from one part to another is not a stroke.
    const steps = len > 0.5 ? 1 : Math.max(1, Math.ceil(len / (radius / 2)));
    for (let s = 1; s <= steps; s++) this.dab(stage, P.copy(a).lerp(b, s / steps), radius, dt / sec / steps);
    if (stage === 'soapy') this.runDown(b, dt / sec);
    this.stale = true;
  }

  private dab(stage: BathStage, at: Vector3, radius: number, amount: number): void {
    const p = this.pos, r2 = radius * radius, flat = radius * B.BATH_FLAT;
    for (let i = 0, o = 0; i < this.n; i++, o += 3) {
      const dx = p[o] - at.x, dy = p[o + 1] - at.y, dz = p[o + 2] - at.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2) continue;
      const d = Math.sqrt(d2);
      this.fill(stage, i, d <= flat ? amount : (amount * (radius - d)) / (radius - flat));
    }
  }

  private runDown(at: Vector3, amount: number): void {
    const p = this.pos;
    for (let i = 0, o = 0; i < this.n; i++, o += 3) {
      const down = at.y - p[o + 1];
      if (down <= 0 || down > RUN.length || this.soap[i] <= RUN.leaves) continue;
      const side = Math.hypot(p[o] - at.x, (p[o + 2] - at.z) * 0.6);
      if (side < RUN.width) this.soap[i] = Math.max(RUN.leaves, this.soap[i] - amount * 0.4 * (1 - down / RUN.length));
    }
  }

  private fill(stage: BathStage, i: number, w: number): void {
    if (stage === 'dirty') {
      const s = (this.soap[i] = Math.min(1, this.soap[i] + w));
      this.dust[i] = Math.max(Math.min(this.dust[i], 1 - s * (1 - HELD)), this.stains[i] * s * 0.9);
      this.wet[i] = Math.max(this.wet[i], s * LATHERED);
    } else if (stage === 'soapy') {
      const s = (this.soap[i] = Math.max(0, this.soap[i] - w));
      this.dust[i] = Math.min(this.dust[i], s);
      this.wet[i] = Math.min(1, this.wet[i] + w);
    } else {
      const before = this.wet[i], now = (this.wet[i] = Math.max(0, before - w));
      // The hair springs up as the last water leaves it.
      if (now < 0.55 && before > now) {
        this.fluff[i] = Math.min(1, this.fluff[i] + (before - now) * 2.4);
        this.airy = true;
      }
    }
  }

  // ---- progress ------------------------------------------------------------------------------------------------

  isFull(stage: BathStage, v: number): boolean {
    return (stage === 'dirty' ? 1 - this.soap[v] : stage === 'soapy' ? this.soap[v] : this.wet[v]) <= REST[stage];
  }

  /** What the tool of this stage itself has done at a point, 0..1; water that ran down there is not its work. */
  private worked(stage: BathStage, v: number): number {
    return stage === 'dirty' ? this.soap[v] : stage === 'soapy' ? (this.wet[v] - LATHERED) / (1 - LATHERED) : 1 - this.wet[v];
  }

  private partOf(v: number): number {
    const p = PART_OF[this.bone[v]];
    return p === HEAD && this.pos[v * 3 + 1] < this.eyes ? -1 : p;
  }

  /** Share of the counted points that are full in this stage, 0..1. */
  coverage(stage: BathStage): number {
    const { had, all } = this;
    had.fill(0);
    all.fill(0);
    this.at = stage;
    let n = 0;
    for (const v of this.counted) {
      if (this.isFull(stage, v)) n++;
      const part = this.partOf(v);
      if (part < 0) continue;
      all[part]++;
      if (this.worked(stage, v) >= PARTS[part].least[stage].touched) had[part]++;
    }
    return n / Math.max(1, this.counted.length);
  }

  /** At the last `coverage`: the tool has hardly been on this one of PARTS. */
  lacks(part: number): boolean {
    const n = this.all[part], { least, from } = PARTS[part];
    return n >= from && this.had[part] < n * least[this.at].share;
  }

  /** At the last `coverage`: the tool has been on every one of PARTS, be it in passing. */
  get allOver(): boolean {
    for (let i = 0; i < PARTS.length; i++) if (this.lacks(i)) return false;
    return true;
  }

  /** How a bone lights up while the step waits for what was left out: uAsk in pet/fur.ts. The inside of an ear and the sole of
   * a foot have hardly any hair, but around the eyes nobody can wash. A front leg lights up as a whole: water and air from the
   * belly get half way over it, and the strip that is left is too thin to point at anything. */
  call(bone: number): number {
    const part = PART_OF[bone];
    return part < 0 || !this.lacks(part) ? 0 : part === HEAD ? 2 : PARTS[part].least === B.BATH_ARM ? 4 : 3;
  }

  /** The point belongs to a part that has been left out. */
  missing(v: number): boolean {
    const part = this.partOf(v);
    return part >= 0 && this.lacks(part);
  }

  /** Enough is done: the rest, the back included, follows by itself, outwards from a rest-pose point. */
  finish(stage: BathStage, from: Vector3): void {
    for (let i = 0; i < this.n; i++) this.fill(stage, i, 1);
    if (stage === 'soapy') this.wet.fill(1);
    this.spread(from);
  }

  private spread(from: Vector3): void {
    this.wave = B.BATH_SPREAD_SEC;
    this.waveAt.copy(from);
    this.stale = true;
  }

  // ---- frame ---------------------------------------------------------------------------------------------------

  /** What is on screen follows the numbers above: at once under the finger, as a wave when the rest is filled in. */
  update(dt: number): void {
    if (this.airy) {
      let any = false;
      for (let i = 0; i < this.n; i++) {
        if (this.fluff[i] <= 0) continue;
        this.fluff[i] = Math.max(0, this.fluff[i] - dt * 0.6);
        any = true;
      }
      this.airy = any;
      this.stale = true;
    }
    if (!this.stale) return;
    const out = this.attr.array as Uint8Array;
    const waving = this.wave > 0;
    this.wave = Math.max(0, this.wave - dt);
    const front = waving ? (1 - this.wave / B.BATH_SPREAD_SEC) * 1.7 : 9, most = waving ? Math.ceil((dt / 0.18) * 255) : 255;
    this.stale = this.wave > 0;
    for (let i = 0, o = 0; i < this.n; i++, o += 4) {
      const step = !waving || this.wave === 0 ? 255 : this.gap(i, this.waveAt) < front ? most : 0;
      if (step === 0) continue;
      ease(out, o, this.dust[i] * 255, step);
      ease(out, o + 1, this.soap[i] * 255, step);
      ease(out, o + 2, this.wet[i] * 255, step);
      out[o + 3] = this.fluff[i] * 255;
    }
    this.attr.needsUpdate = true;
  }
}

function ease(out: Uint8Array, i: number, to: number, step: number): void {
  const d = to - out[i];
  out[i] = Math.abs(d) <= step ? to : out[i] + Math.sign(d) * step;
}

/** Hair the camera sees in the rest pose, thinned to an even spread. */
function coverPoints(fur: BufferGeometry): Int32Array {
  const pos = fur.getAttribute('position'), hair = coated(fur), sight = sightOf(fur), n = pos.count;
  const seen: number[] = [];
  const p = new Vector3();
  for (let i = 0; i < n; i++) {
    if (!hair(i) || !sight.seen[i] || sight.facing[i] < B.BATH_FACING || pos.getY(i) < SHORE) continue;
    p.fromBufferAttribute(pos, i);
    if (behindTub(p)) continue;
    seen.push(i);
  }
  // Farthest-point picks give an even cover whatever the mesh density.
  const near = new Float32Array(seen.length).fill(Infinity), out: number[] = [];
  let next = 0;
  while (seen.length && out.length < B.BATH_POINTS) {
    const v = seen[next];
    out.push(v);
    const px = pos.getX(v), py = pos.getY(v), pz = pos.getZ(v);
    let far = 0;
    for (let i = 0; i < seen.length; i++) {
      const u = seen[i], dx = pos.getX(u) - px, dy = pos.getY(u) - py, dz = pos.getZ(u) - pz;
      near[i] = Math.min(near[i], dx * dx + dy * dy + dz * dz);
      if (near[i] > far) {
        far = near[i];
        next = i;
      }
    }
    if (far < 1e-6) break;
  }
  return Int32Array.from(out);
}
