// QA driver: plays the built game in the falcon-browser with real touches. Run a script through the tool:
//   node "<skill>/tools/falcon-browser.mjs" cdp -- node tests/qa/<script>.mjs
// It connects to the browser the tool opened, serves dist/index.html on a local port and never starts a browser.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from '../m10/load.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../..');
/** The levels as the game plays them today. */
export const { LEVELS } = await run(fs.readFileSync(path.join(ROOT, 'src/data/levels.ts'), 'utf8'));
export const SHOTS = process.env.QA_SHOTS ?? path.join(ROOT, '.qa-shots');
fs.mkdirSync(SHOTS, { recursive: true });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function serve(file = process.env.QA_FILE ?? path.join(ROOT, 'dist/index.html')) {
  const html = fs.readFileSync(file);
  const srv = http.createServer((q, r) => {
    if (q.url.split('?')[0] !== '/') { r.writeHead(q.url === '/favicon.ico' ? 204 : 404); r.end(); return; }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    r.end(html);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() };
}

/** QA_FPS=20: a slow phone. Every page gets a frame that often at most; the browser goes on seeing the finger as often as ever. */
const SLOW = process.env.QA_FPS ? `(() => { const R = window.requestAnimationFrame.bind(window), gap = 1000 / ${Number(process.env.QA_FPS)}; let last = 0, list = []; const tick = (t) => { if (t - last < gap - 4) return R(tick); last = t; const now = list; list = []; for (const f of now) f(t); }; window.requestAnimationFrame = (f) => { if (list.push(f) === 1) R(tick); return 0; }; })();` : '';
const HOOK = `(() => {
  const log = (window.__qa = { ev: [], t0: performance.now() });
  let g;
  Object.defineProperty(window, '__FALCON_GAME__', { configurable: true, get: () => g, set: (v) => {
    g = v;
    for (const k of ['levelStart', 'win', 'lose']) v.on(k, (p) => log.ev.push([k, p ?? null, Math.round(performance.now())]));
  } });
})();`;

export async function connect() {
  const base = process.env.FALCON_CDP_URL;
  if (!base) throw new Error('run me through falcon-browser cdp');
  const { webSocketDebuggerUrl } = await (await fetch(base + '/json/version')).json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const wait = new Map(), subs = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.j(new Error(JSON.stringify(d.error))) : w.r(d.result); }
    else for (const s of subs) s(d);
  };
  const send = (method, params = {}, sessionId) => new Promise((r, j) => { wait.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  return {
    close: () => ws.close(),
    async page(url, w = 540, h = 960, { scale = 1, offline = true, init = '', before, tap, skip = false } = {}) {
      const ctx = (await send('Target.createBrowserContext')).browserContextId;
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId: ctx });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const s = (m, p) => send(m, p, sessionId);
      const errors = [], requests = [];
      subs.push((d) => {
        if (d.sessionId !== sessionId) return;
        tap?.(d);
        const p = d.params;
        if (d.method === 'Runtime.exceptionThrown') errors.push('EXC ' + (p.exceptionDetails.exception?.description ?? p.exceptionDetails.text));
        if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(p.type)) errors.push(p.type + ' ' + p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
        if (d.method === 'Log.entryAdded' && p.entry.level === 'error') errors.push('LOG ' + p.entry.text + ' ' + (p.entry.url ?? ''));
        if (d.method === 'Network.requestWillBeSent' && !p.request.url.startsWith('data:') && !p.request.url.startsWith('blob:')) requests.push(p.request.url.slice(0, 200));
      });
      await s('Page.enable'); await s('Runtime.enable'); await s('Log.enable'); await s('Network.enable');
      if (offline) await s('Network.setBlockedURLs', { urls: ['*://*.falcongames.com/*', 'https://*', 'wss://*'] });
      await s('Page.addScriptToEvaluateOnNewDocument', { source: SLOW + HOOK + init });
      const g = new Game(s, { errors, requests, w, h, scale });
      await g.size(w, h);
      await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      if (before) await before(g);
      await s('Page.navigate', { url });
      g.url = url;
      g.done = async () => { await send('Target.closeTarget', { targetId }); await send('Target.disposeBrowserContext', { browserContextId: ctx }).catch(() => {}); };
      if (!skip) await g.until('!!window.__COZY__ && document.body.classList.contains("ready")', 60000);
      return g;
    },
  };
}

const lerp = (a, b, t) => a + (b - a) * t;
const EDGE = 40, NEAR = 1.7; // HOLD_EDGE_PX and the length of the turn, as in src/tools/aim.ts

/** Where to touch for the job this wound needs next: from build 08 on some tools are held by the handle, so the finger is
 * beside the wound (state().ailments[].finger). Older builds have no such field: the wound itself. */
export const touchAt = (a) => a.finger?.[0] ?? a.screen;
/** The same for a bath: where to touch for the places that are still bare. From the build with the held shower and dryer on
 * these are beside the `todo` points for those two tools. Point tool and step must match, as for `touchAt`. */
export const wayOf = (a) => a.finger ?? a.todo ?? [];

/** For the `init` of a page: __aim(x, y) is where the tool works for a finger at x, y (px): the way back of __COZY__.finger. That one moves by a third to the whole of what the water moves, so this closes in on it. __fingers2: every touch, [ms, s|m|e, x, y]; __water2: where the tool in hand worked at each of them (asked at once: when a step is over the tool may be gone). */
export const AIM = `window.__aim = (X, Y, n = 60) => { if (!__COZY__.finger) return [X, Y]; const W = innerWidth, H = innerHeight; let x = X - 40, y = Y - 40; for (let i = 0; i < n; i++) { const [f] = __COZY__.finger([[x / W, y / H]]); x += (X - f[0] * W) * 0.8; y += (Y - f[1] * H) * 0.8; } return [x, y]; };
 window.__fingers2 = []; window.__water2 = []; for (const k of ['touchstart', 'touchmove', 'touchend']) addEventListener(k, (e) => { const t = e.touches[0]; __fingers2.push([performance.now(), k[5], t ? t.clientX : null, t ? t.clientY : null]); __water2.push(t && window.__COZY__ ? __aim(t.clientX, t.clientY, 25) : null); }, true);`;

/** For the `init` of a page: every 120 ms, is a place where the finger has to go (section 20 of TECH_DESIGN) under a button or off the screen? A touch there
 * would take another tool instead of doing the job. Read it with g.ev('__fingers'): { 'level wound': [what is in the way, x, y, how many times seen] }. */
export const WATCH_FINGERS = `window.__fingers = {}; setInterval(() => { const g = window.__COZY__; if (!g || !document.body.classList.contains('ready')) return; const s = g.state(); if (s.phase !== 'care' && s.phase !== 'treat') return;
  const look = (name, [x, y]) => { const e = document.elementFromPoint(x * innerWidth, y * innerHeight), off = x <= 0.01 || x >= 0.99 || y <= 0.01 || y >= 0.99; if (!off && e?.id === 'game') return; const k = s.level + ' ' + name, o = window.__fingers[k]; window.__fingers[k] = [off ? 'off the screen' : (e && (e.closest('[data-ui],[data-tool],[class]')?.outerHTML ?? e.tagName).slice(0, 60)), +x.toFixed(3), +y.toFixed(3), (o?.[3] ?? 0) + 1]; };
  for (const a of s.ailments) if (!a.done && a.visit === s.visit && a.finger) a.finger.forEach((p, i) => look(a.type + ':' + a.stage + '#' + a.id + (i ? ' end' : ''), p));
  if ((s.tool === 'syrup' || s.phase === 'treat') && s.mouthFinger) look('mouth with ' + (s.tool ?? 'the snack'), s.mouthFinger); }, 120);`;

/** One page with the game in it, and one pair of hands. Positions are shares of the screen, as in state(). */
export class Game {
  constructor(s, o) { this.s = s; Object.assign(this, o); this.touches = new Map(); this.log = []; }
  async size(w, h) { this.w = w; this.h = h; await this.s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: this.scale, mobile: true, screenOrientation: w > h ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); }
  get k() { return Math.min(this.w, this.h) / 360; }
  async ev(e) {
    const r = await this.s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description ?? r.exceptionDetails.text) + ' in ' + e.slice(0, 120));
    return r.result.value;
  }
  async until(e, ms = 15000) {
    const t = Date.now();
    for (;;) {
      let v; try { v = await this.ev(e); } catch {}
      if (v) return v;
      if (Date.now() - t > ms) throw new Error('timeout: ' + e.slice(0, 160));
      await sleep(40);
    }
  }
  st() { return this.ev('__COZY__.state()'); }
  async a(id) { return (await this.st()).ailments.find((x) => x.id === id); }
  /** Builds without `__COZY__.finger`, see `over`. For the tool in hand now, whatever it is: a function from a point on the pet to the place of the finger that brings the
   * tool there. For touches that `finger` does not cover: a wrong tool, a stroke, a place where nothing is wrong. How far the
   * tool is from the finger is read off the mouth, which state() gives both ways. Older builds, and tools that work right
   * under the finger: the point itself. */
  aimer(s) {
    const { w: W, h: H } = this, m = s.petMouth, f = s.mouthFinger;
    const dx = f ? (f[0] - m[0]) * W : 0, dy = f ? (f[1] - m[1]) * H : 0, reach = Math.hypot(dx, dy);
    if (reach < 2) return (p) => [p[0], p[1]];
    const room = (y) => Math.min(1, Math.max(0, (H - EDGE - y) / (reach * NEAR))), r = room(f[1] * H), side = Math.PI / 2;
    const lean = side - (side - Math.atan2(dx, dy)) / Math.max(r, 0.05), turn = (y) => lerp(side, lean, room(y));
    return ([x, y]) => {
      let lo = y * H, hi = lo + reach;
      for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; if (mid - Math.cos(turn(mid)) * reach < y * H) lo = mid; else hi = mid; }
      return [x + (Math.sin(turn(hi)) * reach) / W, hi / H];
    };
  }
  /** The finger for these points of the pet, with the tool in hand now: pick the tool first. */
  async overAll(points) { return (await this.ev(`__COZY__.finger?.(${JSON.stringify(points)})`)) ?? points.map(this.aimer(await this.st())); }
  async over(x, y) { return (await this.overAll([[x, y]]))[0]; }
  /** The finger that brings the tool (or the snack) in hand to the mouth: read it after the tool was picked. */
  async mouth() { const s = await this.st(); return s.mouthFinger ?? s.petMouth; }
  events() { return this.ev('__qa.ev.map((e) => e[0] + (e[1] && "index" in e[1] ? ":" + e[1].index : ""))'); }
  logLevel() { return this.ev('FalconSDK.mock.sent("log_level").map((m) => m.data.status + ":" + m.data.currentLevel)'); }
  async shot(name) { const { data } = await this.s('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name + '.png'); fs.writeFileSync(f, Buffer.from(data, 'base64')); return f; }
  // ---- fingers
  pts() { return [...this.touches].map(([id, [x, y]]) => ({ id, x: x * this.w, y: y * this.h })); }
  async down(x, y, id = 0) { this.touches.set(id, [x, y]); await this.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: this.pts() }); }
  async move(x, y, id = 0) { this.touches.set(id, [x, y]); await this.s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: this.pts() }); }
  async up(id = 0) { const own = this.pts().filter((q) => q.id === id); this.touches.delete(id); await this.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: this.touches.size ? own : [] }); } // with more fingers down, the browser lifts the ones that are listed
  async cancel() { this.touches.clear(); await this.s('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); }
  async tap(x, y, ms = 60) { await this.down(x, y); await sleep(ms); await this.up(); }
  /** Finger already down: along the points at an even speed, `ms` in all. */
  async go(points, ms, id = 0) {
    const from = this.touches.get(id), way = [from, ...points];
    const len = way.map((p, i) => (i ? Math.hypot((p[0] - way[i - 1][0]) * this.w, (p[1] - way[i - 1][1]) * this.h) : 0));
    const total = len.reduce((a, b) => a + b, 0);
    const t0 = performance.now();
    for (;;) {
      const f = Math.min(1, (performance.now() - t0) / ms);
      if (total === 0) { if (f >= 1) return; await sleep(16); continue; }
      let d = f * total, i = 1;
      while (i < way.length - 1 && d > len[i]) d -= len[i++];
      const t = len[i] ? Math.min(1, d / len[i]) : 1;
      await this.move(lerp(way[i - 1][0], way[i][0], t), lerp(way[i - 1][1], way[i][1], t), id);
      if (f >= 1) return;
      await sleep(12);
    }
  }
  async drag(x0, y0, x1, y1, ms, hold = 0) { await this.down(x0, y0); await this.go([[x1, y1]], ms); if (hold) await sleep(hold); await this.up(); }
  /** One stroke of the tool in hand along these points of the pet, wherever the finger has to go for it. */
  async wipe(points, ms) {
    const way = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const [p, q] = [points[i - 1], points[i]], n = Math.max(1, Math.ceil(Math.hypot((q[0] - p[0]) * this.w, (q[1] - p[1]) * this.h) / 24));
      for (let j = 1; j <= n; j++) way.push([lerp(p[0], q[0], j / n), lerp(p[1], q[1], j / n)]);
    }
    const [first, ...rest] = await this.overAll(way);
    await this.down(...first); await this.go(rest, ms); await this.up();
  }
  async hold(x, y, ms) { await this.down(x, y); await sleep(ms); await this.up(); }
  // ---- buttons
  async center(sel) { return this.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getBoundingClientRect().width); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [(r.x + r.width / 2) / innerWidth, (r.y + r.height / 2) / innerHeight, r.width, r.height] : null; })()`); }
  async press(ui, ms = 8000) {
    const sel = `[data-ui="${ui}"]`;
    const t = Date.now(); let last = null;
    for (;;) {
      const c = await this.center(sel);
      if (c && last && c[1] < 1 && Math.hypot(c[0] - last[0], c[1] - last[1]) < 0.002) { await this.tap(c[0], c[1]); return c; }
      last = c;
      if (Date.now() - t > ms) throw new Error('no button ' + ui);
      await sleep(70);
    }
  }
  async tool(id) {
    const s = await this.st();
    if (s.tool === id) return;
    const t = s.tools.find((x) => x.id === id);
    if (!t) throw new Error(`no ${id} on the tray (${s.tools.map((x) => x.id)})`);
    await this.tap(...t.screen);
    await sleep(60);
  }
  /** From the middle of a level to the garden: there is no home button on the HUD, only on the pause card. */
  async toGarden() { await this.press('pause'); await sleep(300); await this.press('garden'); await this.until('__COZY__.state().phase === "garden"'); }
  async care(ms = 8000) { await this.until('__COZY__.state().phase === "care"', ms); }
  async start(level) { await this.ev(`__FALCON_GAME__.startLevel(${level - 1})`); await this.until(`__COZY__.state().level === ${level} && __COZY__.state().phase === "care"`, 15000); }

  // ---- gestures, one job each. All of them read where things are now, as a player's eyes do.
  /** Strokes along what is still bare until the step is over. Returns seconds. */
  async sweep(tool, { speed = 420, limit = 40, id } = {}) {
    await this.tool(tool);
    const t0 = Date.now(), find = (s) => s.ailments.find((x) => x.type === 'bath' && !x.done && (id === undefined || x.id === id) && x.visit === s.visit);
    let s = await this.st(), a = find(s);
    if (!a) return 0;
    const stage = a.stage; let isDown = false;
    while (Date.now() - t0 < limit * 1000) {
      s = await this.st(); a = find(s);
      if (!a || a.stage !== stage || a.progress >= 1 || s.phase !== 'care') break;
      const path = wayOf(a).slice(0, 5);
      if (!path.length) { await sleep(60); continue; }
      if (!isDown) { await this.down(...path[0]); isDown = true; }
      let d = 0, at = this.touches.get(0);
      for (const p of path) { d += Math.hypot((p[0] - at[0]) * this.w, (p[1] - at[1]) * this.h); at = p; }
      await this.go(path, Math.max(120, (d / (speed * this.k / 1.5)) * 1000));
    }
    if (isDown) await this.up();
    return (Date.now() - t0) / 1000;
  }
  async rub(at, half, ms, times, dy = 0) {
    await this.down(at[0] - half, at[1]);
    for (let i = 0; i < times; i++) await this.go([[at[0] + (i % 2 ? -half : half), at[1] + (i % 2 ? dy : -dy)]], ms);
    await this.up();
  }
  /** Works on one ailment until it leaves its stage. */
  async job(id, { tries = 6, onBit } = {}) {
    let a = await this.a(id);
    if (!a || a.done) return true;
    if (a.job) return this.chore(id, { onBit });
    if (a.type === 'fleece') return this.shear(id, { onBit });
    if (a.type === 'vines') return this.untangle(id, { onBit });
    if (a.stage === 'germy') return this.hunt(id, { onBit });
    if (a.stage === 'broken') return this.mend(id, { onBit });
    if (a.stage === 'unmixed') return this.blend(id, { onBit });
    const was = a.stage, W = this.w, k = this.k, px = (n) => (n * k) / W, py = (n) => (n * k) / this.h;
    for (let i = 0; i < tries; i++) {
      a = await this.a(id);
      if (!a || a.stage !== was) return true;
      if (!a.screen) a = await this.seen(id);
      const at = touchAt(a);
      const out = at[0] >= 0.5 ? 1 : -1;
      const pull = async (n) => { await this.tool('tweezers'); await this.drag(at[0], at[1], at[0] + out * px(n * 1.25), at[1] - py(4), 380); };
      switch (`${a.type}:${a.stage}`) {
        case 'mud:mud': await this.tool('scrubber'); await this.rub(at, px(54), 300, 5, py(4)); break;
        case 'grime:caked': await this.tool('scrubber'); await this.rub(at, px(26), 110, 14, py(5)); break;
        case 'goo:sticky': await this.tool('shower'); await this.hold(...at, 1500); break;
        case 'goo:soft': await pull(90); break;
        case 'leaf:stuck': await pull(36); break;
        case 'thorn:stuck': await pull(52); break;
        case 'burr:stuck': await pull(72); break;
        case 'sting:stinger': await pull(40); break;
        case 'splinter:found': await pull(30); break;
        case 'flea:loose': await this.tool('tweezers'); { const n = await this.a(id); if (n.screen) await this.tap(...n.screen); } break;
        case 'scratch:sore': case 'cut:creamed': await this.tool('bandage'); await this.tap(...at, 120); break;
        case 'tangle:tangled': await this.tool('brush'); await this.rub(at, px(22), 220, 13, py(6)); break;
        case 'cut:grimy': await this.tool('cotton'); await this.rub(at, px(18), 260, 8, py(4)); break;
        case 'cut:clean': await this.tool('ointment'); await this.drag(at[0] - px(46), at[1], at[0] + px(46), at[1], 650); break;
        case 'sting:swollen': case 'bump:swollen': await this.tool('icepack'); await this.hold(...at, 2900); break;
        case 'rash:itchy': await this.tool('ointment'); {
          await this.down(...at);
          const ring = []; for (let n = 0; n <= 8; n++) ring.push([at[0] + Math.cos(n * 0.785) * px(22), at[1] + Math.sin(n * 0.785) * py(22)]);
          for (const x of [26, -26]) ring.push([at[0] + px(x), at[1]]); // and once through the middle: the ring alone misses dots of the wide rashes
          await this.go(ring, 2300); await this.up();
        } break;
        case 'fracture:hurt': await this.tool('xray'); { const [p, q] = a.finger ?? a.limb; await this.drag(...p, ...q, 2600, 200); } break;
        case 'fracture:cracked': await this.tool('wrap'); {
          const [p, q] = a.limb, m = (t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
          const dx = (q[0] - p[0]) * W, dy = (q[1] - p[1]) * this.h, L = Math.hypot(dx, dy), nx = (-dy / L) * 34 * k, ny = (dx / L) * 34 * k;
          const side = (t, s2) => { const c = m(t); return [c[0] + (s2 * nx) / W, c[1] + (s2 * ny) / this.h]; };
          await this.down(...side(1, -1));
          for (let n = 1; n <= 7; n++) await this.go([side(1 - n * 0.12, n % 2 ? 1 : -1)], 240);
          await this.up();
        } break;
        case 'fever:hot': await this.tool('thermometer'); await this.hold(...at, 2600); break;
        case 'fever:checked': case 'tummy:heard': await this.tool('syrup'); await this.hold(...(await this.mouth()), 800); break;
        case 'tummy:achy': await this.tool('stethoscope'); await this.hold(...at, 1500); break;
        case 'red_eye:teary': await this.tool('eyedrops'); await this.hold(...at, 5200); break;
        case 'splinter:hidden': await this.tool('magnifier'); await this.hold(...at, 1000); break;
        default: throw new Error(`no gesture for ${a.type}:${a.stage}`);
      }
      await sleep(260);
      const n = await this.a(id);
      if (!n || n.stage !== was) { this.log.push(`${id} ${a.type}:${was} x${i + 1}`); return true; }
    }
    this.log.push(`${id} ${a.type}:${was} FAILED after ${tries}`);
    return false;
  }
  /** One of the small jobs of src/play/jobs, done the way state().ailments[].job says: the gesture and its way, read again for every bit
   * of it. `pace` 1 is an easy hand, `think` the milliseconds it waits before each; `onBit` is told before each one. Returns the seconds it took, or false. */
  async chore(id, { pace = 1, limit = 40, onBit, think = 0 } = {}) {
    const t0 = Date.now(), first = await this.a(id), TOOLS = { stuck: 'glove', sand_ear: 'glove', quill: 'tweezers', shed: 'brush', ice: 'dryer', cough: 'mist', dull_shell: 'polish', film: 'tweezers', gash: 'ribbon' };
    const needs = (a) => (a.type === 'rinse' ? (a.stage === 'wet' ? 'dryer' : 'shower') : TOOLS[a.type]);
    let bit = 0, now = null;
    while (Date.now() - t0 < limit * 1000) {
      const a = await this.a(id);
      if (!a || a.done || !a.job) { if (this.touches.size) await this.up(); return (Date.now() - t0) / 1000; }
      if (needs(a) !== now) await this.tool((now = needs(a)));
      const { do: how, path } = a.job, end = path.at(-1);
      if (think) await sleep(think);
      await onBit?.(a, bit++);
      switch (how) {
        case 'wiggle': {
          await this.down((path[0][0] + end[0]) / 2, path[0][1]);
          for (let i = 0; i < 14; i++) { await this.go([i % 2 ? path[0] : end], 230 / pace); const n = await this.a(id); if (!n || n.stage !== a.stage) break; await onBit?.(n, bit++); }
          await this.up();
          break;
        }
        case 'tug': await this.down(...path[0]); await sleep(90); await this.go(path.slice(1), 420 / pace); await sleep(60); await this.up(); break;
        case 'line': await this.down(...path[0]); await sleep(60); for (let i = 1; i < 5; i++) { const f = i / 4; await this.go([[path[0][0] + (end[0] - path[0][0]) * f, path[0][1] + (end[1] - path[0][1]) * f]], 130 / pace); const n = await this.a(id); if (n) await onBit?.(n, bit++); } await sleep(40); await this.up(); break;
        case 'tip': await this.down(...path[0]); await this.go(path.slice(1), 450 / pace);
          for (let i = 0; i < 40; i++) { await sleep(100); const n = await this.a(id); if (!n || n.done) break; await onBit?.(n, bit++); }
          await this.up(); break;
        case 'hold': await this.down(...path[0]);
          for (let i = 0; i < 40; i++) { await sleep(100); const n = await this.a(id); if (!n || n.done || n.job.path[0].some((v, j) => Math.abs(v - path[0][j]) > 0.04)) break; await onBit?.(n, bit++); }
          await this.up(); break;
        case 'sweep': await this.down(...path[0]); await sleep(80);
          for (const p of path.slice(1)) { await this.go([p], 230 / pace); const n = await this.a(id); if (!n || n.stage !== a.stage) break; await onBit?.(n, bit++); }
          await sleep(120); await this.up(); break;
        case 'circle': { // round and round, two times and a bit
          const r = 24 * Math.min(this.w, this.h) / 360, at = (n) => [path[0][0] + (Math.cos(n * 0.7) * r) / this.w, path[0][1] + (Math.sin(n * 0.7) * r) / this.h];
          await this.down(...at(0));
          for (let i = 1; i < 26; i++) { await this.go([at(i)], 48 / pace); if (i % 4) continue; const n = await this.a(id); if (!n || n.done || n.job.missing.length < a.job.missing.length) break; await onBit?.(n, bit++); }
          await this.up(); break;
        }
        case 'breathe': await this.down(...path[0]); // on while it breathes in, off while it breathes out
          for (let i = 0; i < 6; i++) { await sleep(215 / pace); const n = await this.a(id); if (!n || n.done || n.job.missing.length < a.job.missing.length) break; await onBit?.(n, bit++); }
          await this.up(); await sleep(450 / pace); break;
        default: throw new Error('no gesture ' + how);
      }
      await sleep(250);
    }
    if (this.touches.size) await this.up();
    this.log.push(`${id} ${first.type} not done after ${limit} s: ${JSON.stringify((await this.a(id))?.job)}`);
    return false;
  }
  /** Off with the wool, one lane after the other from its tuft to its end. */
  async shear(id, { onBit, limit = 40 } = {}) {
    await this.tool('clipper');
    for (const t0 = Date.now(); Date.now() - t0 < limit * 1000;) {
      const a = await this.a(id);
      if (!a || a.done) return true;
      const way = a.finger ?? a.limb;
      if (!way) { await sleep(100); continue; }
      await onBit?.(a);
      await this.down(...way[0]); await sleep(60); await this.go(way.slice(1), 700); await sleep(40); await this.up(); await sleep(220);
    }
    this.log.push(`${id} fleece not done`);
    return false;
  }
  /** Pulls the vines out in the right order; `wrong` pulls of a vine that is held down come first. */
  async untangle(id, { onBit, wrong = 0, limit = 40 } = {}) {
    await this.tool('tweezers');
    for (const t0 = Date.now(); Date.now() - t0 < limit * 1000;) {
      const s = await this.st(), a = s.ailments.find((x) => x.id === id), q = s.puzzle;
      if (!a || a.done || !q || q.solved) return true;
      const o = (wrong > 0 && q.options.find((x) => !x.ok)) || q.options.find((x) => x.id === q.next) || q.options.find((x) => x.ok);
      if (!o) { await sleep(100); continue; }
      if (!o.ok) wrong--;
      await onBit?.(q, o);
      const [x, y] = o.screen, k = this.k, out = x < 0.5 ? -1 : 1, on = (v) => Math.min(0.985, Math.max(0.015, v));
      await this.drag(x, y, on(x + (out * 48 * k) / this.w), on(y + ((y > 0.62 ? -1 : 1) * 62 * k) / this.h), 420, 60); await sleep(500);
    }
    this.log.push(`${id} vines not done`);
    return false;
  }
  /** Puts the pieces into their gaps; first `wrong` of them into the gap of another one. */
  async mend(id, { onBit, wrong = 0, limit = 40 } = {}) {
    for (const t0 = Date.now(); Date.now() - t0 < limit * 1000;) {
      const s = await this.st(), a = s.ailments.find((x) => x.id === id), q = s.puzzle;
      if (!a || a.stage !== 'broken' || !q || q.solved) return true;
      const o = q.options.find((x) => x.id === q.next) ?? q.options[0], other = wrong > 0 && q.options.find((x) => x !== o);
      if (!o) { await sleep(100); continue; }
      if (!o.to) { await this.tap(...o.screen); await sleep(400); continue; } // it lies askew: a tap turns it
      if (other) wrong--;
      const to = (other || o).to, y = to[1] + (44 * this.k) / this.h; // the piece is held over the finger
      await this.down(...o.screen); await sleep(120); await onBit?.(q, o); await this.go([[(o.screen[0] + to[0]) / 2, (o.screen[1] + y) / 2]], 300); await onBit?.(q, o); await this.go([[to[0], y]], 300); await sleep(80); await this.up(); await sleep(600);
    }
    this.log.push(`${id} pieces not in`);
    return false;
  }
  /** Pours the bottles of the colour the pet thinks of; `wrong` times a pair that does not make it. */
  async blend(id, { onBit, wrong = 0, limit = 40 } = {}) {
    for (const t0 = Date.now(); Date.now() - t0 < limit * 1000;) {
      const s = await this.st(), a = s.ailments.find((x) => x.id === id), q = s.puzzle;
      if (!a || a.stage !== 'unmixed' || !q || q.solved) return true;
      const no = wrong > 0 && q.options.find((x) => !x.ok), o = no || q.options.find((x) => x.id === q.next);
      if (!o) { await sleep(120); continue; }
      await onBit?.(q, o); await this.tap(...o.screen); await sleep(350);
      if (no) { // and any other one with it: the bowl gives both back
        const two = (await this.st()).puzzle?.options[0];
        if (two) await this.tap(...two.screen);
        await sleep(900); await onBit?.(q, o); await sleep(1500); wrong--;
      } else await sleep(500);
    }
    this.log.push(`${id} not mixed`);
    return false;
  }
  /** Finds the germ with the glass and takes the bottle with its portrait. */
  async hunt(id, { onBit, wrong = 0, limit = 25 } = {}) {
    for (const t0 = Date.now(); Date.now() - t0 < limit * 1000;) {
      const s = await this.st(), a = s.ailments.find((x) => x.id === id), q = s.puzzle;
      if (!a || a.stage !== 'germy') return true;
      const o = (wrong > 0 && q?.options.find((x) => !x.ok)) || q?.options.find((x) => x.ok);
      if (o) { if (!o.ok) wrong--; await sleep(500); await onBit?.(q, o); await this.tap(...o.screen); await sleep(700); continue; }
      await this.tool('magnifier'); await this.hold(...touchAt(await this.seen(id)), 1000); await sleep(400);
    }
    this.log.push(`${id} germ not done`);
    return false;
  }
  /** The wound as soon as it can be seen; the pet moves and may hide it for a while. */
  async seen(id) { for (let i = 0; i < 12; i++) { const a = await this.a(id); if (a.screen) return a; await sleep(300); } throw new Error('hidden behind the pet: ' + id); }
  async near(id) { return (await this.seen(id)).screen; }
  /** The whole level by hand. `order(list, state)` may sort what is left; default: lowest id, wash first. */
  async play({ onStep, limit = 260, before } = {}) {
    const t0 = Date.now(); let bad = 0;
    for (;;) {
      const s = await this.st();
      if (Date.now() - t0 > limit * 1000) throw new Error('play: out of time');
      if (s.phase === 'treat' && before?.(s)) return { phase: 'here' };
      if (s.phase === 'treat') { await sleep(1000); await this.feed(); await this.until('["won","lost"].includes(__COZY__.state().phase)', 6000).catch(() => {}); continue; }
      if (s.phase === 'won' || s.phase === 'lost') return { phase: s.phase, stars: s.stars, comfort: s.comfort, sec: (Date.now() - t0) / 1000, log: this.log.splice(0) };
      if (s.phase !== 'care') { await sleep(80); continue; }
      if (before?.(s)) return { phase: 'here' }; // the caller wants this moment for itself
      const open = s.ailments.filter((a) => !a.done && a.visit === s.visit && a.stage !== 'covered');
      const bath = open.find((a) => a.type === 'bath');
      let what;
      if (bath && bath.stage === 'dirty' && bath.progress < 1) { await this.sweep('sponge'); what = 'soap'; }
      else {
        const next = open.find((a) => a.type !== 'bath');
        if (next) { what = `${next.type}:${next.stage}#${next.id}`; if (!(await this.job(next.id))) { if (++bad > 2) return { phase: 'stuck', at: what, sec: (Date.now() - t0) / 1000, log: this.log.splice(0) }; } }
        else if (bath) { await this.sweep(bath.stage === 'soapy' ? 'shower' : 'dryer'); what = bath.stage; await sleep(120); }
        else await sleep(100);
      }
      if (onStep && what) await onStep(what);
    }
  }
  /** Does everything that comes before the visit with the bath (levels 12 and 19: the clinic first). */
  async toBath(ms = 60000) {
    const t0 = Date.now();
    for (;;) {
      const s = await this.st(), b = s.ailments.find((a) => a.type === 'bath');
      if (s.phase === 'care' && b && b.visit === s.visit) return;
      if (Date.now() - t0 > ms) throw new Error('never came to the bath');
      const a = s.phase === 'care' ? s.ailments.find((x) => !x.done && x.visit === s.visit && x.stage !== 'covered') : null;
      if (a) await this.job(a.id); else await sleep(100);
    }
  }
  async feed() { const s = await this.st(), b = s.tools.find((t) => t.id === 'treat'); if (!b) return; await this.down(...b.screen); await sleep(40); await this.go([await this.mouth()], 500); await sleep(120); if (this.touches.size) await this.up(); }
}

export class Report {
  constructor(name) { this.name = name; this.rows = []; this.bad = 0; }
  ok(what, pass, extra = '') { if (!pass) this.bad++; const e = typeof extra === 'string' ? extra : JSON.stringify(extra); this.rows.push([what, pass, e]); console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${e ? '  | ' + e : ''}`); }
  note(what, v = '') { console.log(`     ${what}  ${typeof v === 'string' ? v : JSON.stringify(v)}`); }
  end() { console.log(`== ${this.name}: ${this.bad ? this.bad + ' FAILED' : 'all ok'}`); }
}
