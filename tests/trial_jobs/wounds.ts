// Levels to try `film` and `gash` on, each on skin, short, plush and shorn coats, at the places of docs/M10_LEVELS.md. Not part of the
// game: TRIAL=wounds, see vite.config.mjs.
import type { AilmentDef, LevelDef } from '../../src/data/levels';
import { level, one } from './levels';

const film = (part: AilmentDef['part'], dir: [number, number, number], tint?: string): AilmentDef => ({ type: 'film', part, dir, tint });

const gash = (dir: [number, number, number]): AilmentDef => ({ type: 'gash', part: 'body', dir });

export const TRIAL: readonly LevelDef[] = [
  // 1: the four of level 19. 2: the old flakes of level 26.
  level('tabby', 'ginger', 'Pixel', 'spa', ['tweezers', 'brush'], one('Peel off the dry paint',
    film('head', [0, 0.8, 0.6], '#2F7BD9'), film('body', [0, 0, 1], '#8A4FD0'), film('arm_L', [0.25, -0.41, 0.88], '#17A398'), film('leg_R', [-0.35, 0.4, 0.85], '#E0408F'))),
  level('turtle', 'moss', 'Shelly', 'spa', ['tweezers', 'polish'], one('Peel off the old flakes', film('body', [0.48, 0.59, 0.65], '#E9DDC0'), film('body', [-0.39, 0.62, 0.68], '#E9DDC0'))),
  // 3-6: other coats
  level('pug', 'fawn', 'Bean', 'clinic', ['tweezers', 'cotton'], one('Peel off the dry paint', film('body', [0.1, 0, 1], '#17A398'), film('head', [0, 0.85, 0.5], '#FF8A3D'))),
  level('lamb', 'cream', 'Woolly', 'clinic', ['tweezers', 'cotton'], one('Peel off the dry paint', film('body', [-0.2, 0, 1], '#2F7BD9'))),
  level('golden', 'red', 'Biscuit', 'clinic', ['tweezers', 'cotton'], one('Peel off the dry paint', film('body', [0, 0, 1], '#E9DDC0'), film('leg_L', [0.35, 0.4, 0.85], '#2F7BD9'))),
  level('puppy', 'cream', 'Sunny', 'clinic', ['tweezers', 'cotton'], one('Peel off the dry paint', film('body', [0.3, 0.1, 1], '#E0408F'))),
  // 7: a rip on the lamb of level 25, 8-12: other coats
  level('lamb', 'cream', 'Woolly', 'clinic', ['ribbon', 'bandage'], one('Close the long scrape', gash([-0.4, -0.21, 0.89]))),
  level('pug', 'fawn', 'Bean', 'clinic', ['ribbon', 'bandage'], one('Close the long scrape', gash([0, -0.25, 1]))),
  level('puppy', 'chocolate', 'Sunny', 'clinic', ['ribbon', 'bandage'], one('Close the long scrape', gash([0.1, -0.1, 0.95]))),
  level('golden', 'cream', 'Biscuit', 'clinic', ['ribbon', 'bandage'], one('Close the long scrape', gash([0, -0.25, 1]))),
  level('turtle', 'moss', 'Shelly', 'clinic', ['ribbon', 'bandage'], one('Close the long scrape', gash([0.1, 0.5, 0.8]))),
  level('tabby', 'silver', 'Pixel', 'clinic', ['ribbon', 'bandage'], one('Close the long scrape', { type: 'gash', part: 'leg_L', dir: [0.35, 0.4, 0.85] })),
  // 13: both under the dirt, they come to light in the bath
  level('puppy', 'cream', 'Sunny', 'spa', ['sponge', 'shower', 'dryer', 'tweezers', 'ribbon'], [
    [{ type: 'bath', part: 'body', dir: [0, 0, 1] }, { ...film('head', [-0.3, 0.8, 0.55], '#2F7BD9'), appears: 0 }, { ...gash([0.1, -0.1, 0.95]), appears: 0 }],
    [{ text: 'Give her a bath', icon: 'bath', ids: [0] }, { text: 'Peel off the dry paint', icon: 'film', ids: [1] }, { text: 'Close the long scrape', icon: 'gash', ids: [2] }],
  ]),
].map((make, i) => make(i));
