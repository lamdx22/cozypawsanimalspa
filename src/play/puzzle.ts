// What all light puzzles share (docs/M10_DESIGN.md section 2): time stands still while the player thinks, a mistake costs next to
// nothing, and whoever is stuck gets a hint, then a hand, then one wrong answer less. What is asked lives with the thing itself.
import type { Box2, Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { Hard, PuzzleKind } from '../data/puzzles';
import type { Ailment } from '../pet/ailments';

/** Something the player can choose. */
export interface Choice {
  readonly id: string;
  /** Right at this moment. */
  ok: boolean;
  /** Where to touch it, in the world. */
  at(out: Vector3): Vector3;
  /** The part of the screen where a finger takes it, CSS pixels: for what lies on a board. */
  area?(out: Box2): Box2;
  /** Where to take it from there, if it has to be moved. */
  to?(out: Vector3): Vector3;
}

/** The question itself: a knot of vines, a row of bottles. */
export interface Board {
  readonly kind: PuzzleKind;
  readonly hard: Hard;
  /** It stands before the pet and hides what else there is to do. */
  readonly front?: boolean;
  /** So many of its first steps are done each in a way of its own, 1 if not said: whoever meets this kind of puzzle for the first time is shown every one of them. */
  readonly ways?: number;
  /** What can be chosen now, wrong ones too. */
  choices(): readonly Choice[];
  /** The right step to do next. */
  next(): Choice | null;
  /** It stirs: "here". */
  nudge(c: Choice): void;
  /** A wrong one takes itself away. */
  drop(c: Choice): void;
  /** The magnifying glass rests on the sore place. */
  look?(dt: number): void;
  /** The teaching hand is showing this step. */
  act?(c: Choice): void;
  /** The right tool, but empty: what to do with it? */
  ask?(): void;
}

export class PuzzleRun {
  readonly a: Ailment;
  readonly board: Board;
  /** The player has had a first go at it. */
  started = false;
  solved = false;
  wrongs = 0;
  /** Right steps so far. */
  steps = 0;
  /** Seconds since something went right. */
  private quiet = 0;
  private again = 0;
  private cost = 0;
  /** Takes comfort away. */
  private readonly pay: (cost: number) => void;

  constructor(a: Ailment, board: Board, pay: (cost: number) => void) {
    this.a = a;
    this.board = board;
    this.pay = pay;
  }

  /** From the first touch until it is solved comfort does not run down. */
  get thinking(): boolean {
    return this.started && !this.solved;
  }

  /** Nothing has gone right for a while. */
  get stuck(): boolean {
    return this.quiet >= B.PUZZLE_NUDGE_SEC;
  }

  /** The step to do now is done in a way this puzzle has not shown yet. */
  get fresh(): boolean {
    return this.steps < (this.board.ways ?? 1);
  }

  touched(): void {
    this.started = true;
  }

  /** The player gets on with something else. */
  busy(): void {
    this.quiet = 0;
  }

  right(): void {
    this.touched();
    this.steps++;
    this.quiet = this.again = 0;
  }

  solve(): void {
    this.solved = true;
  }

  wrong(c: Choice): void {
    this.touched();
    this.wrongs++;
    const cost = Math.min(B.PUZZLE_WRONG, B.PUZZLE_WRONG_MAX - this.cost);
    if (cost > 1e-6) {
      this.cost += cost;
      this.pay(cost);
    }
    if (this.wrongs >= B.PUZZLE_DROP_AFTER) this.board.drop(c);
  }

  /** Counts while the puzzle is the job to do, and says what helps now. `taught`: the player has solved one of this kind before;
   * `lean`: only the hand got the last step done. */
  wait(dt: number, taught: boolean, lean: boolean): 'none' | 'nudge' | 'hand' {
    this.quiet += dt;
    if ((!taught && this.fresh) || this.quiet >= (lean ? B.HINT_LEAN_SEC : B.PUZZLE_HAND_SEC)) return 'hand';
    if (this.quiet < B.PUZZLE_NUDGE_SEC || (this.again -= dt) > 0) return 'none';
    this.again = B.PUZZLE_NUDGE_AGAIN_SEC;
    return 'nudge';
  }
}
