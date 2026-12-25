import type { Ailment } from '../../pet/ailments';
import type { Pet } from '../../pet/pet';
import { Bucket } from './bucket';
import type { Job } from './job';

/** The job behind an ailment, or null when the plain rules and looks of looks.ts are enough for it. */
export function makeJob(a: Ailment, pet: Pet): Job | null {
  switch (a.type) {
    case 'stuck': return new Bucket(a, pet);
    default: return null;
  }
}
