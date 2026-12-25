// A care job with a look and a gesture of its own: a bucket to wiggle off, an ear to pour out. One file per job in this
// folder. The rules everybody shares (which tool fits, what a mistake costs, when a level is done) stay in level.ts.
import type { Vector3 } from 'three';
import type { Ailment } from '../../pet/ailments';
import type { Look } from '../../pet/looks';
import type { SkinHit } from '../../pet/pet';
import type { Care, ToolAction, Touch } from '../../tools/types';
import type { HandKind } from '../../ui/hand';

export interface Job extends Look {
  /** What the tool has to touch next, in the world. */
  at(out: Vector3): Vector3;
  /** Pixels from where the tool works to that, or null when it is out of reach. */
  reach(c: Care, t: Touch): number | null;
  /** The right tool is there. True when it did some good this frame. */
  work(c: Care, t: Touch, dt: number): boolean;
  /** For a tool held by its handle, which works beside the finger, not under it: whoever rubs the very spot with the finger and gets
   * nowhere has the place under the finger done as well. True when that did some good. */
  help?(c: Care, t: Touch, skin: () => SkinHit | null, dt: number): boolean;
  /** The finger has hold of it: the rest of this touch is for the job, wherever it goes. */
  readonly holding?: boolean;
  /** The finger is gone. */
  release?(c: Care): void;
  /** Every frame of its own visit. `inHand`: the player holds the tool it needs. */
  tick?(c: Care, dt: number, inHand: boolean): void;
  /** What to do now. Fills in the way of the tool, x, y, x, y... in CSS pixels: the teaching hand acts it out, the tests go along it. */
  show(c: Care, path: number[]): HandKind;
  /** 0..1 where in its rhythm it is, for a gesture that has to keep time with the pet. */
  beat?(): number;
  /** For the tests: what is still to be done, in one word each. */
  missing(): string[];
  dispose?(): void;
}

/** A tool that has nothing but jobs to do: glove, polishing pad, breathing mask. `play` is what it does where there is nothing to fix. */
export class JobTool implements ToolAction {
  private job: Job | null = null;
  private readonly play: (c: Care, t: Touch, dt: number) => void;
  /** None of them has anything to do in the air. */
  readonly beside?: ToolAction['beside'];

  constructor(play: (c: Care, t: Touch, dt: number) => void) {
    this.play = play;
  }

  get holding(): boolean {
    return this.job?.holding === true;
  }

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const { job } = reach[0];
    if (!job) { // broken in pieces: the glove itself has nothing to do there
      c.puzzle?.board.ask?.();
      return false;
    }
    if (this.job !== job) this.job?.release?.(c);
    this.job = job;
    return job.work(c, t, dt);
  }

  drag(c: Care, t: Touch, dt: number): boolean {
    return this.job!.work(c, t, dt);
  }

  idle(c: Care, t: Touch, dt: number): void {
    this.play(c, t, dt);
  }

  release(c: Care): void {
    this.job?.release?.(c);
    this.job = null;
  }
}

/** Tools that already have other things to do hand a job over to itself; what is left in the list is theirs. */
export function doJobs(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
  let good = false;
  for (const a of reach) if (a.job) good = a.job.work(c, t, dt) || good;
  return good;
}
