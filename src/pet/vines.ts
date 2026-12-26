// Vines wound round a pet: how each one lies on the coat and over the others, what it looks like, and how it slips out.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Matrix4, Mesh, type MeshStandardMaterial, Vector3 } from 'three';
import { KNOTS, type Hard, type VineDef } from '../data/puzzles';
import { makePropMaterial } from '../core/props';
import { clamp, lerp } from '../core/tween';
import { dyed } from './dye';
import { BONES } from './model';
import type { Pet } from './pet';
import type { Board, Choice } from '../play/puzzle';

/** Half as thick as it looks, world units. */
export const VINE = 0.03;
/** The ends were modelled for a vine of 0.016: it grows thinner towards them, or they would hide the next one. */
const ENDS = 1.45, THIN = 0.016 * 1.45, TAPER = 0.16;
/** Rings along a vine and corners of a ring. */
const RINGS = 104, SIDES = 9;
/** Points on the way of a vine, from its tail to its end. */
const WAY = 120;
/** The dark rim, as wide as this share of the vine. */
const RIM = 0.34;
/** In front only: what crosses behind the pet cannot be seen, so it does not count. */
const SEEN = 84;
/** Round the body and up it: a map of how far the coat reaches. */
const COLS = 72, ROWS = 36;

const V = new Vector3();
const W = new Vector3();
const T = new Vector3();
const N = new Vector3();
const SIDE = new Vector3();
const M = new Matrix4();
const C = new Color();
const CAMERA = new Vector3(0, 0.12, 1);
/** The last bit of the way straightens when it is pulled. */
const BOW = 0.16;

/** How far body and legs reach from the middle line of the pet, at every angle and height. */
class Shape {
  readonly z: number;
  readonly high: number;
  private readonly far = new Float32Array(COLS * ROWS);

  constructor(pet: Pet) {
    const g = pet.model.fur, pos = g.getAttribute('position'), bone = g.getAttribute('aBone'), index = g.index!;
    const own = new Set((['body', 'arm_L', 'arm_R', 'leg_L', 'leg_R'] as const).map((b) => BONES.indexOf(b)));
    const box = pet.bounds('body');
    this.z = (box.min.z + box.max.z) / 2;
    this.high = box.max.y * 0.94;
    const splat = (x: number, y: number, z: number): void => {
      const c = this.col((Math.atan2(x, z - this.z) * 180) / Math.PI), r = this.row(y / this.high), i = (Math.round(r) * COLS) + (Math.round(c) % COLS);
      this.far[i] = Math.max(this.far[i], Math.hypot(x, z - this.z));
    };
    const p = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < index.count; i += 3) {
      if (!own.has(bone.getX(index.getX(i)))) continue;
      p.forEach((q, k) => q.fromBufferAttribute(pos, index.getX(i + k)));
      for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) {
        const c = 4 - a - b;
        splat((p[0].x * a + p[1].x * b + p[2].x * c) / 4, (p[0].y * a + p[1].y * b + p[2].y * c) / 4, (p[0].z * a + p[1].z * b + p[2].z * c) / 4);
      }
    }
    // Cells no triangle fell into take the most of their neighbours.
    for (let pass = 0; pass < 6; pass++) {
      const old = this.far.slice();
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (old[r * COLS + c] > 0) continue;
        let most = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) most = Math.max(most, old[clamp(r + dr, 0, ROWS - 1) * COLS + ((c + dc + COLS) % COLS)]);
        this.far[r * COLS + c] = most;
      }
    }
    // A rope runs over toes and folds of the coat, not into them.
    for (let pass = 0; pass < 3; pass++) {
      const old = this.far.slice();
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        let sum = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) sum += old[clamp(r + dr, 0, ROWS - 1) * COLS + ((c + dc + COLS) % COLS)];
        this.far[r * COLS + c] = Math.max(old[r * COLS + c] * 0.96, sum / 9);
      }
    }
  }

  private col(deg: number): number {
    return ((((deg + 180) % 360) + 360) % 360) / 360 * COLS;
  }

  private row(v: number): number {
    return clamp(v) * (ROWS - 1);
  }

  at(deg: number, v: number): number {
    const c = this.col(deg), r = this.row(v), c0 = Math.floor(c), r0 = Math.min(ROWS - 2, Math.floor(r)), fc = c - c0, fr = r - r0;
    const g = (i: number, j: number) => this.far[i * COLS + (j % COLS)];
    return lerp(lerp(g(r0, c0), g(r0, c0 + 1), fc), lerp(g(r0 + 1, c0), g(r0 + 1, c0 + 1), fc), fr);
  }
}

interface Crossing {
  /** The one that lies over this vine. */
  by: number;
  /** Where along each of the two, 0..1. */
  mine: number;
  theirs: number;
}

type State = 'rest' | 'held' | 'back' | 'out' | 'gone';

export class Vine {
  readonly index: number;
  readonly def: VineDef;
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly end: Mesh<BufferGeometry, MeshStandardMaterial>;
  /** Places where another one lies over it. */
  readonly under: Crossing[] = [];
  state: State = 'rest';
  /** The end is tucked away: the player has tried it twice for nothing, it comes back when it is free. */
  tucked = false;
  /** Its way in the rest pose. */
  readonly way = new Float32Array(WAY * 3);
  /** Degrees round the body and height, by point of the way: where it crosses others. */
  readonly round = new Float32Array(WAY);
  readonly up = new Float32Array(WAY);
  /** Seconds left of the "look at me" light, and of the shiver of one that is held down. */
  flash = 0;
  shiver = 0;
  private readonly along = new Float32Array(WAY);
  /** Where the end hangs, and where it has been pulled to, in the rest pose. */
  private readonly tip = new Vector3();
  private readonly tug = new Vector3();
  private readonly dir = new Vector3(1, 0, 0);
  private long = 0;
  private pulled = 0;
  private speed = 0;
  private hidden = 0;
  private t = 0;
  private readonly axis: number;
  private readonly lit = new Float32Array(RINGS).fill(1);

  constructor(index: number, def: VineDef, axis: number) {
    this.index = index;
    this.def = def;
    this.axis = axis;
    const g = new BufferGeometry(), n = RINGS * SIDES * 2, look = makePropMaterial();
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
    g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aRough', new BufferAttribute(new Float32Array(n * 2).map((_, i) => (i % 2 ? 0 : i / 2 < RINGS * SIDES ? 0.42 : 1)), 2));
    const idx: number[] = [];
    for (let shell = 0; shell < 2; shell++) {
      const o = shell * RINGS * SIDES;
      for (let i = 0; i < RINGS - 1; i++) for (let k = 0; k < SIDES; k++) {
        const a = o + i * SIDES + k, b = o + i * SIDES + ((k + 1) % SIDES);
        // The outer one is seen from inside only: what is left of it is a dark rim.
        if (shell) idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
        else idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    }
    g.setIndex(idx);
    this.mesh = new Mesh(g, look);
    this.end = new Mesh(dyed(`vine_end_${def.end}`, def.color), look);
    this.mesh.frustumCulled = this.end.frustumCulled = false;
  }

  get length(): number {
    return this.long;
  }

  get there(): boolean {
    return this.state !== 'out' && this.state !== 'gone';
  }

  /** The way is known: how long it is up to every point of it. */
  measure(): void {
    const { way, along } = this;
    for (let i = 1; i < WAY; i++) along[i] = along[i - 1] + Math.hypot(way[i * 3] - way[i * 3 - 3], way[i * 3 + 1] - way[i * 3 - 2], way[i * 3 + 2] - way[i * 3 - 1]);
    this.long = along[WAY - 1];
    this.on(this.long, this.tip);
    this.tug.copy(this.tip);
  }

  /** Length of the way at a share of its points. */
  lengthAt(k: number): number {
    const x = clamp(k) * (WAY - 1), i = Math.min(WAY - 2, Math.floor(x));
    return lerp(this.along[i], this.along[i + 1], x - i);
  }

  /** A point on the way, by its length. Past the end it goes on to where the end has been pulled, in a bow. */
  on(s: number, out: Vector3): Vector3 {
    const from = this.long - BOW, past = Math.min(BOW, this.pulled);
    if (past > 0 && s > from) {
      if (s >= this.long + past) return out.copy(this.tip).addScaledVector(this.dir, s - this.long);
      const u = (s - from) / (BOW + past), v = 1 - u;
      this.at(from, out).multiplyScalar(v * v).addScaledVector(this.tip, 2 * u * v + u * u);
      return out.addScaledVector(this.dir, u * u * past);
    }
    return this.at(s, out);
  }

  private at(s: number, out: Vector3): Vector3 {
    const { along, way } = this;
    let lo = 0, hi = WAY - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (along[mid] <= s) lo = mid;
      else hi = mid;
    }
    const f = clamp((s - along[lo]) / Math.max(1e-6, along[hi] - along[lo]));
    return out.set(lerp(way[lo * 3], way[hi * 3], f), lerp(way[lo * 3 + 1], way[hi * 3 + 1], f), lerp(way[lo * 3 + 2], way[hi * 3 + 2], f));
  }

  /** Light and shade along it: dark where another one lies over it. */
  paint(vines: readonly Vine[]): void {
    const col = this.mesh.geometry.getAttribute('color') as BufferAttribute;
    C.set(this.def.color);
    this.lit.fill(1);
    for (const x of this.under) {
      if (!vines[x.by].there) continue;
      const at = this.lengthAt(x.mine);
      for (let i = 0; i < RINGS; i++) {
        const d = Math.abs((i / (RINGS - 1)) * this.long - at) / VINE;
        this.lit[i] = Math.min(this.lit[i], 0.34 + 0.66 * clamp((d - 1.2) / 2.2) ** 1.3);
      }
    }
    for (let i = 0; i < RINGS; i++) for (let k = 0; k < SIDES; k++) {
      const s = ((i / (RINGS - 1)) * this.long) / VINE, a = k / SIDES;
      const mark = this.def.look === 'twist' ? (s / 5 + a) % 1 < 0.34 : this.def.look === 'rings' ? s % 4 < 1.1 : false;
      const l = this.lit[i] * (mark ? 0.5 : 1), v = i * SIDES + k;
      col.setXYZ(v, C.r * l, C.g * l, C.b * l);
      col.setXYZ(RINGS * SIDES + v, C.r * 0.16, C.g * 0.16, C.b * 0.16);
    }
    col.needsUpdate = true;
  }

  /** Lay the tube along the way, as far as it has been pulled. The back of it is turned to the middle line of the pet. */
  shape(): void {
    const pos = this.mesh.geometry.getAttribute('position') as BufferAttribute, nor = this.mesh.geometry.getAttribute('normal') as BufferAttribute;
    const step = this.long / (RINGS - 1), slid = this.pulled;
    for (let i = 0; i < RINGS; i++) {
      const s = i * step, at = s + slid;
      this.on(at - step, V);
      this.on(at + step, T).sub(V);
      if (T.lengthSq() < 1e-10) T.copy(this.dir);
      T.normalize();
      this.on(at, V);
      const thick = lerp(THIN, VINE, clamp((this.long - s) / TAPER)) * Math.sqrt(clamp(s / TAPER));
      N.set(V.x, 0, V.z - this.axis).normalize();
      SIDE.crossVectors(T, N).normalize();
      N.crossVectors(SIDE, T).normalize();
      const r = thick + VINE * RIM;
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), v = i * SIDES + k, o = RINGS * SIDES + v;
        W.set(N.x * c + SIDE.x * e, N.y * c + SIDE.y * e, N.z * c + SIDE.z * e);
        pos.setXYZ(v, V.x + W.x * thick, V.y + W.y * thick, V.z + W.z * thick);
        nor.setXYZ(v, W.x, W.y, W.z);
        pos.setXYZ(o, V.x + W.x * r, V.y + W.y * r, V.z + W.z * r);
        nor.setXYZ(o, W.x, W.y, W.z);
      }
      if (i < RINGS - 1) continue;
      this.end.position.copy(V);
      // Its face to the player, also where the vine points past him.
      T.z *= 0.35;
      T.normalize();
      SIDE.crossVectors(T, CAMERA).normalize();
      this.end.quaternion.setFromRotationMatrix(M.makeBasis(SIDE, T, N.crossVectors(SIDE, T)));
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }

  /** Where the end hangs when nobody pulls, in the rest pose. */
  hang(out: Vector3): Vector3 {
    return out.copy(this.tip);
  }

  /** A point on it, 0 the tail .. 1 the end, in the rest pose. */
  along01(k: number, out: Vector3): Vector3 {
    return this.on(k * this.long, out);
  }

  /** The end follows a point (rest pose); a vine that is held down gives only `most`. */
  pull(to: Vector3, most = Infinity): void {
    this.state = 'held';
    this.dir.copy(to).sub(this.tip);
    const d = this.dir.length();
    if (d > 1e-4) this.dir.divideScalar(d);
    this.pulled = most === Infinity ? d : most * (1 - Math.exp(-d / most));
    this.shape();
  }

  /** It has given: the rest follows by itself, the way it was pulled. */
  slip(): void {
    this.state = 'out';
    this.speed = 2.2;
  }

  /** Let go too early, or held down after all. */
  back(): void {
    if (this.state === 'held') this.state = 'back';
  }

  remove(): void {
    this.state = 'gone';
    this.mesh.visible = this.end.visible = false;
  }

  /** The middle of the leaf or the star, in its own space. */
  static readonly GRIP = new Vector3(0, 0.07, 0);

  update(dt: number): void {
    if (this.state === 'gone') return;
    this.t += dt;
    if (this.state === 'back') {
      this.pulled = Math.max(0, this.pulled - dt * (0.5 + this.pulled * 9));
      if (this.pulled <= 0) this.state = 'rest';
      this.shape();
    } else if (this.state === 'out') {
      this.speed += dt * 13;
      this.pulled += this.speed * dt;
      this.dir.y += dt * 0.25;
      this.dir.normalize();
      if (this.pulled > this.long + 1.6) {
        this.remove();
        return;
      }
      this.shape();
    }
    this.flash = Math.max(0, this.flash - dt);
    this.shiver = Math.max(0, this.shiver - dt);
    this.hidden = clamp(this.hidden + (this.tucked ? dt : -dt) * 4);
    const beat = this.flash > 0 ? 0.5 - 0.5 * Math.cos(this.flash * 13) : 0;
    this.mesh.material.emissive.set(this.def.color).multiplyScalar(beat * 0.75);
    this.end.scale.setScalar(Math.max(0.001, ENDS * (1 + beat * 0.22) * (1 - this.hidden)));
    if (this.shiver > 0) this.mesh.position.set(Math.sin(this.t * 71) * 0.004, Math.cos(this.t * 83) * 0.004, 0);
    else this.mesh.position.set(0, 0, 0);
  }
}

/** Degrees from `b` to `a`, the short way round. */
const turned = (a: number, b: number): number => ((((a - b + 180) % 360) + 360) % 360) - 180;

const curve = (a: number, b: number, c: number, d: number, f: number): number => b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));

export class Knot implements Board {
  readonly kind = 'vines';
  readonly hard: Hard;
  readonly group = new Group();
  readonly vines: readonly Vine[];
  /** Where one takes hold of each while nothing moves, in the rest pose. */
  readonly grips: readonly Vector3[];
  private readonly pet: Pet;
  private readonly picks: Choice[];

  constructor(pet: Pet, hard: Hard) {
    this.pet = pet;
    this.hard = hard;
    const def = KNOTS[hard], shape = new Shape(pet), far: Float32Array[] = [];
    const vines = (this.vines = def.vines.map((d, i) => new Vine(i, d, shape.z)));
    for (const v of vines) far.push(this.lay(v, shape, far));
    this.cross();
    this.group.matrixAutoUpdate = false;
    this.group.matrix.copy(pet.boneInverse('body'));
    pet.skel.bones.body.add(this.group);
    for (const v of vines) {
      v.measure();
      v.paint(vines);
      v.shape();
      v.update(0);
      this.group.add(v.mesh, v.end);
    }
    this.grips = vines.map((v) => (v.end.updateMatrix(), Vine.GRIP.clone().applyMatrix4(v.end.matrix)));
    this.picks = vines.map((v) => ({ id: `${v.index}`, ok: false, at: (out) => this.grip(v, out) }));
    pet.tied = true;
  }

  // ---- the question --------------------------------------------------------------------------------------------

  /** Nothing lies over it any more. */
  free(v: Vine): boolean {
    return v.under.every((x) => !this.vines[x.by].there);
  }

  choices(): readonly Choice[] {
    for (const v of this.vines) this.picks[v.index].ok = v.there && this.free(v);
    return this.picks.filter((c) => this.vines[+c.id].there && (c.ok || !this.vines[+c.id].tucked));
  }

  get left(): number {
    return this.vines.reduce((n, v) => n + (v.there ? 1 : 0), 0);
  }

  /** The one on top. */
  next(): Choice | null {
    let best: Vine | null = null;
    for (const v of this.vines) if (v.there && this.free(v)) best = v;
    if (best) this.picks[best.index].ok = true;
    return best && this.picks[best.index];
  }

  nudge(c: Choice): void {
    this.vines[+c.id].flash = 1.45;
  }

  drop(c: Choice): void {
    this.vines[+c.id].tucked = true;
  }

  // ---- places --------------------------------------------------------------------------------------------------

  /** Where the leaf or the star of a vine is, in the world. */
  grip(v: Vine, out: Vector3): Vector3 {
    return v.end.localToWorld(out.copy(Vine.GRIP));
  }

  toWorld(rest: Vector3): Vector3 {
    return rest.applyMatrix4(this.group.matrixWorld);
  }

  toRest(world: Vector3): Vector3 {
    return world.applyMatrix4(M.copy(this.group.matrixWorld).invert());
  }

  /** The vine whose end is nearest to a point on the screen, or null; `most` in px. */
  endAt(x: number, y: number, most: number, px: (at: Vector3) => Vector3): { vine: Vine; d: number } | null {
    let best: Vine | null = null, near = most;
    for (const v of this.vines) {
      if (!v.there || (v.tucked && !this.free(v))) continue;
      const p = px(this.grip(v, V)), d = Math.hypot(p.x - x, p.y - y);
      if (d >= near) continue;
      near = d;
      best = v;
    }
    return best && { vine: best, d: near };
  }

  /** The vine under a point on the screen, the one on top first. */
  bodyAt(x: number, y: number, most: number, px: (at: Vector3) => Vector3): Vine | null {
    for (let n = this.vines.length - 1; n >= 0; n--) {
      const v = this.vines[n];
      if (!v.there) continue;
      for (let i = 0; i < WAY; i += 2) {
        if (Math.abs(turned(v.round[i], 0)) > SEEN) continue;
        const p = px(this.toWorld(V.set(v.way[i * 3], v.way[i * 3 + 1], v.way[i * 3 + 2])));
        if (Math.hypot(p.x - x, p.y - y) < most) return v;
      }
    }
    return null;
  }

  /** Where a vine that still lies over `v` does so, in the world; for every such place. */
  pressed(v: Vine, each: (over: Vine, at: Vector3) => void): void {
    for (const x of v.under) {
      const over = this.vines[x.by];
      if (over.there) each(over, this.toWorld(over.on(over.lengthAt(x.theirs), new Vector3())));
    }
  }

  /** All of them at once: nothing else can be done before they are off. */
  tighten(): void {
    for (const v of this.vines) if (v.there) v.shiver = 0.4;
  }

  /** One has slipped out: what it lay on is in the light again, and may show its end again. */
  gone(): void {
    for (const v of this.vines) {
      if (!v.there) continue;
      if (this.free(v)) v.tucked = false;
      v.paint(this.vines);
    }
    if (!this.left) this.pet.tied = false;
  }

  clear(): void {
    for (const v of this.vines) v.remove();
    this.pet.tied = false;
  }

  update(dt: number): void {
    for (const v of this.vines) v.update(dt);
  }

  dispose(): void {
    for (const v of this.vines) {
      v.mesh.geometry.dispose();
      v.mesh.material.dispose();
    }
  }

  // ---- how they lie --------------------------------------------------------------------------------------------

  /** Over the coat and over the vines below it, drawn tight like a rope. Returns how far each point is from the middle line. */
  private lay(v: Vine, shape: Shape, below: readonly Float32Array[]): Float32Array {
    const stops = v.def.way, last = stops.length - 1, least = new Float32Array(WAY), off = new Float32Array(WAY), far = new Float32Array(WAY);
    for (let i = 0; i < WAY; i++) {
      const x = (i / (WAY - 1)) * last, k = Math.min(last - 1, Math.floor(x)), f = x - k;
      const g = (j: number, axis: 0 | 1 | 2): number => stops[clamp(j, 0, last)][axis] ?? 0;
      const on = (axis: 0 | 1 | 2) => curve(g(k - 1, axis), g(k, axis), g(k + 1, axis), g(k + 2, axis), f);
      v.round[i] = on(0);
      v.up[i] = on(1);
      off[i] = on(2);
      least[i] = shape.at(v.round[i], v.up[i]) + VINE + 0.02;
    }
    // Every vine below lifts it by a whole thickness.
    below.forEach((low, j) => {
      const u = this.vines[j];
      for (let i = 0; i < WAY; i++) for (let q = 0; q < WAY; q++) {
        const turn = turned(v.round[i], u.round[q]) * (Math.PI / 180) * low[q], rise = (v.up[i] - u.up[q]) * shape.high;
        const d = Math.hypot(turn, rise);
        if (d < VINE * 2) least[i] = Math.max(least[i], low[q] + VINE * 2.4 * (1 - (d / (VINE * 2)) ** 4 * 0.3));
      }
    });
    far.set(least);
    for (let pass = 0; pass < 60; pass++) for (let i = 1; i < WAY - 1; i++) {
      const a = (v.round[i - 1] * Math.PI) / 180, b = (v.round[i + 1] * Math.PI) / 180, c = (v.round[i] * Math.PI) / 180;
      const x = (Math.sin(a) * far[i - 1] + Math.sin(b) * far[i + 1]) / 2, z = (Math.cos(a) * far[i - 1] + Math.cos(b) * far[i + 1]) / 2;
      far[i] = Math.max(least[i], x * Math.sin(c) + z * Math.cos(c));
    }
    for (let i = 0; i < WAY; i++) {
      const a = (v.round[i] * Math.PI) / 180, r = far[i] + off[i];
      v.way[i * 3] = Math.sin(a) * r;
      v.way[i * 3 + 1] = v.up[i] * shape.high;
      v.way[i * 3 + 2] = shape.z + Math.cos(a) * r;
    }
    // No corners: a vine bends in a bow.
    const { way } = v;
    for (let pass = 0; pass < 10; pass++) for (let i = 1; i < WAY - 1; i++) for (let k = 0; k < 3; k++) way[i * 3 + k] += ((way[i * 3 - 3 + k] + way[i * 3 + 3 + k]) / 2 - way[i * 3 + k]) * 0.5;
    for (let i = 0; i < WAY; i++) far[i] = Math.hypot(way[i * 3], way[i * 3 + 2] - shape.z);
    return far;
  }

  private cross(): void {
    const { vines } = this;
    for (const low of vines) for (const top of vines) {
      if (top.index <= low.index) continue;
      for (let i = 0; i < WAY - 1; i++) for (let j = 0; j < WAY - 1; j++) {
        const ax = low.round[i], ay = low.up[i], bx = low.round[i + 1], by = low.up[i + 1];
        if (Math.abs(turned(ax, 0)) > SEEN) continue;
        const cx = ax + turned(top.round[j], ax), cy = top.up[j], dx = cx + top.round[j + 1] - top.round[j], dy = top.up[j + 1];
        const det = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
        if (Math.abs(det) < 1e-9) continue;
        const s = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / det, t = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / det;
        if (s < 0 || s >= 1 || t < 0 || t >= 1) continue;
        low.under.push({ by: top.index, mine: (i + s) / (WAY - 1), theirs: (j + t) / (WAY - 1) });
      }
    }
  }

  /** [over, under] as it came out. */
  pairs(): [number, number][] {
    return this.vines.flatMap((v) => v.under.map((x): [number, number] => [x.by, v.index]));
  }
}
