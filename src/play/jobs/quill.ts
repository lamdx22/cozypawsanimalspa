// An apple, a leaf or a slip of paper on a hedgehog's spine: it only comes off along the spine it sits on (M10_DESIGN, `quill`).
import { type Mesh, Quaternion, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { ACTS, type Act } from '../../data/gestures';
import { makeProp } from '../../core/props';
import { clamp, damp, ease, lerp } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import type { Pet } from '../../pet/pet';
import { Beat, pxTo } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import { Glow } from './glow';
import type { Job } from './job';

/** How far up the spine it sits, as a share of the spine, and how far it moves up before it comes off. */
const SEAT = 0.4, SLIDE = 0.1;
/** Half its height above the seat: where the tweezers take it. */
const MIDDLE = 0.06;
/** A spine that points this much at the player has no direction on the screen: any way is right. */
const BLUNT = 0.3;

const V = new Vector3();
const W = new Vector3();
const Q = new Quaternion();

export class Quill implements Job {
  holding = false;
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly mesh: Mesh;
  private readonly kind: 'apple' | 'leaf' | 'paper';
  private readonly glow = new Glow();
  /** Where it sits and which way the spine points, in the rest pose. */
  private readonly seat = new Vector3();
  private readonly dir = new Vector3();
  private readonly dots = new Beat();
  private readonly cry = new Beat();
  private x0 = 0;
  private y0 = 0;
  private asked = 0;
  private up = 0;
  /** -1..1 how far it is bent over by a pull from the side. */
  private bend = 0;
  private wrong = 0;
  /** Pulls from the side so far; one after another counts again when it lasts. */
  private missed = 0;
  private was = false;
  private t = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.kind = a.def.look ?? 'leaf';
    const spine = pet.spine(a.bone, V.copy(a.point).addScaledVector(a.normal, 0.08));
    this.dir.copy(spine ? W.copy(spine.tip).sub(spine.root).normalize() : a.normal);
    this.seat.copy(spine ? W.copy(spine.root).lerp(spine.tip, SEAT) : a.point);
    this.mesh = makeProp(`quill_${this.kind}`);
    this.mesh.material = this.glow.material;
    a.prop = this.mesh;
    pet.attach(a.bone, this.mesh, this.seat, this.dir, a.spin * 0.25);
  }

  redraw(): void {}

  at(out: Vector3): Vector3 {
    return this.pet.toWorld(this.a.bone, V.copy(this.seat).addScaledVector(this.dir, MIDDLE), out);
  }

  /** The way off on the screen, y up, as long as a step of one unit looks: below BLUNT it points at the player. */
  private way(c: Care, out: Vector3): Vector3 {
    const unit = 0.2 * c.stage.pxPerUnit(this.at(out)), at = c.px(out), x = at.x, y = at.y;
    const to = c.px(this.pet.toWorld(this.a.bone, V.copy(this.seat).addScaledVector(this.dir, MIDDLE + 0.2), out));
    return out.set(to.x - x, y - to.y, 0).divideScalar(unit);
  }

  /** How far it has to be pulled from a place on the screen: less where the edge is near, so that the hand can show more. `way` has the
   * length of one. */
  private need(c: Care, x: number, wayX: number): number {
    const { k } = c, room = (wayX > 0 ? c.stage.width - x : x) - 9 * k;
    return clamp(room / Math.max(0.01, Math.abs(wayX)) / B.HAND_MORE, 22 * k, B.QUILL_PX * k);
  }

  reach(c: Care, t: Touch): number | null {
    const px = pxTo(c, t, this.at(W));
    return px < B.PICK_PX * c.k ? px : null;
  }

  work(c: Care, t: Touch, dt: number): boolean {
    const { a, pet } = this, { k } = c;
    if (!this.holding) {
      this.holding = true;
      this.x0 = t.x;
      this.y0 = t.y;
      a.nudge();
      c.audio.stretch(0);
    }
    const way = this.way(c, W), long = way.length(), dx = t.x - this.x0, dy = this.y0 - t.y, dist = Math.hypot(dx, dy);
    const free = long < BLUNT, along = free ? dist : (dx * way.x + dy * way.y) / long, across = free ? 0 : (dx * way.y - dy * way.x) / long;
    const off = dist > 10 * k && !free && Math.atan2(Math.abs(across), along) > (B.QUILL_OFF_DEG * Math.PI) / 180;
    c.box.grip = 1;
    pet.hold = 'pull';
    pet.pullX = clamp(-dx / (90 * k), -0.7, 0.7);
    pet.pullY = clamp(-dy / (90 * k), -0.5, 0.5);
    this.bend += ((off && !this.shows ? clamp(across / (50 * k), -1, 1) : 0) - this.bend) * damp(16, dt);
    if (off && !this.was) this.missed++;
    this.was = off;
    if (off) {
      // From the side it only catches: the spines stand up, and nothing comes off.
      a.progress = Math.max(0, a.progress - dt * 4);
      this.wrong = 0.35;
      if (this.cry.tick(dt, 0.7)) {
        c.audio.bristle();
        pet.do('wriggle');
        if (dist > B.QUILL_PX * k) this.missed++;
      }
      return false;
    }
    const was = a.progress;
    a.progress = clamp(along / this.need(c, this.x0, free ? 0 : way.x / long));
    if (a.progress > was + 0.04) c.audio.stretch(a.progress);
    if (a.progress < 1) return dist > 6 * k;
    this.off(c);
    return true;
  }

  /** Twice from the side: from now on it strains along its spine by itself, and the lights hurry. Nobody has to guess a third time. */
  private get shows(): boolean {
    return this.missed >= B.QUILL_SHOW_AFTER;
  }

  private off(c: Care): void {
    const { a, mesh, pet, kind } = this, way = this.pet.normalToWorld(a.bone, this.dir, new Vector3());
    this.holding = false;
    c.box.grip = 0;
    c.audio.pop('leaf');
    c.stage.scene.attach(mesh);
    a.prop = null;
    const at = mesh.position.clone(), side = Math.abs(way.x) > 0.15 ? Math.sign(way.x) : Math.random() < 0.5 ? -1 : 1, s0 = mesh.scale.x, r0 = mesh.rotation.z;
    if (kind === 'apple') {
      // Drops, bounces once on the table and rolls away.
      const up = 0.32, fall = 0.62, floor = 0.03;
      let bounced = false;
      c.tweens.add({
        dur: 1.5, ease: ease.linear,
        update: (k) => {
          const x = at.x + side * (0.1 + k * 0.5) * Math.min(1, k * 3);
          let y = lerp(at.y + up * 4 * k * (1 - k * 1.1), floor, ease.in(Math.min(1, k / fall)));
          if (k > fall) {
            y = floor + 0.12 * Math.max(0, Math.sin(((k - fall) / 0.22) * Math.PI)) * (k < fall + 0.22 ? 1 : 0);
            if (!bounced) {
              bounced = true;
              c.audio.thud();
            }
          }
          mesh.position.set(x, y, at.z + k * 0.35);
          mesh.rotation.z = r0 - side * k * 9;
          mesh.scale.setScalar(s0 * (1 - ease.in(clamp((k - 0.8) / 0.2))));
        },
        done: () => mesh.removeFromParent(),
      });
    } else {
      // Sails down to the side, turning over.
      c.tweens.add({
        dur: 1.7, ease: ease.linear,
        update: (k) => {
          mesh.position.set(at.x + side * k * 0.55 + Math.sin(k * 11) * 0.09, at.y + Math.sin(Math.min(1, k * 3) * Math.PI * 0.5) * 0.16 - k * k * 0.95, at.z + 0.1 + k * 0.3);
          mesh.rotation.set(Math.sin(k * 11) * 0.7, k * 3 * side, r0 + Math.cos(k * 11) * 0.8);
          mesh.scale.setScalar(s0 * (1 - ease.in(clamp((k - 0.75) / 0.25))));
        },
        done: () => mesh.removeFromParent(),
      });
      if (kind === 'paper') c.audio.paper();
    }
    this.at(V);
    c.sprites.puff(V, 4, [1, 0.95, 0.88], 0.4);
    c.sprites.emit('ring', V, { size: 0.12, grow: 2.6, life: 0.28 });
    c.sprites.hearts(V, 2);
    pet.do('giggle');
    c.finish(a);
    if (c.all.some((o) => o.type === 'quill' && o.open)) return;
    // The last one: it shakes its spines out, row by row.
    c.tweens.after(0.45, () => {
      pet.do('shake');
      c.audio.bristle();
      c.audio.voice(pet.id, 'happy');
      c.tweens.add({ dur: 0.8, ease: ease.linear, update: (k) => { pet.bristle = Math.max(pet.bristle, Math.sin(k * Math.PI) * 0.8); } });
    });
  }

  release(c: Care): void {
    if (!this.holding) return;
    this.holding = this.was = false;
    c.box.grip = 0;
    c.audio.wrong(true);
    this.a.nudge();
    this.a.progress = 0;
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    const { a } = this;
    this.asked = a.open && inHand ? 1 : 0;
    if (!a.open) return;
    if (this.wrong > 0) {
      this.wrong -= dt;
      this.pet.bristle = 1;
    }
    // Little lights run off along the spine: that way.
    if (!inHand || !this.dots.tick(dt, this.holding || this.shows ? 0.12 : 0.42)) return;
    const long = this.way(c, W).length();
    if (long < BLUNT) return;
    this.pet.normalToWorld(a.bone, this.dir, W);
    this.pet.toWorld(a.bone, V.copy(this.seat).addScaledVector(this.dir, MIDDLE * 2.4), V);
    V.z += 0.1;
    const fast = this.shows ? 2 : 1;
    c.sprites.emit('dot', V, { size: 0.036, grow: 0.5, vel: [W.x * 0.42 * fast, W.y * 0.42 * fast, W.z * 0.2], life: 0.62 / Math.sqrt(fast), color: [1, 0.78, 0.28], alpha: 0.95 });
  }

  update(dt: number): void {
    const { a, mesh } = this;
    if (a.done) return;
    this.glow.update(dt, Math.max(this.asked * (this.holding ? 0.5 : 1), a.flash > 0 ? 1 : 0));
    this.t += dt;
    // One tug, a rest, one tug.
    const tug = this.shows && this.asked ? Math.max(0, Math.sin(this.t * 7)) * (this.t % 1.8 < 0.9 ? 1.5 : 0.25) : 0;
    this.up += (Math.max(this.holding ? ease.out(a.progress) : 0, tug) - this.up) * damp(22, dt);
    if (!this.holding) this.bend *= 1 - damp(12, dt);
    this.pet.attach(a.bone, mesh, V.copy(this.seat).addScaledVector(this.dir, this.up * SLIDE), this.dir, a.spin * 0.25);
    mesh.quaternion.premultiply(Q.setFromAxisAngle(Z, -this.bend * 0.55));
    mesh.scale.setScalar(1 + Math.sin(a.bump * Math.PI * 3) * a.bump * 0.18 + (a.flash > 0 ? Math.sin(a.flash * 12) * 0.12 : 0));
  }

  show(c: Care, path: number[]): Act {
    const p = c.px(this.at(W)), x = p.x, y = p.y, way = this.way(c, W), long = way.length();
    path.push(x, y);
    if (long < BLUNT) way.set(0, 1, 0);
    else way.divideScalar(long);
    const far = this.need(c, x, way.x) * B.HAND_MORE;
    path.push(x + way.x * far, y - way.y * far);
    return ACTS.tug;
  }

  missing(): string[] {
    return this.a.done ? [] : [this.kind];
  }

  dispose(): void {
    this.glow.dispose();
  }
}

const Z = new Vector3(0, 0, 1);
