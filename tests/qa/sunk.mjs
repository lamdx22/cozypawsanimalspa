// How much of the tool in hand is hidden: sunk into the pet or behind a paw, the tail, the tub. The tool is held over a grid of places on and beside the pet, once for every
// tool on every tray, and its pixels are counted in the picture and without anything in front of it.
// Usage: sunk.mjs [<w>x<h>] [levels ...]       SHOW=1 keeps a picture of the worst place of each tool, PICS=8,20 one at these places of the grid; needs no hook in the game: three.js tells its devtools about the scene.
import { connect, serve, sleep, Report, LEVELS } from './lib.mjs';
const size = /x/.test(process.argv[2] ?? '') ? process.argv[2] : '390x844', nums = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const [w, h] = size.split('x').map(Number), MAX = Number(process.env.MAX ?? 0.12);
const init = `(() => { const T = window.__THREE_DEVTOOLS__ = new EventTarget(); T.addEventListener('observe', (e) => { const o = e.detail; if (!o.render || !o.domElement) return;
  const real = o.render.bind(o); o.render = (scene, cam) => { real(scene, cam); const ask = window.__sunk; if (!ask || o.getRenderTarget()) return; const box = scene.children.find((c) => c.type === 'Group' && c.children.length >= 20 && c.children.every((m) => m.isMesh)); if (!box) return;
    window.__sunk = null; if (!box.visible) return ask(null); const gl = o.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4), tool = box.children.find((m) => m.visible), parts = []; tool.traverse((m) => m.isMesh && m.visible && parts.push([m, m.material, m.renderOrder]));
    const Std = box.children[0].material, red = window.__red ??= (() => { const r = Std.clone(); r.onBeforeCompile = () => {}; r.vertexColors = false; r.map = r.roughnessMap = r.aoMap = r.emissiveMap = null; r.color.set(0); r.emissive.set('#ff00ff'); r.emissiveIntensity = 1; r.envMapIntensity = 0; r.roughness = 1; r.metalness = 0; r.needsUpdate = true; return r; })();
    const count = () => { real(scene, cam); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); let n = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i] > 215 && buf[i + 2] > 215 && buf[i + 1] < 75) n++; return n; };
    for (const [m] of parts) m.material = red; const seen = count(), off = scene.children.filter((c) => c !== box && !c.isLight && c.visible); for (const c of off) c.visible = false; const all = count(); for (const c of off) c.visible = true; for (const [m, mat] of parts) m.material = mat; real(scene, cam); ask([seen, all]); }; }); })();`;
const c = await connect(), srv = await serve(), r = new Report('sunk ' + size), worst = {};
const g = await c.page(srv.url + '?mock=1&q=mid', w, h, { init }), P = w < h;
for (const n of nums.length ? nums : LEVELS.map((_, i) => i + 1)) {
  await g.start(n); await sleep(500);
  for (const id of (await g.st()).tools.map((t) => t.id)) {
    if ((await g.st()).phase !== 'care') await g.start(n);
    await g.tool(id); const list = [];
    for (const y of [0.36, 0.44, 0.52, 0.6, 0.67]) for (const x of P ? [0.2, 0.32, 0.44, 0.56, 0.68, 0.8] : [0.38, 0.43, 0.48, 0.53, 0.58, 0.63]) list.push([x, P ? y : y * 1.35 - 0.24]);
    const way = await g.overAll(list); let down = false;
    for (const [i, p] of way.entries()) {
      const s = await g.st(); if (s.phase !== 'care' || s.tool !== id) { await g.up().catch(() => {}); down = false; if (s.phase !== 'care') { await g.start(n); } await g.tool(id); }
      if (!down) { await g.down(...p); down = true; await sleep(260); } else { await g.move(...p); await sleep(150); }
      const got = await g.ev('new Promise((ok) => { window.__sunk = ok; setTimeout(() => ok(null), 1500); })'); if (!got || got[1] < 40) continue;
      if (process.env.PICS?.split(',').map(Number).includes(i)) await g.shot(`${id}_${n}_${i}`);
      const hid = 1 - got[0] / got[1], o = (worst[id] ??= { max: 0, sum: 0, n: 0, over: 0 }); o.sum += hid; o.n++; if (hid > MAX) o.over++; if (hid > o.max) { Object.assign(o, { max: hid, level: n, at: list[i] }); if (process.env.SHOW && hid > MAX) await g.shot(`sunk_${id}`); }
      if (i % 6 === 5) { await g.up(); down = false; }
    }
    if (down) await g.up();
  }
}
for (const [id, o] of Object.entries(worst).sort((a, b) => b[1].max - a[1].max)) r.ok(id, o.max <= MAX, { hiddenAtWorst: +(o.max * 100).toFixed(0) + '%', mean: +((o.sum / o.n) * 100).toFixed(1) + '%', over: `${o.over}/${o.n}`, level: o.level, at: o.at });
r.ok('no errors', !g.errors.length, g.errors.slice(0, 3)); r.end(); srv.close(); c.close();
