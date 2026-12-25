// Wool that has grown too long, and the lanes the clippers go along in it: how much of each is cut, what still stands, and what
// that does to the pet. The wool goes short right behind the blade, the skin under the finger goes in with it, the hat sinks.
// Any place of a lane can be cut in any order, so nobody gets stuck; what is left out lights up. The tool is in tools/shear.ts.
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { SHEAR_LANES } from '../data/fleece';
import { clamp, damp, lerp } from '../core/tween';
import { BONES, type BoneId } from './model';
import type { Pet } from './pet';
import { headroom } from './shorn';
import type { Trim } from './trim';

/** Half the width of the strip in which one lane goes over into the next: a sharper line would follow the triangles of the model. */
const SEAM = 0.02;
/** The lane the blade is on keeps it a little longer than another one would get it: share of the reach. */
const KEEPS = 0.3;
/** The middle of a tuft lies this far under the wool: it swells out of it. */
const UNDER = 0.05;
/** A place that waits for no blade. */
const NEVER = 1e9;

export interface Lane {
  readonly bone: BoneId;
  /** Over the wool in the rest pose, and how far along each point of it is, 0..1. */
  readonly way: readonly Vector3[];
  readonly at: readonly number[];
  readonly length: number;
  /** Step by step: seconds until it is cut, and how much of that shows. */
  readonly wait: Float32Array;
  readonly cut: Float32Array;
  /** Steps nobody has cut yet. */
  left: number;
  done: boolean;
  /** 0..1 how brightly what is left calls, how far the tuft is up that stands where the blade may start, and where that is. */
  call: number;
  up: number;
  tuft: number;
  /** Seconds since the blade was on it. */
  alone: number;
  /** Where the last asked point of the screen is on it, 0..1, and how far off, px. */
  s: number;
  off: number;
  dirty: boolean;
}

/** The corners of the coat that go in: the two lanes nearest to each, how much of the second one, where it is along them. */
interface Corners { vertex: Uint32Array; a: Uint8Array; b: Uint8Array; mix: Float32Array; sa: Float32Array; sb: Float32Array }

/** The part of the invisible skin that goes in with the wool. */
interface Skin { at: Float32Array; wool: Float32Array; off: Float32Array; first: number }

const P = new Vector3();
const V = new Vector3();

export class Fleece {
  readonly lanes: readonly Lane[];
  /** The blade is on this one, or was last. */
  on: Lane | null = null;
  /** What `find` found last. */
  found: Lane | null = null;
  /** Lights everything up that is still long, seconds. */
  hint = 0;
  private readonly pet: Pet;
  private readonly trim: Trim;
  private readonly corners: Corners;
  private readonly skins: Skin[] = [];
  private readonly sink: number;
  private readonly hatY: number;
  private quiet = 0;

  constructor(pet: Pet) {
    this.pet = pet;
    this.trim = pet.shear;
    this.lanes = SHEAR_LANES.map(({ part, way }) => {
      const points = way.map(([x, y]) => onWool(pet, part, x, y)), at = [0];
      for (let i = 1; i < points.length; i++) at.push(at[i - 1] + points[i].distanceTo(points[i - 1]));
      const length = at[at.length - 1];
      return {
        bone: part, way: points, at: at.map((d) => d / length), length, wait: new Float32Array(B.SHEAR_STEPS).fill(NEVER), cut: new Float32Array(B.SHEAR_STEPS),
        left: B.SHEAR_STEPS, done: false, call: 0, up: 0, tuft: 0, alone: NEVER, s: 0, off: Infinity, dirty: true,
      };
    });
    this.corners = share(pet, this.lanes);
    for (const list of Object.values(pet.skel.skin)) for (const m of list) {
      const from = m.geometry, off = from.getAttribute('_shorn'), pos = from.getAttribute('position');
      if (!off) continue;
      const own = new BufferGeometry(), wool = new Float32Array(pos.count * 3), way = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        P.fromBufferAttribute(pos, i).toArray(wool, i * 3);
        P.fromBufferAttribute(off, i).toArray(way, i * 3);
      }
      const at = wool.slice();
      own.setAttribute('position', new BufferAttribute(at, 3)).setIndex(from.index);
      own.computeBoundingSphere(); // of the wool: the body stays inside
      own.userData.own = true; // the pet throws it away with itself
      m.geometry = own;
      this.skins.push({ at, wool, off: way, first: from.userData.first as number });
    }
    this.sink = headroom(pet.model);
    this.hatY = pet.skel.hat.position.y;
    this.paint();
  }

  /** Share of the wool that is off, 0..1. */
  get progress(): number {
    return this.lanes.reduce((n, l) => n + 1 - l.left / B.SHEAR_STEPS, 0) / this.lanes.length;
  }

  /** Every lane is done, and it shows. */
  get over(): boolean {
    return this.lanes.every((l) => l.done && !l.dirty);
  }

  /** The lane at a point of the screen, at most `most` px away; its `s` says where. Null beside all lanes and on one that is done. */
  find(x: number, y: number, most: number, px: (at: Vector3) => Vector3): Lane | null {
    let near: Lane = this.lanes[0], best: Lane | null = null;
    for (const l of this.lanes) {
      l.off = Infinity;
      let x0 = 0, y0 = 0;
      for (let i = 0; i < l.way.length; i++) {
        const p = px(this.pet.toWorld(l.bone, l.way[i], V)), x1 = p.x, y1 = p.y;
        if (i > 0) {
          const dx = x1 - x0, dy = y1 - y0, f = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(x0 + dx * f - x, y0 + dy * f - y);
          if (d < l.off) {
            l.off = d;
            l.s = lerp(l.at[i - 1], l.at[i], f);
          }
        }
        x0 = x1;
        y0 = y1;
      }
      if (l.off < near.off) near = l;
      if (!l.done && l.off < most && (!best || l.off < best.off)) best = l;
    }
    if (best && this.on && !this.on.done && this.on.off < Math.min(most, best.off + most * KEEPS)) best = this.on;
    return (this.found = best && near.done && near.off < best.off - most * KEEPS ? null : best);
  }

  /** The blade goes from one place of a lane to another; returns how many steps of wool came off. */
  cut(l: Lane, from: number, to: number): number {
    const n = l.wait.length, blade = B.SHEAR_BLADE / l.length;
    const lo = Math.max(0, Math.ceil((Math.min(from, to) - blade) * n - 0.5)), hi = Math.min(n - 1, Math.floor((Math.max(from, to) + blade) * n - 0.5));
    let got = 0;
    for (let k = lo; k <= hi; k++) {
      if (l.wait[k] < NEVER) continue;
      l.wait[k] = 0;
      got++;
    }
    this.on = l;
    l.alone = 0;
    if (!got) return 0;
    this.quiet = 0;
    l.left -= got;
    l.dirty = true;
    if (l.left <= n * (1 - B.SHEAR_ENOUGH)) this.finish(l, to);
    return got;
  }

  /** The rest of a lane goes by itself, from the blade outwards. */
  private finish(l: Lane, at = 0.5): void {
    const n = l.wait.length;
    for (let k = 0; k < n; k++) if (l.wait[k] === NEVER) l.wait[k] = Math.abs((k + 0.5) / n - at) * B.SHEAR_REST_SEC;
    l.left = 0;
    l.done = l.dirty = true;
  }

  /** All of it at once: the level is over. */
  clear(): void {
    for (const l of this.lanes) if (!l.done) this.finish(l);
  }

  update(dt: number): void {
    this.quiet += dt;
    this.hint = Math.max(0, this.hint - dt);
    const idle = this.hint > 0 || (this.on !== null && this.quiet > B.SHEAR_QUIET_SEC);
    let dirty = false;
    for (let i = 0; i < this.lanes.length; i++) {
      const l = this.lanes[i];
      l.alone += dt;
      let moving = false;
      for (let k = 0; k < l.cut.length; k++) {
        if (l.wait[k] === NEVER || l.cut[k] >= 1) continue;
        moving = true;
        if ((l.wait[k] -= dt) <= 0) l.cut[k] = Math.min(1, l.cut[k] + dt / B.SHEAR_BITE_SEC);
      }
      const begun = l.left < l.wait.length, waits = begun ? l.alone > B.SHEAR_LEFT_SEC : idle;
      const call = l.done || !waits ? 0 : 1, up = l.done || (l === this.on && l.alone < 0.1) ? 0 : 1;
      if (Math.abs(call - l.call) > 0.004 || Math.abs(up - l.up) > 0.004) {
        l.call += (call - l.call) * damp(7, dt);
        l.up += (up - l.up) * damp(12, dt);
        moving = true;
      } else if (l.call !== call || l.up !== up) {
        l.call = call;
        l.up = up;
        moving = true;
      }
      // While it is up the tuft stays where it is; the next time it stands at the longest stretch that was left out.
      if (l.up < 0.1 && !l.done) l.tuft = this.rest(l)[0];
      const { x, y, z } = place(l, l.tuft, P);
      this.pet.furU.uTuft.value[i].set(x, y, z - UNDER, l.up * Math.min(1, l.left / l.wait.length + 0.2)); // a little rest has a little one
      l.dirty = moving;
      dirty ||= moving;
    }
    if (dirty) this.paint();
  }

  /** The longest stretch of a lane that is still long, from and to, 0..1. */
  rest(l: Lane): [from: number, to: number] {
    const n = l.wait.length;
    let from = 0, to = 0;
    for (let k = 0, start = 0; k <= n; k++) {
      if (k < n && l.wait[k] === NEVER) continue;
      if (k - start > to - from) {
        from = start;
        to = k;
      }
      start = k + 1;
    }
    return [from / n, to / n];
  }

  /** The lane to do next: one that is begun, else the one nearest to where the blade was last. */
  next(): Lane | null {
    let best: Lane | null = null, least = Infinity;
    const from = this.on ? this.on.way[0] : null;
    for (const l of this.lanes) {
      if (l.done) continue;
      const d = (l.left < l.wait.length ? -10 : 0) + (l.bone === 'head' ? 5 : 0) + (from ? l.way[0].distanceTo(from) : l.way[0].x);
      if (d >= least) continue;
      least = d;
      best = l;
    }
    return best;
  }

  /** A place of a lane in the world. */
  spot(l: Lane, s: number, out: Vector3): Vector3 {
    return this.pet.toWorld(l.bone, place(l, s, V), out);
  }

  /** How far the wool is gone over these corners, 0..1. */
  gone(corners: ArrayLike<number>): number {
    return this.trim.share(corners);
  }

  /** The corners of one part around a place on the body under the wool. */
  around(at: Vector3, bone: BoneId, radius: number): number[] {
    const pos = this.pet.body.getAttribute('position'), tag = this.pet.body.getAttribute('aBone'), b = BONES.indexOf(bone), out: number[] = [];
    for (let i = 0; i < pos.count; i++) if (tag.getX(i) === b && P.fromBufferAttribute(pos, i).distanceToSquared(at) < radius * radius) out.push(i);
    return out;
  }

  /** The coat, the skin under the finger and the place of the hat follow the lanes. */
  private paint(): void {
    const { lanes, trim, pet } = this, { vertex, a, b, mix, sa, sb } = this.corners;
    for (let c = 0; c < vertex.length; c++) {
      const p = lanes[a[c]], q = lanes[b[c]];
      if (!p.dirty && !q.dirty) continue;
      const cut = lerp(along(p, sa[c]), along(q, sb[c]), mix[c]);
      trim.set(vertex[c], cut, (1 - cut) * lerp(p.call, q.call, mix[c]));
    }
    trim.sent();
    for (const s of this.skins) for (let i = 0, o = 0; o < s.at.length; i++, o += 3) {
      const cut = trim.at(s.first + i);
      s.at[o] = s.wool[o] + s.off[o] * cut;
      s.at[o + 1] = s.wool[o + 1] + s.off[o + 1] * cut;
      s.at[o + 2] = s.wool[o + 2] + s.off[o + 2] * cut;
    }
    pet.skel.hat.position.y = this.hatY - this.sink * along(lanes[lanes.length - 1], 0.5);
  }
}

/** A place of a lane over the wool in the rest pose. */
function place(l: Lane, s: number, out: Vector3): Vector3 {
  let i = 1;
  while (i < l.at.length - 1 && l.at[i] < s) i++;
  return out.copy(l.way[i - 1]).lerp(l.way[i], clamp((s - l.at[i - 1]) / (l.at[i] - l.at[i - 1])));
}

/** How short a lane is cut at a place, between its steps. */
function along(l: Lane, s: number): number {
  const n = l.cut.length, x = clamp(s * n - 0.5, 0, n - 1), i = Math.min(n - 2, Math.floor(x));
  return lerp(l.cut[i], l.cut[i + 1], x - i);
}

/** The front of the wool at x, y. */
function onWool(pet: Pet, part: BoneId, x: number, y: number): Vector3 {
  const pos = pet.model.fur.getAttribute('position'), tag = pet.model.fur.getAttribute('aBone'), b = BONES.indexOf(part);
  let z = -Infinity;
  for (let i = 0; i < pos.count; i++) if (tag.getX(i) === b && Math.hypot(pos.getX(i) - x, pos.getY(i) - y) < 0.06) z = Math.max(z, pos.getZ(i));
  return new Vector3(x, y, Number.isFinite(z) ? z : 0);
}

/** Gives every corner that goes in with the wool to the lanes it is nearest to, seen from the front: the back of the pet goes along. */
function share(pet: Pet, lanes: readonly Lane[]): Corners {
  const { fur } = pet.model, pos = fur.getAttribute('position'), off = fur.getAttribute('aShorn'), tag = fur.getAttribute('aBone'), head = BONES.indexOf('head');
  const vertex: number[] = [], a: number[] = [], b: number[] = [], mix: number[] = [], sa: number[] = [], sb: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    if (P.fromBufferAttribute(off, i).lengthSq() < 1e-10) continue;
    P.fromBufferAttribute(pos, i);
    const near = lanes.map((l, no) => ({ no, ...foot(l, P.x, P.y) })).filter(({ no }) => (lanes[no].bone === 'head') === (tag.getX(i) === head)).sort((p, q) => p.d - q.d);
    const [p, q = p] = near;
    vertex.push(i);
    a.push(p.no);
    b.push(q.no);
    mix.push(q === p ? 0 : 0.5 * clamp(1 - (q.d - p.d) / (2 * SEAM)));
    sa.push(p.s);
    sb.push(q.s);
  }
  return { vertex: Uint32Array.from(vertex), a: Uint8Array.from(a), b: Uint8Array.from(b), mix: Float32Array.from(mix), sa: Float32Array.from(sa), sb: Float32Array.from(sb) };
}

/** The nearest place of a lane, seen from the front. */
function foot(l: Lane, x: number, y: number): { d: number; s: number } {
  const out = { d: Infinity, s: 0 };
  for (let i = 1; i < l.way.length; i++) {
    const p = l.way[i - 1], q = l.way[i], dx = q.x - p.x, dy = q.y - p.y, f = clamp(((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy)), d = Math.hypot(p.x + dx * f - x, p.y + dy * f - y);
    if (d >= out.d) continue;
    out.d = d;
    out.s = lerp(l.at[i - 1], l.at[i], f);
  }
  return out;
}
