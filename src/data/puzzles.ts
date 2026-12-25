// The light puzzles (docs/M10_DESIGN.md section 2). Fixed data, nothing random: the same level always asks the same question.
export type PuzzleKind = 'vines' | 'germ' | 'shell' | 'bones' | 'locket' | 'mix';
export type Hard = 1 | 2 | 3;

export interface PuzzleDef { kind: PuzzleKind; hard: Hard }
