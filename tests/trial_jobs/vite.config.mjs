// The game with the trial levels of tests/trial_jobs/levels.ts in place of the real ones. Nothing in src/ knows about them, so they can
// never end up in dist/.
//
// TRIAL=wounds takes the list of wounds.ts instead.
//   npx vite --config tests/trial_jobs/vite.config.mjs                              play them, ?level=N
//   npx vite build --config tests/trial_jobs/vite.config.mjs --outDir <somewhere>   one file to hand out
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { packModels } from '../../build/pack.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));

/** `levels`: the file whose TRIAL takes the place of the real levels. `plugins`: more of them, for one trial only. */
export const trial = (levels, plugins = []) => defineConfig({
  root,
  base: './',
  plugins: [
    ...plugins,
    {
      name: 'trial-levels',
      enforce: 'pre',
      transform(code, id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/data/levels.ts')) return;
        const own = 'export const LEVELS:';
        if (!code.includes(own)) throw new Error('trial: LEVELS not found in src/data/levels.ts');
        return `import { TRIAL } from '../../tests/${levels}';\nexport const LEVELS = TRIAL;\n${code.replace(own, 'const REAL:')}\nvoid REAL;\n`;
      },
    },
    { ...packModels(), apply: 'build' },
    viteSingleFile(),
  ],
  build: { target: 'es2020', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 20_000 },
});

export default trial(`trial_jobs/${process.env.TRIAL ?? 'levels'}`);
