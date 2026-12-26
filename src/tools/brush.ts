// The brush: combs knots out of the coat, which follows the bristles.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import { doJobs } from '../play/jobs/job';
import { Pulse, resting } from './common';
import type { Care, ToolAction, Touch } from './types';

const V = new Vector3();
const W = new Vector3();
const P = new Vector3();

export class Brush implements ToolAction {
  private readonly pulse = new Pulse();
  private heading = 0;
  private wait = 0;

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const slow = resting(c, t), step = (dt / B.BRUSH_SEC) * (slow ? B.STILL_RATE : 1);
    if (t.hit && reach.some((a) => !a.job)) c.pet.nap.brush(t.rest, B.BRUSH_RADIUS, (dt / B.BRUSH_SPOT_SEC) * (slow ? B.STILL_RATE : 1));
    for (const a of reach) {
      if (a.job) continue;
      a.progress = Math.min(1, a.progress + step);
      a.redraw();
      if (a.progress >= 1) c.finish(a);
    }
    c.pet.hold = 'scrub';
    doJobs(c, t, reach, dt);
    if (t.hit) this.effect(c, t, dt, slow ? 0.6 : 1);
    return true;
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (t.hit) this.effect(c, t, dt, 0.35);
  }

  private effect(c: Care, t: Touch, dt: number, power: number): void {
    const hit = t.hit!, k = c.k;
    this.wait -= dt;
    const move = Math.abs(t.dx) > Math.abs(t.dy) ? t.dx : t.dy;
    // A stroke sounds when it turns around, or every now and then on a long one.
    if (t.speed > 40 * k && (Math.sign(move) !== this.heading || this.wait <= 0)) {
      if (this.wait < 0.25) c.audio.brush();
      this.heading = Math.sign(move);
      this.wait = 0.42;
    }
    const len = Math.hypot(t.dx, t.dy) || 1;
    if (t.speed > 20 * k) {
      // The coat follows the bristles.
      W.set(t.dx / len, -t.dy / len, 0);
      c.pet.blow(W, Math.min(0.75, t.speed / (240 * k)), hit.point, 0.17);
    }
    const speed = Math.min(1, t.speed / (200 * k));
    for (let n = this.pulse.tick(dt, 9 * power * (0.25 + speed)); n > 0; n--) {
      V.copy(hit.point).add(P.set(rand(-0.08, 0.08), rand(-0.06, 0.06), 0.08));
      const b = c.pet.furU.uBase.value;
      c.sprites.emit('hair', V, {
        size: rand(0.035, 0.075), vel: [rand(-0.35, 0.35), rand(0.15, 0.5), 0.25], gravity: 0.35, drag: 1.4, life: rand(0.8, 1.4),
        rot: rand(0, 6), spin: rand(-4, 4), wobble: 0.4, color: [Math.sqrt(b.r) * 0.97, Math.sqrt(b.g) * 0.95, Math.sqrt(b.b) * 0.93],
      });
    }
  }
}
