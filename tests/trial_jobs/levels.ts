// Levels to try the small care jobs of src/play/jobs on, each on more than one kind of pet where that makes sense. Not part of
// the game: see vite.config.mjs.
import type { AilmentDef, LevelDef, PetId, QuestDef, StationId, ToolId } from '../../src/data/levels';

type Made = [ailments: AilmentDef[], quests: QuestDef[]];

export function level(pet: PetId, coat: string, name: string, station: StationId, tray: ToolId[], [ailments, quests]: Made): (i: number) => LevelDef {
  return (i) => ({
    pet, name, coat, accessory: (['acc_bow', 'acc_collar', 'acc_flower', 'acc_leafhat', 'acc_crown', 'acc_partyhat'] as const)[i % 6], drain: 0.004,
    story: { chapter: 0, call: `${name} needs you!`, hello: `Poor ${name}! Can you help?`, ending: `Hooray! ${name} feels fine again.` },
    quests, visits: [{ station, tray, ailments }],
  });
}

export const one = (text: string, ...ailments: AilmentDef[]): Made => [ailments, [{ text, icon: ailments[0].type, ids: ailments.map((_, i) => i) }]];

const bucket: AilmentDef = { type: 'stuck', part: 'head', dir: [0, 0.8, 0.6] };

const sand = (part: 'ear_L' | 'ear_R'): AilmentDef => ({ type: 'sand_ear', part, dir: [0, 0.2, 0.98] });

const ice: AilmentDef = { type: 'ice', part: 'body', dir: [0, 0, 1] };

const quill = (part: 'head' | 'body', dir: [number, number, number], look: AilmentDef['look']): AilmentDef => ({ type: 'quill', part, dir, look });

const shed: AilmentDef = { type: 'shed', part: 'body', dir: [0, 0, 1] };

export const TRIAL: readonly LevelDef[] = [
  // 1-3: the bucket
  level('kitten', 'gray_tabby', 'Smokey', 'spa', ['tweezers', 'glove'], [
    [{ type: 'leaf', part: 'leg_L', dir: [0.35, 0.4, 0.85] }, { type: 'leaf', part: 'leg_R', dir: [-0.35, 0.4, 0.85] }, bucket],
    [{ text: 'Pick off the leaves', icon: 'leaf', ids: [0, 1] }, { text: 'Free him from the bucket', icon: 'stuck', ids: [2] }],
  ]),
  level('puppy', 'cream', 'Sunny', 'spa', ['glove'], one('Free him from the bucket', bucket)),
  level('golden', 'red', 'Biscuit', 'spa', ['glove'], one('Free him from the bucket', bucket)),
  // 4-6: sand in the ears, standing and hanging ones
  level('bunny', 'agouti', 'Clover', 'clinic', ['glove'], one('Pour the sand out', sand('ear_L'), sand('ear_R'))),
  level('puppy', 'cream', 'Sunny', 'clinic', ['glove'], one('Pour the sand out', sand('ear_L'), sand('ear_R'))),
  level('golden', 'red', 'Biscuit', 'clinic', ['glove'], one('Pour the sand out', sand('ear_R'))),
  // 7-8: ice around the paws
  level('golden', 'cream', 'Biscuit', 'clinic', ['dryer'], one('Free his frozen feet', ice)),
  level('panda', 'classic', 'Bao', 'clinic', ['dryer'], one('Free his frozen feet', ice)),
  // 9: things on the spines, the places of level 20
  level('hedgehog', 'brown', 'Pip', 'clinic', ['tweezers'], one('Clear her busy spikes',
    quill('head', [-0.75, 0.6, 0.3], 'apple'), quill('head', [0, 0.95, 0.3], 'paper'), quill('head', [0.75, 0.6, 0.3], 'leaf'),
    quill('body', [-0.95, 0.1, 0.3], 'leaf'), quill('body', [0.95, 0.1, 0.3], 'apple'))),
  // 10-11: moulting
  level('golden', 'red', 'Biscuit', 'clinic', ['brush'], one('Tidy his loose fur', shed)),
  level('puppy', 'cream', 'Sunny', 'clinic', ['brush'], one('Tidy her loose fur', shed)),
].map((make, i) => make(i));
