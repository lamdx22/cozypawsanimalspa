// Tweezers: grab the nearest thing, pull it away until it gives. Candy draws out in strings, fleas are caught on touch.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { PopId } from '../core/audio';
import { clamp, ease, rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { Knot } from '../pet/vines';
import { screenColor } from '../pet/dye';
import type { Job } from '../play/jobs/job';
import { knotOf } from '../play/reach';
import type { Care, ToolAction, Touch } from './types';
import { Untie } from './untie';

const V = new Vector3();
const W = new Vector3();

/** What the tweezers hold: a sting gives up its stinger, everything else goes whole. */
export const grabbed = (a: Ailment): PopId => (a.type === 'sting' ? 'stinger' : (a.type as PopId));

export class Tweezers implements ToolAction {
  private held: Ailment | null = null;
  /** Something with a way of its own to come off, see play/jobs. */
  private job: Job | null = null;
  private x0 = 0;
  private y0 = 0;
  private tick = 0;
  private readonly untie = new Untie();
  /** This touch has shown that the vines come first. */
  private told = false;
  /** This touch began on something that has to wait for the vines: it takes none of them. Null until it has begun. */
  private aside: boolean | null = null;

  get holding(): boolean {
    return this.held !== null || this.untie.holding || this.job?.holding === true;
  }

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    if (!this.held) {
      // `reach` is sorted: fleas first, then nearest.
      const a = reach[0];
      if (a.type === 'flea') {
        this.catchFlea(c, a);
        return true;
      }
      if (a.job) {
        this.job = a.job;
        return a.job.work(c, t, dt);
      }
      if (a.knot) {
        if (!this.passes(c, t, a.knot)) return this.untie.work(c, t, a);
        this.idle(c, t);
        return false;
      }
      this.held = a;
      this.x0 = t.x;
      this.y0 = t.y;
      this.tick = 0;
      a.nudge();
      c.audio.stretch(0);
    }
    this.drag(c, t, dt);
    return false; // holding is not success yet: the pull is
  }

  /** While something is held every other rule waits. */
  drag(c: Care, t: Touch, dt: number): boolean {
    if (this.job?.holding) return this.job.work(c, t, dt);
    if (this.untie.holding) return this.untie.drag(c, t, dt);
    const a = this.held;
    if (!a) return false;
    const need = B.PULL_PX[grabbed(a)] * c.k;
    const dx = t.x - this.x0, dy = t.y - this.y0, dist = Math.hypot(dx, dy), p = clamp(dist / need);
    a.pull = ease.out(p);
    a.pullDir.set(dx / (dist || 1), -dy / (dist || 1), 0.55).normalize();
    c.box.grip = 1;
    c.pet.hold = 'pull';
    c.pet.pullX = (-dx / need) * 0.9;
    c.pet.pullY = (dy / need) * 0.6;
    this.tick -= dt;
    if (this.tick <= 0 && t.speed > 10) {
      this.tick = 0.09;
      if (a.type === 'goo') c.audio.creak(p);
      else c.audio.stretch(p);
    }
    if (a.type === 'goo') this.draw(c, a, dx, dy, p);
    if (p < 1) return false;
    this.pop(c, a);
    return true;
  }

  /** Candy sticks: the lump follows the finger, strings stay behind on the coat and the hair is dragged along. */
  private draw(c: Care, a: Ailment, dx: number, dy: number, p: number): void {
    const root = a.world(c.pet, V), unit = c.stage.pxPerUnit(root);
    a.tug.set(root.x + dx / unit, root.y - dy / unit, root.z + 0.1 + p * 0.1);
    c.strands.stretch(root, a.tug, p, a.color);
    c.pet.blow(W.copy(a.tug).sub(root).normalize(), p * 0.8, root, 0.14);
  }

  private pop(c: Care, a: Ailment): void {
    this.held = null;
    c.box.grip = 0;
    c.audio.pop(grabbed(a));
    c.strands.release();
    const at = a.world(c.pet, new Vector3());
    const m = a.prop!;
    m.getWorldPosition(V);
    c.stage.scene.attach(m);
    a.prop = null;
    a.pull = 0;
    // It flies off in an arc and shrinks away.
    const from = V.clone(), s0 = m.scale.x, side = a.pullDir.x >= 0 ? 1 : -1, up = 0.35 + Math.max(0, a.pullDir.y) * 0.3;
    const spin = rand(5, 9) * side;
    c.tweens.add({
      dur: 0.75, ease: ease.linear,
      update: (k) => {
        m.position.set(from.x + side * k * 0.75 + a.pullDir.x * k * 0.2, from.y + Math.sin(k * 2.4) * up - k * k * 0.35, from.z + k * 0.45);
        m.rotation.z -= spin * 0.03;
        m.rotation.x += 0.12;
        m.scale.setScalar(s0 * (1 - ease.in(k)));
      },
      done: () => m.removeFromParent(),
    });
    c.sprites.puff(at, 5, a.type === 'leaf' || a.type === 'goo' ? screenColor(a.color, 0.45) : [1, 0.95, 0.9], 0.5);
    c.sprites.emit('ring', at, { size: 0.12, grow: 2.6, life: 0.28 });
    c.sprites.hearts(at, 3);
    c.pet.do('relief', at);
    c.finish(a);
  }

  private catchFlea(c: Care, a: Ailment): void {
    const m = a.prop!;
    a.world(c.pet, V);
    c.stage.scene.attach(m);
    a.prop = null;
    c.audio.caught();
    // Tucked into a bubble, it waves and floats away.
    const from = V.clone();
    from.z += 0.12;
    const s0 = m.scale.x;
    const bubble = c.sprites.emit('bubble', from, { size: 0.27, life: 3 });
    c.tweens.add({
      dur: 3, ease: ease.linear,
      update: (k) => {
        const s = Math.sin(k * 9) * 0.09;
        m.position.set(from.x + s * k * 2, from.y + k * k * 1.3 + k * 0.5, from.z + k * 0.2);
        m.rotation.set(0.5, Math.sin(k * 26) * 0.4, Math.sin(k * 34) * 0.35);
        m.scale.setScalar(s0 * 0.9);
        bubble.pos.copy(m.position).add(UP);
      },
      done: () => m.removeFromParent(),
    });
    c.sprites.sparkle(from, 6);
    c.pet.do('relief', from);
    c.finish(a);
  }

  /** Is the finger meant for a burr and not for the vine beside it? Where it came down says so: the nearer one. A slow phone sees it only when it is already far from there. */
  private passes(c: Care, t: Touch, knot: Knot): boolean {
    if (this.aside !== null) return this.aside;
    const { x0, y0 } = t, end = knot.endAt(x0, y0, B.VINE_END_PX * c.k, c.px)?.d ?? (knot.bodyAt(x0, y0, B.VINE_BODY_PX * c.k, c.px) ? B.VINE_BODY_PX * c.k : Infinity);
    return (this.aside = this.waits(c, x0, y0) < Math.min(end, B.PICK_PX * c.k));
  }

  /** Pixels to the nearest thing the tweezers would take if there were no vines. */
  private waits(c: Care, x: number, y: number): number {
    let least = Infinity;
    for (const a of c.all) {
      if (!a.open || a.knot || a.verdict('tweezers') !== 'V') continue;
      const p = c.px(a.world(c.pet, V));
      least = Math.min(least, Math.hypot(p.x - x, p.y - y));
    }
    return least;
  }

  /** Nothing to take here. If there would be without the vines, they tighten: first these. */
  idle(c: Care, t: Touch): void {
    const knot = knotOf(c);
    if (!knot) return;
    this.passes(c, t, knot);
    if (this.told || this.waits(c, t.x, t.y) >= B.PICK_PX * c.k) return;
    this.told = true;
    knot.tighten();
    c.audio.creak(0.4);
    c.pet.do('wriggle');
  }

  release(c: Care): void {
    this.job?.release?.(c);
    this.job = null;
    this.untie.release(c);
    this.told = false;
    this.aside = null;
    if (this.held) {
      this.held.pull = 0;
      this.held.nudge();
      this.held = null;
      c.strands.hide();
      c.audio.wrong(true);
    }
    c.box.grip = 0;
  }
}

const UP = new Vector3(0, 0.05, 0.03);
