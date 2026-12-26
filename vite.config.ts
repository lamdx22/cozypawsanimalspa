import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { packModels } from './build/pack.mjs';

// One self-contained dist/index.html: the shell app receives exactly one file
// and must run it offline.
export default defineConfig({
  base: './',
  plugins: [{ ...packModels(), apply: 'build' }, viteSingleFile()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 20_000,
  },
});
