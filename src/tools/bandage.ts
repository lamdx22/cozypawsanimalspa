// One touch on a scratch, or on a cut under its cream: the plaster presses down, bounces once and stays.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { makeProp } from '../core/props';
import { ease } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { Care, ToolAction, Touch } from './types';

export class Bandage implements ToolAction {
  private rest = 0;

  work(c: Care, _t: Touch, reach: readonly Ailment[], dt: number): boolean {
    this.rest -= dt;
    if (this.rest > 0) return true;
    this.rest = 0.25;
    const a = reach[0];
    const at = a.world(c.pet, new Vector3());
    const m = makeProp('plaster'), size = a.type === 'cut' ? 1.3 : 1;
    a.bandage(c.pet, m, size);
    c.tweens.add({
      dur: B.BANDAGE_ANIM_SEC,
      ease: ease.linear,
      update: (k) => {
        const drop = Math.min(1, k * 2.6), bounce = k > 0.38 ? Math.sin((k - 0.38) * 10) * (1 - k) * 0.35 : 0;
        const s = (1.7 - 0.7 * ease.out(drop) + bounce) * size;
        m.scale.set(s, s * (1 - bounce), s);
      },
      done: () => m.scale.setScalar(size),
    });
    c.box.press();
    c.audio.bandage();
    c.sprites.puff(at, 6, [1, 0.8, 0.88], 0.4);
    c.sprites.hearts(at, 3);
    c.pet.do('relief', at);
    c.finish(a);
    return true;
  }

  idle(_c: Care, _t: Touch, dt: number): void {
    this.rest -= dt;
  }

  /** The pause only keeps one resting finger from slapping on plaster after plaster; a new touch is meant. */
  release(): void {
    this.rest = 0;
  }
}
