// A shell without its shine: round and round with the pad on every plate until it gleams (M10_DESIGN, `dull_shell`).
import { Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { ACTS, type Act } from '../../data/gestures';
import { clamp, damp, rand } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import type { Pet } from '../../pet/pet';
import type { Shine } from '../../pet/shine';
import { Beat, Pulse, pxTo } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import type { Job } from './job';

/** The pad is on the shell when the middle of it is this close to one of its corners. */
const TOUCH = 0.12;
/** A bend between two bits of the way, radians: up to here it is a circle, more is a turn back. */
const BEND = 1.5;
/** Pixels of one bit of the way: shorter ones have no direction to speak of. */
const BIT = 9;
/** Off its plate the pad still works on it, up to this far from the middle of it, px: half of a circle over the rim goes past it. */
const PAST = 62;

const V = new Vector3();
const W = new Vector3();

export class Polish implements Job {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly shine: Shine;
  /** Of every plate: how many times round it has been. */
  private readonly turns: number[];
  private readonly last = new Vector3();
  private readonly dust = new Pulse();
  private readonly rub = new Beat();
  private readonly nag = new Beat();
  private bx = 0;
  private by = 0;
  private way = NaN;
  private hand = 0;
  private aim = -1;
  private on = 0;
  /** Once on the shell, the rest of this touch is for polishing. */
  holding = false;
  private asked = 0;
  private call = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.shine = pet.shine();
    this.turns = Array<number>(this.shine.count).fill(0);
    this.last.copy(a.point);
  }

  redraw(): void {
    // Healed from outside.
    if (this.a.done) for (let n = 0; n < this.turns.length; n++) this.shine.finish(n);
  }

  /** The plate to do now. It stays the same until that one is finished, whatever else the pad brushes on the way. */
  private next(): number {
    if (this.aim >= 0 && this.turns[this.aim] < B.POLISH_TURNS) return this.aim;
    let best = -1, near = Infinity;
    for (let n = 0; n < this.turns.length; n++) {
      if (this.turns[n] >= B.POLISH_TURNS) continue;
      // The one that has been begun comes first.
      const d = this.shine.middle(n, V).distanceTo(this.last) - (this.turns[n] > 0 ? 1 : 0);
      if (d < near) {
        near = d;
        best = n;
      }
    }
    return (this.aim = best);
  }

  at(out: Vector3): Vector3 {
    const n = this.next();
    return this.pet.toWorld('body', n < 0 ? this.a.point : this.shine.middle(n, V), out);
  }

  reach(c: Care, t: Touch): number | null {
    return t.hit && this.shine.under(t.rest, TOUCH) >= 0 ? pxTo(c, t, this.at(W)) : null;
  }

  work(c: Care, t: Touch, dt: number): boolean {
    const { a, pet, turns, shine } = this;
    if (!t.hit && !this.holding) return false;
    pet.hold = 'pet';
    // Nothing shines under dirt: first things first, and no harm done.
    const under = c.all.find((o) => o !== a && o.bone === 'body' && o.open && o.visit === a.visit && o.cure);
    if (under) {
      if (this.nag.tick(dt, 1.6)) c.remind(under.cure!);
      return false;
    }
    let n = t.hit ? shine.under(t.rest, TOUCH) : -1;
    if (n >= 0) this.last.copy(t.rest);
    const open = (plate: number): boolean => plate >= 0 && turns[plate] < B.POLISH_TURNS;
    if (!open(n) && this.holding && open(this.on) && pxTo(c, t, pet.toWorld('body', shine.middle(this.on, V), W)) < PAST * c.k) n = this.on;
    this.holding = true;
    if (!open(n) || t.path <= 0) return true;
    this.on = n;
    const before = turns[n];
    turns[n] += t.path / (B.POLISH_PX * c.k) + this.bend(c, t);
    shine.rub(n, this.last, B.POLISH_RADIUS, (turns[n] - before) * 0.8);
    a.progress = turns.reduce((sum, v) => sum + Math.min(1, v / B.POLISH_TURNS), 0) / turns.length;
    if (this.rub.tick(dt, 0.2)) c.audio.buff(turns[n] / B.POLISH_TURNS);
    for (let i = this.dust.tick(dt, 13); i > 0; i--) {
      const turn = rand(0, Math.PI * 2);
      pet.toWorld('body', this.last, W).add(V.set(Math.cos(turn) * 0.11, Math.sin(turn) * 0.11, 0.07));
      c.sprites.emit('puff', W, { size: rand(0.03, 0.05), grow: 1.8, vel: [Math.cos(turn) * 0.3, Math.sin(turn) * 0.3 + 0.08, 0.12], drag: 1.6, life: rand(0.4, 0.7), color: [0.86, 0.82, 0.76], alpha: 0.55 });
    }
    if (turns[n] >= B.POLISH_TURNS) this.gleam(c, n);
    else if (turns[n] > (turns[this.aim] ?? 0) + 0.3) this.aim = n;
    return true;
  }

  /** How far round it went since the last bit of the way, in turns: only as long as it goes on the same way round. */
  private bend(c: Care, t: Touch): number {
    const dx = t.x - this.bx, dy = t.y - this.by;
    if (Math.hypot(dx, dy) < BIT * c.k) return 0;
    const way = Math.atan2(dy, dx), was = this.way;
    this.bx = t.x;
    this.by = t.y;
    this.way = way;
    if (Number.isNaN(was)) return 0;
    const d = Math.atan2(Math.sin(way - was), Math.cos(way - was)), on = Math.sign(d) === this.hand && Math.abs(d) < BEND;
    if (Math.abs(d) > 0.04) this.hand = Math.sign(d);
    return on ? Math.abs(d) / (Math.PI * 2) : 0;
  }

  /** One plate is done: a flash runs over it and it mirrors the window. */
  private gleam(c: Care, n: number): void {
    const { a, pet, turns, shine } = this, done = turns.filter((v) => v >= B.POLISH_TURNS).length;
    a.count = done;
    shine.finish(n);
    pet.toWorld('body', shine.middle(n, V), W);
    W.z += 0.06;
    c.audio.gleam(done);
    c.box.press();
    c.sprites.emit('ring', W, { size: 0.12, grow: 2.6, life: 0.4, color: [1, 1, 1] });
    c.sprites.sparkle(W, 7, 0.14);
    if (done < turns.length) return;
    a.progress = 1;
    c.finish(a);
    // The last glint goes from plate to plate, and it cannot stop looking at itself.
    c.tweens.after(0.25, () => {
      pet.glance(this.pet.toWorld('body', shine.middle(0, V), new Vector3()), 1.6, 0.6);
      pet.do('proud');
      c.audio.voice(pet.id, 'happy');
    });
    for (let i = 0; i < turns.length; i++) {
      c.tweens.after(0.2 + i * 0.12, () => {
        pet.toWorld('body', shine.middle(i, V), W);
        W.z += 0.08;
        c.sprites.sparkle(W, 4, 0.12);
      });
    }
  }

  release(): void {
    this.way = NaN;
    this.hand = 0;
    this.holding = false;
  }

  tick(_c: Care, _dt: number, inHand: boolean): void {
    this.asked = this.a.open && inHand ? 1 : 0;
  }

  update(dt: number): void {
    const { a, pet } = this;
    this.shine.update(dt);
    this.call += ((a.done || !a.open ? 0 : Math.max(this.asked * 0.7, a.flash > 0 ? 1 : 0)) - this.call) * damp(7, dt);
    pet.furU.uDull.value.y = clamp(this.call);
  }

  show(c: Care, path: number[]): Act {
    const p = c.px(this.at(W));
    path.push(p.x, p.y);
    return ACTS.polish;
  }

  missing(): string[] {
    return this.turns.flatMap((v, n) => (v >= B.POLISH_TURNS ? [] : [`plate ${n + 1} ${Math.round((v / B.POLISH_TURNS) * 100)}%`]));
  }
}
