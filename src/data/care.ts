// How each ailment is cured: its stages in order, each with the tool that ends it. Copied from docs/GDD.md section 5.
import type { AilmentDef, AilmentType, ToolId } from './levels';
import type { PuzzleKind } from './puzzles';

export type StageId =
  | 'dirty' | 'soapy' | 'wet' | 'mud' | 'caked' | 'sticky' | 'soft'
  | 'stuck' | 'covered' | 'sore' | 'tangled' | 'loose' | 'done'
  | 'grimy' | 'clean' | 'creamed' | 'stinger' | 'swollen' | 'itchy' | 'hurt' | 'cracked'
  | 'hot' | 'checked' | 'achy' | 'heard' | 'teary' | 'hidden' | 'found' | 'tied' | 'germy' | 'shaggy' | 'broken' | 'unmixed';
export type RubberTool = Exclude<ToolId, 'treat'>;
export type Verdict = 'V' | '-' | 'X';
export type Step = readonly [stage: Exclude<StageId, 'done' | 'covered'>, tool: RubberTool];

export const STEPS: Record<AilmentType, readonly Step[]> = {
  bath: [['dirty', 'sponge'], ['soapy', 'shower'], ['wet', 'dryer']],
  mud: [['mud', 'scrubber']],
  grime: [['caked', 'scrubber']],
  goo: [['sticky', 'shower'], ['soft', 'tweezers']],
  leaf: [['stuck', 'tweezers']],
  thorn: [['stuck', 'tweezers']],
  burr: [['stuck', 'tweezers']],
  scratch: [['sore', 'bandage']],
  tangle: [['tangled', 'brush']],
  flea: [['loose', 'tweezers']],
  cut: [['grimy', 'cotton'], ['clean', 'ointment'], ['creamed', 'bandage']],
  sting: [['stinger', 'tweezers'], ['swollen', 'icepack']],
  bump: [['swollen', 'icepack']],
  rash: [['itchy', 'ointment']],
  fracture: [['hurt', 'xray'], ['cracked', 'wrap']],
  fever: [['hot', 'thermometer'], ['checked', 'syrup']],
  tummy: [['achy', 'stethoscope'], ['heard', 'syrup']],
  red_eye: [['teary', 'eyedrops']],
  splinter: [['hidden', 'magnifier'], ['found', 'tweezers']],
  vines: [['tied', 'tweezers']],
  fleece: [['shaggy', 'clipper']],
  shell: [['broken', 'glove']],
  locket: [['broken', 'glove']],
};

/** Puzzles that are one more step of an ailment, and the tools it comes before: the medicine the germ asks for, the plaster cast, the
 * cream that has to be mixed first and until then is missing in the tube. */
const EXTRA: Partial<Record<PuzzleKind, { step: Step; before: readonly RubberTool[] }>> = {
  germ: { step: ['germy', 'magnifier'], before: ['syrup', 'ointment'] },
  bones: { step: ['broken', 'glove'], before: ['wrap'] },
  mix: { step: ['unmixed', 'ointment'], before: ['ointment'] },
};

/** The steps of one ailment of a level. A splinter the wool has given away needs no looking for. */
export function stepsOf(def: AilmentDef): readonly Step[] {
  const steps = def.found ? STEPS[def.type].slice(1) : STEPS[def.type], extra = def.puzzle && EXTRA[def.puzzle.kind];
  const at = extra ? steps.findIndex(([, tool]) => extra.before.includes(tool)) : -1;
  return at < 0 ? steps : [...steps.slice(0, at), extra!.step, ...steps.slice(at)];
}

/** Looking and listening never hurts, nor do clippers that only hum: harmless on every stage they do not end. */
export const EXAM: readonly RubberTool[] = ['xray', 'thermometer', 'stethoscope', 'magnifier', 'clipper'];

/** These hurt until they are healed: no smile before that. */
export const HURTS: readonly AilmentType[] = ['thorn', 'scratch', 'cut', 'sting', 'bump', 'fracture', 'fever', 'tummy', 'red_eye', 'splinter', 'vines', 'shell'];

/** What has a body to be seen: when it waits for the bath or lies under the wool, it comes to light bit by bit as they go. The rest shows
 * nothing on the coat, or hops out of it. */
export const SEEN: readonly AilmentType[] = ['cut', 'scratch', 'rash', 'bump', 'sting', 'splinter', 'thorn', 'red_eye'];

/** The tools of the bath. While the bath is not done, it alone decides whether one of them is wrong. */
export const WASH: readonly RubberTool[] = ['sponge', 'scrubber', 'shower', 'dryer'];

/** 'all': nothing is wrong there. */
export const HARMLESS: Partial<Record<StageId, readonly RubberTool[] | 'all'>> = {
  dirty: ['scrubber'],
  soapy: ['sponge', 'scrubber'],
  wet: ['shower', 'scrubber'],
  sticky: ['sponge', 'scrubber', 'dryer'],
  soft: ['sponge', 'scrubber', 'shower', 'dryer'],
  loose: 'all',
  tied: 'all',
  germy: 'all',
  shaggy: 'all',
  broken: 'all',
  clean: ['cotton'],
  creamed: ['ointment'],
  swollen: ['tweezers'],
};
