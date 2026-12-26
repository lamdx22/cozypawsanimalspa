import type { Ailment } from '../../pet/ailments';
import type { Pet } from '../../pet/pet';
import { Bucket } from './bucket';
import { Cough } from './cough';
import { Film } from './film';
import { Gash } from './gash';
import { Ice } from './ice';
import type { Job } from './job';
import { Polish } from './polish';
import { Quill } from './quill';
import { Rinse } from './rinse';
import { SandEar } from './sand';
import { Shed } from './shed';

/** The job behind an ailment, or null when the plain rules and looks of looks.ts are enough for it. */
export function makeJob(a: Ailment, pet: Pet): Job | null {
  switch (a.type) {
    case 'stuck': return new Bucket(a, pet);
    case 'sand_ear': return new SandEar(a, pet);
    case 'ice': return new Ice(a, pet);
    case 'quill': return new Quill(a, pet);
    case 'shed': return new Shed(a, pet);
    case 'cough': return new Cough(a, pet);
    case 'dull_shell': return new Polish(a, pet);
    case 'film': return new Film(a, pet);
    case 'gash': return new Gash(a, pet);
    case 'rinse': return new Rinse(a, pet);
    default: return null;
  }
}
