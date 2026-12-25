// A bath for the kinds of pet that have none in the levels of today, or only a spot to rinse: does a whole-body wash work on
// their shape too? Like tests/trial_jobs none of it can end up in dist/.
import { COATS } from '../../src/data/coats';
import type { LevelDef, PetId } from '../../src/data/levels';

const PETS: readonly PetId[] = ['turtle', 'penguin', 'hedgehog', 'fox', 'lamb', 'golden', 'tabby', 'shihtzu', 'pug', 'kitten'];

export const TRIAL: readonly LevelDef[] = PETS.map((pet) => ({
  pet, name: pet, coat: Object.keys(COATS[pet])[0], accessory: 'acc_bow', drain: 0,
  story: { chapter: 0, call: pet, hello: pet, ending: pet },
  quests: [{ text: 'Get the thick mud off', icon: 'mud', ids: [1] }, { text: 'Wash all over', icon: 'bath', ids: [0] }],
  visits: [{
    station: 'spa', tray: ['scrubber', 'sponge', 'shower', 'dryer'],
    ailments: [{ type: 'bath', part: 'body', dir: [0, 0, 1] }, { type: 'mud', part: 'body', dir: [0, -0.2, 1] }],
  }],
}));
