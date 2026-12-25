// Levels to try the light puzzles on, every kind and grade on a pale and on a dark coat. Not part of the game: see vite.config.mjs.
import type { AilmentDef, LevelDef, PetId, QuestDef, StationId, ToolId, VisitDef } from '../../src/data/levels';
import type { Hard } from '../../src/data/puzzles';

const vines = (hard: Hard): AilmentDef => ({ type: 'vines', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'vines', hard } });

const germ = (type: 'fever' | 'tummy', hard: Hard): AilmentDef => ({
  type, part: type === 'fever' ? 'head' : 'body', dir: type === 'fever' ? [0, 0.8, 0.6] : [0.15, -0.1, 1], puzzle: { kind: 'germ', hard },
});

function level(i: number, pet: PetId, coat: string, name: string, call: string, hello: string, station: StationId, tray: ToolId[], ailments: AilmentDef[], quests: QuestDef[], then: VisitDef[] = [], twist?: LevelDef['story']['twist']): LevelDef {
  return {
    pet, name, coat, accessory: (['acc_bow', 'acc_collar', 'acc_flower', 'acc_leafhat', 'acc_crown', 'acc_partyhat'] as const)[i % 6], drain: 0.004,
    story: { chapter: i < 6 ? 0 : 1, call, hello, twist, ending: `Hooray! ${name} feels fine again.` },
    quests, visits: [{ station, tray, ailments }, ...then],
  };
}

const free = (name: string): QuestDef[] => [{ text: `Set ${name} free`, icon: 'vines', ids: [0] }];

// The two kinds take turns. With other jobs in the same visit, as docs/M10_LEVELS.md has them: 9 (its level 9), 12 (12), 16 (18), 14 (24)
// New ones go to the end: people who play these know them by their numbers.
export const TRIAL: readonly LevelDef[] = [
  // Levels 10 and 25 of docs/M10_LEVELS.md; in the second a cut stands in for the ribbon, which is not made yet.
  level(3, 'lamb', 'blackface', 'Daisy', 'Daisy squeezed under an old wooden fence. It was a very tight fit.', 'So much wool! And something in it pokes.', 'spa', ['clipper', 'tweezers', 'bandage'], [
    { type: 'fleece', part: 'body', dir: [0, 0, 1] },
    { type: 'splinter', part: 'body', dir: [-0.57, -0.21, 0.79], found: true, appears: 0 },
    { type: 'splinter', part: 'body', dir: [0.4, -0.21, 0.89], found: true, appears: 0 },
    { type: 'splinter', part: 'body', dir: [0.79, -0.41, 0.46], found: true, appears: 0 },
    { type: 'scratch', part: 'body', dir: [-0.19, -0.41, 0.89], appears: 0 },
  ], [
    { text: 'Give Daisy a haircut', icon: 'fleece', ids: [0] },
    { text: 'Pull the splinters out', icon: 'splinter', ids: [1, 2, 3] },
    { text: 'Cover the scratch', icon: 'scratch', ids: [4] },
  ], [], { at: 1, say: 'Look, splinters! So that was the poking.' }),
  level(5, 'lamb', 'cream', 'Snowball', 'A light blinks on Snowy Hill! Snowball went to see. Her sled hit a fence.', 'Brrr! That was a bumpy ride.', 'spa', ['tweezers', 'clipper'], [
    { type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98] },
    { type: 'leaf', part: 'ear_R', dir: [0, 0.2, 0.98] },
    { type: 'fleece', part: 'body', dir: [0, 0, 1] },
  ], [
    { text: 'Pick off the leaves', icon: 'leaf', ids: [0, 1] },
    { text: 'Give her a haircut', icon: 'fleece', ids: [2] },
    { text: 'Care for the long scrape', icon: 'cut', ids: [3] },
    { text: 'Cover the scratch', icon: 'scratch', ids: [4] },
  ], [{ station: 'clinic', tray: ['cotton', 'ointment', 'bandage'], ailments: [
    { type: 'cut', part: 'body', dir: [-0.4, -0.21, 0.89], appears: 2 },
    { type: 'scratch', part: 'body', dir: [0.79, -0.41, 0.46], appears: 2 },
  ] }], { at: 3, say: 'Oh! A long scrape under all that wool.' }),
  level(0, 'puppy', 'gold', 'Biscuit', 'Biscuit hid in the ivy. Now the ivy holds him tight!', 'Which vine is on top? Pull that one!', 'clinic', ['tweezers'], [vines(1)], free('Biscuit')),
  level(1, 'panda', 'classic', 'Poppy', 'Poppy sneezed so hard that her hat flew off!', 'Oh dear, she feels hot!', 'clinic', ['thermometer', 'magnifier', 'syrup'], [germ('fever', 1)], [{ text: 'Bring down her fever', icon: 'fever', ids: [0] }]),
  level(2, 'puppy', 'chocolate', 'Brownie', 'Brownie dug up a whole bush, and it hugged him back.', 'Look which one lies on top.', 'clinic', ['tweezers'], [vines(2)], free('Brownie')),
  level(3, 'panda', 'cocoa', 'Bean', 'Bean ate a snowman. All of it!', 'Listen! Something is in there.', 'clinic', ['stethoscope', 'magnifier', 'syrup'], [germ('tummy', 2)], [{ text: 'Help her sore tummy', icon: 'tummy', ids: [0] }]),
  level(4, 'puppy', 'cream', 'Sunny', 'Sunny ran into the party lights. What a knot!', 'So many! Find the top one first.', 'clinic', ['tweezers'], [vines(3)], free('Sunny')),
  level(5, 'panda', 'classic', 'Dot', 'Dot danced in the rain all night long.', 'Oh dear, so hot! Count the dots.', 'clinic', ['thermometer', 'magnifier', 'syrup'], [germ('fever', 2)], [{ text: 'Bring down her fever', icon: 'fever', ids: [0] }]),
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
  level(7, 'puppy', 'cream', 'Truffle', 'Truffle played in the snow all day long.', 'Which germ is it? Count the dots!', 'clinic', ['icepack', 'thermometer', 'magnifier', 'syrup', 'bandage'], [
    germ('fever', 2),
    { type: 'bump', part: 'arm_L', dir: [0, 0.1, 1] },
    { type: 'scratch', part: 'leg_R', dir: [-0.35, 0.4, 0.85] },
  ], [
    { text: 'Bring down his fever', icon: 'fever', ids: [0] },
    { text: 'Cool the sore bump', icon: 'bump', ids: [1] },
    { text: 'Cover the scratch', icon: 'scratch', ids: [2] },
  ]),
  level(8, 'panda', 'cocoa', 'Bamboo', 'Bamboo climbed the lamp post and took the lights along.', 'So many! Find the top one first.', 'clinic', ['tweezers'], [vines(3)], free('Bamboo')),
  level(9, 'puppy', 'gold', 'Waffle', 'Waffle hid in the berry patch. Then he ate the berry patch.', 'His tummy makes funny sounds!', 'clinic', ['stethoscope', 'magnifier', 'syrup'], [germ('tummy', 1)], [
    { text: 'Help his sore tummy', icon: 'tummy', ids: [0] },
    { text: 'Pick out the leaves', icon: 'leaf', ids: [1, 2] },
  ], [{ station: 'spa', tray: ['tweezers'], ailments: [{ type: 'leaf', part: 'ear_L', dir: [0, 0.2, 0.98] }, { type: 'leaf', part: 'arm_R', dir: [0, 0.1, 1] }] }]),
  level(10, 'panda', 'classic', 'Momo', 'Momo rolled in the reeds and cannot get out!', 'Look which one lies on top.', 'spa', ['tweezers'], [vines(2)], free('Momo')),
  level(11, 'puppy', 'cream', 'Sunny', 'Sunny pulled the parade cart. Downhill. Very, very fast!', 'Is that Sunny or a string of lights?', 'clinic', ['tweezers', 'icepack', 'cotton', 'ointment', 'bandage'], [
    vines(3),
    { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] },
    { type: 'cut', part: 'leg_L', dir: [0.35, 0.4, 0.85] },
  ], [
    { text: 'Untangle the lights', icon: 'vines', ids: [0] },
    { text: 'Cool the sore bump', icon: 'bump', ids: [1] },
    { text: 'Care for the scrape', icon: 'cut', ids: [2] },
  ]),
  level(12, 'panda', 'snow', 'Pepper', 'Pepper slept in a vine. It woke up first!', 'Which vine is on top? Pull that one!', 'clinic', ['tweezers'], [vines(1)], free('Pepper')),
  level(13, 'panda', 'cream', 'Momo', 'Momo has the last map piece! She rolled in the beach grass with it.', 'All rolled up! Which grass is on top?', 'spa', ['tweezers', 'shower', 'brush'], [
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
  // Level 15 of docs/M10_LEVELS.md
  level(0, 'turtle', 'sea', 'Brownie', 'Brownie ran after the crab. Slowly. Then came a slippery rock!', 'Bonk! Three bits of shell popped off.', 'clinic', ['glove', 'icepack', 'cotton', 'ointment', 'bandage'], [
    { type: 'shell', part: 'body', dir: [0, 0, 1], puzzle: { kind: 'shell', hard: 1 } },
    { type: 'bump', part: 'head', dir: [0, 0.8, 0.6] },
    { type: 'cut', part: 'arm_L', dir: [0, 0.1, 1] },
  ], [
    { text: 'Put the shell together', icon: 'shell', ids: [0] },
    { text: 'Cool the sore bump', icon: 'bump', ids: [1] },
    { text: 'Care for the scrape', icon: 'cut', ids: [2] },
  ]),
  // Level 21
  level(3, 'penguin', 'gray', 'Bobo', 'Bobo drummed on the merry-go-round. Round, round, round, SPLASH!', 'That duck pond was muddy!', 'clinic', ['xray', 'glove', 'wrap'], [
    { type: 'fracture', part: 'arm_L', dir: [0, 0.1, 1], puzzle: { kind: 'bones', hard: 2 } },
  ], [
    { text: 'Help his hurt wing', icon: 'fracture', ids: [0] },
  ]),
  // Level 30, without its bath
  level(4, 'puppy', 'red', 'Lucky', 'The light is here! L. is for Lucky! He walked all night to see Quack.', 'Lucky! My oldest friend! Come in!', 'clinic', ['cotton', 'ointment', 'bandage', 'glove'], [
    { type: 'cut', part: 'arm_L', dir: [0, -0.6, 0.8] },
    { type: 'cut', part: 'arm_R', dir: [0, -0.6, 0.8] },
    { type: 'locket', part: 'body', dir: [0, 0.15, 1], puzzle: { kind: 'locket', hard: 3 } },
  ], [
    { text: 'Care for his sore paws', icon: 'cut', ids: [0, 1] },
    { text: 'Mend his heart locket', icon: 'locket', ids: [2] },
  ]),
  // Level 22
  level(2, 'pug', 'silver', 'Bean', 'Bean guarded the cupcake table. Now there are no cupcakes.', 'Itchy spots! Was it the berry cupcake?', 'clinic', ['ointment', 'bandage', 'thermometer', 'syrup'], [
    { type: 'rash', part: 'body', dir: [0.59, 0.41, 0.7], puzzle: { kind: 'mix', hard: 1 } },
    { type: 'rash', part: 'leg_L', dir: [0.35, 0.4, 0.85] },
    { type: 'rash', part: 'ear_R', dir: [0, 0.2, 0.98] },
    { type: 'fever', part: 'head', dir: [0, 0.8, 0.6] },
  ], [
    { text: 'Calm the itchy spots', icon: 'rash', ids: [0, 1, 2] },
    { text: 'Bring down his fever', icon: 'fever', ids: [3] },
  ]),
];
