import type { Ailment } from '../../pet/ailments';
import type { Pet } from '../../pet/pet';
import { Bucket } from './bucket';
import { Ice } from './ice';
import type { Job } from './job';
import { Quill } from './quill';
import { SandEar } from './sand';

/** The job behind an ailment, or null when the plain rules and looks of looks.ts are enough for it. */
export function makeJob(a: Ailment, pet: Pet): Job | null {
  switch (a.type) {
    case 'stuck': return new Bucket(a, pet);
    case 'sand_ear': return new SandEar(a, pet);
    case 'ice': return new Ice(a, pet);
    case 'quill': return new Quill(a, pet);
    default: return null;
  }
}
