// From opening the page to a level that can be played, one build against another, taken in turns.
//   startup.mjs <rounds> <level> <a.html> <b.html> ...     each at full speed and with the processor held back four times
import path from 'node:path';
import { connect, serve } from './lib.mjs';
const [rounds, level, ...files] = process.argv.slice(2), c = await connect(), srv = [];
for (const f of files) srv.push(await serve(f));
const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
for (const rate of [1, 4]) {
  const took = files.map(() => ({ start: [], ready: [] }));
  for (let r = -1; r < Number(rounds); r++) for (let i = 0; i < files.length; i++) {
    const k = (i + Math.max(0, r)) % files.length;
    const g = await c.page(`${srv[k].url}?mock=1&level=${level}`, 390, 844, { scale: 2, skip: true, before: (p) => p.s('Emulation.setCPUThrottlingRate', { rate }) });
    await g.until('window.__qa?.ev.some((e) => e[0] === "levelStart")', 120000);
    const [start, ready] = await g.ev('[__qa.ev.find((e) => e[0] === "levelStart")[2], performance.getEntriesByType("navigation")[0].responseEnd]');
    if (r >= 0) { took[k].start.push(start); took[k].ready.push(ready); }
    if (g.errors.length) console.log('console:', g.errors.slice(0, 3));
    await g.done();
  }
  files.forEach((f, k) => console.log(`cpu /${rate}`, path.basename(f).padEnd(22), 'level can be played after', mid(took[k].start), 'ms  (page read', Math.round(mid(took[k].ready)), `ms)  ${took[k].start.join(' ')}`));
}
srv.forEach((s) => s.close()); c.close();
