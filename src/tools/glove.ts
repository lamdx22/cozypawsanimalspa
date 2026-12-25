// The soft glove. What it takes hold of brings its own rules (play/jigsaw.ts); on the pet itself it only strokes.
import type { Ailment } from '../pet/ailments';
import type { Care, ToolAction, Touch } from './types';

export class Glove implements ToolAction {
  /** An empty hand at the hole. */
  work(c: Care, _t: Touch, _reach: readonly Ailment[]): boolean {
    c.pet.hold = 'pet';
    c.puzzle?.board.ask?.();
    return false;
  }

  idle(c: Care): void {
    c.pet.hold = 'pet';
  }
}
