// The two prints of a rescue, taken from the game itself: the pet as it came in, and the pet as it goes home.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { levelBus } from '../data/events';
import type { Stage } from '../core/stage';
import type { Level } from '../level';
import type { Toolbox } from '../tools/toolbox';
import { snapshot, type Picture } from './photo';

const V = new Vector3();
/** Pixels across, sharp enough for a print on a phone with three pixels to the point. */
const WIDE = 320;
/** A blink or a jump may hold the first print back this long. */
const PATIENCE = 0.6;

class Print {
  readonly picture: Promise<Picture>;
  taken = false;
  private done!: (p: Picture) => void;

  constructor() {
    this.picture = new Promise((done) => { this.done = done; });
  }

  fill(p: Picture): void {
    this.taken = true;
    this.done(p);
  }
}

export class Prints {
  before = new Print();
  after = new Print();
  private readonly stage: Stage;
  private readonly box: Toolbox;
  private waited = 0;
  private left = 0;

  constructor(stage: Stage, box: Toolbox, level: () => Level | null) {
    this.stage = stage;
    this.box = box;
    levelBus.on('open', () => {
      this.before = new Print();
      this.after = new Print();
      this.waited = 0;
    });
    levelBus.on('phase', ({ phase }) => {
      const now = level();
      if (!now) return;
      if (phase === 'care') this.update(now, 0);
      if (phase !== 'won') return;
      this.left = B.WIN_PRESENT_SEC + B.AFTER_PRINT_SEC;
      if (this.before.taken) return;
      // Won in the same breath as it began: the wounds are still there, in this very moment.
      now.pet.air = 0;
      now.pet.update(0.0001);
      this.before.fill(this.shoot(now));
    });
    // The player did not wait: the present falls now, and the print follows as soon as it is on.
    levelBus.on('card', () => { this.left = Math.min(this.left, B.AFTER_PRINT_SEC); });
  }

  /** Once a frame, after everything has moved. */
  update(level: Level, dt: number): void {
    const { phase, pet } = level;
    if (phase === 'care' && !this.before.taken) {
      this.waited += dt;
      if ((pet.air === 0 && pet.awake) || this.waited > PATIENCE) this.before.fill(this.shoot(level));
    } else if (phase === 'won' && !this.after.taken && (this.left -= dt) <= 0) this.after.fill(this.shoot(level));
  }

  /** Draws the scene without the tool and copies a square around the pet, in one go: a frame later the canvas is empty. */
  private shoot({ pet }: Level): Picture {
    const { stage, box } = this, { top, half } = pet.model, hand = box.group.visible;
    box.group.visible = false;
    stage.render();
    box.group.visible = hand;
    const w = stage.width, h = stage.height, room = top + 0.3; // a hat fits in
    const px = stage.pxPerUnit(V.set(0, top * 0.5, 0)), size = Math.min(w, h, Math.max(half * 2 + 0.1, room) * px);
    const { x, y } = stage.toScreen(V.set(0, room - 0.02, 0), V);
    const inside = (at: number, all: number) => Math.max(0, Math.min(all - size, at));
    return snapshot(stage.canvas, { x: inside(x * w - size / 2, w), y: inside(y * h, h), width: size, height: size }, WIDE);
  }
}
