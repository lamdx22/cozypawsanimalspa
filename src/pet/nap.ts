// The lie of the coat, four bytes per vertex for the fur shader: how flat something presses the hair, how well a tangle
// is combed out there, whether soap may cover the spot, and how high the foam may stand on it.
import { Box3, BufferAttribute, DynamicDrawUsage, Sphere, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { makeOf } from './hide';
import { BONES, LIDS, type BoneId, type PetModel } from './model';

const PRESS = 0, COMBED = 1, SOAPED = 2, HIGH = 3;
/** Hair lies flat this far around a prop, and stands again a little further out. */
const FLAT = 0.02, STANDS = 0.05;
/** Around eyes, nose and mouth: no soap up to the first, thick foam from the last. */
const FACE = { bare: 0, soaped: 0.05, high: 0.1 };
/** Pads poke out of the foam: it is as thin as a film next to them. */
const PADS = { low: 0.012, high: 0.05 };

const P = new Vector3();
const smooth = (lo: number, hi: number, x: number): number => {
  const k = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return k * k * (3 - 2 * k);
};

interface Still { soaped: Float32Array; high: Float32Array; padded: Uint8Array }
const models = new WeakMap<BufferGeometry, Still>();

interface Press { at: Uint16Array | Uint32Array; weight: Float32Array; amount: number }

export class Nap {
  readonly attr: BufferAttribute;
  private readonly fur: BufferGeometry;
  private readonly still: Still;
  private readonly pressed: Press[] = [];
  /** Strokes of the brush so far, per hair. */
  private readonly work: Float32Array;

  /** `body` is where things will lie on the pet: its coat, or what is under its wool. */
  constructor(model: PetModel, body: BufferGeometry) {
    this.fur = body;
    this.still = models.get(model.fur) ?? study(model);
    models.set(model.fur, this.still);
    const n = model.fur.getAttribute('position').count;
    this.work = new Float32Array(n);
    this.attr = new BufferAttribute(new Uint8Array(n * 4), 4, true).setUsage(DynamicDrawUsage) as BufferAttribute;
    for (let i = 0; i < n; i++) this.set(i, SOAPED, this.still.soaped[i]);
    this.lower(null);
  }

  /** Skin with a pad or a claw on it. */
  get padded(): Uint8Array {
    return this.still.padded;
  }

  private set(i: number, channel: number, v: number): void {
    (this.attr.array as Uint8Array)[i * 4 + channel] = Math.round(v * 255);
  }

  private get(i: number, channel: number): number {
    return (this.attr.array as Uint8Array)[i * 4 + channel] / 255;
  }

  /** Something lies on these rest-pose points of one part and flattens the hair; returns the setter, 0..1. */
  press(bone: BoneId, points: Float32Array): (amount: number) => void {
    return this.pressAt(bone, (p) => 1 - smooth(FLAT, STANDS, nearest(points, p.x, p.y, p.z)));
  }

  /** The same by a rule: how flat the hair at a rest-pose point of that part lies, 0..1. */
  pressAt(bone: BoneId, share: (at: Vector3) => number): (amount: number) => void {
    const pos = this.fur.getAttribute('position'), tag = this.fur.getAttribute('aBone'), b = BONES.indexOf(bone);
    const at: number[] = [], weight: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      if (tag.getX(i) !== b) continue;
      const w = share(P.fromBufferAttribute(pos, i));
      if (w <= 0) continue;
      at.push(i);
      weight.push(w);
    }
    const own: Press = { at: Uint32Array.from(at), weight: Float32Array.from(weight), amount: 0 };
    this.pressed.push(own);
    return (amount) => {
      if (Math.abs(amount - own.amount) < 0.004 && amount !== 0 && amount !== 1) return;
      if (amount === own.amount) return;
      own.amount = amount;
      for (const p of this.pressed) for (let k = 0; k < p.at.length; k++) this.set(p.at[k], PRESS, 0);
      for (const p of this.pressed) {
        if (p.amount > 0) for (let k = 0; k < p.at.length; k++) this.set(p.at[k], PRESS, Math.max(this.get(p.at[k], PRESS), p.weight[k] * p.amount));
      }
      this.attr.needsUpdate = true;
    };
  }

  /** Bristles go over the coat: remembers where they worked, more in the middle of the stroke. */
  brush(at: Vector3, radius: number, amount: number): void {
    const p = this.fur.getAttribute('position').array as Float32Array, r2 = radius * radius;
    for (let i = 0, o = 0; o < p.length; i++, o += 3) {
      const dx = p[o] - at.x, dy = p[o + 1] - at.y, dz = p[o + 2] - at.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < r2) this.work[i] = Math.min(1, this.work[i] + amount * (1 - (d2 / r2) * 0.7));
    }
  }

  /** How much these hairs have been brushed, 0..1. */
  worked(hairs: readonly number[]): number {
    let sum = 0;
    for (const i of hairs) sum += this.work[i];
    return hairs.length ? sum / hairs.length : 0;
  }

  /** These hairs lie in order again, 0..1. */
  comb(hairs: readonly number[], amount: number): void {
    for (const i of hairs) if (this.get(i, COMBED) < amount) this.set(i, COMBED, amount);
    this.attr.needsUpdate = true;
  }

  /** The hair around a rest-pose point, every one given to the nearest of these centres. */
  shareOut(at: Vector3, radius: number, centres: readonly Vector3[]): number[][] {
    const pos = this.fur.getAttribute('position'), out: number[][] = centres.map(() => []);
    for (let i = 0; i < pos.count; i++) {
      if (P.fromBufferAttribute(pos, i).distanceToSquared(at) > radius * radius) continue;
      let best = 0;
      for (let k = 1; k < centres.length; k++) if (P.distanceToSquared(centres[k]) < P.distanceToSquared(centres[best])) best = k;
      out[best].push(i);
    }
    return out;
  }

  /** Foam stays low where `thin` is small: whatever sticks out of the coat there must show. */
  lower(thin: Float32Array | null): void {
    const { high } = this.still;
    for (let i = 0; i < high.length; i++) this.set(i, HIGH, high[i] * (thin ? thin[i] : 1));
    this.attr.needsUpdate = true;
  }
}

function nearest(points: Float32Array, x: number, y: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < points.length; i += 3) best = Math.min(best, (points[i] - x) ** 2 + (points[i + 1] - y) ** 2 + (points[i + 2] - z) ** 2);
  return Math.sqrt(best);
}

/** What never changes on a model: where its face and its pads are. */
function study(model: PetModel): Still {
  const { fur, detail } = model, pos = fur.getAttribute('position'), tag = fur.getAttribute('aBone'), mask = fur.getAttribute('aMask');
  const dp = detail.getAttribute('position'), dt = detail.getAttribute('aBone');
  const face: number[] = [], pads: number[] = [], nose = new Vector3(), eyes = { eye_L: new Box3(), eye_R: new Box3() };
  let noses = 0;
  for (let i = 0; i < dp.count; i++) if (BONES[dt.getX(i)] === 'nose') {
    nose.add(P.fromBufferAttribute(dp, i));
    noses++;
  }
  nose.divideScalar(Math.max(1, noses));
  for (let i = 0; i < dp.count; i++) {
    const name = BONES[dt.getX(i)];
    if (/^(eye_|lid_|nose|mouth_)/.test(name)) {
      if (name === 'eye_L' || name === 'eye_R') eyes[name].expandByPoint(P.fromBufferAttribute(dp, i));
      if (i % 2) continue;
      face.push(dp.getX(i), dp.getY(i), dp.getZ(i));
      // No soap between nose and mouth either.
      if (name === 'mouth_smile') face.push(...P.fromBufferAttribute(dp, i).lerp(nose, 0.5).toArray());
    } else if (/^(arm|leg)_/.test(name)) pads.push(dp.getX(i), dp.getY(i), dp.getZ(i));
  }
  const balls = Object.values(eyes).filter((b) => !b.isEmpty()).map((b) => b.getBoundingSphere(new Sphere()));
  // Of the cube around a ball the sphere is too wide by the root of three.
  for (const b of balls) b.radius /= Math.sqrt(3);
  const faces = Float32Array.from(face), paws = Float32Array.from(pads), n = pos.count;
  const inner = makeOf(fur).bare;
  const out: Still = { soaped: new Float32Array(n).fill(1), high: new Float32Array(n).fill(1), padded: new Uint8Array(n) };
  for (let i = 0; i < n; i++) {
    const name = BONES[tag.getX(i)];
    if (tag.getX(i) >= LIDS) out.soaped[i] = out.high[i] = 0;
    else if (name === 'head') {
      let d = nearest(faces, pos.getX(i), pos.getY(i), pos.getZ(i));
      // The skin behind an eyeball shows when the eye smiles.
      for (const b of balls) d = Math.min(d, Math.max(0, b.distanceToPoint(P.fromBufferAttribute(pos, i))));
      out.soaped[i] = smooth(FACE.bare, FACE.soaped, d);
      out.high[i] = smooth(FACE.bare, FACE.high, d);
    } else if (name.startsWith('ear') && inner > 0) {
      // The inside of an ear is told by its short hair.
      out.soaped[i] = smooth(0.16 * inner, 1.2 * inner, mask.getW(i));
      out.high[i] = smooth(0.4 * inner, 2.4 * inner, mask.getW(i));
    } else if (paws.length && /^(arm|leg)_/.test(name)) {
      const d = nearest(paws, pos.getX(i), pos.getY(i), pos.getZ(i));
      out.high[i] = smooth(PADS.low, PADS.high, d);
      out.padded[i] = d < PADS.low * 1.6 ? 1 : 0;
    }
  }
  return out;
}
