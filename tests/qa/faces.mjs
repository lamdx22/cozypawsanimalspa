// Every face of every pet, from the camera of the game: does a small picture of it still say what the pet feels?
//   npx vite build --config tests/trial_faces/vite.config.mjs --outDir <dir>
//   QA_FILE=<dir>/index.html PETS=fox,pug FACES=sad,win node "<skill>/tools/falcon-browser.mjs" cdp -- node tests/qa/faces.mjs
// Writes <pet>_<face>.png, the head only; with COATS=1 every coat of the pet, as <pet>-<coat>_<face>.png.
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, SHOTS, sleep } from './lib.mjs';

const ALL = ['puppy', 'pug', 'kitten', 'bunny', 'panda', 'fox', 'golden', 'tabby', 'lamb', 'hedgehog', 'turtle', 'penguin', 'shihtzu'];
const REST = { mood: 1, hurting: true, stage: 'normal', act: null, actT: 0, hold: 'none', cheerT: 0 };
/** What the pet is held at. Times are the ones at which that act shows itself best. */
const FACES = {
  sad: {}, // the way a level opens
  saddest: { mood: 0 },
  wrong: { act: 'wrong', actT: 0.12 },
  wait: { mood: 2 }, // half way through, something still hurts
  smile: { stage: 'glad', hurting: false, mood: 3, cheerT: 0.45 },
  win: { stage: 'win', hurting: false, mood: 3, cheerT: 1.6 },
  pet: { hold: 'pet' },
  treat: { stage: 'treat', hurting: false, mood: 3 },
  flinch: { act: 'flinch', actT: 0.05 },
  // Eyes half shut over a smile look sly: what a tool in hand does to the face.
  dab: { hold: 'dab' }, rinse: { hold: 'rinse' }, dry: { hold: 'dry' }, pull: { hold: 'pull' }, cough: { act: 'cough', actT: 0.2 },
};
const pets = (process.env.PETS ?? ALL.join()).split(','), faces = (process.env.FACES ?? 'sad,wrong,wait,smile,win').split(',');
const srv = await serve(), b = await connect(), W = 360, H = 640;
for (const pet of pets) {
  const g = await b.page(`${srv.url}?level=${ALL.indexOf(pet) + 1}`, W, H, { scale: 2 });
  await g.care();
  await g.ev(`void document.head.insertAdjacentHTML('beforeend', '<style>[data-ui=hand]{display:none!important}</style>')`);
  await g.ev(`(() => { const p = __PET__; window.__face = ${JSON.stringify(REST)}; Object.assign(p.idleLook, { next: 1e9, tx: 0, ty: 0 }); p.blinkAt = p.twitchAt = 1e9;
    for (const k of ${JSON.stringify(Object.keys(REST))}) Object.defineProperty(p, k, { configurable: true, get: () => window.__face[k], set() {} }); })()`);
  let at;
  const coats = process.env.COATS ? await g.ev(`Object.keys(__COATS__.${pet})`) : [''];
  for (const coat of coats) for (const face of faces) {
    if (coat) await g.ev(`__PET__.setCoat(__COATS__.${pet}.${coat})`);
    await g.ev(`void (window.__face = ${JSON.stringify({ ...REST, ...FACES[face] })})`);
    await sleep(1100);
    at ??= (await g.st()).petMouth;
    const { data } = await g.s('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, Math.min(W - 250, at[0] * W - 125)), y: at[1] * H - 170, width: 250, height: 235, scale: 1 } });
    fs.writeFileSync(path.join(SHOTS, `${pet}${coat && `-${coat}`}_${face}.png`), Buffer.from(data, 'base64'));
  }
  if (g.errors.length) console.log(pet, g.errors.slice(0, 3));
  await g.done();
}
srv.close(); b.close(); process.exit(0);
