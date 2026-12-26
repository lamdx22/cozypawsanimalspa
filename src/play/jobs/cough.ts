// A cough: the mask goes on while the pet breathes in and comes off while it breathes out, three times over (M10_DESIGN, `cough`).
// Three grumpy little clouds hang around its head; every good breath blows one away.
import { BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { ACTS, type Act } from '../../data/gestures';
import { clamp, damp, ease, rand } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import { BONES } from '../../pet/model';
import type { Pet } from '../../pet/pet';
import { fingerPx, Pulse, pxTo } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import { Glow } from './glow';
import type { Job } from './job';

/** Seconds of one breath, in and out. */
const BREATH = B.BREATH_IN_SEC + B.BREATH_OUT_SEC;
/** A mask that is put on late in a breath in starts a new one from here: what is left of it is just enough. */
const LATE = B.BREATH_IN_SEC * (1 - B.BREATH_HELD) * 0.8;
/** The mask lies this far in front of the mouth, and the tip of a long nose goes this deep into it. */
const FRONT = 0.03;
const DEEP = 0.045;
/** Where the clouds hang beside the head, seen from its top: not above it, where a phone on its side has the bar with the heart. */
const CLOUDS = [[-0.44, -0.05], [0.45, -0.02], [-0.53, -0.33]] as const;

const V = new Vector3();
const W = new Vector3();
const M = new Matrix4();
const Q = new Quaternion();
const S = new Vector3();
const UP = new Vector3(0, 0, 1);

export class Cough implements Job {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly glow = new Glow();
  private readonly clouds: InstancedMesh;
  /** Of every cloud: 0 there .. 1 blown away. */
  private readonly gone = Array<number>(B.BREATHS).fill(0);
  /** 0..1 how much of the next one has been breathed away already. */
  private thin = 0;
  private readonly mist = new Pulse();
  /** Where in the breath it is, seconds; the first half is in. */
  private t: number = B.BREATH_IN_SEC;
  private level = 0;
  /** Seconds since the mask was last on. */
  private off = 9;
  private held = 0;
  private over = 0;
  private fog = 0;
  /** This breath has done its work. */
  private counted = true;
  /** The mask came too early: it breathes out faster, to be ready for it. */
  private hurry = false;
  /** Held on for too long, it pushes the mask away until the finger lifts. */
  private pushed = false;
  private coughAt = 1.6;
  private asked = 0;
  private after = 0;
  private time = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.clouds = new InstancedMesh(cloud(), this.glow.material, B.BREATHS);
    this.clouds.frustumCulled = false;
    pet.group.add(this.clouds);
    this.measure();
  }

  redraw(): void {}

  private get on(): boolean {
    return this.off < 0.12;
  }

  private get inward(): boolean {
    return this.t < B.BREATH_IN_SEC;
  }

  at(out: Vector3): Vector3 {
    return this.pet.skel.mouth.getWorldPosition(out);
  }

  reach(c: Care, t: Touch): number | null {
    if (this.pushed) return null;
    // The mask floats above the finger: a finger on the mouth itself means the same.
    const px = Math.min(pxTo(c, t, this.at(W)), fingerPx(c, t, this.at(W)));
    return px < B.MASK_PX * c.k ? px : null;
  }

  work(c: Care, _t: Touch, dt: number): boolean {
    const { a, pet } = this;
    if (!this.on) this.put(c);
    this.off = 0;
    pet.hold = 'breathe';
    this.at(W);
    this.seat(this.spot).z += this.fog * 0.1;
    c.box.cling = this.spot;
    c.box.fog = this.fog;
    if (this.inward) {
      if (this.fog > 0.3) return false;
      this.held += dt;
      a.progress = (a.count + Math.min(1, this.held / (B.BREATH_IN_SEC * B.BREATH_HELD)) * 0.98) / B.BREATHS;
      // Cool mist goes in.
      for (let n = this.mist.tick(dt, 15); n > 0; n--) {
        V.copy(W).add(S.set(rand(0.02, 0.2), rand(-0.14, 0.1), rand(0.02, 0.1)));
        c.sprites.emit('puff', V, { size: rand(0.03, 0.055), grow: 0.5, vel: [(W.x - V.x) * 2.2, (W.y - V.y) * 2.2, -0.05], life: 0.4, color: [0.74, 0.96, 0.95], alpha: 0.75 });
      }
      return true;
    }
    if (this.hurry) return true;
    // Out it goes, into the mask: that fogs up.
    if ((this.over += dt) < B.BREATH_LET_SEC) return true;
    const before = this.fog;
    this.fog = Math.min(1, this.fog + dt / 0.6);
    for (let n = this.mist.tick(dt, 22); n > 0; n--) {
      const turn = rand(0, Math.PI * 2);
      V.set(Math.cos(turn) * 0.1, Math.sin(turn) * 0.1, 0.05).add(this.spot);
      c.sprites.emit('puff', V, { size: rand(0.05, 0.08), grow: 1.8, vel: [Math.cos(turn) * 0.25, Math.sin(turn) * 0.25 + 0.1, 0.1], drag: 1.5, life: rand(0.4, 0.7), color: [1, 1, 1], alpha: 0.75 });
    }
    if (before === 0) c.audio.breathe(false, 1);
    if (this.fog >= 1) this.push(c);
    return false;
  }

  /** From the mouth to where the mask sits, over the nose as well. */
  private readonly snout = new Vector3(0, 0, FRONT);
  private readonly spot = new Vector3();

  private seat(out: Vector3): Vector3 {
    const { mouth } = this.pet.skel;
    return out.copy(this.snout).applyQuaternion(mouth.getWorldQuaternion(Q)).multiplyScalar(this.pet.group.scale.x).add(mouth.getWorldPosition(V));
  }

  private measure(): void {
    const { detail } = this.pet.model, at = detail.getAttribute('position'), bone = detail.getAttribute('aBone'), { skel, group } = this.pet;
    let n = 0, y = 0, tip = -Infinity;
    for (let i = 0; i < at.count; i++) if (BONES[bone.getX(i)] === 'nose') {
      n++;
      y += at.getY(i);
      tip = Math.max(tip, at.getZ(i));
    }
    if (!n) return;
    group.worldToLocal(skel.mouth.getWorldPosition(V));
    this.snout.y = Math.min(0.1, (y / n - V.y) * 0.65);
    this.snout.z = Math.max(FRONT, tip - V.z - DEEP);
  }

  private put(c: Care): void {
    c.audio.mask();
    c.box.press();
    this.over = this.held = 0;
    this.hurry = !this.inward;
    if (this.inward) this.t = Math.min(this.t, LATE);
    this.counted = false;
    if (this.inward) c.audio.breathe(true, 1);
  }

  /** It needs to breathe out, and there is still something on its nose. */
  private push(c: Care): void {
    this.pushed = true;
    this.off = 9;
    c.audio.mask();
    c.box.recoil();
    this.pet.do('wriggle');
    this.at(V);
    for (let i = 0; i < 6; i++) c.sprites.emit('puff', V, { size: rand(0.06, 0.1), grow: 2, vel: [rand(-0.4, 0.4), rand(-0.1, 0.3), 0.3], drag: 1.5, life: rand(0.5, 0.9), color: [1, 1, 1], alpha: 0.7 });
  }

  /** A whole breath through the mask: one cloud less. */
  private good(c: Care): void {
    const { a, pet } = this, n = a.count++;
    this.counted = true;
    this.t = B.BREATH_IN_SEC;
    this.coughAt = 3.4;
    a.progress = a.count / B.BREATHS;
    this.place(n, V);
    pet.group.localToWorld(V);
    this.gone[n] = 0.001;
    this.thin = 0;
    c.audio.breath(a.count);
    c.sprites.puff(V, 7, [0.93, 0.98, 1], 0.4);
    c.sprites.sparkle(V, 6);
    if (a.count < B.BREATHS) return;
    c.finish(a);
    // No more tickle in the throat: one long, deep sigh.
    this.after = 0.001;
    pet.do('sigh');
    c.audio.sigh();
    c.tweens.after(1.1, () => {
      this.at(W);
      for (let i = 0; i < 7; i++) c.sprites.emit('puff', W, { size: rand(0.05, 0.09), grow: 2.4, vel: [rand(-0.2, 0.2), rand(0, 0.18), 0.45], drag: 1.2, life: rand(0.8, 1.2), color: [0.9, 0.98, 1], alpha: 0.6 });
      c.sprites.hearts(W, 4, 0.16);
      c.audio.voice(pet.id, 'happy');
    });
  }

  release(): void {
    this.pushed = false;
    this.off = Math.max(this.off, 0.2);
  }

  /** For the teaching hand: 0 it starts to breathe in, 0.5 out. */
  beat(): number {
    return this.t / BREATH;
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    const { a, pet } = this, was = this.on;
    this.asked = a.open && inHand ? 1 : 0;
    this.off += dt;
    // The bag of the mask goes with the breath. Pushed away it hangs in front of the chest until the finger lifts.
    if (inHand) c.box.air = this.level;
    if (this.pushed) {
      this.seat(this.spot).y -= 0.2;
      this.spot.z += 0.12;
      c.box.cling = this.spot;
      c.box.fog = this.fog;
    }
    if (!a.open || pet.air > 0) return;
    if (!this.on) {
      // Off again before the breath was over: that may have been long enough.
      if (!this.counted) {
        if (this.held >= B.BREATH_IN_SEC * B.BREATH_HELD) this.good(c);
        else {
          a.progress = a.count / B.BREATHS;
          this.counted = true;
        }
        if (a.done) return;
      }
      this.hurry = false;
      this.fog = Math.max(0, this.fog - dt * 3.5);
    }
    const before = this.inward;
    this.t += dt * (this.hurry && was ? 4 : 1);
    if (before && !this.inward) {
      if (this.on && !this.counted && this.held >= B.BREATH_IN_SEC * B.BREATH_HELD) this.good(c);
      if (a.done) return;
      this.over = 0;
      if (!this.on) c.audio.breathe(false, 0.35);
      this.puff(c);
    }
    if (this.t >= BREATH) {
      this.t = 0;
      this.held = 0;
      this.hurry = false;
      this.counted = !this.on;
      c.audio.breathe(true, this.on ? 1 : 0.35);
    }
    if (pet.hold !== 'none' || this.on) return;
    if ((this.coughAt -= dt) > 0 || this.inward) return;
    this.coughAt = rand(3.6, 5);
    this.t = B.BREATH_IN_SEC;
    this.level = 1;
    pet.do('cough');
    c.audio.cough();
    for (const at of [0.17, 0.52]) c.tweens.after(at, () => this.bark(c));
  }

  /** What comes out of the mouth: a cough, or a quiet breath. */
  private bark(c: Care): void {
    this.at(V);
    for (let i = 0; i < 4; i++) c.sprites.emit('puff', V, { size: rand(0.05, 0.08), grow: 2.2, vel: [rand(-0.25, 0.25), rand(-0.05, 0.12), 0.6], drag: 1.8, life: rand(0.45, 0.8), color: [0.8, 0.75, 0.88], alpha: 0.75 });
  }

  private puff(c: Care): void {
    if (this.on) return;
    this.at(V);
    for (let i = 0; i < 3; i++) c.sprites.emit('puff', V, { size: rand(0.04, 0.06), grow: 2.4, vel: [rand(-0.12, 0.12), rand(-0.02, 0.1), 0.35], drag: 0.9, life: rand(0.8, 1.2), color: [1, 1, 1], alpha: 0.4 });
  }

  /** Where the n-th cloud hangs, in the space of the pet. */
  private place(n: number, out: Vector3): Vector3 {
    const [x, y] = CLOUDS[n % CLOUDS.length];
    this.pet.group.worldToLocal(this.pet.skel.hat.getWorldPosition(out));
    out.x += x + Math.sin(this.time * 0.9 + n * 2.1) * 0.012;
    out.y += y + Math.sin(this.time * 1.5 + n * 1.7) * 0.014;
    out.z += 0.12;
    return out;
  }

  update(dt: number): void {
    const { a, pet, gone, clouds, glow } = this;
    this.time += dt;
    glow.update(dt, Math.max(this.asked * 0.35, a.flash > 0 ? 1 : 0));
    if (a.open && !this.after) {
      const want = this.inward ? ease.inOut(this.t / B.BREATH_IN_SEC) : 1 - ease.inOut((this.t - B.BREATH_IN_SEC) / B.BREATH_OUT_SEC);
      this.level += (want - this.level) * damp(9, dt);
      pet.lungs = this.level;
    } else if (this.after) {
      this.after += dt;
      const want = this.after < 0.55 ? 1.25 : 0;
      this.level += (want - this.level) * damp(this.after < 0.55 ? 7 : 2.6, dt);
      pet.lungs = this.after > 2.6 ? null : this.level;
    } else pet.lungs = null;
    const own = pet.group.scale.x, bump = Math.sin(a.bump * Math.PI * 3) * a.bump * 0.2;
    let any = false;
    this.thin += ((a.open ? a.progress * B.BREATHS - a.count : 0) - this.thin) * damp(10, dt);
    for (let n = 0; n < gone.length; n++) {
      if (gone[n] > 0 && gone[n] < 1) gone[n] = Math.min(1, gone[n] + dt / 0.35);
      if (a.done && gone[n] === 0) gone[n] = 0.001;
      const size = (1 - ease.in(gone[n])) * (n === a.count ? 1 - this.thin * 0.4 : n < a.count ? 0.6 : 1) * (1 + bump + (a.flash > 0 ? 0.12 * Math.sin(a.flash * 12) : 0)) * a.shown;
      if (size > 0.01) any = true;
      this.place(n, V);
      Q.setFromAxisAngle(UP, Math.sin(this.time * 1.1 + n) * 0.09);
      clouds.setMatrixAt(n, M.compose(V, Q, S.setScalar(Math.max(1e-4, size / own))));
    }
    clouds.visible = any;
    clouds.instanceMatrix.needsUpdate = true;
  }

  show(c: Care, path: number[]): Act {
    const p = c.px(this.seat(W));
    path.push(p.x, p.y);
    return ACTS.breathe;
  }

  missing(): string[] {
    return Array<string>(Math.max(0, B.BREATHS - this.a.count)).fill('breath');
  }

  dispose(): void {
    this.pet.lungs = null;
    this.glow.dispose();
    this.clouds.dispose();
  }
}

/** Middle, size and colour of every ball a cloud is made of. */
const BALLS: readonly [x: number, y: number, z: number, r: number, color: string, flat?: number][] = [
  [0, 0, 0, 0.066, '#b7aacb'], [-0.062, -0.012, -0.006, 0.047, '#aa9cc0'], [0.064, -0.01, -0.006, 0.05, '#aa9cc0'], [-0.028, 0.044, -0.01, 0.046, '#c6bbd6'], [0.034, 0.04, -0.01, 0.042, '#c6bbd6'],
  [-0.023, 0.006, 0.062, 0.0085, '#3d2f4a'], [0.023, 0.006, 0.062, 0.0085, '#3d2f4a'], [0, -0.022, 0.0605, 0.011, '#3d2f4a', 0.42],
];

/** A small cloud in a bad mood. */
function cloud(): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], rough: number[] = [], index: number[] = [], c = new Color();
  for (const [x, y, z, r, color, flat = 1] of BALLS) {
    const g = new SphereGeometry(r, r > 0.02 ? 16 : 8, r > 0.02 ? 12 : 6), p = g.getAttribute('position'), n = g.getAttribute('normal'), first = pos.length / 3;
    c.set(color);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i) + x, p.getY(i) * flat + y, p.getZ(i) + z);
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
      rough.push(0.85, 0);
    }
    for (let i = 0; i < g.index!.count; i++) index.push(first + g.index!.getX(i));
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  out.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  out.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  out.setAttribute('aRough', new BufferAttribute(new Float32Array(rough), 2));
  out.setIndex(index);
  out.userData.own = true;
  return out;
}
