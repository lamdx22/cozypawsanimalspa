// Sand in an ear: take the heavy ear, tip it over and hold it there while the sand runs out like an hourglass (M10_DESIGN, `sand_ear`).
// An ear that stands is tipped to the side, one that hangs is lifted up: both turn away from the head by the same angle.
import { type Mesh, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { clamp, damp, ease, lerp, rand, Spring } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import type { Limb, Pet } from '../../pet/pet';
import type { Care, Touch } from '../../tools/types';
import type { HandKind } from '../../ui/hand';
import { Glow } from './glow';
import { makeHeap } from './heap';
import type { Job } from './job';

const DEG = Math.PI / 180;
const SAND = '#f0c988', SHADE = '#cf9c58';
const GRAINS: [number, number, number][] = [[0.96, 0.79, 0.5], [0.88, 0.67, 0.38], [1, 0.88, 0.64]];
/** Where the hand takes the ear, as a share of its length, and how far over the teaching hand brings it. */
const GRIP = 0.62, SHOWN = 82;
/** How far a full ear hangs over by itself. */
const HEAVY = { up: 26 * DEG, down: -4 * DEG };

const V = new Vector3();
const W = new Vector3();

export class SandEar implements Job {
  holding = false;
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly bone: 'ear_L' | 'ear_R';
  private readonly ear: Limb;
  private readonly up: boolean;
  /** Which way round the z axis is away from the head. */
  private readonly out: number;
  private readonly turn: Spring;
  private want: number;
  private readonly glow = new Glow('sand');
  private readonly fill: Mesh;
  private readonly pile: Mesh;
  private readonly rest = new Vector3();
  private readonly face = new Vector3();
  private asked = 0;
  private leak = 0;
  private flow = 0;
  private swept = 0;
  private free = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.bone = a.def.part === 'ear_R' ? 'ear_R' : 'ear_L';
    this.ear = pet.limb(this.bone);
    this.up = this.ear.axis.y > 0;
    this.out = (this.bone === 'ear_L' ? 1 : -1) * (this.up ? -1 : 1);
    this.turn = new Spring(this.want = this.heavy, 130, 13);
    this.fill = makeHeap(SAND, SHADE, this.glow.material);
    this.pile = makeHeap(SAND, SHADE, this.glow.material);
    this.pile.visible = false;
    pet.group.add(this.pile);
    // In the cup of an ear that stands; peeping out under the edge of one that hangs.
    this.rest.copy(this.up ? a.point : this.along(0.97, V).setZ(V.z + 0.02));
    this.face.copy(this.up ? a.normal : V.copy(this.ear.axis).setZ(this.ear.axis.z + 0.3).normalize());
    pet.attach(this.bone, this.fill, this.rest, this.face);
    this.redraw();
  }

  private get heavy(): number {
    return (this.up ? HEAVY.up : HEAVY.down) * (1 - this.a.progress * 0.8);
  }

  /** A place in the ear, `k` of the way from the head to the tip, in the rest pose. */
  private along(k: number, out: Vector3): Vector3 {
    return out.copy(this.ear.from).addScaledVector(this.ear.axis, this.ear.length * k);
  }

  redraw(): void {
    const { a, ear, up } = this, left = a.done ? 0 : 1 - a.progress, size = ear.length;
    this.fill.visible = left > 0.02;
    // It slides towards the tip as it gets less.
    const wide = size * (up ? 0.13 : 0.2), k = 0.45 + 0.55 * left;
    this.fill.scale.set(wide * k, size * (up ? 0.13 : 0.17) * k, (up ? size * 0.26 : wide) * k);
  }

  at(out: Vector3): Vector3 {
    return this.pet.toWorld(this.bone, this.along(GRIP, V), out);
  }

  reach(c: Care, t: Touch): number | null {
    const p = c.px(this.pet.toWorld(this.bone, this.along(0.25, V), V)), ax = p.x, ay = p.y;
    const q = c.px(this.pet.toWorld(this.bone, this.along(1, V), V)), dx = q.x - ax, dy = q.y - ay;
    const k = clamp(((t.x - ax) * dx + (t.y - ay) * dy) / Math.max(1, dx * dx + dy * dy)), px = Math.hypot(ax + dx * k - t.x, ay + dy * k - t.y);
    return px < 0.09 * c.stage.pxPerUnit(V) + 18 * c.k ? px : null;
  }

  work(c: Care, t: Touch): boolean {
    if (!this.holding) {
      this.holding = true;
      this.a.nudge(0.5);
      c.audio.grains(3);
    }
    // The ear points at the finger. Both are looked at from the head, which leans along.
    const root = c.px(this.pet.toWorld('head', this.ear.from, W)), unit = c.stage.pxPerUnit(W);
    this.pet.toRest('head', W.set(W.x + (t.x - root.x) / unit, W.y - (t.y - root.y) / unit, W.z), V).sub(this.ear.from);
    const { axis } = this.ear, away = Math.atan2(V.y, V.x) - Math.atan2(axis.y, axis.x), full = Math.PI * 2;
    this.want = clamp((away - Math.round(away / full) * full) * this.out, -12 * DEG, 112 * DEG);
    const { pet } = c;
    pet.hold = 'pour';
    pet.pullX = -this.out * (this.up ? 1 : -1) * clamp(this.want);
    return true;
  }

  release(c: Care): void {
    if (!this.holding) return;
    this.holding = false;
    if (this.turn.x > 30 * DEG) c.audio.flop();
    this.want = this.heavy;
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    const { a } = this;
    this.asked = a.open && inHand ? (this.holding ? 0.25 : 1) : 0;
    if (a.done) return this.sweep(c, dt);
    if (!a.open) return;
    const over = this.turn.x / DEG;
    // From EAR_SOFT_DEG it dribbles, from EAR_TILT_DEG on it pours.
    this.flow += ((this.holding ? ease.inOut(clamp((over - B.EAR_SOFT_DEG) / (B.EAR_TILT_DEG - B.EAR_SOFT_DEG))) : 0) - this.flow) * damp(14, dt);
    if (this.flow > 0.03) {
      c.audio.loop('sand', this.flow);
      a.progress = Math.min(1, a.progress + (dt / B.EAR_POUR_SEC) * this.flow);
      this.redraw();
      this.heap(c);
    }
    // A full ear always drops a grain or two: that is how one sees what is wrong with it.
    this.leak += dt * ((this.up ? 3 : 7) + this.flow * 115);
    for (; this.leak > 1; this.leak--) this.grain(c);
    if (a.progress >= 1) this.empty(c);
  }

  private grain(c: Care): void {
    this.pet.toWorld(this.bone, this.along(rand(0.86, 1), V), V);
    const s = this.flow > 0.1 ? 0.035 : 0.012, x = V.x + rand(-s, s), y = V.y - 0.01, z = V.z + rand(0.01, 0.05), g = 3.4, foot = this.pile.visible ? this.pile.scale.y * 0.7 : 0;
    const life = Math.sqrt((2 * Math.max(0.05, y - foot)) / g) * 0.94, to = this.pile.visible ? (this.pile.position.x - x) / life : 0;
    c.sprites.emit('dot', V.set(x, y, z), {
      size: rand(0.018, 0.04), vel: [to + rand(-0.03, 0.03), rand(-0.25, 0), 0], gravity: g, life, color: GRAINS[(Math.random() * 3) | 0], alpha: 1,
    });
  }

  /** What has run out lies under it. */
  private heap(c: Care): void {
    const { pile, a, ear } = this, p = Math.cbrt(a.progress), wide = 0.1 + ear.length * 0.16;
    if (!pile.visible) {
      pile.visible = true;
      this.pet.toWorld(this.bone, this.along(0.94, V), V);
      // On the picture as a whole, also on a narrow screen.
      const edge = c.stage.width / 2 / c.stage.pxPerUnit(V) - wide - 0.04;
      V.x = clamp(V.x, -edge, edge);
      pile.position.copy(this.pet.group.worldToLocal(V)).setY(0);
    }
    pile.scale.set(wide * p * 1.15, wide * p * 0.62, wide * p);
    if (Math.random() < 0.12) c.sprites.emit('puff', this.pet.group.localToWorld(V.copy(pile.position)).setY(0.03), { size: 0.06, grow: 2, vel: [rand(-0.2, 0.2), 0.08, 0.1], drag: 3, life: 0.5, color: [0.95, 0.84, 0.62], alpha: 0.5 });
  }

  private empty(c: Care): void {
    const { pet, a } = this, at = pet.toWorld(this.bone, this.along(0.9, V), V).clone(), side = this.bone === 'ear_L' ? 1 : -1;
    this.holding = false;
    this.want = 0;
    // Light again: it flies up, trembles, and the last dust flies off.
    this.turn.k = 210;
    this.turn.c = 7;
    this.free = 0.75;
    c.audio.boing();
    c.sprites.puff(at, 6, [0.95, 0.84, 0.62], 0.35);
    c.sprites.sparkle(at, 5);
    c.finish(a);
    c.tweens.after(0.3, () => {
      pet.flick(side);
      pet.do('shake');
      c.audio.shake();
      c.audio.voice(pet.id, 'happy');
      c.sprites.hearts(pet.toWorld('head', this.ear.from, new Vector3()), 3);
    });
  }

  /** The little hill is wiped away once the ear is free. */
  private sweep(c: Care, dt: number): void {
    if (!this.pile.visible) return;
    const was = this.swept;
    this.swept += dt;
    if (was < 1.5 && this.swept >= 1.5) {
      c.audio.grains(5);
      c.sprites.puff(this.pet.group.localToWorld(V.copy(this.pile.position)), 6, [0.95, 0.84, 0.62], 0.35);
    }
    const k = clamp((this.swept - 1.5) / 0.35);
    if (k > 0) this.pile.scale.multiplyScalar(1 - k * 0.5);
    this.pile.visible = k < 1;
  }

  update(dt: number): void {
    const lug = this.pet.lugs[this.bone];
    this.glow.update(dt, Math.max(this.asked, this.a.flash > 0 ? 1 : 0));
    if (this.a.done && this.free <= 0) {
      lug.on = Math.max(0, lug.on - dt * 5);
      return;
    }
    this.free -= dt;
    if (!this.holding && !this.a.done) this.want = this.heavy;
    this.turn.to(this.want, dt);
    lug.on = 1;
    lug.turn = this.turn.x * this.out;
    lug.lean = this.up && !this.a.done ? lerp(0.16, 0, clamp(this.turn.x / (60 * DEG))) : 0;
  }

  show(c: Care, path: number[]): HandKind {
    const p = c.px(this.at(V));
    path.push(p.x, p.y);
    // On around the root of the ear, as far as it has to go.
    for (const deg of [SHOWN * 0.55, SHOWN]) {
      V.copy(this.ear.axis).applyAxisAngle(Z, deg * DEG * this.out).multiplyScalar(this.ear.length * GRIP * 1.1).add(this.ear.from);
      const q = c.px(this.pet.toWorld('head', V, V));
      path.push(q.x, q.y);
    }
    return 'tip';
  }

  missing(): string[] {
    return this.a.done ? [] : [`sand ${Math.ceil((1 - this.a.progress) * 100)}%`];
  }

  dispose(): void {
    this.glow.dispose();
  }
}

const Z = new Vector3(0, 0, 1);
