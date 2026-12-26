// Every pet as it comes in, and the same picture at the size of a phone in the hand. Not a test: pictures for the eye. Usage: look9.mjs <w>x<h> [level ...]     Pictures: look9/<size>_<level>.jpg
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, SHOTS } from './lib.mjs'; import { known } from './r9lib.mjs';
const [size = '390x844', ...only] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(); fs.mkdirSync(path.join(SHOTS, 'look9'), { recursive: true });
for (const n of only.map(Number)) { const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n), scale: 2 }); try { await g.care(15000); await sleep(900); const { data } = await g.s('Page.captureScreenshot', { format: 'jpeg', quality: 90 }); fs.writeFileSync(path.join(SHOTS, 'look9', `${size}_${n}.jpg`), Buffer.from(data, 'base64')); console.log('L' + n, 'ok', g.errors.length); } catch (e) { console.log('L' + n, String(e).slice(0, 120)); } await g.done(); }
srv.close(); c.close();
