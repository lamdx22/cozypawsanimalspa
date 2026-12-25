// Copies FINAL and EARLIER from docs/M10_LEVELS.md into src/data/levels.ts, word for word. The document is where they are changed.
//   node tests/m10/copy.mjs [--check]   --check only says whether the two still agree
import fs from 'node:fs';
import { at, flag } from './load.mjs';

const lf = (file) => fs.readFileSync(at(file), 'utf8').replace(/\r/g, ''), GAME = 'src/data/levels.ts';
const block = (text, name) => text.match(new RegExp(`export const ${name}: readonly \\w+\\[\\] = \\[\\n[\\s\\S]*?^\\];`, "m"))[0];
const doc = lf('docs/M10_LEVELS.md'), game = lf(GAME);
let out = game;
for (const name of ['FINAL', 'EARLIER']) out = out.replace(block(game, name), () => block(doc, name));
if (out === game) console.log('up to date');
else if (flag('--check')) { console.log(`${GAME} differs from docs/M10_LEVELS.md`); process.exitCode = 1; } else {
  fs.writeFileSync(at(GAME), fs.readFileSync(at(GAME), 'utf8').includes('\r\n') ? out.replace(/\n/g, '\r\n') : out);
  console.log('copied');
}
