// The thirteen kinds of pet in the order of src/data/species.ts, with nothing but a leaf on a foot: only the face is looked at.
import { COATS } from '../../src/data/coats';
import type { LevelDef, PetId } from '../../src/data/levels';
import { SPECIES } from '../../src/data/species';

(globalThis as { __COATS__?: unknown }).__COATS__ = COATS; // COATS=1 in tests/qa/faces.mjs

export const TRIAL: readonly LevelDef[] = (Object.keys(SPECIES) as PetId[]).map((pet) => ({
  pet, name: pet, coat: Object.keys(COATS[pet])[0], accessory: 'acc_bow', drain: 0,
  story: { chapter: 0, call: pet, hello: pet, ending: pet },
  quests: [{ text: 'Pick off the leaf', icon: 'leaf', ids: [0] }],
  visits: [{ station: 'clinic', tray: ['tweezers', 'bandage'], ailments: [{ type: 'leaf', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }] }],
}));
