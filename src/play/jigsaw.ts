// Fitting pieces: something came apart, its pieces lie on the board, and each goes into the one gap that has its shape. What came
// apart, how it looks and how it mends is the business of `Broken`.
import { type Box2, Matrix4, Quaternion, Vector2, Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { Hard, PuzzleKind } from '../data/puzzles';
import { clamp, ease, lerp } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { SkinHit } from '../pet/pet';
import type { Care, Touch } from '../tools/types';
import type { Board, Choice } from './puzzle';
import { FRONT, Shelf } from './shelf';

/** One piece as it is drawn. Its own space: x to the right, y up, +z towards whoever looks at it. */
export interface Body {
  readonly id: string;
  /** Where it is now, in the world. */
  readonly at: Matrix4;
  /** How far it reaches from its origin. */
  readonly box: Box2;
  show(on: boolean): void;
  /** 0..1 how much it shines. */
  lit(k: number): void;
}

/** The thing that came apart. */
export interface Broken {
  readonly bodies: readonly Body[];
  /** The gap of a piece, in the world. */
  gap(body: Body, out: Matrix4): Matrix4;
  /** The gap of a piece shines, 0..1; one at a time. */
  glow(body: Body | null, k: number): void;
  /** Some place along its cracks, in the world. */
  crack(out: Vector3): Vector3;
  /** All pieces are in: 0 .. 1 until it is as if nothing had happened. Called after `at` of every body is set. */
  mend(k: number): void;
  /** Takes over what `at` says now. */
  update(): void;
  dispose(): void;
}

interface Piece {
  readonly body: Body;
  readonly choice: Choice;
  state: 'home' | 'held' | 'in';
  readonly pos: Vector3;
  readonly turn: Quaternion;
  size: number;
  /** It is on its way from here to where it belongs now: `go` 0 .. 1, in 1 / `pace` seconds. */
  readonly from: Vector3;
  readonly fromTurn: Quaternion;
  fromSize: number;
  go: number;
  pace: number;
  /** Seconds since it came. */
  age: number;
  /** 1 .. 0 while it hops, shakes its head, shines. */
  hop: number;
  shake: number;
  flash: number;
}

/** Between two pieces on the board. Portrait, and landscape, where the screen is low: how big they are, and how high the board is. */
const ROOM = 0.05, UPRIGHT = { size: 1, top: -0.15 }, LYING = { size: 1, top: -0.08 };
/** On the board a piece leans back a little. */
const LEAN = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.2);
/** In the hand it is so close to the camera: in front of everything. The hand itself is behind it. */
const NEAR = 1.02, HAND = 0.84;
/** Seconds: into the hand, into its gap, back to the board, and until the cracks are closed. */
const TAKE = 0.12, SNAP = 0.14, BACK = 0.34, MEND = 1.15;

const T = new Vector3();
const S = new Vector3();
const V = new Vector3();
const Q = new Quaternion();
const R = new Quaternion();
const Z = new Vector3(0, 0, 1);
const P = new Vector2();
const MAT = new Matrix4();

export class Jigsaw implements Board {
  readonly kind: PuzzleKind;
  readonly hard: Hard;
  /** Where the hand is while it holds a piece: the tool goes there and not to the skin. */
  grip: SkinHit | null = null;
  private readonly c: Care;
  private readonly a: Ailment;
  private readonly it: Broken;
  private readonly shelf: Shelf;
  private readonly pieces: Piece[];
  private readonly wide: number;
  private readonly hand: SkinHit = { bone: 'body', point: new Vector3(), normal: new Vector3(0, 0, 1) };
  private held: Piece | null = null;
  /** The finger, CSS pixels. */
  private fx = 0;
  private fy = 0;
  private t = 0;
  private wave = 1.2;
  /** Whoever holds a piece sees where it goes: after some wrong ones. */
  private guide = false;
  private shine: Piece | null = null;
  private shineFor = 0;
  private lit = 0;
  /** 0..1 how far it has mended. */
  private whole = 0;
  private readonly at = new Vector3();

  constructor(c: Care, a: Ailment, it: Broken) {
    this.c = c;
    this.a = a;
    this.it = it;
    this.kind = a.def.puzzle!.kind;
    this.hard = a.def.puzzle!.hard;
    this.pieces = it.bodies.map((body, i) => {
      const piece: Piece = {
        body, state: 'home', pos: new Vector3(), turn: LEAN.clone(), size: 0, from: new Vector3(), fromTurn: LEAN.clone(), fromSize: 0, go: 1, pace: 1, age: -0.15 - i * 0.12, hop: 0, shake: 0, flash: 0,
        choice: { id: body.id, ok: true, at: (out) => out.copy(piece.pos), to: (out) => out.setFromMatrixPosition(it.gap(body, MAT)) },
      };
      return piece;
    });
    this.wide = this.pieces.reduce((n, p) => n + p.body.box.getSize(P).x + ROOM, ROOM);
    this.shelf = new Shelf(c.stage.scene, this.wide);
  }

  private get lay(): typeof UPRIGHT {
    return this.c.stage.landscape ? LYING : UPRIGHT;
  }

  /** The pieces are in the picture. */
  get here(): boolean {
    return !this.a.done || (this.whole > 0 && this.whole < 1);
  }

  get holding(): boolean {
    return this.held !== null;
  }

  // ---- the question --------------------------------------------------------------------------------------------

  choices(): readonly Choice[] {
    return this.a.done ? [] : this.pieces.filter((p) => p.state !== 'in').map((p) => p.choice);
  }

  next(): Choice | null {
    if (!this.a.done) for (const p of this.pieces) if (p.state !== 'in') return p.choice;
    return null;
  }

  nudge(c: Choice): void {
    const p = this.of(c);
    p.hop = 2;
    p.flash = 1.4;
    this.point(p, 1.4);
  }

  /** The teaching hand takes this one there. */
  act(c: Choice): void {
    this.point(this.of(c), 0.2);
  }

  /** No piece is one too many: from now on the gap itself calls for the one in the hand. */
  drop(): void {
    this.guide = true;
  }

  private of(c: Choice): Piece {
    return this.pieces.find((p) => p.choice === c)!;
  }

  private point(p: Piece, sec: number): void {
    this.shine = p;
    this.shineFor = sec;
  }

  // ---- what the player does ------------------------------------------------------------------------------------

  /** A finger comes down. True when it has a piece now. */
  grab(x: number, y: number): boolean {
    const { c } = this;
    if (!this.a.open) return false;
    let best: Piece | null = null, near = Infinity;
    for (const p of this.pieces) {
      if (p.state === 'in' || p.age < 0.1) continue;
      const u = c.stage.pxPerUnit(p.pos) * p.size, at = c.px(p.pos), { min, max } = p.body.box, room = 10 * c.k;
      const dx = x - at.x - ((min.x + max.x) / 2) * u, dy = at.y - y - ((min.y + max.y) / 2) * u, far = Math.hypot(dx, dy);
      if (Math.abs(dx) > ((max.x - min.x) / 2) * u + room || Math.abs(dy) > ((max.y - min.y) / 2) * u + room || far >= near) continue;
      near = far;
      best = p;
    }
    if (!best) return false;
    this.held = best;
    this.fx = x;
    this.fy = y;
    this.send(best, 'held', TAKE);
    best.hop = best.shake = 0;
    c.puzzle?.touched();
    c.audio.lift();
    this.reachOut();
    return true;
  }

  /** The finger moves with a piece. True when it is in its gap now. */
  drag(t: Touch): boolean {
    const { c, held: p } = this;
    if (!p) return false;
    this.fx = t.fx;
    this.fy = t.fy;
    this.reachOut();
    c.pet.hold = 'watch';
    if (this.guide) this.point(p, 0.2);
    if (this.off(p) > B.FIT_PX * c.k) return false;
    this.put(p);
    return true;
  }

  /** The finger is up. The nearest gap counts: its own takes it, another one does not, and too far from any nothing has happened. */
  release(t: Touch): void {
    const { c, held: p } = this;
    if (!p) return;
    this.fx = t.fx;
    this.fy = t.fy;
    let wrong: Piece | null = null, near = B.FIT_WRONG_PX * c.k;
    for (const o of this.pieces) {
      if (o === p || o.state === 'in') continue;
      const d = this.pxTo(o);
      if (d >= near) continue;
      near = d;
      wrong = o;
    }
    if (this.off(p) <= (wrong ? near : B.FIT_LOOSE_PX * c.k)) {
      this.put(p);
      return;
    }
    this.held = this.grip = null;
    this.send(p, 'home', BACK);
    if (!wrong) {
      c.audio.tick(0.4);
      return;
    }
    p.shake = 1;
    c.audio.wrong(true);
    c.pet.do('flinch', this.gapAt(wrong, V));
    c.puzzle?.wrong(p.choice);
  }

  /** The glove where the hole is, with nothing in it: take one of these. */
  ask(): void {
    if (this.pieces.some((p) => p.hop > 0)) return;
    this.pieces.forEach((p, i) => { p.hop = 1 + i * 0.16; });
    this.c.audio.tick(0.5);
  }

  private put(p: Piece): void {
    const { a, c, pieces } = this, all = pieces.length;
    this.held = this.grip = null;
    this.send(p, 'in', SNAP);
    this.shineFor = 0;
    const left = pieces.filter((o) => o.state !== 'in').length;
    a.progress = 1 - left / all;
    if (left) {
      c.puzzle?.right();
      return;
    }
    c.puzzle?.solve();
    this.whole = 1e-6;
    c.finish(a);
  }

  /** Pixels from the piece in the hand to its own gap. Who points at the gap with the fingertip means it, too: that has to be closer. */
  private off(p: Piece): number {
    const at = this.c.px(this.gapAt(p, V));
    return Math.min(this.pxTo(p), 2 * Math.hypot(at.x - this.fx, at.y - this.fy));
  }

  /** Pixels from the piece in the hand to a gap. */
  private pxTo(o: Piece): number {
    const at = this.c.px(this.gapAt(o, V));
    return Math.hypot(at.x - this.fx, at.y - this.fy + B.FIT_LIFT_PX * this.c.k);
  }

  private gapAt(p: Piece, out: Vector3): Vector3 {
    return out.setFromMatrixPosition(this.it.gap(p.body, MAT));
  }

  private send(p: Piece, state: Piece['state'], sec: number): void {
    p.state = state;
    p.from.copy(p.pos);
    p.fromTurn.copy(p.turn);
    p.fromSize = p.size;
    p.go = 0;
    p.pace = 1 / sec;
  }

  /** Under the finger, so far from the back wall. */
  private under(x: number, y: number, z: number, out: Vector3): Vector3 {
    const { stage } = this.c, eye = stage.camera.position;
    out.set((x / stage.width) * 2 - 1, 1 - (y / stage.height) * 2, 0.5).unproject(stage.camera).sub(eye);
    return out.multiplyScalar((z - eye.z) / out.z).add(eye);
  }

  private reachOut(): void {
    this.under(this.fx, this.fy, HAND, this.hand.point);
    this.grip = this.hand;
  }

  // ---- every frame ---------------------------------------------------------------------------------------------

  /** After the pet has moved: a piece in its gap goes with it. */
  update(dt: number): void {
    const { a, c, it, lay, pieces } = this, was = this.whole;
    this.t += dt;
    if (was >= 1) {
      this.shelf.update(dt, false, lay.top);
      return;
    }
    if (a.done && !was) { // healed by other means
      this.whole = 1;
      for (const p of pieces) p.body.show(false);
      it.glow(null, 0);
      it.mend(1);
      return;
    }
    this.shelf.update(dt, !a.done, lay.top);
    if (!c.puzzle?.started && !a.done && (this.wave -= dt) <= 0) {
      this.wave = 3;
      pieces.forEach((p, i) => { p.hop = 1 + i * 0.22; });
    }
    let x = -(this.wide * lay.size) / 2 + ROOM * lay.size;
    for (const p of pieces) {
      const { min, max } = p.body.box;
      this.place(p, x - min.x * lay.size, lay, dt);
      x += (max.x - min.x + ROOM) * lay.size;
    }
    this.shineFor = Math.max(0, this.shineFor - dt);
    const call = this.shine && this.shine.state !== 'in' && this.shineFor > 0 ? 1 : 0;
    this.lit += (call - this.lit) * (1 - Math.exp(-dt * 10));
    it.glow(this.lit > 0.02 ? (this.shine?.body ?? null) : null, this.lit * (0.75 + 0.25 * Math.sin(this.t * 9)));
    if (was && pieces.every((p) => p.go >= 1)) this.mending(dt);
    it.update();
  }

  private place(p: Piece, x: number, lay: typeof UPRIGHT, dt: number): void {
    const { c, it } = this, { body } = p;
    p.age += dt;
    p.hop = Math.max(0, p.hop - dt * 1.9);
    p.shake = Math.max(0, p.shake - dt * 1.6);
    p.flash = Math.max(0, p.flash - dt);
    body.show(p.age > 0);
    let size = lay.size;
    if (p.state === 'home') {
      const beat = p.hop > 1 ? (c.puzzle?.started || p.flash > 0 ? p.hop - 1 : 0) : p.hop;
      T.set(x, lay.top - body.box.min.y * size + Math.abs(Math.sin(beat * Math.PI)) * 0.06, FRONT);
      T.y -= lay.top - this.shelf.group.position.y; // it comes up with the board
      Q.copy(LEAN);
      if (p.shake > 0) Q.multiply(R.setFromAxisAngle(Z, Math.sin(p.shake * 22) * 0.16 * p.shake));
      size *= Math.max(0.001, ease.back(clamp(p.age / 0.36)));
    } else {
      it.gap(body, MAT).decompose(T, Q, S);
      size = S.x;
      if (p.state === 'held') {
        // On the way it turns as the gap lies, and it looks exactly as big as the gap, so close to the camera as it is.
        const gap = c.px(T), up = B.FIT_LIFT_PX * c.k, eye = c.stage.camera.position, far = T.distanceTo(eye);
        const near = clamp(1.6 - Math.hypot(gap.x - this.fx, gap.y - this.fy + up) / (90 * c.k));
        Q.slerp(LEAN, 1 - ease.inOut(near));
        this.under(this.fx, this.fy - up, NEAR, T);
        size *= T.distanceTo(eye) / far;
      }
    }
    const before = p.go;
    p.go = Math.min(1, p.go + dt * p.pace);
    const k = p.state === 'in' ? ease.in(p.go) : ease.out(p.go);
    p.pos.lerpVectors(p.from, T, k);
    p.turn.slerpQuaternions(p.fromTurn, Q, k);
    p.size = lerp(p.fromSize, size, k);
    body.at.compose(p.pos, p.turn, S.setScalar(p.size));
    body.lit(p.flash > 0 ? 0.5 - 0.5 * Math.cos(p.flash * 13) : 0);
    if (p.state === 'in' && before < 1 && p.go >= 1) this.click(p);
  }

  /** It sits. */
  private click(p: Piece): void {
    const { c } = this, n = this.pieces.filter((o) => o.state === 'in').length;
    p.flash = 0.24;
    this.at.copy(p.pos).addScaledVector(V.set(0, 0, 1).applyQuaternion(p.turn), 0.05);
    c.audio.click(n);
    c.audio.hum(12);
    c.stage.nudge(0.006);
    c.sprites.emit('ring', this.at, { size: 0.16, grow: 2, life: 0.4, color: [1, 0.95, 0.75] });
    c.sprites.sparkle(this.at, 6, 0.12);
    if (this.a.done) return;
    c.pet.do(n % 2 ? 'giggle' : 'relief', this.at);
  }

  /** Light runs along the cracks, and they close. */
  private mending(dt: number): void {
    const { c, it } = this, was = this.whole;
    this.whole = Math.min(1, was + dt / MEND);
    if (this.whole < 0.55 && Math.floor(was * 24) !== Math.floor(this.whole * 24)) c.sprites.sparkle(it.crack(V), 2, 0.02);
    if (was < 0.5 && this.whole >= 0.5) {
      this.a.world(c.pet, V);
      c.audio.ding();
      c.sprites.emit('ring', V, { size: 0.3, grow: 2, life: 0.5, color: [1, 0.92, 0.6] });
      c.sprites.hearts(V, 4);
      if (c.all.some((o) => o.open)) c.pet.do('proud');
    }
    it.mend(this.whole);
    if (this.whole >= 1) for (const p of this.pieces) p.body.show(false);
  }

  dispose(): void {
    this.shelf.dispose();
    this.it.dispose();
  }
}
