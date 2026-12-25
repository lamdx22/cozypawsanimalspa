// Pictures and timings of the coat sheet (dev/coats.html), straight from the sources, no build.
//   COATS_ROOT=<worktree> COATS_PACK=1 (models as the build packs them)  coats.mjs shot <name> "<query>" [<name> "<query>" ...]   |   coats.mjs bench "<query>" [rounds]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { packModels } from '../../build/pack.mjs';
import { connect, ROOT, SHOTS } from './lib.mjs';

const root = process.env.COATS_ROOT ?? ROOT;
const { createServer } = await import(pathToFileURL(path.join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await createServer({ root, configFile: false, plugins: process.env.COATS_PACK ? [packModels()] : [], base: '/', logLevel: 'error', cacheDir: path.join(ROOT, 'node_modules/.vite-' + path.basename(root)), server: { port: 0, host: '127.0.0.1', hmr: false, fs: { strict: false } }, optimizeDeps: { include: ['three', 'three/examples/jsm/loaders/GLTFLoader.js'] } });
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}/dev/coats.html?`;
const qa = await connect(), [mode, ...rest] = process.argv.slice(2), dpr = Number(process.env.QA_DPR ?? 2);
let bad = 0;
const page = async (query) => {
  const g = await qa.page(base + query, 1200, 900, { skip: true, scale: dpr, offline: false });
  await g.until('!!(window.coats || window.coatsError)', 60000).catch(() => { bad++; console.log('FAIL: the sheet never opened'); });
  const e = await g.ev('window.coatsError ?? ""');
  if (e) { bad++; console.log('FAIL', e); }
  for (const x of new Set(g.errors)) { bad++; console.log('console:', x.slice(0, 1200)); }
  return g;
};
if (mode === 'shot') {
  for (let i = 0; i < rest.length; i += 2) {
    const g = await page(rest[i + 1]);
    const [w, h] = await g.ev('[document.querySelector("#sheet").clientWidth, document.querySelector("#sheet").clientHeight]');
    await g.size(w, h);
    await g.ev('coats?.draw()');
    console.log(await g.shot(rest[i]));
    await g.done();
  }
} else {
  const g = await page(rest[0]);
  const r = await g.ev(`coats.bench(${rest[1] ?? 40})`);
  console.log(r.gpu, r.timer ? 'gpu timer' : 'wall clock');
  for (const m of r.ms) console.log(m.pet.padEnd(28), 'median', m.median.toFixed(3), 'ms   best tenth', m.best.toFixed(3), 'ms', ((m.median / r.ms[0].median) * 100).toFixed(0) + '%', ((m.best / r.ms[0].best) * 100).toFixed(0) + '%');
  if (process.env.QA_JSON) fs.writeFileSync(path.join(SHOTS, process.env.QA_JSON), JSON.stringify(r));
  await g.done();
}
qa.close();
await server.close();
process.exit(bad ? 1 : 0);
