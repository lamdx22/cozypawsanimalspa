// The game with the trial levels of tests/trial_jobs/levels.ts in place of the real ones. Nothing in src/ knows about them, so they can
// never end up in dist/.
//
//   npx vite --config tests/trial_jobs/vite.config.mjs                              play them, ?level=N
//   npx vite build --config tests/trial_jobs/vite.config.mjs --outDir <somewhere>   one file to hand out
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const root = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  root,
  base: './',
  plugins: [
    {
      name: 'trial-levels',
      enforce: 'pre',
      transform(code, id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/data/levels.ts')) return;
        const own = 'export const LEVELS:';
        if (!code.includes(own)) throw new Error('trial: LEVELS not found in src/data/levels.ts');
        return `import { TRIAL } from '../../tests/trial_jobs/levels';\nexport const LEVELS = TRIAL;\n${code.replace(own, 'const REAL:')}\nvoid REAL;\n`;
      },
    },
    viteSingleFile(),
  ],
  build: { target: 'es2020', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 20_000 },
});
