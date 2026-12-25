// The four tools of the bath: sponge, scrubbing brush, shower and dryer. The cover itself is counted in play/bath.ts.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import { screenColor } from '../pet/dye';
import { doJobs } from '../play/jobs/job';
import { Beat, fingerPx, Pulse, pxTo, resting } from './common';
import type { Care, ToolAction, Touch } from './types';

const V = new Vector3();
const W = new Vector3();
const P = new Vector3();
const DIR = new Vector3();

export class Sponge implements ToolAction {
  private readonly bubbles = new Pulse();
  private readonly suds = new Pulse();
  /** Seconds spent on heavy dirt, which only the scrubbing brush gets off. */
  private vain = 0;

  work(c: Care, t: Touch, _reach: readonly Ailment[], dt: number): boolean {
    const slow = resting(c, t), bath = c.bath;
    const over = bath !== null && bath.full; // soaped all over: the sponge has nothing left to do
    if (bath?.stage === 'dirty') bath.sweep(t, dt, slow ? B.STILL_RATE : 1);
    const vain = over || (bath !== null && t.hit !== null && bath.onHeavy(t.hit.point));
    this.vain = Math.max(-B.WRONG_BUBBLE_SEC, this.vain + (vain ? dt : -dt * 0.4));
    if (this.vain > B.SPONGE_VAIN_SEC) {
      this.vain = -B.WRONG_BUBBLE_SEC;
      c.remind('scrubber');
    }
    c.pet.hold = 'scrub';
    if (t.hit) this.effect(c, t, dt, slow ? 0.6 : 1);
    return !over;
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (!t.hit) return;
    if (c.bath) c.pet.hold = 'scrub';
    this.effect(c, t, dt, 0.35);
  }

  private effect(c: Care, t: Touch, dt: number, power: number): void {
    const hit = t.hit!, speed = Math.min(1, t.speed / (260 * c.k));
    c.audio.loop('sponge', power * (0.35 + 0.65 * speed));
    for (let n = this.bubbles.tick(dt, (3 + speed * 9) * power); n > 0; n--) {
      V.copy(hit.point).add(W.set(rand(-0.09, 0.09), rand(-0.05, 0.09), 0.09));
      c.sprites.bubble(V, rand(0.025, 0.075), rand(1.2, 2.8));
      if (Math.random() < 0.35) c.audio.bubble();
    }
    // Loose suds under the sponge, even off the mud. They slide off by themselves.
    for (let n = this.suds.tick(dt, 7 * power * (0.3 + speed)); n > 0; n--) {
      V.copy(hit.point).add(W.set(rand(-0.07, 0.07), rand(-0.05, 0.05), 0.05));
      c.drops.emit(V, W.set(rand(-0.4, 0.4), rand(0.1, 0.6), rand(0.2, 0.5)), rand(0.006, 0.012), 0.5, 4);
    }
  }
}

/** For what the sponge leaves: thick mud at any time, by every stroke; baked-on dirt with soap on it, by fast ones. */
export class Scrubber implements ToolAction {
  private readonly bubbles = new Pulse();
  private readonly specks = new Pulse();
  private readonly dry = new Beat();
  private heading = 0;

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    let useful = false;
    for (const a of reach) {
      if (c.bath && !c.bath.soaped(a)) continue;
      useful = true;
      if (a.type === 'mud') {
        this.mud(c, t, a, dt);
        continue;
      }
      const slow = t.speed < B.SCRUB_SLOW_PX_PER_SEC * c.k;
      const before = Math.floor(a.progress * B.SCRUB_CHIPS);
      a.count += t.path * (slow ? B.SCRUB_SLOW_RATE : 1);
      a.progress = Math.min(1, a.count / (B.SCRUB_PATH_PX * c.k));
      a.redraw();
      const at = t.hit?.point ?? a.world(c.pet, V), normal = t.hit?.normal ?? W.set(0, 0, 1);
      if (Math.floor(a.progress * B.SCRUB_CHIPS) > before) {
        c.chips.burst(at, normal, t.dx || 1, 4, a.color, 0.8);
        c.sprites.trickle(at, 3, screenColor(a.color));
        c.sprites.puff(at, 2, screenColor(a.color, 0.4), 0.35);
        c.audio.chip();
        c.box.press();
        c.stage.nudge(0.006);
      }
      if (a.progress >= 1) {
        c.chips.burst(at, normal, t.dx || 1, 8, a.color, 1.1);
        c.finish(a);
      }
    }
    if (!useful) {
      // Bristles on dry dirt only squeak: soap first.
      if (t.speed > 60 * c.k && this.dry.tick(dt, 1.4)) {
        c.audio.squeak();
        c.remind('sponge');
      }
      return false;
    }
    c.pet.hold = 'scrub';
    this.effect(c, t, dt, 1);
    return true;
  }

  /** Mud smears, splashes and runs down; the patch shrinks from its rim with every stroke. */
  private mud(c: Care, t: Touch, a: Ailment, dt: number): void {
    const before = Math.floor(a.progress * B.SCRUB_CHIPS), color = screenColor(a.color);
    a.count += t.path;
    a.progress = Math.min(1, a.count / (B.MUD_PATH_PX * c.k));
    a.redraw();
    const at = t.hit?.point ?? a.world(c.pet, V);
    for (let n = this.specks.tick(dt, t.speed > 30 * c.k ? 26 : 0); n > 0; n--) {
      c.sprites.emit('dot', W.copy(at).add(P.set(rand(-0.07, 0.07), rand(-0.05, 0.06), 0.08)), {
        size: rand(0.02, 0.052), vel: [Math.sign(t.dx) * rand(0.1, 0.9) + rand(-0.3, 0.3), rand(0.1, 0.8), 0.3], gravity: 3, life: rand(0.25, 0.5), color,
      });
    }
    if (Math.floor(a.progress * B.SCRUB_CHIPS) === before) return;
    a.world(c.pet, V);
    c.sprites.trickle(W.copy(V).setY(V.y - a.radius * 0.6), 5, color);
    c.audio.goo(0.3 + a.progress * 0.4);
    c.box.press();
    if (a.progress < 1) return;
    c.sprites.trickle(V, 12, color);
    c.finish(a);
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (t.hit) this.effect(c, t, dt, 0.4);
  }

  private effect(c: Care, t: Touch, dt: number, power: number): void {
    const speed = Math.min(1, t.speed / (380 * c.k));
    c.audio.loop('scrub', power * speed);
    const way = Math.sign(t.dx);
    if (way && way !== this.heading && t.speed > 80 * c.k) {
      this.heading = way;
      c.audio.brush();
    }
    if (!t.hit) return;
    for (let n = this.bubbles.tick(dt, (2 + speed * 12) * power); n > 0; n--) {
      V.copy(t.hit.point).add(W.set(rand(-0.1, 0.1), rand(-0.06, 0.08), 0.08));
      c.sprites.emit('puff', V, { size: rand(0.03, 0.07), grow: 1.4, vel: [rand(-0.7, 0.7), rand(0, 0.6), 0.2], gravity: 1.6, life: rand(0.25, 0.5), color: [0.95, 0.88, 0.8], alpha: 0.9 });
    }
  }
}

export class Shower implements ToolAction {
  private readonly jets = new Pulse();
  private readonly splash = new Pulse();
  private readonly drips = new Beat();
  /** Seconds the finger itself has been on candy, with the water beside it. */
  private vain = 0;

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    if (c.bath?.stage === 'soapy') c.bath.sweep(t, dt);
    c.pet.hold = 'rinse';
    if (t.hit) this.effect(c, t, dt, 1);
    doJobs(c, t, reach, dt);
    for (const a of reach) if (!a.job) this.soften(c, a, dt);
    return true;
  }

  private soften(c: Care, a: Ailment, dt: number): void {
    a.progress = Math.min(1, a.progress + dt / B.GOO_SEC);
    a.redraw();
    if (this.drips.tick(dt, 0.12)) {
      const at = a.world(c.pet, V);
      c.sprites.emit('dot', at, { size: rand(0.025, 0.045), vel: [rand(-0.05, 0.05), -0.05, 0.1], gravity: 0.9, life: 0.7, color: screenColor(a.color, 0.15), alpha: 0.85 });
      c.audio.goo(a.progress);
    }
    if (a.progress >= 1) c.finish(a);
  }

  /** The water never gets to the candy a finger presses on: after a while the finger does it as well. */
  help(c: Care, t: Touch, dt: number): boolean {
    for (const a of c.all) {
      if (a.type !== 'goo' || !a.open || a.verdict('shower') !== 'V') continue;
      const at = a.world(c.pet, V), near = B.GOO_PX * c.k;
      if (fingerPx(c, t, at) >= near || pxTo(c, t, at) < near) continue;
      this.vain += dt;
      if (this.vain < B.BATH_UNDER_SEC) return false;
      this.soften(c, a, dt);
      return true;
    }
    return false;
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (!t.hit) return;
    if (c.bath) c.pet.hold = 'rinse';
    this.effect(c, t, dt, 0.35);
  }

  beside(c: Care, at: Vector3, dt: number): void {
    this.jet(c, at, dt, 0.35, 0.16);
  }

  /** Jets: straight from the rose to `at`, spread like the rose's holes; `past` it they fly on for so many seconds. */
  private jet(c: Care, at: Vector3, dt: number, power: number, past = 0): void {
    const from = c.box.nozzle, dist = Math.max(0.12, DIR.copy(at).sub(from).length()), speed = 2.7;
    c.audio.loop('shower', 0.55 + 0.45 * power);
    for (let n = this.jets.tick(dt, 330); n > 0; n--) {
      const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * 0.07;
      V.set(from.x + Math.cos(a) * r, from.y + Math.sin(a) * r * 0.8, from.z);
      W.copy(at).add(P.set(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, 0)).sub(V).normalize().multiplyScalar(speed);
      c.drops.emit(V, W, rand(0.0075, 0.012), dist / speed + past, past ? 2 : 0);
    }
  }

  private effect(c: Care, t: Touch, dt: number, power: number): void {
    const hit = t.hit!;
    this.jet(c, hit.point, dt, power);
    // Splash off the coat, and rivulets running down it.
    for (let n = this.splash.tick(dt, 80); n > 0; n--) {
      const a = rand(0, 6.283), r = rand(0, 0.11);
      V.copy(hit.point).add(P.set(Math.cos(a) * r, Math.sin(a) * r, 0.03));
      if (Math.random() < 0.6) c.drops.emit(V, W.copy(hit.normal).multiplyScalar(rand(0.4, 1.1)).add(P.set(rand(-0.6, 0.6), rand(-0.1, 0.8), 0.2)), rand(0.005, 0.011), rand(0.2, 0.5), 5);
      else c.drops.emit(V, W.set(rand(-0.05, 0.05), rand(-0.6, -0.25), 0.08), rand(0.009, 0.015), rand(0.5, 1.1), 0.9);
      if (Math.random() < 0.05) c.sprites.puff(V, 1, [1, 1, 1], 0.2);
    }
  }
}

export class Dryer implements ToolAction {
  private readonly air = new Pulse();
  private readonly fluff = new Pulse();

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    c.bath?.sweep(t, dt);
    c.pet.hold = 'dry';
    doJobs(c, t, reach, dt);
    if (t.hit) this.effect(c, t, dt, 1);
    return true;
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (t.hit) this.effect(c, t, dt, 0.35);
  }

  beside(c: Care, at: Vector3, dt: number): void {
    this.stream(c, at, dt, 0.35);
  }

  /** What is seen and heard of the air on its way to `at`; leaves its direction in DIR. */
  private stream(c: Care, at: Vector3, dt: number, power: number): void {
    const from = c.box.nozzle;
    c.audio.loop('dryer', 0.6 + 0.4 * power);
    DIR.copy(at).sub(from).normalize();
    for (let n = this.air.tick(dt, 26); n > 0; n--) {
      V.copy(from).add(P.set(rand(-0.05, 0.05), rand(-0.05, 0.05), 0));
      const s = rand(1.3, 2);
      c.sprites.emit('wind', V, { size: rand(0.16, 0.3), vel: [DIR.x * s, DIR.y * s, DIR.z * s * 0.6], life: rand(0.22, 0.38), rot: Math.atan2(DIR.y, DIR.x), alpha: 1 });
    }
  }

  private effect(c: Care, t: Touch, dt: number, power: number): void {
    const hit = t.hit!, from = c.box.nozzle;
    this.stream(c, hit.point, dt, power);
    // Air spreads flat over the coat: mostly sideways and up, away from the dryer.
    W.set(DIR.x * 1.2 + (hit.point.x - from.x) * 0.8, DIR.y + 0.25, DIR.z * 0.35).normalize();
    c.pet.blow(W, 1, hit.point, 0.3);
    for (let n = this.fluff.tick(dt, 11 * power); n > 0; n--) {
      V.copy(hit.point).add(P.set(rand(-0.12, 0.12), rand(-0.12, 0.12), 0.06));
      if (Math.random() < 0.6) c.drops.emit(V, P.copy(W).multiplyScalar(rand(0.5, 1.2)), rand(0.004, 0.008), rand(0.2, 0.4), 1);
      else c.sprites.emit('hair', V, { size: rand(0.03, 0.06), vel: [W.x * 0.7, W.y * 0.6 + 0.2, 0.2], life: rand(0.5, 0.9), spin: rand(-3, 3), wobble: 0.3, alpha: 0.7 });
    }
  }
}
