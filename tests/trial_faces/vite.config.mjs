// One level per kind of pet, and the pet itself within reach of a script: tests/qa/faces.mjs puts every face on every pet. Like
// tests/trial_jobs none of it can end up in dist/.
//
//   npx vite build --config tests/trial_faces/vite.config.mjs --outDir <somewhere>
import { trial } from '../trial_jobs/vite.config.mjs';

export default trial('trial_faces/levels', [{
  name: 'pet-in-reach',
  enforce: 'pre',
  transform(code, id) {
    if (!id.replaceAll('\\', '/').endsWith('/src/pet/pet.ts')) return;
    const own = 'this.id = id;';
    if (code.split(own).length !== 2) throw new Error('trial: the constructor of Pet has changed');
    return code.replace(own, `${own}\n    (globalThis as { __PET__?: unknown }).__PET__ = this;`);
  },
}]);
