// Cotton and cream: light, slow work on a sore spot.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { rand } from '../core/tween';
import type { Ailment, Mark } from '../pet/ailments';
import { Beat, fingerPx, pxTo } from './common';
import { emptyTube } from './drip';
import type { Care, ToolAction, Touch } from './types';

const V = new Vector3();

/** Counts the way the finger makes on the wound; hurrying hurts and hardly helps. */
export class Cotton implements ToolAction {
  private readonly ouch = new Beat();

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const a = reach[0], fast = t.speed > B.COTTON_FAST_PX_PER_SEC * c.k;
    a.count += t.path * (fast ? B.COTTON_FAST_RATE : 1);
    a.progress = Math.min(1, a.count / (B.COTTON_PATH_PX * c.k));
    if (t.hit) a.workAt.copy(t.rest);
    a.redraw();
    c.box.stain = a.progress;
    c.pet.hold = fast ? 'wince' : 'dab';
    c.audio.loop('cotton', Math.min(1, t.speed / (120 * c.k)));
    if (fast && this.ouch.tick(dt, 0.9)) c.audio.voice(c.pet.id, 'ouch');
    if (t.hit && t.speed > 20 * c.k && Math.random() < dt * 8) {
      c.sprites.emit('dot', V.copy(t.hit.point), { size: rand(0.012, 0.024), vel: [rand(-0.2, 0.2), rand(0, 0.3), 0.2], gravity: 1.6, life: 0.5, color: [0.5, 0.36, 0.26] });
    }
    if (a.progress >= 1) c.finish(a);
    return true;
  }

  idle(c: Care, t: Touch): void {
    if (!t.hit) return;
    c.pet.hold = 'pet';
    c.audio.loop('cotton', Math.min(0.6, t.speed / (200 * c.k)));
  }
}

/** Leaves a dollop on the dots the finger passes. The first is free, and so is a bare one that is tapped right on; each one
 * after it asks for a bit of way, so it has to be spread. */
export class Ointment implements ToolAction {
  private readonly smear = new Beat();
  /** The finger has just come down. */
  private tap = true;
  /** The wound a tap was meant for; no other gets cream until the finger really moves. */
  private only: Ailment | null = null;
  private way = 0;

  work(c: Care, t: Touch, reach: readonly Ailment[]): boolean {
    c.pet.hold = 'soothe';
    const tap = this.tap;
    this.tap = false;
    if (emptyTube(c)) {
      if (tap) c.puzzle!.board.ask?.();
      return false;
    }
    let good = false;
    // Finger and tube are far enough apart to be on two wounds at once: a tap is meant for one dot of one wound.
    let on: Mark | null = null, least: number = B.CREAM_TAP_PX * c.k;
    this.way = tap ? 0 : this.way + t.path;
    if (tap || this.way > B.CREAM_RASH_STEP_PX * c.k) this.only = null;
    if (tap) for (const a of reach) for (const m of a.marks) {
      a.markAt(c.pet, m, V);
      const d = Math.min(fingerPx(c, t, V), pxTo(c, t, V));
      if (d >= least) continue;
      least = d;
      this.only = a;
      on = m;
    }
    for (const a of reach) {
      if (this.only && a !== this.only) continue;
      const rash = a.type === 'rash', near = (rash ? B.CREAM_RASH_PX : B.CREAM_CUT_PX) * c.k, step = (rash ? B.CREAM_RASH_STEP_PX : B.CREAM_CUT_STEP_PX) * c.k;
      const all = a.marks.length;
      let done = 0;
      for (const m of a.marks) if (m.done) done++;
      const before = done;
      a.count += t.path; // way since the last dollop; it waits here while the finger is up
      let hit = on?.done ? null : on;
      if (hit) a.count = Math.max(a.count, step);
      while (done < all && (done === 0 || a.count >= step)) {
        const m = hit ?? this.next(c, t, a, near);
        hit = null;
        if (!m) break;
        m.done = true;
        // A long frame may serve several dots, but only with its own way: rubbing somewhere else saves nothing up.
        a.count = Math.min(done ? a.count - step : a.count, t.path);
        c.audio.cream(++done);
        c.box.press();
        c.sprites.emit('ring', a.markAt(c.pet, m, V), { size: 0.05, grow: 2.2, life: 0.25, color: [0.85, 1, 0.93], alpha: 0.8 });
      }
      if (done === before) continue;
      good = true;
      a.progress = done / all;
      a.redraw();
      if (done === all) c.finish(a);
    }
    return good || t.worked;
  }

  /** The first bare dot along the way since the last frame, the closest one when the finger stands still. */
  private next(c: Care, t: Touch, a: Ailment, near: number): Mark | null {
    const bx = t.x - t.dx, by = t.y - t.dy, len2 = t.dx * t.dx + t.dy * t.dy;
    let best: Mark | null = null, least = Infinity;
    for (const m of a.marks) {
      if (m.done) continue;
      const p = c.px(a.markAt(c.pet, m, V));
      const k = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - bx) * t.dx + (p.y - by) * t.dy) / len2)) : 0;
      const d = Math.hypot(p.x - bx - t.dx * k, p.y - by - t.dy * k), order = k * 1000 + d;
      if (d >= near || order >= least) continue;
      least = order;
      best = m;
    }
    return best;
  }

  release(): void {
    this.tap = true;
  }

  idle(c: Care, t: Touch, dt: number): void {
    this.tap = false;
    if (!t.hit) return;
    c.pet.hold = 'pet';
    if (t.speed > 30 * c.k && this.smear.tick(dt, 0.25)) c.sprites.emit('dot', V.copy(t.hit.point).addScaledVector(t.hit.normal, 0.05), { size: 0.035, grow: 0.3, life: 0.6, color: [0.72, 0.93, 0.85], alpha: 0.7 });
  }
}
