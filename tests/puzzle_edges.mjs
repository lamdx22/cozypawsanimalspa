// Pieces and bottles on a board must not lie where the phone or the tray takes the finger away. Swiping up from the bottom edge goes to
// the home screen, and that is just how a piece is dragged. Opens every level it is given in every size, asks the puzzle, and looks at
// where each thing can be touched:
//   node "<falcon-browser skill>/tools/falcon-browser.mjs" cdp -- node tests/puzzle_edges.mjs <built.html> [levels: 12,17-20] [sizes: 640x360,...]
// Exit code 1 when something lies wrong. EDGE_SHOTS=<folder> keeps a picture of each.
import fs from 'node:fs';
import { connect, serve, sleep, LEVELS } from './qa/lib.mjs';

/** CSS pixels over the bottom edge, or over the safe area there: nothing to touch below, no middle of anything below. */
const EDGE = 32, MIDDLE = 48;
/** At the left and right edges a swipe goes back. */
const SIDE = 24;
/** A finger needs so much. */
const FINGER = 44;
/** What a phone with a gesture bar keeps for itself at the bottom, held upright and sideways. */
const SAFE = [34, 21];

const [file, levels = '1-99', sizes = '640x360,740x360,844x390,360x640'] = process.argv.slice(2), shots = process.env.EDGE_SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
const wanted = levels.split(',').flatMap((r) => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const c = await connect(), srv = await serve(file);
let bad = 0, seen = 0;

/** Plays the first room of a level that has its puzzle in the second. */
async function next(g) {
  for (const t0 = Date.now(); Date.now() - t0 < 90e3;) {
    const s = await g.st();
    if (s.puzzle || s.phase === 'won') return;
    const open = s.phase === 'care' ? s.ailments.filter((a) => !a.done && a.visit === s.visit && a.stage !== 'covered') : [], bath = open.find((a) => a.type === 'bath'), a = open.find((x) => x !== bath);
    if (a) await g.job(a.id);
    else if (bath) await g.sweep({ dirty: 'sponge', soapy: 'shower', wet: 'dryer' }[bath.stage]);
    await sleep(120);
  }
}

/** Until the things to choose from are there: some puzzles come after a step of care. */
async function ask(g, L) {
  if (!(await g.st()).puzzle && LEVELS[L - 1]?.visits[1]?.ailments.some((a) => a.puzzle)) { await next(g); await sleep(1500); }
  for (let i = 0; i < 12; i++) {
    const s = await g.st(), p = s.puzzle;
    if (!p) return null;
    if (p.options.length) { await sleep(900); return (await g.st()).puzzle; }
    const a = s.ailments.find((x) => x.puzzle && !x.done) ?? s.ailments.find((x) => !x.done && ['locket', 'fracture', 'fever', 'tummy'].includes(x.type));
    if (!a) return null;
    if (a.type === 'locket') { await g.tool('glove'); await sleep(700); }
    else if (a.stage === 'germy') { await g.tool('magnifier'); await g.hold(...((await g.a(a.id)).finger?.[0] ?? a.screen), 1500); }
    else await g.job(a.id);
    await sleep(300);
  }
  return null;
}

for (const size of sizes.split(',')) for (const safe of [false, true]) {
  const [w, h] = size.split('x').map(Number), low = safe ? SAFE[w > h ? 1 : 0] : 0;
  for (const L of wanted) {
    const g = await c.page(`${srv.url}?mock=1&level=${L}`, w, h, { scale: shots ? 2 : 1, before: async (p) => { if (low) await p.s('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: low, bottomMax: low } }); } });
    try {
      await g.until(`__COZY__.state().level === ${L} && __COZY__.state().phase === "care"`, 20000);
      await sleep(300);
      const p = await ask(g, L);
      if (!p?.options.some((o) => o.area)) continue;
      seen++;
      const tray = await g.ev(`(() => { const r = document.querySelector('.tray').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`), out = [];
      let edge = 1e9, mid = 1e9, over = 1e9, small = 1e9;
      for (const o of p.options) {
        const [[x0, y0], [x1, y1]] = o.area.map(([x, y]) => [x * w, y * h]), my = o.screen[1] * h;
        small = Math.min(small, x1 - x0, y1 - y0);
        edge = Math.min(edge, h - low - y1);
        mid = Math.min(mid, h - low - my);
        if (x1 > tray[0] && x0 < tray[2]) over = Math.min(over, tray[1] - y1);
        if (h - low - y1 < EDGE) out.push(`${o.id} can be touched ${(h - low - y1).toFixed(0)} px over the edge`);
        if (h - low - my < MIDDLE) out.push(`${o.id} has its middle ${(h - low - my).toFixed(0)} px over the edge`);
        if (x1 > tray[0] && x0 < tray[2] && y1 > tray[1] && y0 < tray[3]) out.push(`${o.id} reaches ${(y1 - tray[1]).toFixed(0)} px into the tray`);
        if (Math.min(x1 - x0, y1 - y0) < FINGER) out.push(`${o.id} is only ${Math.min(x1 - x0, y1 - y0).toFixed(0)} px for a finger`);
        if (x0 < SIDE || x1 > w - SIDE) out.push(`${o.id} is ${Math.min(x0, w - x1).toFixed(0)} px from the side`);
      }
      bad += out.length;
      console.log(`${size}${low ? ' safe ' + low : ''} level ${L} ${p.kind} ${p.hard}: edge ${edge.toFixed(0)}, middle ${mid.toFixed(0)}, smallest ${small.toFixed(0)}${over < 1e8 ? `, tray ${over.toFixed(0)}` : ''}${out.length ? '\n   ' + out.join('\n   ') : ' ok'}`);
      if (shots) await g.s('Page.captureScreenshot', { format: 'jpeg', quality: 88 }).then(({ data }) => fs.writeFileSync(`${shots}/${p.kind}_${size}${low ? '_safe' : ''}.jpg`, Buffer.from(data, 'base64')));
      if (g.errors.length) { bad++; console.log('   errors', g.errors.slice(0, 2)); }
    } catch (e) { bad++; console.log(`${size} level ${L}: ${String(e.message ?? e).slice(0, 140)}`); }
    finally { await g.done(); }
  }
}
srv.close();
c.close();
console.log(`${seen} puzzles looked at, ${bad} problems`);
process.exit(bad ? 1 : 0);
