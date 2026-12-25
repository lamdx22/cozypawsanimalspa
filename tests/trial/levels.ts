// Levels to try the light puzzles on, every kind and grade on a pale and on a dark coat. Not part of the game: see vite.config.mjs.
import type { AilmentDef, LevelDef, PetId, QuestDef, StationId, ToolId } from '../../src/data/levels';
import type { Hard } from '../../src/data/puzzles';

const vines = (hard: Hard): AilmentDef => ({ type: 'vines', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'vines', hard } });

function level(i: number, pet: PetId, coat: string, name: string, call: string, hello: string, station: StationId, tray: ToolId[], ailments: AilmentDef[], quests: QuestDef[]): LevelDef {
  return {
    pet, name, coat, accessory: (['acc_bow', 'acc_collar', 'acc_flower', 'acc_leafhat', 'acc_crown', 'acc_partyhat'] as const)[i % 6], drain: 0.004,
    story: { chapter: i < 6 ? 0 : 1, call, hello, ending: `Hooray! ${name} feels fine again.` },
    quests, visits: [{ station, tray, ailments }],
  };
}

const free = (name: string): QuestDef[] => [{ text: `Set ${name} free`, icon: 'vines', ids: [0] }];

export const TRIAL: readonly LevelDef[] = [
  level(0, 'puppy', 'gold', 'Biscuit', 'Biscuit hid in the ivy. Now the ivy holds him tight!', 'Which vine is on top? Pull that one!', 'clinic', ['tweezers'], [vines(1)], free('Biscuit')),
  level(1, 'panda', 'classic', 'Momo', 'Momo rolled in the reeds and cannot get out!', 'Look which one lies on top.', 'spa', ['tweezers'], [vines(2)], free('Momo')),
  level(2, 'puppy', 'cream', 'Sunny', 'Sunny ran into the party lights. What a knot!', 'So many! Find the top one first.', 'clinic', ['tweezers'], [vines(3)], free('Sunny')),
  level(3, 'panda', 'snow', 'Pepper', 'Pepper slept in a vine. It woke up first!', 'Which vine is on top? Pull that one!', 'clinic', ['tweezers'], [vines(1)], free('Pepper')),
  level(4, 'puppy', 'chocolate', 'Brownie', 'Brownie dug up a whole bush, and it hugged him back.', 'Look which one lies on top.', 'clinic', ['tweezers'], [vines(2)], free('Brownie')),
  level(5, 'panda', 'cocoa', 'Bamboo', 'Bamboo climbed the lamp post and took the lights along.', 'So many! Find the top one first.', 'clinic', ['tweezers'], [vines(3)], free('Bamboo')),
  // With other jobs in the same visit, as docs/M10_LEVELS.md has them (levels 9, 18 and 24)
  level(6, 'kitten', 'gray_tabby', 'Domino', 'Domino hid in a hollow log full of fleas. The vines hugged him tight!', 'All tied up! Which vine is on top?', 'clinic', ['tweezers', 'bandage'], [
    vines(1),
    { type: 'flea', part: 'head', dir: [-0.45, 0.76, 0.48] },
    { type: 'scratch', part: 'body', dir: [0, 0.15, 1] },
    { type: 'scratch', part: 'leg_R', dir: [-0.35, 0.4, 0.85] },
    { type: 'flea', part: 'arm_R', dir: [0, 0.1, 1], appears: 0 },
  ], [
    { text: 'Untangle the vines', icon: 'vines', ids: [0] },
    { text: 'Help the flea go home', icon: 'flea', ids: [1] },
    { text: 'Cover the scratches', icon: 'scratch', ids: [2, 3] },
    { text: 'One more flea!', icon: 'flea', ids: [4] },
  ]),
  level(7, 'panda', 'cream', 'Momo', 'Momo has the last map piece! She rolled in the beach grass with it.', 'All rolled up! Which grass is on top?', 'spa', ['tweezers', 'shower', 'brush'], [
    vines(2),
    { type: 'burr', part: 'ear_R', dir: [0, 0.2, 0.98] },
    { type: 'burr', part: 'arm_L', dir: [0, 0.1, 1] },
    { type: 'burr', part: 'leg_R', dir: [0, 0, 1] },
    { type: 'tangle', part: 'head', dir: [0.45, 0.76, 0.48] },
    { type: 'tangle', part: 'leg_L', dir: [0, 0, 1] },
  ], [
    { text: 'Untangle the beach grass', icon: 'vines', ids: [0] },
    { text: 'Pull off the burrs', icon: 'burr', ids: [1, 2, 3] },
    { text: 'Smooth her messy fur', icon: 'tangle', ids: [4, 5] },
  ]),
  level(8, 'puppy', 'cream', 'Sunny', 'Sunny pulled the parade cart. Downhill. Very, very fast!', 'Is that Sunny or a string of lights?', 'clinic', ['tweezers', 'icepack', 'cotton', 'ointment', 'bandage'], [
    vines(3),
    { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] },
    { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85] },
  ], [
    { text: 'Untangle the lights', icon: 'vines', ids: [0] },
    { text: 'Cool the sore bump', icon: 'bump', ids: [1] },
    { text: 'Care for the scrape', icon: 'cut', ids: [2] },
  ]),
];
