// A long rip: a ribbon goes through six sticky paws from hole to hole, crosswise like a shoelace, and when its end is pulled
// the two lips come together under a bow (M10_DESIGN, `gash`). No needle and no blood.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Matrix4, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { makeProp, propGeometry, propMaterial } from '../../core/props';
import { clamp, damp, ease, lerp } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import { Hug } from '../../pet/hug';
import { spinAcross } from '../../pet/looks';
import type { Pet, SkinSpot } from '../../pet/pet';
import { rip, type Wound } from '../../pet/wound';
import { Beat, pxTo } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import type { HandKind } from '../../ui/hand';
import type { Job } from './job';

/** Holes across, and how far the two rows are from the middle: open, and drawn together. */
const COLUMN = 0.112, OPEN = 0.088, SHUT = 0.043;
/** The way of the ribbon: which column, and above the rip (-1) or below. */
const ORDER = [[-1, -1], [0, 1], [1, -1], [1, 1], [0, -1], [-1, 1]] as const;
const N = ORDER.length;
/** It runs a little uphill. */
const SLOPE = 0.2;
/** Size of a paw and of the bow. */
const PAW = 0.86, BOW = 0.78;
/** The ribbon: half its width, how high it lies, and corners along and across one stretch of it. */
const HALF = 0.0125, LIES = 0.012, ALONG = 10, ACROSS = 4;
/** The free end: its joints, and how long it hangs when nobody holds it. */
const JOINTS = 14, HANGS = 0.12;
/** The gap is so many times narrower when it is closed. */
const TIGHT = 3;
const PINK = new Color(1, 0.078, 0.309), LIGHT = new Color(1, 0.546, 0.716);

const V = new Vector3();
const W = new Vector3();
const P = new Vector3();
const D = new Vector3();
const S = new Vector3();
const E = new Vector3();
const M = new Matrix4();

export class Gash implements Job {
  holding = false;
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly hug: Hug;
  private readonly turn: number;
  private readonly wound: Wound | null;
  /** The six paws, and on them the ribbon and the bow: one thing, like a plaster. */
  private readonly paws: Mesh;
  private readonly flatPaws: BufferGeometry;
  private readonly lace: Mesh;
  private readonly flatLace: BufferGeometry;
  private readonly bow: Mesh;
  private readonly tail: Mesh;
  private readonly halo: Mesh;
  private readonly press: (amount: number) => void;
  /** Where the holes are in the rest pose, open and shut. */
  private readonly wide: SkinSpot[];
  private readonly near: SkinSpot[];
  private readonly pop = new Float32Array(N);
  private readonly bump = new Float32Array(N);
  private readonly settled = new Float32Array(N);
  /** Corners of each paw, for the one that calls. */
  private readonly own: number[][];
  private calls = -1;
  private pulse = 0;
  private born = 0;
  private shut = 0;
  private tied = 0;
  private on = 1;
  private dirty = true;
  private asked = 0;
  private call = 0;
  private t = 0;
  private x0 = 0;
  private y0 = 0;
  private p0 = 0;
  private held = 0;
  private readonly end = new Vector3();
  private readonly dots = new Beat();
  private readonly nope = new Beat();
  private readonly creak = new Beat();

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.turn = spinAcross(pet, a.bone, a.normal) + SLOPE;
    this.hug = new Hug(pet, a.bone, a.point, a.normal, this.turn, COLUMN + 0.05, OPEN + 0.06);
    a.fit = this.hug.fit;
    this.wound = pet.addWound(a.bone, a.point, a.normal, this.hug.axis, a.fit, 'cut', rip(a.id, a.fit));
    this.wide = ORDER.map(([x, z]) => this.hug.spot(x * COLUMN, z * OPEN));
    this.near = ORDER.map(([x, z]) => this.hug.spot(x * COLUMN, z * SHUT));
    this.flatPaws = pawsOf();
    this.flatLace = ribbonOf();
    const each = this.flatPaws.getAttribute('position').count / N;
    this.own = ORDER.map((_, i) => Array.from({ length: each }, (_v, v) => i * each + v));
    this.paws = new Mesh(this.hug.bend(this.flatPaws), propMaterial);
    this.lace = new Mesh(this.hug.bend(this.flatLace), propMaterial);
    this.bow = makeProp('ribbon_bow');
    this.bow.scale.setScalar(0.001);
    this.bow.position.y = LIES;
    this.paws.add(this.lace, this.bow);
    a.prop = this.paws;
    pet.attach(a.bone, this.paws, a.point, a.normal, this.turn);
    this.tail = new Mesh(strip(1, JOINTS, 2), propMaterial);
    this.tail.frustumCulled = false;
    pet.group.add(this.tail);
    this.halo = new Mesh(new RingGeometry(0.056, 0.07, 36).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffb224', transparent: true, depthTest: false, toneMapped: false }));
    this.halo.renderOrder = 5; // seen through the tool and through a chin
    this.halo.geometry.userData.own = true;
    this.write(0, 1);
    const open = this.hug.footprint(this.flatPaws, 1);
    this.write(1, 1);
    const shut = this.hug.footprint(this.flatPaws, 1), all = new Float32Array(open.length * 2);
    all.set(open);
    all.set(shut, open.length);
    this.press = pet.nap.press(a.bone, all);
    this.paws.visible = this.tail.visible = this.halo.visible = false;
  }

  /** How many holes the ribbon has been through. */
  private get through(): number {
    return this.a.stage === 'gaping' ? this.a.count : N;
  }

  /** The paws flat on the skin, `pop` times their size; 0 takes them as they come up one by one. `only` one of them if need be. */
  private write(shut: number, pop = 0, only = -1): void {
    const from = propGeometry('gash_tab').getAttribute('position'), to = this.flatPaws.getAttribute('position') as BufferAttribute, row = lerp(OPEN, SHUT, shut);
    for (let i = 0; i < N; i++) {
      if (only >= 0 && i !== only) continue;
      const [x, z] = ORDER[i], s = PAW * (pop || this.pop[i] * (1 + Math.sin(this.bump[i] * Math.PI * 3) * this.bump[i] * 0.3 + (i === this.calls ? this.pulse : 0))), way = -z;
      for (let v = 0; v < from.count; v++) to.setXYZ(i * from.count + v, x * COLUMN + from.getX(v) * s * way, from.getY(v) * s, z * row + from.getZ(v) * s * way);
    }
  }

  /** The stretches of the ribbon that lie on the skin already: each drops onto it from the hand. */
  private weave(shut: number): void {
    const to = this.flatLace.getAttribute('position') as BufferAttribute, nor = this.flatLace.getAttribute('normal') as BufferAttribute, row = lerp(OPEN, SHUT, shut), across = ACROSS + 1;
    for (let i = 0; i < N - 1; i++) {
      const [ax, az] = ORDER[i], [bx, bz] = ORDER[i + 1], x = ax * COLUMN, z = az * row, dx = bx * COLUMN - x, dz = bz * row - z, long = Math.hypot(dx, dz), sx = -dz / long, sz = dx / long;
      for (let k = 0; k <= ALONG; k++) {
        const s = k / ALONG, arch = Math.sin(s * Math.PI), high = 0.006 + arch * (0.012 + i * 0.0035 + (1 - this.settled[i]) * 0.045);
        for (let j = 0; j < across; j++) {
          const side = (j / ACROSS) * 2 - 1, v = (i * (ALONG + 1) + k) * across + j, wide = side * HALF * (1 - (1 - arch) * 0.25);
          to.setXYZ(v, x + dx * s + sx * wide, high - side * side * 0.003, z + dz * s + sz * wide);
          nor.setXYZ(v, sx * side * 0.45, 1, sz * side * 0.45);
        }
      }
    }
    this.lace.geometry.setDrawRange(0, Math.max(0, this.through - 1) * ALONG * ACROSS * 6);
  }

  redraw(): void {
    this.dirty = true;
  }

  /** A hole in the world, a little above the skin. */
  private hole(i: number, out: Vector3): Vector3 {
    const { pet, a, shut } = this, from = this.wide[i], to = this.near[i];
    pet.toWorld(a.bone, P.copy(from.point).lerp(to.point, shut), out);
    return out.addScaledVector(pet.normalToWorld(a.bone, P.copy(from.normal).lerp(to.normal, shut).normalize(), D), 0.022);
  }

  at(out: Vector3): Vector3 {
    return this.a.done ? this.a.seat(this.pet, out) : this.hole(Math.min(N - 1, this.through), out);
  }

  reach(c: Care, t: Touch): number | null {
    const px = pxTo(c, t, this.at(W)), far = pxTo(c, t, this.a.seat(this.pet, W));
    return px < 34 * c.k || far < (COLUMN + 0.06) * this.a.fit * c.stage.pxPerUnit(W) + 12 * c.k ? px : null;
  }

  work(c: Care, t: Touch, dt: number): boolean {
    const { a, pet } = this;
    if (!this.holding) {
      this.holding = true;
      this.hold(t);
    }
    pet.hold = a.stage === 'laced' ? 'pet' : 'listen'; // still, and without a chin that comes down over the holes
    return a.stage === 'laced' ? this.pull(c, t, dt) : this.thread(c, t, dt);
  }

  private hold(t: Touch): void {
    this.x0 = t.x;
    this.y0 = t.y;
    this.p0 = this.a.progress;
  }

  /** Pixels from a hole to the way the end of the ribbon has made this frame. */
  private miss(c: Care, t: Touch, i: number): number {
    const p = c.px(this.hole(i, W)), x = p.x - t.x + t.dx, y = p.y - t.y + t.dy, k = clamp((x * t.dx + y * t.dy) / Math.max(1e-6, t.dx * t.dx + t.dy * t.dy));
    return Math.hypot(x - t.dx * k, y - t.dy * k);
  }

  private thread(c: Care, t: Touch, dt: number): boolean {
    // Where a thin leg has shrunk it all, the holes are too close to each other for a full finger.
    const { a } = this, unit = c.stage.pxPerUnit(this.hole(a.count, W)), hit = Math.min(B.LACE_HIT_PX * c.k, Math.hypot(COLUMN, OPEN * 2) * a.fit * unit * 0.45), next = a.count;
    if (this.miss(c, t, next) < hit) {
      a.count++;
      a.progress = a.count / N;
      this.bump[next] = 1;
      this.dirty = true;
      c.audio.lace(next);
      c.box.press();
      this.hole(next, V);
      V.z += 0.04;
      c.sprites.sparkle(V, 3, 0.05);
      if (a.count < N) return true;
      c.finish(a);
      this.hold(t);
      return true;
    }
    // Any other hole that is still empty does not take it: its paw shakes, and the right one calls.
    for (let i = next + 1; i < N; i++) {
      if (this.miss(c, t, i) > hit * 0.6 || !this.nope.tick(dt, 1)) continue;
      this.bump[i] = this.call = 1;
      this.dirty = true;
      c.audio.wrong(true);
    }
    return false;
  }

  private pull(c: Care, t: Touch, dt: number): boolean {
    const { a } = this, was = a.progress;
    a.progress = Math.max(was, clamp(this.p0 + Math.hypot(t.x - this.x0, t.y - this.y0) / (B.LACE_PULL_PX * c.k)));
    if (a.progress > was && this.creak.tick(dt, 0.07)) c.audio.stretch(a.progress);
    if (a.progress < 1) return a.progress > was;
    this.holding = false;
    a.seat(this.pet, V).z += 0.08;
    c.audio.bow();
    c.box.press();
    c.sprites.emit('ring', V, { size: 0.16, grow: 2.4, life: 0.32 });
    V.y += 0.12;
    c.sprites.hearts(V, 3, 0.16);
    this.pet.do('relief', V);
    c.finish(a);
    return true;
  }

  release(): void {
    this.holding = false;
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    const { a } = this, n = this.through;
    this.asked = a.open && inHand ? 1 : 0;
    this.held += ((this.holding ? 1 : 0) - this.held) * damp(this.holding ? 30 : 9, dt);
    this.tail.visible = a.open && n > 0;
    if (this.tail.visible) this.trail(c, n);
    // Little lights run from where the ribbon is to where it has to go.
    if (!a.open || !inHand || a.stage !== 'gaping' || !this.dots.tick(dt, this.holding ? 0.09 : 0.15)) return;
    const k = (this.t * 1.1) % 1.35;
    if (k > 1 || n === 0) return;
    this.hole(n - 1, V).lerp(this.hole(n, W), k).z += 0.05;
    c.sprites.emit('dot', V, { size: 0.03, grow: 0.4, life: 0.4, color: [1, 0.82, 0.34], alpha: 0.95 });
  }

  /** The free end, from the last hole to the hand; let go it hangs down and beckons to the next hole. */
  private trail(c: Care, n: number): void {
    const { pet, tail, end, t } = this, from = this.hole(n - 1, S), eye = c.stage.camera.position, size = this.a.fit;
    if (n < N) this.hole(n, E).sub(from).normalize();
    else E.set(from.x > pet.group.position.x + 0.1 ? 0.5 : -0.5, -0.75, 0);
    const wag = Math.sin(t * 5.5) * 0.22 * (0.5 + 0.5 * Math.sin(t * 1.3));
    end.set(from.x + (E.x * 0.8 - E.y * wag) * HANGS * size, from.y + (E.y * 0.8 - 0.25 + E.x * wag) * HANGS * size, from.z + 0.075);
    end.lerp(c.box.position, this.held);
    const pos = tail.geometry.getAttribute('position') as BufferAttribute, nor = tail.geometry.getAttribute('normal') as BufferAttribute;
    M.copy(pet.group.matrixWorld).invert();
    const slack = Math.max(0.01, 0.05 - (this.a.stage === 'laced' ? this.a.progress * 0.05 : 0));
    for (let i = 0; i <= JOINTS; i++) {
      const s = i / JOINTS, bow = 4 * s * (1 - s);
      P.copy(from).lerp(end, s);
      P.y -= bow * slack;
      P.z += bow * (0.02 + slack) + 0.004;
      D.copy(end).sub(from);
      D.y -= 4 * (1 - 2 * s) * slack;
      W.copy(eye).sub(P).normalize();
      V.crossVectors(D, W).normalize().multiplyScalar(HALF * 1.05);
      for (let j = 0; j < 3; j++) {
        E.copy(P).addScaledVector(V, j - 1).applyMatrix4(M);
        pos.setXYZ(i * 3 + j, E.x, E.y, E.z);
        E.copy(W).addScaledVector(V, ((j - 1) * 0.4) / HALF).transformDirection(M);
        nor.setXYZ(i * 3 + j, E.x, E.y, E.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }

  update(dt: number): void {
    const { a, pet, paws, pop, bump, settled } = this, n = this.through;
    this.t += dt;
    this.call = Math.max(0, this.call - dt);
    this.on = a.done ? Math.max(0, this.on - dt / 0.35) : 1;
    // The paws come up one by one as soon as somebody can work on it.
    if (a.open || a.done) this.born = a.done ? 9 : this.born + dt;
    for (let i = 0; i < N; i++) {
      const p = ease.back(clamp((this.born - 0.25 - i * 0.07) / 0.32)), down = i < n - 1 ? Math.min(1, settled[i] + dt / 0.16) : 0;
      if (p !== pop[i] || bump[i] > 0 || down !== settled[i]) this.dirty = true;
      pop[i] = Math.max(0.001, p);
      bump[i] = Math.max(0, bump[i] - dt * 2.4);
      settled[i] = down;
    }
    const due = a.done ? 1 : a.stage === 'laced' ? ease.out(a.progress) * 0.88 : 0;
    if (Math.abs(due - this.shut) > 0.002) {
      this.shut += (due - this.shut) * damp(18, dt);
      this.dirty = true;
    }
    const beat = a.flash > 0 ? 0.5 + 0.5 * Math.sin(a.flash * 12) : 0;
    this.wound?.show(this.on * a.shown * (1 - beat * 0.3), 1 + Math.sin(a.bump * Math.PI * 3) * a.bump * 0.08);
    this.wound?.close(1 + (TIGHT - 1) * this.shut);
    this.press(!paws.parent || this.born <= 0 ? 0 : a.done ? Math.min(1, paws.scale.x) : clamp((this.born - 0.2) / 0.3));
    this.beckon(n);
    if (!paws.parent) return;
    paws.visible = this.born > 0;
    if (!a.done) paws.scale.setScalar(1 + beat * 0.05);
    if (a.done && this.tied < 1) {
      this.tied = Math.min(1, this.tied + dt / 0.36);
      this.bow.scale.setScalar(Math.max(0.001, ease.back(this.tied) * BOW * a.fit));
    }
    if (!paws.visible) return;
    const calls = a.stage === 'gaping' && this.born > 1 ? n : -1;
    if (calls !== this.calls) this.dirty = true;
    this.calls = calls;
    this.pulse = 0.13 + 0.13 * Math.sin(this.t * (this.call > 0 ? 16 : 6));
    if (!this.dirty) {
      if (calls < 0) return;
      this.write(this.shut, 0, calls);
      this.hug.lay(this.flatPaws, paws.geometry, 1, 1, 0.004, 0, 1, this.own[calls]);
      return;
    }
    this.dirty = false;
    this.write(this.shut);
    this.weave(this.shut);
    this.hug.lay(this.flatPaws, paws.geometry, 1, 1, 0.004);
    this.hug.lay(this.flatLace, this.lace.geometry, 1, 1, LIES);
    pet.attach(a.bone, paws, a.point, a.normal, this.turn);
  }

  /** The next hole, or the end to pull, has a ring of light around it. */
  private beckon(n: number): void {
    const { a, halo, pet } = this, on = a.open && this.born > 0.7;
    halo.visible = on;
    if (!on) return;
    const i = Math.min(N - 1, n), from = this.wide[i], to = this.near[i], pulse = 0.5 + 0.5 * Math.sin(this.t * (this.call > 0 ? 16 : 6));
    P.copy(from.normal).lerp(to.normal, this.shut).normalize();
    pet.attach(a.bone, halo, S.copy(from.point).lerp(to.point, this.shut).addScaledVector(P, 0.03), P);
    halo.scale.setScalar(a.fit * (n < N ? 0.9 : 0.62) * (1 + pulse * 0.22 + this.call * 0.3));
    (halo.material as MeshBasicMaterial).opacity = (0.55 + 0.45 * this.asked) * (0.65 + 0.35 * pulse);
  }

  show(c: Care, path: number[]): HandKind {
    const { a } = this, n = this.through, put = (i: number): void => {
      const p = c.px(this.hole(i, W));
      path.push(p.x, p.y);
    };
    if (a.stage === 'gaping') {
      // From the last hole on: the whole way that is left.
      for (let i = Math.max(0, n - 1); i < N; i++) put(i);
      if (n === N - 1) return 'line';
      return 'sweep';
    }
    put(N - 1);
    const [x, y] = path, far = B.LACE_PULL_PX * 1.3 * c.k * (1.1 - a.progress);
    if (x - far > 12 * c.k) path.push(x - far * 0.95, y + far * 0.3);
    else path.push(x, y + far);
    return 'tug';
  }

  missing(): string[] {
    const { a } = this;
    return a.done ? [] : [...Array.from({ length: N - this.through }, () => 'hole'), 'pull'];
  }

  dispose(): void {
    this.flatPaws.dispose();
    this.flatLace.dispose();
    (this.halo.material as MeshBasicMaterial).dispose();
  }
}

/** Six paws in one: their places are filled in by `write`. */
function pawsOf(): BufferGeometry {
  const one = propGeometry('gash_tab'), n = one.getAttribute('position').count, out = new BufferGeometry(), index: number[] = [];
  for (const name of ['position', 'normal', 'color', 'aRough']) {
    const from = one.getAttribute(name), size = from.itemSize, to = new Float32Array(n * N * size);
    for (let i = 0; i < N; i++) for (let v = 0; v < n; v++) for (let k = 0; k < size; k++) {
      // The lower row is turned round.
      to[(i * n + v) * size + k] = from.getComponent(v, k) * (name === 'normal' && k !== 1 ? -ORDER[i][1] : 1);
    }
    out.setAttribute(name, new BufferAttribute(to, size));
  }
  for (let i = 0; i < N; i++) for (let v = 0; v < one.index!.count; v++) index.push(one.index!.getX(v) + i * n);
  out.setIndex(index);
  return out;
}

/** Pieces of ribbon with light edges, corners row by row; their places come later. */
function strip(pieces: number, along: number, across: number): BufferGeometry {
  const row = across + 1, n = pieces * (along + 1) * row, col = new Float32Array(n * 3), rough = new Float32Array(n * 2), index: number[] = [], g = new BufferGeometry();
  for (let v = 0; v < n; v++) {
    (v % row === 0 || v % row === across ? LIGHT : PINK).toArray(col, v * 3);
    rough[v * 2] = 0.38;
  }
  for (let p = 0; p < pieces; p++) for (let k = 0; k < along; k++) for (let j = 0; j < across; j++) {
    const v = (p * (along + 1) + k) * row + j;
    index.push(v, v + 1, v + row, v + 1, v + row + 1, v + row);
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('aRough', new BufferAttribute(rough, 2));
  g.setIndex(index);
  g.userData.own = true;
  return g;
}

const ribbonOf = (): BufferGeometry => strip(N - 1, ALONG, ACROSS);
