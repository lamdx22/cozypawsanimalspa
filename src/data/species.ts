// What differs from one kind of pet to the next in acting. Sizes are never here: they are measured from the model.
import type { Hide } from '../pet/hide';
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

/** Angles of a sad face in degrees, for the left side; the right one mirrors them. */
export interface SadFace {
  /** How far the upper lid comes down, and how far it hangs outwards. */
  lid: readonly [x: number, z: number];
  /** Slanted eyes: a lid that comes down over them looks cross. It hangs outwards by this much more once it is half way. */
  shut?: number;
  brow: number;
  /** Brows modelled with the inner end down look cross whatever the mood: this turn lays them level, in every mood. */
  level?: number;
  /** Thin tufts for brows say nothing on a phone: this many times as big, and with this share of their light left, in every mood. */
  bold?: number;
  ink?: number;
  /** On a long snout the corners of the sad mouth lie far back, and seen from above they look like a smile. Below 0 tips them down;
   *  a little above 0 sinks them into the cheeks, and a small pout is left. */
  pout?: number;
  ear: readonly [x: number, y: number, z: number];
}

export interface Species {
  /** The kind of coat. Until its model says which way the hair lies a pet is plush whatever stands here: see pet/hide.ts. */
  hide: Hide;
  /** Pets with a real face. The others have the round eyes and the drawn brows of a soft toy, and the angles in pet/pet.ts. */
  sad?: SadFace;
  /** The tail swings no further than this, radians: it lies around the feet or against the rump. */
  tail?: number;
  /** A front leg goes up no further than this, radians: it stands on them. */
  paw?: number;
  /** Its front legs are wings: they go out to the sides, and both beat together. */
  wings?: boolean;
  /** The locks over its eyes are cut from the start. Their job comes later: take this out and they hang down again. */
  cropped?: boolean;
  /** How much further the brows slant to look sad rather than cross. */
  brow: number;
  /** Saddest moods that bring tears: 0 only the lowest, 1 the two lowest. */
  tears: number;
  cheer: Cheer;
}

const STILL: Cheer = { beat: 1.1, paws: 'none', lift: 0, swing: 0, sway: 0, tilt: 0, rump: 0, hop: 0, twist: 0, bow: 0, wag: 0.4, wagHz: 3, tailUp: 0, slowBlink: false };

export const SPECIES: Record<PetId, Species> = {
  // Shakes hands, wagging so hard that the whole rump goes along
  puppy: { hide: 'plush', brow: 1, tears: 0, cheer: { ...STILL, beat: 2.2, paws: 'one', lift: 0.95, swing: 0.2, rump: 0.07, wag: 0.75, wagHz: 4.4, tailUp: 0.25 } },
  // All rump and curly tail, head to one side and to the other
  pug: { hide: 'velvet', brow: 1, tears: 0, sad: { lid: [12, -18], brow: -30, ear: [10, 0, -6] }, cheer: { ...STILL, beat: 0.8, tilt: 0.24, rump: 0.16, wag: 0.5, wagHz: 3.2 } },
  // One paw waves, the tail stands straight up
  kitten: { hide: 'plush', brow: 1, tears: 0, cheer: { ...STILL, beat: 1.7, paws: 'one', lift: 1.3, swing: 0.32, wag: 0.14, wagHz: 1.2, tailUp: 0.8, slowBlink: true } },
  // Jumps on the spot
  bunny: { hide: 'plush', brow: 1, tears: 0, cheer: { ...STILL, beat: 1.55, hop: 0.17, twist: 0.3 } },
  // The only one with both arms up
  panda: { hide: 'plush', brow: 1.4, tears: 1, cheer: { ...STILL, beat: 1.15, paws: 'both', lift: 1.25, swing: 0.35, sway: 0.08 } },
  // Down on its chest with the tail going, then up
  fox: {
    hide: 'groomed', brow: 1, tears: 0, sad: { lid: [2, 6], shut: -36, brow: -55, level: -45, bold: 1.7, ink: 0.5, pout: -18, ear: [14, 32, -54] }, tail: 0.17,
    cheer: { ...STILL, bow: 0.6, rump: 0.05, wag: 0.17, wagHz: 2.6 },
  },
  // Sits on straight front legs: a paw to shake, and the tail sweeps the floor
  golden: {
    hide: 'groomed', brow: 1, tears: 0, sad: { lid: [6, -28], brow: -40, level: -52, bold: 1.6, ink: 0.5, pout: 7, ear: [0, 0, 0] }, tail: 0.42, paw: 0.62,
    cheer: { ...STILL, beat: 2, paws: 'one', lift: 0.42, swing: 0.1, tilt: 0.12, rump: 0.05, wag: 0.42, wagHz: 4.2 },
  },
  // Too dignified to wave: shuts its eyes slowly and leans into it
  tabby: {
    hide: 'groomed', brow: 1, tears: 0, sad: { lid: [6, 0], brow: -34, level: -60, bold: 1.7, ink: 0.45, ear: [8, 22, -42] }, tail: 0.21, paw: 0.4,
    cheer: { ...STILL, beat: 0.9, tilt: 0.2, sway: 0.03, wag: 0.21, wagHz: 0.9, slowBlink: true },
  },
  // All four feet off the ground
  lamb: { hide: 'curly', brow: 1, tears: 0, sad: { lid: [10, -24], brow: -32, level: -52, bold: 1.6, ink: 0.5, ear: [6, 0, -26] }, paw: 0.3, cheer: { ...STILL, beat: 1.8, hop: 0.13, twist: 0.12, wag: 0.5, wagHz: 6 } },
  // Rocks from side to side like a ball
  hedgehog: { hide: 'spines', brow: 1, tears: 0, sad: { lid: [6, -12], brow: -36, level: -58, bold: 2.1, ink: 0.5, pout: -13, ear: [8, 0, -14] }, cheer: { ...STILL, beat: 1.5, paws: 'both', lift: 0.7, swing: 0.25, sway: 0.13 } },
  // Slowly, from one side to the other
  turtle: { hide: 'skin', brow: 1, tears: 1, sad: { lid: [8, -24], brow: -42, level: -12, bold: 1.6, ink: 0.5, ear: [0, 0, 0] }, paw: 0.35, cheer: { ...STILL, beat: 0.6, tilt: 0.2, sway: 0.07, wag: 0.3, wagHz: 1.4 } },
  // Flaps and hops
  penguin: { hide: 'down', brow: 1, tears: 0, sad: { lid: [5, -8], brow: -48, level: -12, bold: 1.6, ink: 0.5, ear: [0, 0, 0] }, wings: true, cheer: { ...STILL, beat: 2.6, paws: 'both', lift: 0.75, swing: 0.9, hop: 0.07, sway: 0.05 } },
  // The whole curtain of hair swings
  shihtzu: { hide: 'long', brow: 1, tears: 0, sad: { lid: [10, -22], brow: -36, level: -56, bold: 1.5, ink: 0.4, ear: [6, 0, 5] }, cropped: true, cheer: { ...STILL, beat: 1.2, tilt: 0.16, sway: 0.09, rump: 0.08, wag: 0.6, wagHz: 3.4 } },
};
