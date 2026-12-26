// A bucket stuck on the head: wiggle it from side to side until it gives, then lift it off (M10_DESIGN, `stuck`).
import { type Mesh, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { ACTS, PULLS, type Act } from '../../data/gestures';
import { makeProp } from '../../core/props';
import { clamp, ease, lerp, rand, Spring } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import type { Pet } from '../../pet/pet';
import { pxTo } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import { Glow } from './glow';
import type { Job } from './job';

/** The bucket as it is modelled: what it rocks around and the star on its front, below the crown of the head it was made for,
 * and the half width, the snout and the height of that head. */
const PIVOT = -0.5, STAR = { y: -0.285, z: 0.5 };
const MADE_FOR = { half: 0.37, front: 0.42, tall: 0.57 };
/** How far it has come up when it is loose. */
const LOOSE = 0.075;
/** Its rim is this far below the crown. */
const RIM = 0.606;

const V = new Vector3();

export class Bucket implements Job {
  holding = false;
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly mesh: Mesh;
  private readonly glow = new Glow();
  private readonly size: number;
  private readonly press: (amount: number) => void;
  private flat = 1;
  private readonly tilt = new Spring(0, 170, 11);
  private readonly rise = new Spring(0, 210, 15);
  private readonly slide = new Spring(0, 210, 17);
  /** Where the finger took hold, how far to each side it has been since the last swing that counted, and which way that went. */
  private x0 = 0;
  private y0 = 0;
  private lo = 0;
  private hi = 0;
  private way = 0;
  private want = { tilt: 0, rise: 0, slide: 0 };
  private asked = 0;
  private bonk = 1.6;
  private t = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.mesh = makeProp('bucket');
    this.mesh.material = this.glow.material;
    a.prop = this.mesh;
    const head = pet.bounds('head'), top = pet.toRest('head', pet.skel.hat.getWorldPosition(V), new Vector3());
    this.size = Math.max((head.max.x - head.min.x) / 2 / MADE_FOR.half, (head.max.z - top.z) / MADE_FOR.front, (top.y - head.min.y) / MADE_FOR.tall) * 0.99;
    pet.skel.hat.add(this.mesh);
    pet.solids.push(this.mesh);
    pet.blind = true;
    this.press = pet.nap.pressAt('head', (p) => ((top.y - p.y) / this.size < RIM + 0.03 ? 1 : 0));
    this.press(1);
    this.lay();
  }

  private get loose(): boolean {
    return this.a.stage === 'wobbly';
  }

  /** Off for good: the face is back, the hair stands up again. */
  redraw(): void {
    if (!this.a.done || !this.pet.blind) return;
    this.pet.blind = false;
    this.pet.solids.splice(this.pet.solids.indexOf(this.mesh), 1);
  }

  at(out: Vector3): Vector3 {
    return this.a.done ? this.pet.skel.hat.getWorldPosition(out) : this.mesh.localToWorld(out.set(0, STAR.y, STAR.z));
  }

  reach(c: Care, t: Touch): number | null {
    const px = pxTo(c, t, this.at(V));
    return px < 0.5 * this.size * c.stage.pxPerUnit(V) + 14 * c.k ? px : null;
  }

  work(c: Care, t: Touch): boolean {
    if (!this.holding) {
      this.holding = true;
      this.x0 = this.lo = this.hi = t.x;
      this.y0 = t.y;
      this.way = 0;
      this.a.nudge(0.5);
      c.audio.bucket(0);
    }
    const { a, want } = this, { k } = c, dx = t.x - this.x0, up = (this.y0 - t.y) / k;
    c.pet.hold = 'pull';
    c.pet.pullX = clamp(-dx / (70 * k), -1, 1);
    c.pet.pullY = 0;
    want.tilt = clamp(dx / (75 * k), -1, 1) * lerp(0.1, 0.3, this.loose ? 1 : a.progress);
    if (this.loose) return this.lift(c, t, dx, up);

    want.slide = clamp(dx / (75 * k), -1, 1) * 0.03;
    want.rise = a.progress * LOOSE + clamp(up / B.BUCKET_SLIP_PX, -0.3, 1) * 0.05;
    if (up > B.BUCKET_SLIP_PX) {
      // Too early: it slips out of the glove and sits as deep as before.
      this.drop(c);
      this.y0 = t.y;
      c.pet.do('flinch', this.at(V));
      return true;
    }
    // One swing counts as soon as it is long enough; the next one has to go the other way.
    const step = B.WIGGLE_PX * k;
    this.lo = Math.min(this.lo, t.x);
    this.hi = Math.max(this.hi, t.x);
    const side = this.way < 1 && t.x - this.lo >= step ? 1 : this.way > -1 && this.hi - t.x >= step ? -1 : 0;
    if (side) {
      this.way = side;
      this.lo = this.hi = t.x;
      this.swing(c, t, side);
    }
    return true;
  }

  private swing(c: Care, t: Touch, side: number): void {
    const { a } = this;
    a.count++;
    a.progress = Math.min(1, a.count / B.WIGGLE_COUNT);
    c.audio.bucket(a.count);
    c.box.press();
    this.tilt.v += side * 1.6;
    // Dust falls out from under the rim on the side that lifts.
    for (let i = 0; i < 5; i++) {
      this.mesh.localToWorld(V.set(-side * rand(0.1, 0.5), -RIM, rand(0.2, 0.45)));
      c.sprites.emit('puff', V, { size: rand(0.05, 0.1), grow: 1.8, vel: [-side * rand(0.05, 0.3), rand(-0.1, 0.1), 0.15], gravity: 0.5, life: rand(0.4, 0.7), color: [0.96, 0.86, 0.66], alpha: 0.8 });
    }
    if (a.count < B.WIGGLE_COUNT) return;
    c.audio.cork();
    a.nudge();
    this.rise.v += 1.2;
    this.y0 = t.y;
    this.x0 = t.x;
    c.finish(a);
  }

  /** Loose: it comes along with the hand. */
  private lift(c: Care, t: Touch, dx: number, up: number): boolean {
    const { a, want } = this, unit = c.stage.pxPerUnit(this.at(V)) / c.k;
    a.progress = clamp(up / B.BUCKET_LIFT_PX);
    want.rise = LOOSE + Math.max(-0.05, up / unit);
    want.slide = clamp(dx / c.k / unit, -0.2, 0.2);
    if (up > 6 && t.speed > 10) c.audio.stretch(a.progress);
    if (a.progress >= 1) this.off(c, dx);
    return true;
  }

  private off(c: Care, dx: number): void {
    const { mesh, a } = this;
    this.holding = false;
    c.audio.cork();
    c.audio.caught();
    c.stage.scene.attach(mesh);
    a.prop = null;
    // Up and away over one shoulder; the face must not be hidden for long.
    const from = mesh.position.clone(), s0 = mesh.scale.x, side = dx < -8 * c.k ? -1 : 1;
    c.tweens.add({
      dur: 0.85, ease: ease.linear,
      update: (k) => {
        mesh.position.set(from.x + side * (k * 1.5 + k * k * 0.4), from.y + Math.sin(k * 2.1) * 0.62 - k * k * 0.5, from.z + k * 0.25);
        mesh.rotation.z = -side * k * 5.5;
        mesh.scale.setScalar(s0 * (1 - 0.6 * ease.in(k)));
      },
      done: () => mesh.removeFromParent(),
    });
    c.pet.skel.hat.getWorldPosition(V);
    c.sprites.puff(V, 6, [1, 0.95, 0.88], 0.4);
    c.sprites.emit('ring', V, { size: 0.3, grow: 2.6, life: 0.35 });
    c.finish(a);
    // Light! It blinks, shakes its hair out and beams.
    c.pet.do('shake');
    c.tweens.after(0.75, () => {
      c.audio.voice(c.pet.id, 'happy');
      c.pet.do('relief', c.pet.skel.hat.getWorldPosition(new Vector3()));
      c.sprites.hearts(c.pet.skel.hat.getWorldPosition(new Vector3()), 4, 0.2);
    });
  }

  private drop(c: Care): void {
    this.want.rise = this.loose ? LOOSE : this.a.progress * LOOSE;
    this.want.slide = 0;
    this.rise.v -= 1.4;
    c.audio.bucket(-1);
    c.pet.land();
  }

  release(c: Care): void {
    if (!this.holding) return;
    this.holding = false;
    this.want.tilt = 0;
    if (this.loose && this.a.progress > 0.05) this.drop(c);
    else this.want.rise = this.loose ? LOOSE : this.a.progress * LOOSE;
    if (this.loose) this.a.progress = 0;
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    const idle = (part: string): boolean => !c.all.some((o) => o.open && o.def.part === part);
    c.pet.feels.left = idle('arm_L');
    c.pet.feels.right = idle('arm_R');
    this.asked = this.a.open && inHand ? (this.holding ? 0.35 : 1) : 0;
    if (!this.a.open || this.holding) return;
    // It walks into things in there: a hollow knock every few seconds.
    if ((this.bonk -= dt) > 0) return;
    this.bonk = rand(2.6, 4.2);
    this.tilt.v += rand(0.7, 1.1) * (Math.random() < 0.5 ? -1 : 1);
    c.audio.bucket(-2);
  }

  update(dt: number): void {
    const { a, want } = this;
    this.t += dt;
    if (a.done) {
      if (this.flat > 0) this.press((this.flat = Math.max(0, this.flat - dt / 0.4)));
      return;
    }
    this.glow.update(dt, Math.max(this.asked, a.flash > 0 ? 1 : 0));
    // Loose and let go it rocks by itself: it only waits to be picked up.
    const idle = this.loose && !this.holding ? Math.sin(this.t * 6) * 0.05 : 0;
    this.tilt.to(want.tilt + idle, dt);
    this.rise.to(want.rise + (this.loose && !this.holding ? Math.abs(Math.sin(this.t * 6)) * 0.02 : 0), dt);
    this.slide.to(want.slide, dt);
    this.lay();
  }

  /** It rocks on the neck, not around the crown. */
  private lay(): void {
    const { mesh, size, a } = this, turn = -this.tilt.x, s = size * (1 + Math.sin(a.bump * Math.PI * 3) * a.bump * 0.03), h = PIVOT * s;
    mesh.rotation.z = turn;
    mesh.position.set(this.slide.x + Math.sin(turn) * h, Math.max(-0.02, this.rise.x) + h - Math.cos(turn) * h, 0);
    mesh.scale.setScalar(s);
  }

  show(c: Care, path: number[]): Act {
    const p = c.px(this.at(V)), { k } = c;
    const side = ACTS.wiggle.px * k;
    if (this.loose) path.push(p.x, p.y, p.x, p.y - PULLS.lift * k);
    else path.push(p.x - side, p.y, p.x + side, p.y);
    return this.loose ? ACTS.tug : ACTS.wiggle;
  }

  missing(): string[] {
    return this.a.done ? [] : this.loose ? ['lift'] : [...Array.from({ length: B.WIGGLE_COUNT - this.a.count }, () => 'wiggle'), 'lift'];
  }

  dispose(): void {
    this.glow.dispose();
  }
}
