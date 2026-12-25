// Things given drop by drop: eye drops while the eye is open, syrup at the mouth.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { clamp, ease, rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { Care, ToolAction, Touch } from './types';

const V = new Vector3();
const W = new Vector3();

export class EyeDrops implements ToolAction {
  private wait = 0;

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    // A new touch drops at once, a resting finger once a second; into the nearer eye only.
    if (t.age <= dt * 1.5) this.wait = 0;
    this.wait -= dt;
    c.pet.hold = 'measure';
    if (this.wait > 0) return true;
    this.wait = B.DROP_EVERY_SEC;
    this.drop(c, reach[0], c.pet.eyesOpen);
    return true;
  }

  private drop(c: Care, a: Ailment, open: boolean): void {
    const { pet, sprites, tweens, audio } = c;
    const from = c.box.nozzle.clone(), to = new Vector3(), drop = sprites.emit('dot', from, { size: 0.05, life: 0.22, color: [0.55, 0.85, 1] });
    c.box.press();
    tweens.add({ dur: 0.2, ease: ease.in, update: (k) => { drop.pos.copy(from).lerp(a.world(pet, to), k); } });
    tweens.after(0.2, () => {
      a.world(pet, to);
      if (!open || a.done) {
        // Shut: it rolls down the cheek, and that tickles.
        audio.drop(false);
        for (let i = 0; i < 3; i++) c.drops.emit(V.copy(to).add(W.set(rand(-0.02, 0.02), -0.04, 0.05)), W.set(0, -0.14, 0.03), rand(0.011, 0.016), 1, 0.4);
        if (pet.hold === 'none' || pet.hold === 'measure') pet.do('giggle');
        audio.voice(pet.id, 'giggle');
        return;
      }
      audio.drop(true);
      a.count++;
      a.progress = clamp(a.count / B.EYE_DROPS);
      pet.wince = B.EYE_WINCE_SEC;
      for (let i = 0; i < 6; i++) c.drops.emit(V.copy(to).add(W.set(0, 0, 0.06)), W.set(rand(-0.5, 0.5), rand(-0.1, 0.5), 0.3), rand(0.006, 0.011), 0.35, 3);
      if (a.count >= B.EYE_DROPS) {
        sprites.sparkle(to, 9, 0.1);
        c.finish(a);
      } else sprites.sparkle(to, 3, 0.07);
    });
  }

  idle(c: Care, t: Touch): void {
    if (t.hit) c.pet.hold = 'pet';
  }
}

/** The medicine is still to be found: a spoon with nothing in it. */
export const emptySpoon = (c: Care): boolean => c.puzzle !== null && !c.puzzle.solved && c.puzzle.a.stage === 'germy';

/** The cream is still to be mixed: a tube with nothing in it. */
export const emptyTube = (c: Care): boolean => c.puzzle !== null && !c.puzzle.solved && c.puzzle.a.stage === 'unmixed';

/** Judged at the mouth, not at the ailment: the level calls `feed` there and nothing else. */
export class Syrup implements ToolAction {
  private sip = 0;
  private refill = 0;

  /** True while the spoon does something. `ready` waits for syrup. */
  feed(c: Care, t: Touch, ready: Ailment | null, dt: number): boolean {
    c.pet.gape = 1;
    this.refill = Math.max(0, this.refill - dt);
    c.box.syrup = this.refill > 0 ? 1 - this.refill / B.SYRUP_REFILL_SEC : Math.max(0, 1 - this.sip / B.SYRUP_SEC);
    if (this.refill > 0) return true;
    if (!ready) {
      // Nothing to cure: it licks its lips.
      if (t.age > 0.3 && t.age - dt <= 0.3) {
        c.pet.do('gulp');
        c.audio.voice(c.pet.id, 'happy');
      }
      return false;
    }
    this.sip += dt;
    ready.progress = Math.min(1, this.sip / B.SYRUP_SEC);
    if (this.sip < B.SYRUP_SEC) return true;
    this.sip = 0;
    this.refill = B.SYRUP_REFILL_SEC;
    c.audio.gulp();
    c.pet.do('gulp');
    const at = c.pet.skel.mouth.getWorldPosition(V);
    c.sprites.hearts(W.copy(at).add(P.set(0.24, 0.1, 0)), 3);
    c.finish(ready);
    return true;
  }

  work(): boolean {
    return false;
  }

  /** Over the forehead or the tummy the mouth opens: that is where the spoon goes. */
  idle(c: Care, t: Touch): void {
    this.sip = 0;
    c.box.syrup = emptySpoon(c) ? 0 : 1;
    if (t.hit) c.pet.hold = 'none';
  }

  release(): void {
    this.sip = this.refill = 0;
  }
}

const P = new Vector3();
