// What differs from one kind of pet to the next in acting. Sizes are never here: they are measured from the model.
import type { PetId } from './levels';

/** How it celebrates. Angles in radians; whatever is 0 stays still. */
export interface Cheer {
  /** Swings (or jumps) per second. */
  beat: number;
  /** Which front legs go up. Animals that sit on them keep one down; a leg in a cast never goes up. */
  paws: 'none' | 'one' | 'both';
  /** How high they go and how far they swing. */
  lift: number;
  swing: number;
  /** The whole body leans from side to side. */
  sway: number;
  /** The head tilts to one side, waits, and tilts to the other. */
  tilt: number;
  /** The rump goes with the tail. */
  rump: number;
  /** Height of the jumps, and the little turn in the air. */
  hop: number;
  twist: number;
  /** Chest down, rump up: "play with me!", then it sits up again. */
  bow: number;
  /** The tail: how far it swings, how often, how high it stands. */
  wag: number;
  wagHz: number;
  tailUp: number;
  /** Opens its eyes wide and shuts them slowly, the way a cat smiles; the others beam all the time. */
  slowBlink: boolean;
}

export interface Species {
  /** How much further the brows slant to look sad rather than cross. */
  brow: number;
  /** Saddest moods that bring tears: 0 only the lowest, 1 the two lowest. */
  tears: number;
  cheer: Cheer;
}

const STILL: Cheer = { beat: 1.1, paws: 'none', lift: 0, swing: 0, sway: 0, tilt: 0, rump: 0, hop: 0, twist: 0, bow: 0, wag: 0.4, wagHz: 3, tailUp: 0, slowBlink: false };

export const SPECIES: Record<PetId, Species> = {
  // Shakes hands, wagging so hard that the whole rump goes along
  puppy: { brow: 1, tears: 0, cheer: { ...STILL, beat: 2.2, paws: 'one', lift: 0.95, swing: 0.2, rump: 0.07, wag: 0.75, wagHz: 4.4, tailUp: 0.25 } },
  // All rump and curly tail, head to one side and to the other
  pug: { brow: 1, tears: 0, cheer: { ...STILL, beat: 0.8, tilt: 0.24, rump: 0.16, wag: 0.5, wagHz: 3.2 } },
  // One paw waves, the tail stands straight up
  kitten: { brow: 1, tears: 0, cheer: { ...STILL, beat: 1.7, paws: 'one', lift: 1.3, swing: 0.32, wag: 0.14, wagHz: 1.2, tailUp: 0.8, slowBlink: true } },
  // Jumps on the spot
  bunny: { brow: 1, tears: 0, cheer: { ...STILL, beat: 1.55, hop: 0.17, twist: 0.3 } },
  // The only one with both arms up
  panda: { brow: 1.4, tears: 1, cheer: { ...STILL, beat: 1.15, paws: 'both', lift: 1.25, swing: 0.35, sway: 0.08 } },
  // Down on its chest with the tail going, then up
  fox: { brow: 1, tears: 0, cheer: { ...STILL, bow: 0.6, rump: 0.05, wag: 0.85, wagHz: 2.6, tailUp: 0.5 } },
};

/** Whose model a pet borrows while its own GLB is not in src/assets/pets yet. */
export const BORROWS: Partial<Record<PetId, PetId>> = { pug: 'puppy', fox: 'kitten' };
