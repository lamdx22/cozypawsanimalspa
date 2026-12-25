// Fitting pieces: something came apart, its pieces lie on the board, and each goes into the one gap that has its shape. What came
// apart, how it looks and how it mends is the business of `Broken`.
import { Box2, Matrix4, Quaternion, Vector2, Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { Hard, PuzzleKind } from '../data/puzzles';
import { clamp, ease, lerp } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { SkinHit } from '../pet/pet';
import type { Care, Touch } from '../tools/types';
import type { Board, Choice } from './puzzle';
import { Shelf } from './shelf';

/** One piece as it is drawn. Its own space: x to the right, y up, +z towards whoever looks at it. */
export interface Body {
  readonly id: string;
  /** Where it is now, in the world. */
  readonly at: Matrix4;
  /** How far it reaches from its origin. */
  readonly box: Box2;
  /** It belongs to something else: there is no gap for it. */
  readonly spare?: boolean;
  show(on: boolean): void;
  /** 0..1 how much it shines. */
  lit(k: number): void;
}

/** How the pieces lie on the board: how big, how high the board is, and how far down the camera has to look for it. Two rows stand like
 * the steps of a stair, and `top` is the lower one. */
export interface Lay { size: number; top: number; low: number; rows?: 1 | 2 }

/** The thing that came apart. */
export interface Broken {
  readonly bodies: readonly Body[];
  /** The board, if its pieces would not stand out on the pale one. */
  readonly board?: string;
  /** Held upright, and held sideways, where the screen is low. */
  readonly lay: readonly [upright: Lay, lying: Lay];
  /** Seconds from the last piece until it is as if nothing had happened. On that way, 0 .. 1, it is whole again at `joy`, and the
   * level does not go on before `free`. */
  readonly heals: { readonly sec: number; readonly joy: number; readonly free: number };
  /** Its highest point while it is worked on, in the world. */
  top(lying: boolean): number;
  /** Before anybody asks for a gap: where it is now. `out`: it is worked on; `whole`: 0 .. 1 how far it has mended. */
  move?(dt: number, out: boolean, whole: number): void;
  /** Its middle, in the world. */
  heart(out: Vector3): Vector3;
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
  state: 'home' | 'held' | 'in' | 'gone';
  /** Quarter turns to the right until it lies as its gap does; `angle` follows. */
  turns: number;
  angle: number;
  /** Its place on the board is so wide, whichever way it lies. */
  readonly room: number;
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
  /** 1 .. 0 while it makes as if to turn; more than 1 is the wait before. */
  wag: number;
}

/** Between two pieces on the board. From one row to the next: so much higher, and so much further back. */
const ROOM = 0.05, STEP = 0.27, DEEP = 0.16;
/** On the board a piece leans back a little. */
const LEAN = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.2);
/** In the hand it is so close to the camera: in front of everything. The hand itself is behind it. */
const NEAR = 1.02, HAND = 0.84;
/** Seconds: into the hand, into its gap, back to the board, out of the picture. */
const TAKE = 0.12, SNAP = 0.14, TWIST = 0.3, BACK = 0.34, GONE = 0.45;
/** A second: how fast a shake and a wag are over. */
const SHAKES = 1.6, WAGS = 1.4;
const QUARTER = Math.PI / 2;

const T = new Vector3();
const S = new Vector3();
const V = new Vector3();
const V2 = new Vector3();
const Q = new Quaternion();
const R = new Quaternion();
const Z = new Vector3(0, 0, 1);
const P = new Vector2();
const MID = new Vector2();
const HALF = new Vector2();
const MAT = new Matrix4();
const AREA = new Box2();

export class Jigsaw implements Board {
  readonly kind: PuzzleKind;
  readonly hard: Hard;
  /** Where the hand is while it holds a piece: the tool goes there and not to the skin. */
  grip: SkinHit | null = null;
  private readonly c: Care;
  private readonly a: Ailment;
  private readonly it: Broken;
  private readonly called: () => boolean;
  /** One for each row, the lower one first. */
  private readonly shelves: readonly Shelf[];
  private readonly pieces: Piece[];
  /** How wide the boards were made. */
  private readonly wide: number;
  private readonly hand: SkinHit = { bone: 'body', point: new Vector3(), normal: new Vector3(0, 0, 1) };
  private held: Piece | null = null;
  /** The finger, CSS pixels. */
  private fx = 0;
  private fy = 0;
  /** Where it came down on a piece, and whether it has left the place since: a tap turns a piece that lies askew, and small
   * children press long. */
  private readonly down = new Vector2();
  private strayed = false;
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

  /** `turned`: the quarter turns some pieces need. `called`: the pieces are wanted now; if not, all of it keeps out of the way. */
  constructor(c: Care, a: Ailment, it: Broken, turned: Readonly<Record<string, number>> = {}, called = () => true) {
    this.c = c;
    this.a = a;
    this.it = it;
    this.called = called;
    this.kind = a.def.puzzle!.kind;
    this.hard = a.def.puzzle!.hard;
    this.pieces = it.bodies.map((body, i) => {
      const turns = turned[body.id] ?? 0, { x, y } = body.box.getSize(P), to = (out: Vector3): Vector3 => this.gapAt(piece, out);
      const piece: Piece = {
        body, state: 'home', turns, angle: turns * QUARTER, room: turns ? Math.max(x, y) : x, pos: new Vector3(), turn: LEAN.clone(), size: 0,
        from: new Vector3(), fromTurn: LEAN.clone(), fromSize: 0, go: 1, pace: 1, age: -0.15 - i * 0.12, hop: 0, shake: 0, flash: 0, wag: 0,
        choice: {
          id: body.id, ok: !body.spare, at: (out) => this.middle(piece, out), area: (out) => this.area(piece, out),
          get to() { return body.spare || piece.turns ? undefined : to; }, // askew it has to be tapped first
        },
      };
      return piece;
    });
    this.wide = this.widest(it.lay[0]);
    this.shelves = Array.from({ length: Math.max(...it.lay.map((l) => l.rows ?? 1)) }, () => new Shelf(c.stage.scene, this.wide, it.board));
  }

  /** The row of a piece: the first ones stand in the lower one. */
  private rowOf(i: number, lay: Lay): number {
    return Math.floor((i * (lay.rows ?? 1)) / this.pieces.length);
  }

  private rowWide(row: number, lay: Lay): number {
    return this.pieces.reduce((n, p, i) => (this.rowOf(i, lay) === row ? n + p.room * lay.size + ROOM : n), ROOM);
  }

  private widest(lay: Lay): number {
    return Math.max(this.rowWide(0, lay), lay.rows === 2 ? this.rowWide(1, lay) : 0);
  }

  private get lay(): Lay {
    return this.it.lay[this.c.stage.landscape ? 1 : 0];
  }

  /** It is their turn: other steps may come before and after, and other wounds first. */
  private get ready(): boolean {
    return this.a.open && this.a.cure === 'glove' && this.called() && this.shelves[0].free(this.c, this.lay.top, this.widest(this.lay) / this.wide);
  }

  /** The pieces are in the picture. */
  get here(): boolean {
    return this.ready || (this.whole > 0 && this.whole < 1);
  }

  /** It has come before the pet and hides what else there is to do. */
  get front(): boolean {
    return this.ready && this.it.move !== undefined;
  }

  /** What has to be seen then, in the world: from the front of the board to the top of what is mended. */
  get low(): number {
    return this.lay.low;
  }

  /** The lowest board. */
  get foot(): number {
    return this.lay.top;
  }

  get top(): number {
    return this.it.top(this.c.stage.landscape);
  }

  /** It is whole and wants to be looked at. */
  get showing(): boolean {
    return this.whole > 0 && this.whole < this.it.heals.free;
  }

  get holding(): boolean {
    return this.held !== null;
  }

  // ---- the question --------------------------------------------------------------------------------------------

  choices(): readonly Choice[] {
    return this.ready ? this.pieces.filter((p) => p.state === 'home' || p.state === 'held').map((p) => p.choice) : [];
  }

  next(): Choice | null {
    if (this.ready) for (const p of this.pieces) if (p.state !== 'in' && !p.body.spare) return p.choice;
    return null;
  }

  nudge(c: Choice): void {
    const p = this.of(c);
    p.hop = 2;
    p.flash = 1.4;
    if (p.turns) p.wag = 1;
    else this.point(p, 1.4);
  }

  /** The teaching hand takes this one there. */
  act(c: Choice): void {
    const p = this.of(c);
    if (!p.turns) this.point(p, 0.2);
  }

  /** From now on the gap itself calls for the piece in the hand, and the one too many leaves. */
  drop(): void {
    this.guide = true;
    this.clearSpare();
  }

  private clearSpare(): void {
    for (const p of this.pieces) if (p.body.spare && p.state === 'home') this.send(p, 'gone', GONE);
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
    if (!this.ready) return false;
    let best: Piece | null = null, near = Infinity;
    for (const p of this.pieces) {
      if (p.state !== 'home' || p.age < 0.1) continue;
      const far = this.area(p, AREA).getCenter(MID).distanceTo(P.set(x, y));
      if (!AREA.containsPoint(P) || far >= near) continue;
      near = far;
      best = p;
    }
    if (!best) return false;
    this.held = best;
    this.fx = x;
    this.fy = y;
    this.down.set(x, y);
    this.strayed = false;
    this.send(best, 'held', TAKE);
    best.hop = best.shake = best.wag = 0;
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
    if (this.down.distanceTo(P.set(t.fx, t.fy)) > B.FIT_TAP_PX * c.k) this.strayed = true;
    this.reachOut();
    c.pet.hold = 'watch';
    if (this.guide && !p.body.spare) this.point(p, 0.2);
    if (this.off(p) > B.FIT_PX * c.k) return false;
    this.put(p);
    return true;
  }

  /** The finger is up. The nearest gap counts: its own takes it, also askew, another one does not, and too far from any nothing has
   * happened. Unless the player has `lifted` it, the piece only goes back. */
  release(t: Touch, lifted: boolean): void {
    const { c, held: p } = this;
    if (!p) return;
    if (!lifted) {
      this.held = this.grip = null;
      this.send(p, 'home', BACK);
      return;
    }
    this.fx = t.fx;
    this.fy = t.fy;
    let wrong: Piece | null = null, near = B.FIT_WRONG_PX * c.k;
    for (const o of this.pieces) {
      if (o === p || o.state === 'in' || o.body.spare) continue;
      const d = this.pxTo(o);
      if (d >= near) continue;
      near = d;
      wrong = o;
    }
    const tap = p.turns > 0 && !this.strayed;
    if (!tap && this.off(p) <= (wrong ? near : B.FIT_LOOSE_PX * c.k)) {
      this.put(p);
      return;
    }
    this.held = this.grip = null;
    this.send(p, 'home', BACK);
    if (tap) {
      p.turns--;
      c.audio.click(1);
      c.puzzle?.busy();
      return;
    }
    if (p.turns) p.wag = 1 + WAGS * (wrong ? 1 / SHAKES : BACK); // back on the board it makes as if to turn: it can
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
    if (!this.ready || this.pieces.some((p) => p.hop > 0)) return;
    this.pieces.forEach((p, i) => { p.hop = 1 + i * 0.16; });
    this.c.audio.tick(0.5);
  }

  private put(p: Piece): void {
    const { a, c } = this, pieces = this.pieces.filter((o) => !o.body.spare), all = pieces.length;
    this.held = this.grip = null;
    this.send(p, 'in', p.turns ? TWIST : SNAP); // whoever has found the place need not turn it, too
    p.turns = 0;
    this.shineFor = 0;
    const left = pieces.filter((o) => o.state !== 'in').length;
    a.progress = 1 - left / all;
    if (left) {
      c.puzzle?.right();
      return;
    }
    c.puzzle?.solve();
    this.whole = 1e-6;
    this.clearSpare();
    c.finish(a);
  }

  /** Pixels from the piece in the hand to its own gap. Who points at the gap with the fingertip means it, too: that has to be closer. */
  private off(p: Piece): number {
    if (p.body.spare) return Infinity;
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

  /** How a piece lies on the board: from its origin to its middle, and half of its width and height. */
  private lies(p: Piece): void {
    const { min, max } = p.body.box, c = Math.cos(p.angle), s = Math.sin(p.angle), x = (min.x + max.x) / 2, y = (min.y + max.y) / 2, w = (max.x - min.x) / 2, h = (max.y - min.y) / 2;
    MID.set(x * c - y * s, x * s + y * c);
    HALF.set(Math.abs(w * c) + Math.abs(h * s), Math.abs(w * s) + Math.abs(h * c));
  }

  /** Where a finger takes hold of it, CSS pixels. */
  private area(p: Piece, out: Box2): Box2 {
    this.lies(p);
    const { c } = this, u = c.stage.pxPerUnit(p.pos) * p.size, at = c.px(p.pos);
    out.min.set(at.x + MID.x * u, at.y - MID.y * u);
    out.max.copy(out.min);
    return out.expandByVector(HALF.multiplyScalar(u).addScalar(B.FIT_ROOM_PX * c.k));
  }

  private middle(p: Piece, out: Vector3): Vector3 {
    this.lies(p);
    return out.copy(p.pos).add(V2.set(MID.x * p.size, MID.y * p.size, 0));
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
    const { a, c, it, lay, pieces, ready } = this, was = this.whole;
    this.t += dt;
    if (a.done && !was) { // healed by other means
      this.whole = 1;
      for (const p of pieces) p.body.show(false);
      it.glow(null, 0);
      it.mend(1);
    }
    it.move?.(dt, ready || this.whole > 0, this.whole);
    this.shelves.forEach((s, i) => s.update(dt, ready && i < (lay.rows ?? 1), lay.top + i * STEP, this.widest(lay) / this.wide, i * DEEP));
    if (this.whole >= 1) return;
    if (!was && a.cure !== 'glove') return; // another step comes first
    if (!c.puzzle?.started && ready && (this.wave -= dt) <= 0) {
      this.wave = 3;
      pieces.forEach((p, i) => {
        p.hop = 1 + i * 0.22;
        if (p.turns) p.wag = 1 + i * 0.3;
      });
    }
    let x = 0, row = -1;
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i], mine = this.rowOf(i, lay), room = p.room * lay.size + ROOM;
      if (mine !== row) x = (ROOM - this.rowWide((row = mine), lay)) / 2;
      this.place(p, x + room / 2, this.shelves[row], lay, ready, dt);
      x += room;
    }
    this.shineFor = Math.max(0, this.shineFor - dt);
    const call = this.shine && this.shine.state !== 'in' && this.shineFor > 0 ? 1 : 0;
    this.lit += (call - this.lit) * (1 - Math.exp(-dt * 10));
    it.glow(this.lit > 0.02 ? (this.shine?.body ?? null) : null, this.lit * (0.75 + 0.25 * Math.sin(this.t * 9)));
    if (was && pieces.every((p) => p.go >= 1)) this.mending(dt);
    it.update();
  }

  /** `x`: the middle of its place on the board. */
  private place(p: Piece, x: number, shelf: Shelf, lay: Lay, ready: boolean, dt: number): void {
    const { c, it } = this, { body } = p;
    if (ready || p.age > 0) p.age += dt;
    p.hop = Math.max(0, p.hop - dt * 1.9);
    p.shake = Math.max(0, p.shake - dt * SHAKES);
    p.flash = Math.max(0, p.flash - dt);
    p.wag = Math.max(0, p.wag - dt * WAGS);
    p.angle += (p.turns * QUARTER - p.angle) * (1 - Math.exp(-dt * 16));
    body.show(p.age > 0 && (p.state === 'in' || p.state === 'held' || (shelf.group.visible && (p.state === 'home' || p.go < 1))));
    let size = lay.size;
    if (p.state === 'home' || p.state === 'gone') {
      const beat = p.hop > 1 ? (c.puzzle?.started || p.flash > 0 ? p.hop - 1 : 0) : p.hop;
      const turn = p.angle - (p.wag < 1 ? Math.sin(p.wag * Math.PI) * 0.5 : 0) + Math.sin(p.shake * 22) * 0.16 * p.shake;
      this.lies(p);
      T.copy(shelf.group.position).add(V.set(x - MID.x * size, (HALF.y - MID.y) * size + Math.abs(Math.sin(beat * Math.PI)) * 0.06, 0)); // it comes up with the board
      Q.copy(LEAN).multiply(R.setFromAxisAngle(Z, turn));
      size *= p.state === 'gone' ? 0.001 : Math.max(0.001, ease.back(clamp(p.age / 0.36)));
      if (p.state === 'gone') T.y += 0.16;
    } else {
      it.gap(body, MAT).decompose(T, Q, S);
      size = S.x;
      if (p.state === 'held') {
        // On the way it turns as the gap lies, and it looks exactly as big as the gap, so close to the camera as it is.
        const gap = c.px(T), up = B.FIT_LIFT_PX * c.k, eye = c.stage.camera.position, far = T.distanceTo(eye);
        const near = clamp(1.6 - Math.hypot(gap.x - this.fx, gap.y - this.fy + up) / (90 * c.k));
        Q.slerp(LEAN, 1 - ease.inOut(near)).multiply(R.setFromAxisAngle(Z, p.angle));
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
    if (this.whole) return;
    c.pet.do(n % 2 ? 'giggle' : 'relief', this.at);
  }

  /** Light runs along the cracks, and they close. */
  private mending(dt: number): void {
    const { c, it } = this, { sec, joy } = it.heals, was = this.whole;
    this.whole = Math.min(1, was + dt / sec);
    if (this.whole < joy * 1.1 && Math.floor(was * sec * 21) !== Math.floor(this.whole * sec * 21)) c.sprites.sparkle(it.crack(V), 2, 0.02);
    if (was < joy && this.whole >= joy) {
      it.heart(V);
      c.audio.ding();
      c.sprites.emit('ring', V, { size: 0.3, grow: 2, life: 0.5, color: [1, 0.92, 0.6] });
      c.sprites.hearts(V, 4);
      if (c.all.some((o) => o.open)) c.pet.do('proud');
    }
    it.mend(this.whole);
    if (this.whole >= 1) for (const p of this.pieces) p.body.show(false);
  }

  dispose(): void {
    for (const s of this.shelves) s.dispose();
    this.it.dispose();
  }
}
