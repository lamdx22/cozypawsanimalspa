// Groups 7 and 8: G-01 G-03 H-03 H-05 (docs/TEST_PLAN.md).
import { connect, serve, sleep, Report } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('group7-8'), U = srv.url;
const only = process.argv.slice(2), want = (n) => !only.length || only.includes(n);
const err = (g, n) => r.ok(n + ' no errors', !g.errors.length, g.errors.slice(0, 4));
const hand = (g) => g.ev(`(() => { const h = document.querySelector('[data-ui=hand]'); if (!h || h.hidden) return null; const b = h.getBoundingClientRect(), o = +getComputedStyle(h).opacity; const p = [...h.querySelectorAll('*')].map((e) => e.getBoundingClientRect()).find((q) => q.width > 10); return { tool: h.dataset.tool, x: +((p ?? b).x / innerWidth).toFixed(3), y: +((p ?? b).y / innerHeight).toFixed(3), o, disp: getComputedStyle(h).display }; })()`);
if (want('G-01')) for (const [w, h] of [[540, 960], [960, 540]]) {
  const g = await c.page(U + '?mock=1', w, h, { scale: 1.5 }); await g.care();
  for (let n = 1; n <= 6; n++) {
    await g.start(n); await sleep(4300); await g.shot(`G01_${w > h ? 'L' : 'P'}_${n}`);
    const s = await g.st(), t = await g.ev(`(() => { const q = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { bar: q('.bar'), quests: q('.quests'), tray: q('.tray') }; })()`);
    r.ok(`G-01 L${n} ${w}x${h} wounds on screen`, s.ailments.every((a) => a.screen), { ...t, null: s.ailments.filter((a) => !a.screen).map((a) => a.id) });
  }
  err(g, 'G-01'); await g.done();
}
if (want('G-03')) {
  const g = await c.page(U + '?mock=1'); await g.care();
  const trail = async (ms) => { const o = []; const t = Date.now(); while (Date.now() - t < ms) { const h = await hand(g); if (h) o.push([h.tool, h.x, h.y]); await sleep(60); } return o; };
  const span = (o) => o.length ? { n: o.length, tools: [...new Set(o.map((v) => v[0]))], x: [Math.min(...o.map((v) => v[1])), Math.max(...o.map((v) => v[1]))], y: [Math.min(...o.map((v) => v[2])), Math.max(...o.map((v) => v[2]))] } : null;
  const tray = () => g.ev(`(() => { const t = document.querySelector('.tray'); return { led: t.classList.contains('led'), b: [...t.querySelectorAll('[data-tool]')].map((e) => [e.dataset.tool, +(+getComputedStyle(e).opacity).toFixed(2), e.className.replace(/\\s+/g, ' ').trim()]) }; })()`), row = (t, id) => t.b.find((x) => x[0] === id), lit = (t, id) => t.led && row(t, id)[1] > 0.95 && row(t, id)[2].includes('next');
  const ring = () => g.ev(`!!document.querySelector('[data-ui=hand] .ring, [data-ui=hand] circle')`), wide = (o) => o && o.x[1] - o.x[0] > 0.3 && o.y[1] - o.y[0] > 0.3;
  await sleep(4000); await g.shot('G03_a1'); await sleep(550); await g.shot('G03_a2'); await sleep(550); await g.shot('G03_a3');
  const a = span(await trail(3000)), mud = (await g.st()).ailments.find((x) => x.type === 'mud'); r.ok('G-03 the hand takes the scrubber across the mud, no ring', a && a.tools.join() === 'scrubber' && a.x[1] - a.x[0] > 0.12 && a.y[1] - a.y[0] < 0.35 && !(await ring()), { ...a, mud: mud.screen });
  const T0 = await tray(); r.ok('G-03 first rescue tray: scrubber lit, the later tools at 55%', lit(T0, 'scrubber') && T0.b.filter((x) => x[0] !== 'scrubber').every((x) => Math.abs(x[1] - 0.55) < 0.03), T0);
  await g.down(0.1, 0.15); await sleep(120); const hid = await hand(g); await g.up(); r.ok('G-03 a touch hides the hand', !hid || +hid.o === 0 || hid.disp === 'none', hid);
  { const s = await g.st(), sh = s.tools.find((x) => x.id === 'shower'); await g.tap(...sh.screen); await sleep(120); r.ok('G-03 a faded tool can still be taken', (await g.st()).tool === 'shower', (await g.st()).tool); }
  await g.job(mud.id); await sleep(4000); await g.shot('G03_b'); const T1 = await tray(), b = span(await trail(4000)); r.ok('G-03 mud gone: the sponge, all over the body', b && b.tools.join() === 'sponge' && wide(b), b); r.ok('G-03 ... and its button is lit, the scrubber ticked', lit(T1, 'sponge') && row(T1, 'scrubber')[2].includes('ok'), T1);
  await g.sweep('sponge'); await sleep(4000); await g.shot('G03_c'); const T2 = await tray(), d = span(await trail(4000)); r.ok('G-03 then long strokes with the shower', d && d.tools.join() === 'shower' && d.y[1] - d.y[0] > 0.3 && lit(T2, 'shower'), [d, T2]);
  await g.sweep('shower'); await sleep(4000); await g.shot('G03_d'); const T3 = await tray(), e = span(await trail(3500)); r.ok('G-03 then the dryer', e && e.tools.join() === 'dryer' && lit(T3, 'dryer'), [e, T3]);
  const res = await g.play(); await sleep(2700); r.note('won', res.phase); await g.start(1); await sleep(2500); const T4 = await tray(); await g.shot('G03_again'); r.ok('G-03 won once: no button is faded in level 1 any more', !T4.led && T4.b.every((x) => x[1] > 0.95), T4);
  err(g, 'G-03'); await g.done();
  { const g = await c.page(U + '?mock=1'); await g.care(); const h2 = () => hand(g), tr = () => g.ev(`[...document.querySelectorAll('.tray [data-tool]')].map((e) => [e.dataset.tool, +(+getComputedStyle(e).opacity).toFixed(2), e.className.replace(/\\s+/g, ' ').trim()])`);
    await g.sweep('sponge'); let hop = null; const t = Date.now(); while (Date.now() - t < 2000 && hop === null) { const q = await tr(); if (q.find((x) => x[0] === 'scrubber')[2].includes('wig')) hop = Date.now() - t; else await sleep(30); }
    const q = await tr(); await g.shot('G03_soapfirst_1'); await sleep(4000); await g.shot('G03_soapfirst_2'); const h = await h2(); r.ok('G-03 soap first: sponge ticked, scrubber hops at once, the hand shows the scrubber', q.find((x) => x[0] === 'sponge')[2].includes('ok') && hop !== null && hop < 1000 && h?.tool === 'scrubber', { hop, q, h }); err(g, 'G-03 soap first'); await g.done(); }
}
if (want('H-03')) {
  const g = await c.page(U + '?mock=1'); await g.care(); const res = await g.play(); r.ok('H-03 level 1 won', res.phase === 'won', res.stars);
  await sleep(2700); await g.press('next'); await sleep(1500); await g.press('help'); await g.care(); await sleep(400);
  await g.press('pause'); await sleep(300); await g.press('music'); await sleep(200); const on = await g.ev(`document.querySelector('[data-ui=music]').getAttribute('aria-pressed')`);
  await g.s('Page.reload'); await g.until('!!window.__COZY__ && document.body.classList.contains("ready") && window.__qa.ev.length > 0', 30000); await sleep(700);
  let s = await g.st(); const save = await g.ev('FalconSDK.userData.get()');
  r.ok('H-03 back in level 2, no postcard', s.level === 2 && s.phase === 'care' && (await g.events()).join() === 'levelStart:1' && !(await g.center('[data-ui=postcard]')), [s.level, s.phase, await g.events()]);
  r.ok('H-03 save: stars, slot, music off', save.stars[0] === 3 && save.slots[0] === 0 && !save.music && !!save.sound && on === 'false', save);
  await g.press('pause'); await sleep(300); r.ok('H-03 music switch still off', (await g.ev(`document.querySelector('[data-ui=music]').getAttribute('aria-pressed')`)) === 'false'); await g.press('garden'); await sleep(2500);
  s = await g.st(); r.ok('H-03 Biscuit in the garden', s.guests === 1, s.guests); await g.shot('H03_garden');
  await g.start(1); await sleep(4500); const h = await hand(g); await g.shot('H03_l1_again');
  r.ok('H-03 no sponge lesson any more', !h, h); err(g, 'H-03'); await g.done();
}
if (want('H-05')) for (const q of ['', '&q=low']) for (const n of [18, 26, 30]) {
  const g = await c.page(U + '?mock=1&level=' + n + q); await g.care(); const f = { idle: [], work: [] }; let calls = 0, live = true, mode = 'idle', tri = 0;
  await g.ev(`(() => { let l = performance.now(); window.__ft = []; (function f(t) { window.__ft.push(t - l); l = t; requestAnimationFrame(f); })(l); })()`);
  const watch = (async () => { while (live) { try { const s = await g.st(); calls = Math.max(calls, s.drawCalls); tri = Math.max(tri, s.triangles); f[mode].push(s.fps); } catch {} await sleep(120); } })();
  await sleep(3000); const idle = await g.ev(`(() => { const a = __ft.splice(0).slice(5).sort((x, y) => x - y); return { med: a[a.length >> 1], p95: a[(a.length * 0.95) | 0] }; })()`);
  mode = 'work';
  if (n === 18) { await g.job(0); await g.job(1); } else { await g.sweep('sponge'); }
  const work = await g.ev(`(() => { const a = __ft.splice(0).slice(5).sort((x, y) => x - y); return { med: a[a.length >> 1], p95: a[(a.length * 0.95) | 0] }; })()`);
  const soaped = await g.st(); if (n !== 18) await g.shot(`H05_L${n}${q ? '_low' : ''}`); let moveCalls = 0;
  if (n !== 18) { await g.play({ onStep: async () => {} , limit: 1 }).catch(() => {}); }
  live = false; await watch;
  const ms = (v) => `${v.med.toFixed(1)}/${v.p95.toFixed(1)} ms`;
  r.ok(`H-05 L${n} ${q || 'auto'} (${soaped.quality}) calls ${calls}, ${tri} tris`, calls < 120, { idle: ms(idle), work: ms(work), drop: `${Math.round((1 - idle.med / work.med) * 100)}%` });
  err(g, `H-05 L${n}`); await g.done();
}
r.end(); srv.close(); c.close();
