// The plaster bandage: zigzag across the leg, one turn for every time the finger changes sides. Short strokes that never
// get across are worth half a turn each.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { makeProp } from '../core/props';
import { ease } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { Care, ToolAction, Touch } from './types';

const V = new Vector3();

export class Wrap implements ToolAction {
  private side = 0;
  /** Pixels made since the last turn. They wait while the finger is up. */
  private way = 0;
  /** This stroke: its pixels since the finger last turned back or came down, its direction, and whether it had its half turn. */
  private run = 0;
  private hx = 0;
  private hy = 0;
  private counted = false;
  /** What short strokes have earned since the last whole turn; a whole turn takes it in. */
  private halves = 0;
  private on: Ailment | null = null;

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const a = reach[0];
    if (a !== this.on) {
      this.on = a;
      this.side = this.way = this.halves = 0;
    }
    let p = c.px(a.limbAt(c.pet, 0, V));
    const x0 = p.x, y0 = p.y;
    p = c.px(a.limbAt(c.pet, 1, V));
    const ax = p.x - x0, ay = p.y - y0, len = Math.hypot(ax, ay) || 1;
    const off = ((t.x - x0) * ay - (t.y - y0) * ax) / len; // signed distance to the leg on the screen
    const side = Math.abs(off) > B.WRAP_SIDE_PX * c.k ? Math.sign(off) : 0;
    let turn = false;
    if (side && this.side && side !== this.side) turn = true;
    if (side) this.side = side;
    this.way += t.path;
    if (!turn && this.way > B.WRAP_PATH_PX * c.k) turn = true; // up and down works too, only slower
    if (t.path > 0) {
      if (t.dx * this.hx + t.dy * this.hy < 0) this.stroke();
      this.run += t.path;
      this.hx = t.dx;
      this.hy = t.dy;
    }
    c.pet.hold = 'watch';
    let add = 0;
    if (turn) {
      add = Math.max(0, 1 - this.halves);
      this.way = this.halves = 0;
    } else if (!this.counted && this.run > B.WRAP_STROKE_PX * c.k) {
      this.counted = true;
      this.halves += 0.5;
      add = 0.5;
    }
    if (add) {
      const before = Math.floor(a.count);
      a.count += add;
      a.progress = Math.min(1, a.count / B.WRAP_TURNS);
      if (Math.floor(a.count) > before) c.audio.wrap(Math.floor(a.count));
      c.box.press();
      const at = a.limbAt(c.pet, 1 - a.progress * 0.8, V);
      c.sprites.puff(at, 3, [1, 0.97, 0.92], 0.3);
    }
    const u = c.pet.furU.uCast.value;
    u.z += (a.progress - u.z) * Math.min(1, dt * 12);
    if (a.count >= B.WRAP_TURNS) {
      this.finish(c, a);
      return true;
    }
    return add > 0 || t.worked;
  }

  private finish(c: Care, a: Ailment): void {
    const { pet, tweens, sprites } = c, u = pet.furU.uCast.value;
    this.side = this.way = this.halves = 0;
    const from = u.z;
    tweens.add({ dur: 0.25, update: (k) => { u.z = from + (1 - from) * k; } });
    c.finish(a);
    c.xray.mend();
    // A heart on the plaster, in the middle of the side that faces the player.
    const l = a.limb!, at = V.copy(l.from).addScaledVector(l.axis, l.length * 0.5).clone();
    const skin = pet.drape(at, new Vector3(0, 0, 1));
    const m = makeProp('sticker');
    pet.attach(l.bone, m, skin.point, skin.normal, 0);
    const up = skin.normal.clone().transformDirection(pet.boneInverse(l.bone));
    m.position.addScaledVector(up, 0.018);
    m.scale.setScalar(0.001);
    tweens.add({
      dur: 0.5, delay: 0.55, ease: ease.back,
      update: (k) => m.scale.setScalar(Math.max(0.001, k * 0.85)),
      done: () => {
        c.audio.bandage();
        const w = m.getWorldPosition(new Vector3());
        sprites.hearts(w, 4);
        sprites.sparkle(w, 8);
        pet.do('proud');
        pet.glance(w, 1);
      },
    });
  }

  idle(c: Care, t: Touch): void {
    if (t.hit) c.pet.hold = 'pet';
  }

  /** The turns stay; the first side the next touch reaches is where it starts. */
  release(): void {
    this.side = 0;
    this.stroke();
  }

  private stroke(): void {
    this.run = this.hx = this.hy = 0;
    this.counted = false;
  }
}
