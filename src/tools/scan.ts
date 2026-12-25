// Tools that look and listen: X-ray, stethoscope, magnifying glass. They are never wrong.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { clamp, lerp } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import { Beat, pxOf, pxTo } from './common';
import type { Care, ToolAction, Touch } from './types';

const V = new Vector3();

export class XRayScan implements ToolAction {
  private counted = 0;

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const a = reach[0];
    if (!a.marks.length) a.marks = Array.from({ length: B.XRAY_DOTS }, () => ({ bone: a.bone, point: new Vector3(), normal: new Vector3(), done: false, t: 0 }));
    let done = 0;
    a.marks.forEach((m, i) => {
      a.limbAt(c.pet, lerp(B.XRAY_FROM, B.XRAY_TO, i / (B.XRAY_DOTS - 1)), V);
      if (!m.done && pxTo(c, t, V) < pxOf(c, V, B.XRAY_RADIUS, B.XRAY_MIN_PX * c.k)) {
        m.t = Math.min(1, m.t + dt / B.XRAY_DOT_SEC);
        if (m.t >= 1) {
          m.done = true;
          c.audio.dot(a.marks.filter((x) => x.done).length);
        }
      }
      if (m.done) done++;
    });
    a.progress = done / a.marks.length;
    c.pet.hold = 'watch';
    this.screen(c, a);
    c.audio.loop('xray', 1);
    if (done === a.marks.length) {
      c.xray.found();
      c.audio.seen();
      c.finish(a);
    }
    const good = done > this.counted;
    this.counted = done;
    return good || t.worked;
  }

  idle(c: Care, t: Touch): void {
    if (!t.hit) return;
    c.pet.hold = 'watch';
    c.audio.loop('xray', 0.7);
    this.screen(c, c.all.find((a) => a.type === 'fracture' && a.open) ?? null);
  }

  private screen(c: Care, a: Ailment | null): void {
    c.xray.look(c.stage, c.box.lens, c.box.lensRadius, a ? a.marks : null);
  }
}

/** Hunts for the one place on the tummy that rumbles: louder, faster and redder as it gets close. */
export class Stethoscope implements ToolAction {
  private readonly beat = new Beat();
  private readonly giggle = new Beat();

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const a = reach[0];
    const d = t.hit ? a.world(c.pet, V).distanceTo(t.hit.point) - 0.03 : 9;
    const hit = d < B.STETHO_HIT || pxTo(c, t, a.world(c.pet, V)) < B.STETHO_MIN_PX * c.k;
    const near = hit ? 1 : clamp(1 - (d - B.STETHO_HIT) / (B.STETHO_NEAR - B.STETHO_HIT)) * 0.85;
    this.listen(c, dt, near, hit);
    if (hit) {
      c.pet.hold = 'listen';
      a.progress = Math.min(1, a.progress + dt / B.STETHO_SEC);
      if (a.progress >= 1) {
        c.audio.seen();
        c.finish(a);
      }
      return true;
    }
    c.pet.hold = t.speed > 40 * c.k ? 'tickle' : 'listen';
    if (t.speed > 40 * c.k && this.giggle.tick(dt, 2.5)) c.audio.voice(c.pet.id, 'giggle');
    return t.worked;
  }

  idle(c: Care, t: Touch, dt: number): void {
    if (!t.hit) return;
    c.pet.hold = 'listen';
    this.listen(c, dt, 0.25, false);
  }

  private listen(c: Care, dt: number, near: number, hit: boolean): void {
    if (!this.beat.tick(dt, lerp(1.05, 0.42, near))) return;
    c.audio.heartbeat(0.25 + near * 0.75);
    const color: [number, number, number] = hit ? [1, 0.22, 0.32] : near > 0.05 ? [1, lerp(0.85, 0.5, near), lerp(0.88, 0.62, near)] : [0.78, 0.78, 0.82];
    c.sprites.emit('ring', V.copy(c.box.lens), { size: 0.24 + near * 0.05, grow: 1.5 + near * 0.6, life: 0.5, color, alpha: 0.95 });
    if (hit) c.sprites.emit('heart', V, { size: 0.1, vel: [0.05, 0.35, 0], life: 0.7, wobble: 0.3 });
  }
}

/** Hair lies flat under the glass, and what hides in it shows. */
export class Magnifier implements ToolAction {
  private found = 0;

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    this.view(c, t);
    c.pet.hold = 'watch';
    for (const a of reach) {
      this.found = 1;
      if (a.stage === 'germy') {
        c.puzzle?.board.look?.(dt);
        continue;
      }
      a.progress = Math.min(1, a.progress + dt / B.LENS_SEC);
      if (a.progress < 1) continue;
      c.audio.found();
      c.finish(a);
    }
    return true;
  }

  idle(c: Care, t: Touch): void {
    if (!t.hit) return;
    c.pet.hold = 'watch'; // it is looked at, not petted
    this.view(c, t);
  }

  private view(c: Care, t: Touch): void {
    if (!t.hit) return;
    c.pet.furU.uLens.value.set(t.rest.x, t.rest.y, t.rest.z, c.box.lensRadius * 1.02);
  }

  /** Every frame: without a finger on the coat the hair stands up again. */
  rest(c: Care, dt: number, busy: boolean): void {
    this.found = Math.max(0, this.found - dt * 2);
    c.glass.material.uniforms.uFound.value = this.found;
    if (!busy) c.pet.furU.uLens.value.w = 0;
  }
}
