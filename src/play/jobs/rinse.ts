// One dirty part and no bath: the shower washes the colour off, the dryer dries it, there and nowhere else (M10_DESIGN, `rinse`).
import { Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { clamp, damp, rand } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import { screenColor } from '../../pet/dye';
import type { BoneId } from '../../pet/model';
import type { Pet, SkinHit } from '../../pet/pet';
import type { Stain } from '../../pet/stain';
import { Beat, Pulse, pxTo, resting } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import type { HandKind } from '../../ui/hand';
import type { Job } from './job';

/** The tool is on it when it works this close to one of its corners. */
const TOUCH = 0.1;
/** Bits the way of the teaching hand goes through, and seconds it keeps to one way. */
const BITS = 9, KEEP = 4;

const V = new Vector3();
const W = new Vector3();

export class Rinse implements Job {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly stain: Stain;
  private readonly color: [number, number, number];
  /** The coat has hair on it, which has to be dried. */
  private readonly hairy: boolean;
  private readonly todo: number[] = [];
  private seen = -1;
  private age = 9;
  private readonly last = new Vector3();
  /** Progress when it last went up by a step worth seeing, and seconds of strokes of the finger itself over the spot since then. */
  private from = 0;
  private vain = 0;
  /** Where the finger itself was on it a frame ago, in the rest pose. */
  private readonly under = new Vector3();
  private onIt = false;
  private readonly drops = new Pulse();
  private readonly falls = new Pulse();
  private readonly patter = new Beat();
  private readonly nag = new Beat();
  private spent = 0;
  private asked = 0;
  private call = 0;
  private dry = 0;
  private muds = -1;
  private laughed = false;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.color = screenColor(a.color, 0.12);
    this.hairy = a.steps.length > 1;
    this.stain = pet.stain(a.bone, a.point, a.color);
    this.last.copy(a.point).add(V.set(0, 0.4, 0));
  }

  private get drying(): boolean {
    return this.a.stage === 'wet';
  }

  redraw(): void {
    // Healed from outside: whatever is left is gone.
    if (this.a.done) this.stain.evaporate(this.hairy ? 0.35 : 2.2);
  }

  /** What is still to be done, as corners of the coat; the way stays the same until some of it is gone. */
  private way(): number[] {
    const { stain, todo } = this;
    if (stain.version !== this.seen || this.age > KEEP) {
      this.seen = stain.version;
      this.age = 0;
      stain.way(this.drying, this.last, BITS, todo);
    }
    return todo;
  }

  private world(corner: number, out: Vector3): Vector3 {
    const bone: BoneId = this.stain.corner(corner, V);
    return this.pet.toWorld(bone, V, out);
  }

  at(out: Vector3): Vector3 {
    const [next] = this.way();
    return next === undefined ? this.pet.toWorld(this.a.bone, this.a.point, out) : this.world(next, out);
  }

  reach(c: Care, t: Touch): number | null {
    return t.hit && this.stain.near(t.rest) < TOUCH ? pxTo(c, t, this.at(W)) : null;
  }

  work(c: Care, t: Touch, dt: number): boolean {
    if (!t.hit) return false;
    this.spent += dt;
    this.stain.sweep(this.drying, t.prev, t.rest, dt * (resting(c, t) ? 0.7 : 1));
    this.last.copy(t.rest);
    return this.gain(c, t.hit.point, dt);
  }

  /** As in the bath (play/bath.ts), but from the start: here the spot is all there is, and the finger may be on it all the time. */
  help(c: Care, t: Touch, skin: () => SkinHit | null, dt: number): boolean {
    if (this.vain < B.BATH_UNDER_SEC && t.speed <= B.MOVE_PX_PER_SEC * c.k) return false;
    const hit = skin(), was = this.onIt && t.age > dt;
    this.onIt = hit !== null && this.stain.near(c.pet.toRest(hit.bone, hit.point, V)) < TOUCH;
    if (!hit || !this.onIt) return false;
    if (this.vain < B.BATH_UNDER_SEC) {
      this.vain += dt;
      return false;
    }
    if (!was) this.under.copy(V);
    this.stain.sweep(this.drying, this.under, V, dt);
    this.under.copy(V);
    this.last.copy(V);
    if (this.reach(c, t) === null) this.spent += dt; // else work() has counted this frame
    return this.gain(c, hit.point, dt);
  }

  /** What came of it. `on`: where the water, or the air, is. */
  private gain(c: Care, on: Vector3, dt: number): boolean {
    const { a, stain, drying } = this;
    const left = stain.left(drying), enough = this.spent > B.STAIN_SURE_SEC ? B.STAIN_ENOUGH_LEAST : B.STAIN_ENOUGH;
    a.progress = Math.max(a.progress, clamp((1 - left) / enough));
    if (a.progress >= this.from + B.BATH_MISSED_STEP) {
      this.from = a.progress;
      if (this.vain < B.BATH_UNDER_SEC) this.vain = 0;
    }
    if (!drying) {
      // The water carries the colour away.
      for (let n = this.drops.tick(dt, left > 0.02 ? 22 : 0); n > 0; n--) {
        W.copy(on).add(V.set(rand(-0.12, 0.12), rand(-0.12, 0.02), 0.07));
        c.sprites.emit('dot', W, { size: rand(0.02, 0.045), vel: [rand(-0.12, 0.12), rand(-0.25, 0.05), 0.12], gravity: 1.7, life: rand(0.45, 0.8), color: this.color, alpha: 0.85 });
      }
      if (this.patter.tick(dt, 0.17)) c.audio.drip(a.progress * 0.6);
      if (a.progress > 0.5 && !this.laughed) {
        this.laughed = true;
        c.audio.voice(c.pet.id, 'giggle');
      }
      // All that is left lies under thick mud: the shower only makes that wet.
      if (left > 0 && stain.left(false, true) < 0.02 && this.muds > 0) {
        a.progress = Math.min(a.progress, 0.97);
        if (this.nag.tick(dt, 1.6)) c.remind('scrubber');
        return true;
      }
    }
    if (a.progress < 1) return true;
    this.spent = this.from = this.vain = 0;
    if (drying || !this.hairy) this.fresh(c);
    else this.clean(c);
    return true;
  }

  /** The colour is gone: a shake, and drops fly from the wet part. */
  private clean(c: Care): void {
    const { pet, stain } = this;
    stain.clean(0.3);
    c.audio.squeaky();
    c.sprites.sparkle(this.at(new Vector3()), 6);
    c.finish(this.a);
    c.tweens.after(0.25, () => {
      pet.do('shake');
      c.audio.shake();
    });
    for (let i = 0; i < 18; i++) c.tweens.after(0.3 + i * 0.03, () => this.fling(c));
  }

  private fling(c: Care): void {
    const v = this.stain.drop();
    if (v < 0) return;
    const a = rand(0, 6.283);
    c.drops.emit(this.world(v, W), V.set(Math.cos(a) * rand(0.8, 1.8), rand(0.3, 1.2), rand(0.3, 0.9)), rand(0.008, 0.017), rand(0.35, 0.7), 3.6);
  }

  /** Clean and dry: it looks at it and is pleased. */
  private fresh(c: Care): void {
    const { a, pet } = this, at = pet.toWorld(a.bone, a.point, new Vector3());
    at.z += 0.08;
    if (this.hairy) c.audio.fluff(5);
    else c.audio.squeaky();
    c.finish(a);
    c.sprites.emit('ring', at, { size: 0.2, grow: 2.6, life: 0.32 });
    c.tweens.after(0.2, () => {
      if (a.bone !== 'head') pet.glance(at, 1.3, 0.6);
      c.sprites.sparkle(at, 8, 0.2);
      c.sprites.hearts(at, 3, 0.12);
      pet.do(a.bone === 'head' ? 'proud' : 'giggle');
      c.audio.voice(pet.id, 'happy');
    });
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    const { a, stain, pet } = this;
    this.age += dt;
    this.asked = a.open && inHand ? 1 : 0;
    if (!a.open) return;
    // Mud that comes off lets the water in.
    let muds = 0;
    for (const o of c.all) if (o.type === 'mud' && !o.done && o.visit === a.visit) muds++;
    if (muds !== this.muds) {
      this.muds = muds;
      stain.bury(c.all.filter((o) => o.type === 'mud' && !o.done && o.visit === a.visit).map((o) => o.point), B.MUD_RADIUS * 0.8);
      stain.version++;
    }
    if (a.stage !== 'wet') return;
    // Wet hair drips until it is dry.
    for (let n = this.falls.tick(dt, 7); n > 0; n--) {
      const v = stain.drop();
      if (v < 0) continue;
      this.world(v, W).z += 0.05;
      c.drops.emit(W, V.set(0, -0.08, 0.03), rand(0.008, 0.013), rand(0.6, 1), 0.7);
    }
  }

  update(dt: number): void {
    const { a, pet } = this, { uStain, uMiss } = pet.furU, flash = a.flash > 0 ? 1 : 0;
    this.stain.update(dt);
    // In hand it calls: the rim of the stain, later the hair that is still wet.
    const want = a.done || !a.open ? 0 : Math.max(this.asked * 0.75, flash);
    this.call += ((this.drying ? 0 : want) - this.call) * damp(7, dt);
    this.dry += ((this.drying ? want : 0) - this.dry) * damp(7, dt);
    uStain.value.w = 1 + (this.call > 0.01 ? this.call : 0);
    if (this.drying || this.dry > 0.01) uMiss.value.set(0, 0, 1, this.dry > 0.01 ? this.dry : 0);
    else if (uMiss.value.z > 0) uMiss.value.set(0, 0, 0, 0);
  }

  show(c: Care, path: number[]): HandKind {
    for (const v of this.way()) {
      const p = c.px(this.world(v, W));
      path.push(p.x, p.y);
    }
    // One bit left: over it and back.
    if (path.length < 4) {
      const p = path.length ? [path[0], path[1]] : (this.at(W), [c.px(W).x, c.px(W).y]);
      path.length = 0;
      path.push(p[0] - 14 * c.k, p[1], p[0] + 14 * c.k, p[1]);
    }
    return 'sweep';
  }

  missing(): string[] {
    const { drying } = this, part = Math.ceil(this.stain.left(drying) * 100);
    return this.a.done ? [] : drying ? [`wet ${part}%`] : [`stain ${part}%`, ...(this.hairy ? ['dry'] : [])];
  }
}
