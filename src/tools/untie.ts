// The tweezers on a knot of vines: take one by its end and pull. The one on top slips out, one that is held down only tightens
// and shows what holds it.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { clamp, rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import { screenColor } from '../pet/dye';
import { Vine, type Knot } from '../pet/vines';
import type { Care, Touch } from './types';

const V = new Vector3();
const TO = new Vector3();

export class Untie {
  private a: Ailment | null = null;
  private vine: Vine | null = null;
  private x0 = 0;
  private y0 = 0;
  private free = false;
  private tick = 0;
  /** This touch has had its answer. */
  private spent = false;

  get holding(): boolean {
    return this.vine !== null;
  }

  /** A finger is close to an end, or on a vine. */
  work(c: Care, t: Touch, a: Ailment): boolean {
    if (this.spent) return false;
    const knot = a.knot!, near = knot.endAt(t.x, t.y, B.VINE_END_PX * c.k, c.px);
    if (!near) {
      // On the vine itself: it lights up as a whole, and so shows which end is its own.
      const v = knot.bodyAt(t.x, t.y, B.VINE_BODY_PX * c.k, c.px);
      if (v && v.flash <= 0) {
        v.flash = 0.97;
        c.puzzle?.touched();
        c.audio.tick(0.4);
      }
      return false;
    }
    this.a = a;
    this.vine = near.vine;
    this.free = knot.free(near.vine);
    this.x0 = t.x;
    this.y0 = t.y;
    this.tick = 0;
    near.vine.flash = 0;
    c.puzzle?.touched();
    c.audio.stretch(0);
    this.drag(c, t, 0);
    return false;
  }

  drag(c: Care, t: Touch, dt: number): boolean {
    const { vine, a } = this;
    if (!vine || !a) return false;
    const knot = a.knot!, dx = t.x - this.x0, dy = t.y - this.y0, dist = Math.hypot(dx, dy), need = this.room(c, dx / (dist || 1), dy / (dist || 1)), p = clamp(dist / need);
    c.box.grip = 1;
    c.pet.hold = 'pull';
    c.pet.pullX = (-dx / need) * (this.free ? 0.6 : 0.9);
    c.pet.pullY = (dy / need) * 0.4;
    // The end goes with the finger; across the pet it has to come out over it.
    vine.hang(TO);
    knot.toWorld(TO);
    const unit = c.stage.pxPerUnit(TO), out = dist / unit;
    TO.x += dx / unit;
    TO.y -= dy / unit;
    TO.z += Math.min(out, 0.3) * (Math.sign(dx) === Math.sign(TO.x - c.pet.group.position.x) ? 0.25 : 0.9);
    vine.pull(knot.toRest(TO), this.free ? Infinity : B.VINE_GIVE);
    this.tick -= dt;
    if (this.tick <= 0 && t.speed > 10) {
      this.tick = 0.09;
      if (this.free) c.audio.stretch(p);
      else c.audio.creak(p * 0.5);
    }
    if (!this.free) {
      if (dist < Math.min(B.VINE_TIGHT_PX * c.k, need)) return false;
      this.tight(c, a, vine);
      return true;
    }
    if (p < 1) return false;
    this.slip(c, a, vine);
    return true;
  }

  /** How far to pull this way, px: less where the edge of the screen is near. */
  private room(c: Care, x: number, y: number): number {
    const { width, height } = c.stage, edge = 10 * c.k, far = 1e6;
    const across = x > 0 ? (width - edge - this.x0) / x : x < 0 ? (edge - this.x0) / x : far;
    const down = y > 0 ? (height - edge - this.y0) / y : y < 0 ? (edge - this.y0) / y : far;
    return clamp(Math.min(across, down), B.VINE_LEAST_PX * c.k, B.VINE_PULL_PX * c.k);
  }

  /** What lies over it is seen at once: that is the answer. */
  private tight(c: Care, a: Ailment, vine: Vine): void {
    const knot = a.knot!, choice = knot.choices().find((x) => x.id === `${vine.index}`);
    vine.shiver = 0.5;
    knot.pressed(vine, (over, at) => {
      over.flash = 0.97;
      at.z += 0.06;
      c.sprites.emit('ring', at, { size: 0.09, grow: 2.4, life: 0.5, color: [1, 0.95, 0.6] });
      c.sprites.emit('ring', at, { size: 0.05, grow: 2.4, life: 0.7, color: [1, 1, 0.9] });
      c.sprites.sparkle(at, 5, 0.04);
      c.pet.glance(at, 0.9);
    });
    c.pet.do('wriggle');
    c.audio.wrong(true);
    c.box.recoil();
    if (choice) c.puzzle?.wrong(choice);
    this.drop(c);
  }

  private slip(c: Care, a: Ailment, vine: Vine): void {
    const knot = a.knot!, at = knot.grip(vine, new Vector3()), all = knot.vines.length;
    vine.slip();
    knot.gone();
    this.drop(c);
    c.audio.slip(all - knot.left);
    c.sprites.puff(at, 5, screenColor(vine.def.color, 0.45), 0.4);
    c.sprites.emit('ring', at, { size: 0.12, grow: 2.6, life: 0.28 });
    for (let i = 0; i < 6; i++) c.sprites.sparkle(knot.toWorld(vine.along01(rand(0.2, 1), V)), 1, 0.03);
    a.progress = 1 - knot.left / all;
    if (knot.left) {
      c.pet.do(knot.left % 2 ? 'giggle' : 'wriggle');
      c.puzzle?.right();
      return;
    }
    c.puzzle?.solve();
    c.sprites.hearts(a.world(c.pet, new Vector3()), 5);
    c.pet.do('relief', at);
    c.finish(a);
  }

  private drop(c: Care): void {
    this.vine?.back();
    this.vine = null;
    this.a = null;
    this.spent = true;
    c.box.grip = 0;
  }

  /** The finger is up. */
  release(c: Care): void {
    if (this.vine) this.drop(c);
    this.spent = false;
  }
}
