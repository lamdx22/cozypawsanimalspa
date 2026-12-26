// The light puzzles (docs/M10_DESIGN.md section 2). Fixed data, nothing random: the same level always asks the same question.
export type PuzzleKind = 'vines' | 'germ' | 'shell' | 'bones' | 'locket' | 'mix';
/** The kinds that have code. */
export const PUZZLES: readonly PuzzleKind[] = ['vines', 'germ', 'shell', 'bones', 'locket', 'mix'];
export type Hard = 1 | 2 | 3;

export interface PuzzleDef { kind: PuzzleKind; hard: Hard }

/** One stop on the way of a vine over the pet: degrees round the body (0 in front, + to the right on the screen, beyond 90 out of
 * sight), height (0 the floor, 1 the neck), and how far it hangs off the coat (below 0: dives in, to be out of sight), world units. */
export type Stop = readonly [round: number, high: number, off?: number];

export interface VineDef {
  /** The thing at the end one pulls. */
  end: 'leaf' | 'star';
  color: string;
  /** Never told apart by colour alone. */
  look: 'plain' | 'twist' | 'rings';
  /** From the tail, out of sight behind the pet, to the end one pulls. */
  way: readonly Stop[];
}

export interface KnotDef {
  /** From the lowest to the one on top: where two cross, the later one lies over the earlier. */
  vines: readonly VineDef[];
  /** Which lies over which, [over, under]: what the ways must come to. The game counts the crossings itself. */
  over: readonly (readonly [number, number])[];
}

/** A germ, and so also the medicine against it. `dots`: how many it has, where that tells two of one shape apart. */
export interface Germ { shape: 'star' | 'round' | 'moon' | 'drop'; dots?: 3 | 5 }

export interface GermDef {
  /** The labels of the bottles, from left to right. */
  jars: readonly Germ[];
  /** The bottle with the germ that makes the pet ill. */
  sick: number;
}

/** Something in pieces: the names of their models, from left to right as they lie on the board. None lies right under its own gap. */
export interface FitDef {
  pieces: readonly string[];
  /** One of them that belongs nowhere. */
  spare?: string;
  /** Which ones lie askew, and how many quarter turns to the right each needs. */
  turned?: Readonly<Record<string, number>>;
}

const GREEN = '#6CCB3F', TEAL = '#1FB5A8', PLUM = '#9B5DE0', CORAL = '#FF7A59', SUN = '#FFC53D';

export const KNOTS: Record<Hard, KnotDef> = {
  // Three of three colours, laid straight one over the other
  1: {
    vines: [
      { end: 'leaf', color: GREEN, look: 'plain', way: [[130, 0.52], [70, 0.46], [0, 0.36], [-52, 0.44], [-66, 0.46, 0.03], [-62, 0.38, 0.08]] },
      { end: 'star', color: PLUM, look: 'twist', way: [[-34, 1.06, -0.24], [-27, 0.92], [-8, 0.6], [8, 0.38], [21, 0.27, 0.04], [31, 0.25, 0.1]] },
      { end: 'leaf', color: CORAL, look: 'rings', way: [[-140, 0.86], [-70, 0.8], [0, 0.64], [52, 0.74], [66, 0.75, 0.03], [62, 0.66, 0.08]] },
    ],
    over: [[2, 1], [1, 0]],
  },
  // A over B and C, B and C over D, D over E
  2: {
    vines: [
      { end: 'star', color: PLUM, look: 'twist', way: [[-150, 0.14], [-96, 0.16], [-66, 0.28], [-55, 0.46], [-57, 0.6, 0.04], [-65, 0.67, 0.08]] }, // E
      { end: 'leaf', color: CORAL, look: 'rings', way: [[-140, 0.52], [-70, 0.47], [0, 0.42], [52, 0.48], [64, 0.51, 0.03], [68, 0.53, 0.06]] }, // D
      { end: 'leaf', color: GREEN, look: 'plain', way: [[-30, 1.06, -0.24], [-27, 0.92], [-20, 0.66], [-18, 0.42], [-26, 0.29, 0.03], [-42, 0.29, 0.07]] }, // C
      { end: 'star', color: SUN, look: 'rings', way: [[30, 1.06, -0.24], [27, 0.92], [21, 0.66], [20, 0.42], [28, 0.28, 0.03], [43, 0.26, 0.07]] }, // B
      { end: 'star', color: TEAL, look: 'twist', way: [[-140, 0.92], [-70, 0.84], [0, 0.66], [52, 0.76], [63, 0.8, 0.04], [67, 0.81, 0.08]] }, // A
    ],
    over: [[4, 3], [4, 2], [3, 1], [2, 1], [1, 0]],
  },
  // Six, the most a phone has room for. The teal one goes round twice, so it lies over (and under) others in two places
  3: {
    vines: [
      { end: 'star', color: PLUM, look: 'twist', way: [[150, 0.97], [90, 0.95], [68, 0.89], [56, 0.77], [56, 0.68, 0.03], [64, 0.65, 0.07]] }, // 0
      { end: 'leaf', color: GREEN, look: 'plain', way: [[27, 1.06, -0.24], [27, 0.92], [27, 0.72], [25, 0.52], [23, 0.38], [16, 0.27, 0.03], [3, 0.26, 0.07]] }, // 1
      { end: 'star', color: CORAL, look: 'rings', way: [[140, 0.58], [70, 0.55], [0, 0.52], [-50, 0.48], [-61, 0.47, 0.03], [-65, 0.46, 0.05]] }, // 2
      { end: 'leaf', color: TEAL, look: 'twist', way: [[-130, 0.86], [-70, 0.82], [0, 0.69], [70, 0.8], [180, 0.6], [290, 0.42], [360, 0.36], [412, 0.34], [423, 0.34, 0.03], [424, 0.33, 0.07]] }, // 3
      { end: 'leaf', color: GREEN, look: 'plain', way: [[-30, 1.06, -0.24], [-28, 0.92], [-24, 0.7], [-20, 0.5], [-21, 0.38], [-28, 0.27, 0.03], [-42, 0.25, 0.07]] }, // 4
      { end: 'star', color: SUN, look: 'rings', way: [[58, 1.06, -0.2], [46, 0.94], [28, 0.8], [6, 0.66], [-22, 0.61], [-48, 0.68], [-60, 0.72, 0.03], [-64, 0.75, 0.07]] }, // 5
    ],
    over: [[5, 4], [5, 3], [5, 1], [4, 3], [4, 2], [3, 1], [3, 0], [2, 1]],
  },
};

/** Grade 3, two germs at once, is not made yet: it asks what grade 2 does. */
export const GERMS: Partial<Record<Hard, GermDef>> = {
  1: { jars: [{ shape: 'round' }, { shape: 'star' }, { shape: 'moon' }], sick: 1 },
  // The same star with another number of dots, and the same dots on another shape
  2: { jars: [{ shape: 'star', dots: 5 }, { shape: 'round', dots: 3 }, { shape: 'star', dots: 3 }, { shape: 'moon' }], sick: 2 },
};

/** The bottles to mix from. */
export type Paint = 'red' | 'yellow' | 'blue';

export interface MixDef {
  /** From left to right. */
  jars: readonly Paint[];
  /** The ones that make the colour the pet asks for. */
  wanted: readonly Paint[];
}

export const PAINT: Record<Paint, string> = { red: '#ff3d4f', yellow: '#ffcb1f', blue: '#2f8dff' };

/** What two make, names in the order of the alphabet. */
const BLEND: Record<string, string> = { 'red yellow': '#ff9124', 'blue red': '#9a52e6', 'blue yellow': '#52c23e' };

/** The colour of these in one bowl. */
export const mixed = (paints: readonly Paint[]): string => BLEND[[...new Set(paints)].sort().join(' ')] ?? PAINT[paints[0]];

/** Grade 2 brings white, grade 3 pours three times: not made yet. */
export const MIXES: Partial<Record<Hard, MixDef>> = {
  1: { jars: ['red', 'yellow', 'blue'], wanted: ['red', 'blue'] },
};

export const FITS: Partial<Record<PuzzleKind, Partial<Record<Hard, FitDef>>>> = {
  shell: {
    // Three big ones, each with a shape of its own
    1: { pieces: ['shard_3_2', 'shard_3_3', 'shard_3_1'] },
  },
  bones: {
    // The two in the middle look alike: the pink line has to go on from one to the next
    2: { pieces: ['bone_shard_3', 'bone_shard_4', 'bone_shard_1', 'bone_shard_2'] },
  },
  locket: {
    // Two round shoulders and a tip are easy; the two with half a paw print each lie askew, and the one without print or rim is too many
    3: { pieces: ['heart_shard_4', 'heart_shard_5', 'heart_shard_1', 'heart_shard_2', 'heart_shard_x', 'heart_shard_3'], spare: 'heart_shard_x', turned: { heart_shard_3: 1, heart_shard_4: 1 } },
  },
};
