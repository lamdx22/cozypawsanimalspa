// Checks the levels the game plays today, LEVELS of src/data/levels.ts: every rule of tests/m10/check.mjs (data and texts, trays, seconds and
// stars, repetition, every wound on the real models), and that whatever they ask for has code.
//
//   node tests/check_levels.mjs [--level 7] [--suggest] [--data-only] [--step 2] [--pets <folder>]
//
// What an ailment or a tool still without code looks like: an ailment has no line in STEPS of src/data/care.ts, a tool none in HOLD of
// src/tools/toolbox.ts, a puzzle none in PUZZLES of src/data/puzzles.ts, a small job no class in src/play/jobs/index.ts. Exit code 1 when anything is wrong.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const LEVELS_FILE = 'src/data/levels.ts', FILE = process.argv.indexOf('--levels');
if (FILE < 0) process.argv.push('--levels', LEVELS_FILE);
const { at, argv, levelsAt, opt, run } = await import('./m10/load.mjs');
const text = (file) => fs.readFileSync(at(file), 'utf8').replace(/\r/g, '');
const { STEPS } = await run(text('src/data/care.ts')), { PUZZLES = [] } = await run(text('src/data/puzzles.ts'));
const step = opt('--step', 'now'), hold = text('src/tools/toolbox.ts').match(/const HOLD: Record<ToolId, Grip> = \{([\s\S]*?)\n\}/)[1];
const tools = new Set([...hold.matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]));

const SMALL = ['rinse', 'stuck', 'sand_ear', 'quill', 'shed', 'ice', 'cough', 'dull_shell', 'film', 'gash'], classes = new Set([...text('src/play/jobs/index.ts').matchAll(/case '(\w+)'/g)].map((m) => m[1]));
const PIECES = ['shell', 'bones', 'locket', 'mix', 'germ', 'vines'], made = (w) => (PIECES.includes(w) ? PUZZLES.includes(w) : !!STEPS[w] && (!SMALL.includes(w) || classes.has(w)));

let none = 0;
levelsAt(/^\d$/.test(step) ? Number(step) : step).forEach((L, i) => {
  const lacks = new Set(L.visits.flatMap((v) => [
    ...v.ailments.flatMap((a) => [!made(a.type) && a.type, a.puzzle && !made(a.puzzle.kind) && `puzzle ${a.puzzle.kind}`]),
    ...v.tray.map((t) => !tools.has(t) && `tool ${t}`),
  ]).filter(Boolean));
  if (lacks.size) { none++; console.log(`level ${i + 1}: no code yet for ${[...lacks].join(', ')}`); }
});
const rest = argv.filter((a, n) => a !== '--step' && argv[n - 1] !== '--step');
const { status } = spawnSync(process.execPath, [fileURLToPath(new URL('./m10/check.mjs', import.meta.url)), '--step', String(step), ...rest], { stdio: 'inherit' });
if (none) console.log(`${none} levels ask for something without code`);
process.exitCode = status || (none ? 1 : 0);
