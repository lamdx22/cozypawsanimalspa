// Tools that want a steady hand: the ice pack and the thermometer.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import { Beat, Pulse } from './common';
import type { Care, ToolAction, Touch } from './types';

const V = new Vector3();

export class IcePack implements ToolAction {
  private readonly mist = new Pulse();
  private readonly ting = new Beat();

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const still = t.speed < B.ICE_STILL_PX_PER_SEC * c.k;
    c.pet.hold = still ? 'cool' : 'dab';
    c.box.shake = still ? 0 : 1;
    for (const a of reach) {
      a.progress = Math.min(1, a.progress + (dt / B.ICE_SEC) * (still ? 1 : B.ICE_MOVE_RATE));
      a.redraw();
    }
    if (still && t.hit) {
      this.cold(c, t, dt, 1);
      if (this.ting.tick(dt, 1)) {
        c.audio.ice();
        c.pet.do('shiver');
      }
    }
    for (const a of reach) if (a.progress >= 1) c.finish(a);
    return true;
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (!t.hit) return;
    if (t.speed < B.ICE_STILL_PX_PER_SEC * c.k) this.cold(c, t, dt, 0.4);
    c.pet.hold = 'pet';
  }

  private cold(c: Care, t: Touch, dt: number, power: number): void {
    for (let n = this.mist.tick(dt, 16 * power); n > 0; n--) {
      const a = rand(0, 6.283);
      V.copy(t.hit!.point);
      V.x += Math.cos(a) * 0.13;
      V.y += Math.sin(a) * 0.12;
      V.z += 0.1;
      if (Math.random() < 0.3) c.sprites.emit('snow', V, { size: rand(0.03, 0.06), vel: [Math.cos(a) * 0.12, Math.sin(a) * 0.1 + 0.05, 0], life: rand(0.6, 1), spin: rand(-2, 2), color: [0.85, 0.96, 1] });
      else c.sprites.emit('puff', V, { size: rand(0.07, 0.13), grow: 1.8, vel: [Math.cos(a) * 0.16, -0.12, 0.05], life: rand(0.6, 1.1), color: [0.86, 0.95, 1], alpha: 0.5 });
    }
  }
}

/** One steady hold: it falls back twice as fast as it climbs. */
export class Thermometer implements ToolAction {
  private readonly steam = new Pulse();
  private readonly tick = new Beat();
  private a: Ailment | null = null;
  private seen = 0;

  work(c: Care, _t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const a = (this.a = reach[0]);
    a.progress = Math.min(1, a.progress + dt / B.THERMO_SEC);
    c.box.level = a.progress;
    this.hold(c);
    if (this.tick.tick(dt, 0.34 - a.progress * 0.24)) c.audio.tick(a.progress);
    for (let n = this.steam.tick(dt, 5 + a.progress * 9); n > 0; n--) {
      const head = c.pet.skel.hat.getWorldPosition(V);
      c.sprites.emit('puff', head.add(P.set(rand(-0.16, 0.16), -0.02, 0.1)), { size: rand(0.06, 0.12), grow: 2.2, vel: [rand(-0.06, 0.06), rand(0.25, 0.45), 0], life: rand(0.7, 1.2), alpha: 0.55 });
    }
    if (a.progress >= 1) {
      this.a = null;
      this.show(c, [1, 0.8, 0.76]);
      c.finish(a);
    }
    return true;
  }

  /** Eyes follow the thing on the forehead. */
  private hold(c: Care): void {
    c.pet.hold = 'measure';
  }

  /** The reading is a face, never a number. */
  private show(c: Care, color: [number, number, number]): void {
    c.audio.ding();
    const at = c.box.position;
    c.sprites.emit('face', V.set(at.x + 0.2, at.y + 0.24, at.z + 0.05), { size: 0.2, grow: 1.15, vel: [0, 0.06, 0], life: 1.6, color });
    c.sprites.sparkle(V, 5, 0.12);
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (!t.hit) return;
    this.hold(c);
    // On a healthy pet it climbs a little and shows a green face.
    this.seen += dt;
    if (!this.a) c.box.level = Math.min(0.42, this.seen * 0.4);
    if (this.seen > 1.1 && this.seen - dt <= 1.1) this.show(c, [0.72, 1, 0.66]);
  }

  /** Every frame, touched or not: what was not finished sinks back. */
  rest(c: Care, dt: number, busy: boolean): void {
    if (busy || !this.a) return;
    this.a.progress = this.a.done ? 0 : Math.max(0, this.a.progress - (dt / B.THERMO_SEC) * B.THERMO_FALL_RATE);
    c.box.level = this.a.progress;
    if (this.a.progress === 0) this.a = null;
  }

  release(c: Care): void {
    this.seen = 0;
    if (!this.a) c.box.level = 0;
  }
}

const P = new Vector3();
