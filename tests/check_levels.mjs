// Checks the levels the game plays today, src/data/levels.ts at its own STEP: every rule of tests/m10/check.mjs (data and texts, trays, seconds and
// stars, repetition, every wound on the real models), and that whatever they ask for has code.
//
//   node tests/check_levels.mjs [--level 7] [--suggest] [--data-only] [--step 2] [--pets <folder>]
//
// What an ailment or a tool still without code looks like: an ailment has no line in STEPS of src/data/care.ts, a tool none in HOLD of
// src/tools/toolbox.ts, a puzzle none in PUZZLES of src/data/puzzles.ts. Exit code 1 when anything is wrong.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const LEVELS_FILE = 'src/data/levels.ts', FILE = process.argv.indexOf('--levels');
if (FILE < 0) process.argv.push('--levels', LEVELS_FILE);
const { at, argv, levelsAt, opt, run } = await import('./m10/load.mjs');
const text = (file) => fs.readFileSync(at(file), 'utf8').replace(/\r/g, '');
const { STEP } = await run(text(opt('--levels', LEVELS_FILE))), { STEPS } = await run(text('src/data/care.ts')), { PUZZLES = [] } = await run(text('src/data/puzzles.ts'));
const step = Number(opt('--step', STEP)), hold = text('src/tools/toolbox.ts').match(/const HOLD: Record<ToolId, Grip> = \{([\s\S]*?)\n\}/)[1];
const tools = new Set([...hold.matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]));

let none = 0;
levelsAt(step).forEach((L, i) => {
  const lacks = new Set(L.visits.flatMap((v) => [
    ...v.ailments.flatMap((a) => [!STEPS[a.type] && a.type, a.puzzle && !PUZZLES.includes(a.puzzle.kind) && `puzzle ${a.puzzle.kind}`]),
    ...v.tray.map((t) => !tools.has(t) && `tool ${t}`),
  ]).filter(Boolean));
  if (lacks.size) { none++; console.log(`level ${i + 1}: no code yet for ${[...lacks].join(', ')}`); }
});
const rest = argv.filter((a, n) => a !== '--step' && argv[n - 1] !== '--step');
const { status } = spawnSync(process.execPath, [fileURLToPath(new URL('./m10/check.mjs', import.meta.url)), '--step', String(step), ...rest], { stdio: 'inherit' });
if (none) console.log(`${none} levels need something without code`);
process.exitCode = status || (none ? 1 : 0);
