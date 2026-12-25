// The 30 levels of M10, wave 1, at any of its six steps or as the game plays them now. Read from docs/M10_LEVELS.md or from src/data/levels.ts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { times } from './rules.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const at = (p) => path.resolve(ROOT, p);
export const argv = process.argv.slice(2);
export const opt = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
export const flag = (name) => argv.includes(name);
export const FILE = at(opt('--levels', 'docs/M10_LEVELS.md'));

/** The exports of a piece of TypeScript that imports nothing but types. */
export const run = (code) => import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(code.replace(/^import .*$/gm, ''), { compilerOptions: { target: 'es2022', module: 'esnext' } }).outputText).toString('base64'));
const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r/g, '');
/** The TypeScript of a file; in a Markdown file that is every ```ts block. */
const code = (file) => (file.endsWith('.md') ? [...text(file).matchAll(/```ts\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n') : text(file));

const own = await run(code(FILE)), game = await run(code(at('src/data/levels.ts'))), coats = await run(code(at('src/data/coats.ts')));
if (!own.FINAL) throw new Error(`${FILE} has no FINAL`);
export const { FINAL } = own;
/** What a level was before all of its steps were done: only the document still has it. */
export const EARLIER = own.EARLIER ?? (await run(code(at('docs/M10_LEVELS.md')))).EARLIER;
export const CHAPTERS = own.CHAPTERS ?? game.CHAPTERS;
/** The fourth jump is the one M10_LEVELS.md section 5 changes. */
export const FLEA_HOPS = own.FLEA_HOPS ?? game.FLEA_HOPS.map((h, n) => (n === 4 ? { part: 'body', dir: [0, -0.2, 0.98] } : h));
export const COATS = { ...coats.COATS };
for (const [pet, more] of Object.entries(own.NEW_COATS ?? {})) COATS[pet] = { ...more, ...COATS[pet] };

/** Of a step 1 to 6, or 'now': what the game plays. */
export const levelsAt = (step) => step === 'now' ? game.LEVELS : FINAL.map((def, i) => EARLIER.find((e) => e.level === i + 1 && step < e.before)?.def ?? def);
/** The levels of a step with their seconds: care, think, total, the drain the formula asks for, and the main job. */
export function timed(step) {
  const ls = levelsAt(step), t = times(ls);
  return ls.map((L, i) => ({ ...t[i], due: t[i].drain, L, i, all: L.visits.flatMap((v, visit) => v.ailments.map((a) => ({ ...a, visit }))) }));
}
/** Every state a level passes through: [from step, to step, level]. The last one is final. */
export function states(i) {
  const out = [];
  let from = 1;
  for (const e of EARLIER.filter((x) => x.level === i + 1).sort((p, q) => p.before - q.before)) { out.push([from, e.before - 1, e.def]); from = e.before; }
  return [...out, [from, 6, FINAL[i]]];
}

/** Models: what the game ships first, then the artist's. Golden and tabby came from the second set, under other names. */
const FOLDERS = opt('--pets') ? [opt('--pets')] : ['src/assets/pets', 'art/pets_v3/glb'];
const OLD = { golden: 'art/pets_v2/glb/puppy.glb', tabby: 'art/pets_v2/glb/kitten.glb' };
export const model = (pet) => [...FOLDERS.map((d) => at(path.join(d, `${pet}.glb`))), ...(OLD[pet] ? [at(OLD[pet])] : [])].find((f) => fs.existsSync(f)) ?? null;
