// What a level tells the rest of the game while it runs: the story UI, the quest list and the photos listen here.
// The level only reports. Nothing it does ever waits for a listener.
import type { AilmentType, StationId } from './levels';

export type LevelPhase = 'intro' | 'care' | 'move' | 'treat' | 'won' | 'lost';

export interface LevelEventMap {
  /** A level was laid out; the pet is on its way in and nothing can be touched yet. Always the first event of a run. */
  open: { index: number };
  /** Every change of phase, `won` and `lost` included. */
  phase: { phase: LevelPhase; from: LevelPhase | null };
  /** A visit can be played from now on. */
  visitStart: { visit: number; station: StationId };
  /** Its last ailment is done. A move to the next room follows unless `last`. */
  visitEnd: { visit: number; last: boolean };
  /** The bubbles start to sweep the screen. */
  moveStart: { from: StationId; to: StationId; seconds: number };
  /** The screen is covered and the room behind the bubbles has just been swapped. */
  moveCovered: { station: StationId };
  /** Hidden ailments (`appears`) pop up, all of them together. `twist.at` is one of `ids`. */
  appear: { ids: readonly number[]; after: number };
  /** One stage of one ailment is over; `stage` is the new one. */
  step: { id: number; type: AilmentType; stage: string };
  /** An ailment is completely healed. */
  done: { id: number; type: AilmentType };
  /** A wrong tool cost comfort. */
  wrong: { id: number; tool: string };
  /** The card with the stars (or the rest card) may come up now. */
  card: { phase: 'won' | 'lost'; stars: number };
  /** The level is gone from the stage: drop everything that belonged to it. */
  close: { index: number };
}

export type LevelEventName = keyof LevelEventMap;
type Fn<K extends LevelEventName> = (e: LevelEventMap[K]) => void;

class LevelBus {
  private readonly fns: { [K in LevelEventName]?: Set<Fn<K>> } = {};

  /** Returns the function that stops listening. */
  on<K extends LevelEventName>(name: K, fn: Fn<K>): () => void {
    const set = ((this.fns[name] as Set<Fn<K>> | undefined) ??= new Set<Fn<K>>() as never) as Set<Fn<K>>;
    set.add(fn);
    return () => void set.delete(fn);
  }

  emit<K extends LevelEventName>(name: K, e: LevelEventMap[K]): void {
    (this.fns[name] as Set<Fn<K>> | undefined)?.forEach((fn) => fn(e));
  }
}

export const levelBus = new LevelBus();
