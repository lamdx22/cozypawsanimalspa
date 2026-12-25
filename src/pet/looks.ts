// How each ailment looks on the coat, from the first glance to the moment it is gone.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { AilmentType } from '../data/levels';
import { makeProp, propGeometry, propMaterial } from '../core/props';
import { clamp, ease, rand } from '../core/tween';
import { Ache } from './ache';
import type { Ailment, Mark } from './ailments';
import { dyed } from './dye';
import { halves, Hug } from './hug';
import { coatAt, knot, matted } from './knot';
import { BONES, type BoneId } from './model';
import type { Pet, SkinSpot } from './pet';
import { openOn } from './seat';
import { facing } from './sight';
import { claws, dots, flatOn, scrape, type Wound, type WoundKind } from './wound';

export interface Look {
  /** Stage or progress changed. */
  redraw(): void;
  update(dt: number): void;
}

/** A wound shrinks while it is worked on, but this much of it stays until the very end: what cannot be seen any more has to
 * be done, and what is not done has to be seen (GDD section 4). */
const LAST = 0.4;
/** Then it is gone at once, seconds. */
const GONE = 0.16;

type Paint = (mud: number, crust: number, tangle: number, sore?: number) => void;

const SCALE: Partial<Record<AilmentType, number>> = { leaf: 1.15, thorn: 1.1, flea: 1.05, goo: 1.25, sting: 0.95, bump: 1.12, splinter: 1.05, tangle: 1.12 };

const N = new Vector3();
const V = new Vector3();
const W = new Vector3();
const UP = new Vector3(0, 1, 0);
const Q = new Quaternion();
const M = new Matrix4();

/** A thing stuck to the coat: it bounces, flashes, and leans out with the tweezers. */
class PropLook implements Look {
  protected readonly a: Ailment;
  protected readonly pet: Pet;
  protected readonly size: number;
  protected t = 0;

  constructor(a: Ailment, pet: Pet, name: string) {
    this.a = a;
    this.pet = pet;
    this.size = SCALE[a.type] ?? 1;
    a.prop = name ? makeProp(name) : new Mesh();
    if (a.def.tint) a.prop.geometry = dyed(name, a.def.tint);
    pet.attach(a.bone, a.prop, a.point, a.normal, a.spin);
  }

  redraw(): void {}

  /** How far it stands out of the skin: what was buried comes up slowly and in its full size, all else pops up. */
  protected get out(): number {
    return this.a.buried ? this.a.shown : 1;
  }

  protected beat(): number {
    const { a } = this;
    const pop = a.shown < 1 && !a.buried ? ease.back(a.shown) : 1;
    return pop * (1 + Math.sin(a.bump * Math.PI * 3) * a.bump * 0.35 + (a.flash > 0 ? Math.sin(a.flash * 12) * 0.14 : 0));
  }

  update(dt: number): void {
    const { a, pet } = this, m = a.prop;
    if (!m) return;
    m.visible = !a.unseen;
    if (a.done) return;
    this.t += dt;
    const s = this.size * this.beat();
    m.scale.set(s * (1 - a.pull * 0.12), s * (1 + a.pull * 0.45), s * (1 - a.pull * 0.12));
    pet.attach(a.bone, m, a.point, a.normal, a.spin);
    if (this.out < 1) this.sink(m, (1 - this.out) * s);
    if (a.pull > 0) {
      // Pulled things lean out with the finger and shiver just before they give.
      N.copy(a.pullDir).transformDirection(M.copy(m.parent!.matrixWorld).invert());
      m.position.addScaledVector(N, a.pull * 0.045 + Math.sin(this.t * 60) * 0.002 * a.pull);
      Q.setFromUnitVectors(UP, N);
      m.quaternion.slerp(Q, a.pull * 0.4);
    }
  }

  /** Into the skin by `share` of its own height. */
  protected sink(m: Mesh, share: number): void {
    m.position.addScaledVector(N.copy(this.a.normal).transformDirection(this.pet.boneInverse(this.a.bone)), -share * tall(m.geometry));
  }
}

const tall = (g: BufferGeometry): number => {
  if (!g.boundingBox) g.computeBoundingBox();
  return g.boundingBox!.max.y;
};

/** Half sizes of the wounds on the skin, across and up: what a thin leg has to have room for. The cream lies inside of it. */
const EXTENT = { cut: [0.11624, 0.0925], scratch: [0.08998, 0.0771], rash: [0.12416, 0.11014] } as const;
/** It goes under the plaster in this time, seconds. */
const HEALED = 0.3;

/** A wound drawn into the skin and the hair: see wound.ts. Nothing lies on the coat. */
abstract class WoundLook implements Look {
  protected readonly a: Ailment;
  protected readonly pet: Pet;
  protected readonly hug: Hug;
  protected wound: Wound | null = null;
  private on = 1;

  constructor(a: Ailment, pet: Pet, spin: number) {
    this.a = a;
    this.pet = pet;
    const [x, z] = EXTENT[a.type as WoundKind];
    this.hug = new Hug(pet, a.bone, a.point, a.normal, spin, x, z);
    a.fit = this.hug.fit;
  }

  protected draw(art: Uint8Array): void {
    const { a, hug } = this;
    this.wound = this.pet.addWound(a.bone, a.point, a.normal, hug.axis, a.fit, a.type as WoundKind, art);
  }

  protected flat(at: Vector3): readonly [number, number] {
    return flatOn(at, this.a.point, this.a.normal, this.hug.axis, this.a.fit);
  }

  redraw(): void {
    this.show(0);
  }

  protected show(clean: number): void {
    const { a } = this;
    const beat = a.flash > 0 ? 0.5 + 0.5 * Math.sin(a.flash * 12) : 0;
    this.wound?.show(this.on * a.shown * (1 - beat * 0.35), 1 + Math.sin(a.bump * Math.PI * 3) * a.bump * 0.12 + beat * 0.08, clean);
  }

  update(dt: number): void {
    this.on = this.a.done ? Math.max(0, this.on - dt / HEALED) : 1;
    this.redraw();
  }
}

/** Three strokes of a claw. */
class ScratchLook extends WoundLook {
  constructor(a: Ailment, pet: Pet) {
    super(a, pet, a.spin);
    this.draw(claws(a.id, a.fit));
  }
}

class FleaLook extends PropLook {
  override update(dt: number): void {
    const { a, pet } = this, m = a.prop, route = a.route!;
    super.update(dt);
    if (!m || a.done) return;
    if (route.hop < 0) {
      m.scale.y *= 1 + Math.sin(route.sat * 9) * 0.06;
      return;
    }
    pet.attach(a.bone, m, a.point, a.normal, a.spin);
    m.parent!.worldToLocal(m.position.copy(route.at));
    m.scale.set(this.size * 0.92, this.size * (1 + Math.sin(route.hop * Math.PI) * 0.3), this.size * 0.92);
  }
}

/** Paint only: mud and baked-on dirt. */
class PaintLook implements Look {
  private readonly a: Ailment;
  private readonly paint: Paint;
  private t = 0;
  private left = 1;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.paint = pet.addSpot(a.point, a.radius * 1.12, a.color);
  }

  redraw(): void {
    const { a } = this;
    // For the shader 0.61 is a patch of two fifths of the width; of the crust it is that share of the plates.
    if (!a.done) this.left = 1 - a.progress * (1 - LAST) * 0.65;
    const show = this.left * a.shown * (1 + (a.flash > 0 ? Math.sin(this.t * 9) * 0.1 : 0));
    if (a.type === 'mud') this.paint(show, 0, 0);
    else this.paint(0, show, 0);
  }

  update(dt: number): void {
    this.t += dt;
    if (this.a.done && this.left > 0) this.left = Math.max(0, this.left - dt / GONE);
    else if (this.a.flash <= 0) return;
    this.redraw();
  }
}

/** A dull, matted heap with rolled-up locks on it. They come loose one by one, first the one the brush works on; the two big
 * ones in the middle hold out to the end. */
class TangleLook extends PropLook {
  private readonly bits: Bits;
  private readonly paint: Paint;
  /** What is left of the heap, and how far the soap covers it. */
  private left = 1;
  private under = 0;
  /** The hair that belongs to each lock, and how far the lock has come loose. */
  private readonly hairs: number[][];
  /** The hair right under the heap: foam on it hides the locks. */
  private readonly bed: number[];
  private readonly loose: Float32Array;
  private readonly free: boolean[];

  constructor(a: Ailment, pet: Pet) {
    super(a, pet, '');
    a.prop!.removeFromParent();
    const coat = coatAt(pet, a.point), flat = knot(matted(coat).lerp(coat, 0.4)), hug = new Hug(pet, a.bone, a.point, a.normal, a.spin, ...halves(flat, this.size));
    a.fit = hug.fit;
    this.bits = new Bits(hug.bend(flat, this.size, 1, 0.024));
    a.prop = this.bits.mesh;
    pet.attach(a.bone, a.prop, a.point, a.normal, a.spin);
    this.paint = pet.addSpot(a.point, a.radius * 1.1 * Math.max(0.75, a.fit));
    a.prop.scale.setScalar(this.size);
    a.prop.updateMatrix();
    const out = M.copy(pet.boneInverse(a.bone)).invert().multiply(a.prop.matrix);
    this.hairs = pet.nap.shareOut(a.point, a.radius * 1.5, this.bits.centres.map((c) => c.clone().applyMatrix4(out)));
    const pos = pet.body.getAttribute('position'), tag = pet.body.getAttribute('aBone'), own = BONES.indexOf(a.bone);
    this.bed = this.hairs.flat().filter((v) => tag.getX(v) === own && V.fromBufferAttribute(pos, v).distanceTo(a.point) < a.radius * 1.15);
    this.loose = new Float32Array(this.hairs.length);
    this.free = this.hairs.map(() => false);
  }

  /** As many locks are free as the work so far has earned; which ones is up to the brush. */
  private pick(): void {
    const { a, pet, free } = this, n = free.length, due = a.done ? n : Math.min(n - CORE, Math.floor(a.progress * (n - CORE + 0.5)));
    for (let have = free.filter(Boolean).length; have < due; have++) {
      let best = -1, most = -1;
      for (let k = a.done ? 0 : CORE; k < n; k++) {
        const work = free[k] ? -2 : pet.nap.worked(this.hairs[k]);
        if (work > most) {
          most = work;
          best = k;
        }
      }
      if (best < 0) return;
      free[best] = true;
    }
  }

  override redraw(): void {
    const { a, pet } = this;
    if (!this.bits) return;
    const show = a.hidden ? 0 : this.left * a.shown;
    this.paint(0, 0, show);
    // A lock that is worked on loosens a little before it goes.
    this.bits.scale((k) => (1 - Math.min(0.18, pet.nap.worked(this.hairs[k]) * 0.18)) * (1 - this.loose[k]) * this.left * (1 - this.under));
  }

  override update(dt: number): void {
    const { a, pet } = this;
    super.update(dt);
    let busy = false;
    // The locks are longer than the edge of the foam is wide: they go with its first bubbles and come back when the last ones
    // are rinsed off, or they would be drawn across it.
    const under = a.stage === 'covered' ? clamp(pet.bath.soapOver(this.bed) * 4 - 0.3) : 0;
    if (under !== this.under) busy = true;
    this.under = under;
    if (a.progress > 0 || a.done) this.pick();
    this.free.forEach((free, k) => {
      if (!free || this.loose[k] >= 1) return;
      this.loose[k] = Math.min(1, this.loose[k] + dt / 0.22);
      pet.nap.comb(this.hairs[k], this.loose[k]);
      busy = true;
    });
    if (a.done && this.left > 0) this.left = Math.max(0, this.left - dt / 0.22);
    else if (!busy && a.shown >= 1) return;
    this.redraw();
    if (a.prop) a.prop.visible = !a.hidden && this.left > 0;
  }
}

/** The first locks of the prop, the big ones in the middle. */
const CORE = 2;

/** Sticky candy: glossy and stiff first, then it sags and wobbles like jelly, and draws out like cheese. */
class GooLook extends PropLook {
  override update(dt: number): void {
    const { a, pet } = this, pull = a.pull;
    a.pull = 0; // it never leans like a thorn: see below
    super.update(dt);
    a.pull = pull;
    const m = a.prop;
    if (!m || a.done) return;
    const soft = a.stage === 'soft' ? 1 : a.progress, w = Math.sin(this.t * 11) * 0.07 * soft * (1 - pull);
    m.scale.x *= 1 + soft * 0.14 + w;
    m.scale.z *= 1 + soft * 0.2 - w;
    m.scale.y *= (1 - soft * 0.18) * (1 + Math.sin(this.t * 14) * 0.08 * soft);
    if (pull <= 0) return;
    // One end stays on the coat, the other follows the tweezers; what it gains in length it loses in width.
    N.copy(a.tug).sub(a.world(pet, V));
    const long = Math.max(1, N.length() / (0.07 * this.size)), thin = 1 / Math.sqrt(Math.min(4, long));
    N.normalize().transformDirection(M.copy(m.parent!.matrixWorld).invert());
    m.quaternion.slerp(Q.setFromUnitVectors(UP, N), clamp(pull * 3));
    m.scale.set(m.scale.x * thin, m.scale.y * Math.min(4, long), m.scale.z * thin);
  }
}

/** The loose pieces of a prop: which one every vertex belongs to, and the middle and the reach of each. */
function pieces(source: BufferGeometry): { of: Uint16Array; centres: Vector3[]; reach: number[] } {
  const pos = source.getAttribute('position'), n = pos.count, root = new Int32Array(n).map((_, i) => i);
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]];
    return i;
  };
  const at = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const key = `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
    const twin = at.get(key);
    if (twin === undefined) at.set(key, i);
    else root[find(i)] = find(twin);
  }
  const idx = source.index!;
  for (let i = 0; i < idx.count; i += 3) {
    const a = find(idx.getX(i));
    root[find(idx.getX(i + 1))] = a;
    root[find(idx.getX(i + 2))] = find(a);
  }
  const names = new Map<number, number>(), tally: number[] = [], centres: Vector3[] = [], of = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const r = find(i);
    let k = names.get(r);
    if (k === undefined) {
      names.set(r, (k = centres.length));
      centres.push(new Vector3());
      tally.push(0);
    }
    of[i] = k;
    centres[k].add(V.fromBufferAttribute(pos, i));
    tally[k]++;
  }
  centres.forEach((c, k) => c.divideScalar(tally[k]));
  const reach = centres.map(() => 0);
  for (let i = 0; i < n; i++) reach[of[i]] = Math.max(reach[of[i]], V.fromBufferAttribute(pos, i).distanceTo(centres[of[i]]));
  return { of, centres, reach };
}

/** Splits a prop into its loose bits, so they can go one by one. */
class Bits {
  readonly mesh: Mesh;
  readonly count: number;
  readonly centres: Vector3[];
  private readonly from: Float32Array;
  private readonly mid: Float32Array;
  private readonly of: Uint16Array;

  constructor(source: BufferGeometry) {
    const g = new BufferGeometry();
    for (const [name, attr] of Object.entries(source.attributes)) g.setAttribute(name, name === 'position' ? attr.clone().setUsage(DynamicDrawUsage) : attr);
    g.setIndex(source.index);
    g.userData.own = true; // the pet throws it away with itself
    this.mesh = new Mesh(g, propMaterial);
    const pos = source.getAttribute('position'), n = pos.count, { of, centres } = pieces(source);
    this.of = of;
    this.centres = centres;
    this.count = centres.length;
    this.from = new Float32Array(pos.array as Float32Array);
    this.mid = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) centres[of[i]].toArray(this.mid, i * 3);
  }

  /** Size of every bit, 0..1. */
  scale(of: (bit: number) => number): void {
    const attr = this.mesh.geometry.getAttribute('position'), out = attr.array as Float32Array;
    const s = Array.from({ length: this.count }, (_, k) => of(k));
    for (let i = 0; i < out.length; i++) out[i] = this.mid[i] + (this.from[i] - this.mid[i]) * s[this.of[(i / 3) | 0]];
    attr.needsUpdate = true;
  }
}

/** Dollops of cream: one draw call for all of them. */
class Cream {
  private readonly mesh: InstancedMesh;
  private readonly marks: Mark[];
  private readonly pose: Matrix4[];
  private readonly size: number;
  /** Its own shape, if it was dyed. */
  private own: BufferGeometry | null = null;
  private melt = 0;
  melting = false;

  constructor(pet: Pet, bone: BoneId, marks: Mark[], size: number) {
    this.marks = marks;
    this.size = size;
    this.mesh = new InstancedMesh(propGeometry('cream'), propMaterial, marks.length);
    this.mesh.frustumCulled = false;
    const holder = new Mesh();
    this.pose = marks.map((m, i) => {
      pet.attach(bone, holder, m.point, m.normal, i * 2.1);
      holder.updateMatrix();
      return holder.matrix.clone();
    });
    holder.removeFromParent();
    pet.skel.bones[bone].add(this.mesh);
    this.update(0);
  }

  /** All of it in one colour, its tips paler. */
  dye(color: string): void {
    const g = this.mesh.geometry.clone(), col = g.getAttribute('color'), c = new Color(color), tip = c.clone().lerp(new Color('#fff'), 0.72);
    c.lerp(tip, 0.25);
    for (let i = 0; i < col.count; i++) (col.getX(i) > 0.5 ? tip : c).toArray(col.array, i * 3);
    g.userData.own = true;
    this.own = this.mesh.geometry = g;
  }

  update(dt: number): void {
    if (this.melting) this.melt = Math.min(1, this.melt + dt / 0.4);
    this.mesh.visible = this.melt < 1;
    if (!this.mesh.visible) return;
    this.marks.forEach((m, i) => {
      if (m.done) m.t = Math.min(1, m.t + dt / 0.34);
      const grow = m.t > 0 ? ease.back(m.t) * this.size : 0;
      this.mesh.setMatrixAt(i, M.copy(this.pose[i]).scale(V.set(grow * (1 + this.melt * 0.7), grow * (1 - this.melt), grow * (1 + this.melt * 0.7))));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  drop(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.own?.dispose();
  }
}

/** Screen-right along the skin: a cut always lies across, so one stroke from side to side covers it. */
function across(normal: Vector3): Vector3 {
  const x = new Vector3(1, 0, 0).addScaledVector(normal, -normal.x);
  return x.lengthSq() < 0.05 ? x.set(0, 0, 1).addScaledVector(normal, -normal.z).normalize() : x.normalize();
}

/** Turn that lays the prop's own X across the screen once it stands on `normal`. */
export function spinAcross(pet: Pet, bone: BoneId, normal: Vector3): number {
  const m = new Mesh();
  pet.attach(bone, m, V.set(0, 0, 0), normal, 0);
  m.removeFromParent();
  const local = across(normal).transformDirection(pet.boneInverse(bone)).transformDirection(M.makeRotationFromQuaternion(m.quaternion).invert());
  return Math.atan2(-local.z, local.x);
}

const mark = (s: SkinSpot): Mark => ({ ...s, done: false, t: 0 });

/** A lump is modelled as high as the hair: it stands off this far, and the skin shows no gap. */
const LIE = 0.003;

/** A spot of the wound for the player to reach: near the outline it moves in until it faces the camera. */
function inSight(hug: Hug, x: number, z: number): SkinSpot & { x: number; z: number } {
  for (let k = 1; ; k -= 0.09) {
    const s = hug.spot(x * k, z * k);
    if (k < 0.5 || facing(s.point, s.normal) > 0.3) return { ...s, x: x * k, z: z * k };
  }
}

/** The dots of a rash: one in the middle, six around it. One that a chin, a paw or a toe pad would cover goes to the nearest
 * free place of the ring or inside of it, never close to another: whatever can be seen has to be all there is. */
function rashSpots(pet: Pet, bone: BoneId, hug: Hug): (SkinSpot & { x: number; z: number })[] {
  const R = B.CREAM_RASH_RING, shows = openOn(pet, bone), least = bone.startsWith('ear') ? 0.55 : 0.3; // a sad ear turns away
  const open = (s: SkinSpot): boolean => facing(s.point, s.normal) > least && shows(s.point);
  const out = [{ ...hug.spot(0, 0), x: 0, z: 0 }], late: number[] = [];
  const at = (turn: number, k: number) => inSight(hug, Math.cos(turn) * R * k, Math.sin(turn) * R * k);
  const free = (s: { x: number; z: number }): number => Math.min(...out.map((o) => Math.hypot(o.x - s.x, o.z - s.z)));
  for (let i = 0; i < 6; i++) {
    const s = at((i * Math.PI) / 3, 1);
    if (open(s)) out.push(s);
    else late.push((i * Math.PI) / 3);
  }
  for (const turn of late) {
    const home = at(turn, 1);
    let best = home, price = Infinity;
    for (let k = 1.45; k > 0.55; k -= 0.15) for (let d = -8; d <= 8; d++) {
      const s = at(turn + d * 0.39, k), cost = Math.hypot(s.x - home.x, s.z - home.z) + Math.max(0, R * 0.95 - free(s)) * 8;
      if (cost >= price || !open(s)) continue;
      price = cost;
      best = s;
    }
    out.push(best);
  }
  return out;
}

/** In the tub the water hides the belly up to here. */
const DEEP = 0.145;

/** A scrape: grit comes off where the cotton goes, then five dots of cream in a row, then the plaster. */
class CutLook extends WoundLook {
  private cream: Cream | null = null;
  /** How much of the wiping the wound shows, and after that how much is left of the last crumbs. */
  private wiped = 0;
  private grit = 1;
  private clean = 0;

  constructor(a: Ailment, pet: Pet) {
    super(a, pet, spinAcross(pet, a.bone, a.normal));
    const half = (B.CREAM_CUT_DOTS - 1) / 2;
    a.marks = Array.from({ length: B.CREAM_CUT_DOTS }, (_, i) => mark(inSight(this.hug, ((i - half) / half) * B.CREAM_CUT_LENGTH * 0.5, 0)));
    const shows = openOn(pet, a.bone);
    const { art, grains } = scrape(a.id, a.fit, a.marks.map((m) => this.flat(m.point)), (x, z) => {
      const s = this.hug.spot(x, z);
      return s.point.y > DEEP && facing(s.point, s.normal) > 0.35 && shows(s.point) ? this.flat(s.point) : null;
    });
    this.draw(art);
    this.wound!.scatter(grains);
  }

  override redraw(): void {
    const { a, pet } = this;
    this.show(this.clean);
    if (a.stage === 'grimy') {
      if (a.progress > this.wiped) this.wound!.wipe((this.wiped = a.progress), a.workAt);
    } else if (a.stage === 'clean') this.cream ??= new Cream(pet, a.bone, a.marks, 0.62 * Math.sqrt(a.fit));
    else if (a.done) {
      this.cream?.drop();
      this.cream = null;
    }
  }

  override update(dt: number): void {
    if (this.a.stage !== 'grimy') {
      if (this.grit > 0) this.wound!.fade((this.grit = Math.max(0, this.grit - dt / GONE)));
      this.clean = Math.min(1, this.clean + dt / 0.3);
    }
    super.update(dt);
    this.cream?.update(dt);
  }
}

/** Wet hair, as the fur shader darkens it. */
const soaked = (c: Color): Color => c.setRGB(c.r * (0.36 + 0.64 * c.r) * 0.57, c.g * (0.36 + 0.64 * c.g) * 0.62, c.b * (0.36 + 0.64 * c.b) * 0.7);

/** A round red lump that goes down under the ice; the sting still has its stinger in. */
class LumpLook extends PropLook {
  private readonly lump: Mesh;
  private readonly flat = propGeometry('bump');
  private readonly hug: Hug;
  private readonly stinger: Mesh | null = null;
  private readonly paint: Paint;
  private readonly press: (amount: number) => void;
  /** Size and swelling the lump was last shaped for, and how much of it was shown then. */
  private laid = -1;
  private seen = -1;
  /** Its own colours and that of the soaked coat around: it swells up out of wet hair before it is red. */
  private readonly red: BufferAttribute;
  private readonly coat: Color;

  constructor(a: Ailment, pet: Pet) {
    super(a, pet, 'bump');
    this.lump = a.prop!;
    this.hug = new Hug(pet, a.bone, a.point, a.normal, a.spin, ...halves(this.flat, this.size));
    a.fit = this.hug.fit;
    this.lump.geometry = this.hug.bend(this.flat, this.size);
    this.red = this.flat.getAttribute('color') as BufferAttribute;
    this.coat = soaked(coatAt(pet, a.point));
    this.press = pet.nap.press(a.bone, this.hug.footprint(this.flat, this.size * 0.9));
    this.paint = pet.addSpot(a.point, 0.17);
    if (a.type === 'sting') {
      a.prop = this.stinger = makeProp('stinger');
      pet.attach(a.bone, this.stinger, a.point, a.normal, a.spin);
    }
  }

  override redraw(): void {
    const { a } = this, on = a.done ? 0 : a.shown;
    this.paint(0, 0, 0, (a.stage === 'stinger' ? 0.6 : 0.85 * (1 - a.progress * 0.35)) * on);
    this.press(on);
  }

  override update(dt: number): void {
    const { a, pet } = this;
    this.t += dt;
    if (a.shown !== this.seen) {
      this.seen = a.shown;
      this.redraw();
      if (a.buried) this.blush();
    }
    const beat = this.beat() * (1 + Math.sin(this.t * 4.2) * 0.02);
    const size = this.size * (a.stage === 'stinger' ? 0.78 : a.type === 'sting' ? 0.92 : 1);
    const left = a.done ? 0 : a.stage === 'swollen' ? 1 - a.progress * (1 - LAST) : 1, high = left * this.out;
    this.lump.visible = !a.unseen && left > 0.01;
    this.lump.scale.setScalar(Math.max(0.001, size * beat));
    if (this.lump.visible && this.laid !== size * 2 + high) {
      this.laid = size * 2 + high;
      this.hug.lay(this.flat, this.lump.geometry, size, high, LIE, 0.8, 0.45 + 0.55 * left);
    }
    if (!this.stinger || a.stage !== 'stinger') return;
    this.stinger.visible = !a.unseen;
    this.stinger.scale.setScalar(1.05 * beat * (1 + a.pull * 0.12));
    pet.attach(a.bone, this.stinger, a.point, a.normal, a.spin);
    N.copy(a.normal).transformDirection(pet.boneInverse(a.bone));
    this.stinger.position.addScaledVector(N, 0.052 * size * beat * a.fit * this.out);
    if (this.out < 1) this.sink(this.stinger, (1 - this.out) * this.stinger.scale.y);
    if (a.pull > 0) {
      N.copy(a.pullDir).transformDirection(M.copy(this.stinger.parent!.matrixWorld).invert());
      this.stinger.position.addScaledVector(N, a.pull * 0.04);
      Q.setFromUnitVectors(UP, N);
      this.stinger.quaternion.slerp(Q, a.pull * 0.4);
    }
  }

  /** From the colour of the coat to its own. */
  private blush(): void {
    const { red, coat, seen } = this, col = this.lump.geometry.getAttribute('color') as BufferAttribute;
    for (let i = 0; i < red.count; i++) col.setXYZ(i, coat.r + (red.getX(i) - coat.r) * seen, coat.g + (red.getY(i) - coat.g) * seen, coat.b + (red.getZ(i) - coat.b) * seen);
    col.needsUpdate = true;
  }
}

/** Red itchy dots; every dollop of cream calms the one under it and the skin around. */
class RashLook extends WoundLook {
  private readonly cream: Cream;
  private calmed = 0;
  private dyed = false;

  constructor(a: Ailment, pet: Pet) {
    super(a, pet, a.spin);
    a.marks = rashSpots(pet, a.bone, this.hug).map(mark);
    const flat = a.marks.map((m) => this.flat(m.point));
    this.draw(dots(a.id, a.fit, flat));
    this.wound?.share(flat);
    this.cream = new Cream(pet, a.bone, a.marks, 0.58 * Math.sqrt(a.fit));
  }

  override update(dt: number): void {
    const { a } = this;
    if (a.cream && !this.dyed) {
      this.dyed = true;
      this.cream.dye(a.cream);
    }
    this.cream.melting = a.done;
    this.cream.update(dt);
    let calmed = 0;
    for (const m of a.marks) calmed += m.t;
    if (calmed !== this.calmed) {
      this.calmed = calmed;
      this.wound?.calm((k) => 1 - a.marks[k].t);
    }
    super.update(dt);
  }
}

/** Hot cheeks and forehead. */
class FeverLook implements Look {
  private readonly a: Ailment;
  private readonly paints: Paint[];
  private t = 0;
  private heat = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    const cheek = (side: 'eye_L' | 'eye_R', x: number): Vector3 => {
      const e = pet.place(side, [0, 0, 1]).point;
      return pet.drape(V.set(e.x + x, e.y - pet.model.eye * 1.5, e.z), new Vector3(0, 0, 1)).point;
    };
    this.paints = [pet.addSpot(a.point, 0.2), pet.addSpot(cheek('eye_L', 0.07), 0.15), pet.addSpot(cheek('eye_R', -0.07), 0.15)];
  }

  redraw(): void {}

  update(dt: number): void {
    const { a } = this;
    this.t += dt;
    const want = a.done || a.hidden ? 0 : 1;
    if (want === this.heat && !want) return;
    this.heat += clamp(want - this.heat, -dt / 0.8, dt / 0.5);
    const v = this.heat * (0.82 + Math.sin(this.t * 3) * 0.12);
    this.paints[0](0, 0, 0, v * 0.8);
    this.paints[1](0, 0, 0, v);
    this.paints[2](0, 0, 0, v);
  }
}

/** The whole tummy swells and rumbles, so where exactly it hurts has to be listened for. */
class TummyLook implements Look {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private t = 0;
  private ache = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    const point = pet.belly;
    pet.furU.uBelly.value.set(point.x, point.y, point.z, 0);
  }

  redraw(): void {}

  update(dt: number): void {
    this.t += dt;
    const want = this.a.done || this.a.hidden ? 0 : 1;
    this.ache += clamp(want - this.ache, -dt / 0.7, dt / 0.5);
    const beat = Math.max(0, Math.sin(this.t * 3.1)) ** 2;
    this.pet.furU.uBelly.value.w = this.ache * (0.014 + 0.026 * beat + Math.sin(this.t * 19) * 0.004 * beat);
  }
}

/** A blood-shot eye that keeps shutting. The rhythm is shared by both eyes and set by the level. */
class EyeLook implements Look {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly paint: Paint;
  private red = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.paint = pet.addSpot(a.point, 0.2);
  }

  redraw(): void {}

  update(dt: number): void {
    const { a, pet } = this;
    const want = a.done ? 0 : (1 - (a.count / B.EYE_DROPS) * 0.35) * a.shown; // still clearly red before the last drop
    if (want === this.red) return;
    this.red += clamp(want - this.red, -dt / 0.3, dt / 0.4);
    this.paint(0, 0, 0, this.red * 0.75);
    const u = pet.faceU.uSoreEye.value;
    if (a.def.part === 'eye_L') u.x = this.red;
    else u.y = this.red;
  }
}

/** Lies under the hair until the magnifier finds it, then stands up and stays. */
class SplinterLook extends PropLook {
  private up = 0;

  override update(dt: number): void {
    const { a, pet } = this;
    super.update(dt);
    if (!a.prop || a.done) return;
    this.up += ((a.stage === 'found' ? 1 : 0) - this.up) * Math.min(1, dt * 8);
    const u = pet.furU.uLens.value;
    a.prop.visible = !a.unseen && (a.stage === 'found' || (u.w > 0 && Math.hypot(u.x - a.point.x, u.y - a.point.y, u.z - a.point.z) < u.w + 0.06));
    N.copy(a.normal).transformDirection(pet.boneInverse(a.bone));
    a.prop.position.addScaledVector(N, -0.035 * (1 - this.up) + 0.012 * this.up);
  }
}

/** The leg is held up; the cast and the bones are drawn elsewhere. */
class LegLook implements Look {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly ache: Ache;
  private next = 1.2;
  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    const u = pet.furU, l = a.limb!;
    u.uCastA.value.set(l.from.x, l.from.y, l.from.z, pet.boneIndex(l.bone));
    u.uCastB.value.set(l.axis.x, l.axis.y, l.axis.z, l.length);
    u.uCast.value.z = 0;
    pet.use('CAST');
    this.ache = new Ache(a, pet);
  }

  redraw(): void {
    this.pet.sparing = this.a.done || this.a.hidden ? null : this.a.limb!.bone;
  }

  /** Until the X-ray has found the crack: two bolts beside the leg, and a look at it every now and then. */
  update(dt: number): void {
    const { a, pet } = this, sore = a.open && a.stage === 'hurt';
    this.ache.update(dt, sore);
    if (!sore || (this.next -= dt) > 0) return;
    this.next = rand(2.8, 4.4);
    pet.glance(a.limbAt(pet, 0.7, V), 1.4);
  }
}

/** Vines draw themselves; they are only shown and moved here. */
class VinesLook implements Look {
  private readonly a: Ailment;

  constructor(a: Ailment) {
    this.a = a;
  }

  redraw(): void {
    this.a.knot!.group.visible = !this.a.unseen;
  }

  update(dt: number): void {
    this.redraw();
    this.a.knot!.update(dt);
  }
}

const NOTHING: Look = { redraw() {}, update() {} };

export function makeLook(a: Ailment, pet: Pet): Look {
  switch (a.type) {
    case 'bath': return NOTHING;
    case 'mud':
    case 'grime': return new PaintLook(a, pet);
    case 'tangle': return new TangleLook(a, pet);
    case 'goo': return new GooLook(a, pet, 'goo');
    case 'flea': return new FleaLook(a, pet, 'flea');
    case 'scratch': return new ScratchLook(a, pet);
    case 'cut': return new CutLook(a, pet);
    case 'sting':
    case 'bump': return new LumpLook(a, pet);
    case 'rash': return new RashLook(a, pet);
    case 'fever': return new FeverLook(a, pet);
    case 'tummy': return new TummyLook(a, pet);
    case 'red_eye': return new EyeLook(a, pet);
    case 'splinter': return new SplinterLook(a, pet, 'splinter');
    case 'fracture': return new LegLook(a, pet);
    case 'vines': return new VinesLook(a);
    case 'shell':
    case 'locket': return NOTHING; // their pieces are play/jigsaw.ts
    case 'fleece': return { redraw() {}, update: (dt) => a.fleece!.update(dt) };
    default: return new PropLook(a, pet, a.type);
  }
}
