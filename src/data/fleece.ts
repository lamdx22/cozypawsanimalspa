// The lanes the clippers go along on a woolly pet (docs/M10_DESIGN.md section 1), measured on the model of the lamb.

/** One lane: its way over the wool as the player sees it, from where a tuft of it stands up to the end. Rest pose, x to the player's
 * right and y up, in world units; how far out the wool is there is read off the model. */
export interface LaneDef {
  part: 'body' | 'head';
  way: readonly (readonly [x: number, y: number])[];
}

export const SHEAR_LANES: readonly LaneDef[] = [
  { part: 'body', way: [[-0.34, 0.28], [-0.33, 0.37], [-0.28, 0.46], [-0.21, 0.53]] },
  { part: 'body', way: [[-0.1, 0.17], [-0.12, 0.27], [-0.12, 0.38], [-0.1, 0.46]] },
  { part: 'body', way: [[0.24, 0.2], [0.2, 0.3], [0.18, 0.42], [0.2, 0.53]] },
  { part: 'body', way: [[0.43, 0.24], [0.43, 0.36], [0.4, 0.48], [0.34, 0.6]] },
  { part: 'head', way: [[-0.15, 0.84], [-0.06, 0.9], [0.04, 0.91], [0.13, 0.88], [0.21, 0.81]] },
];
