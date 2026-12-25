// R-01: strokes that begin right under the row of quests, at the ears of level 23, and what a touch on, under and across an icon does. Usage: ears.mjs [w x h ...]
import { connect, serve, sleep, Report } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('ears'), sizes = process.argv.slice(2);
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
for (const [w, h] of (sizes.length ? sizes : ['360x640', '540x960', '768x1024', '390x844', '844x390']).map((s) => s.split('x').map(Number))) {
  const g = await c.page(srv.url + '?mock=1&level=23', w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
  const N = `${w}x${h}`, u = Math.min(1.5, Math.min(w, h) / 360), t0 = Date.now(), first = await g.st(), bathId = first.ailments.find((a) => a.type === 'bath').id;
  const icons = () => g.ev(`[...document.querySelectorAll('.quest')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })`), peek = () => g.ev(`[...document.querySelectorAll('.quest')].map((e, i) => e.classList.contains('peek') ? i : -1).filter((i) => i >= 0)`);
  const fat = async (type, pts) => g.s('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y, radiusX: 12, radiusY: 12, id: 0 })) });
  const stroke = async (x0, y0, x1, y1, ms, seen) => { await fat('touchStart', [[x0, y0]]); await sleep(20); const o = [(await peek()).length]; const n = Math.round(ms / 14); for (let i = 1; i <= n; i++) { await fat('touchMove', [[x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]]); await sleep(12); if (i % 12 === 0) o.push((await peek()).length); } await fat('touchEnd', []); await seen?.(); return Math.max(...o); };
  // the tip of one ear is the highest place still bare; the other ear is its mirror image
  const mid = first.petMouth[0], tip = [...first.ailments.find((a) => a.type === 'bath').todo].sort((a, b) => a[1] - b[1])[0];
  const ears = [tip, [2 * mid - tip[0], tip[1]]].map((p) => [p[0] * w, p[1] * h]); r.note(`${N} ear tips, px`, ears.map((e) => e?.map(Math.round)));
  await g.sweep('sponge'); for (const a of (await g.st()).ailments.filter((a) => ['mud', 'grime'].includes(a.type))) await g.job(a.id); await g.until(`__COZY__.state().ailments.find((a) => a.type === 'bath').stage === 'soapy'`, 4000); await sleep(700);
  for (const tool of ['shower', 'dryer']) {
    await g.tool(tool); await g.until(`!document.querySelector('.quest.peek')`, 8000); const o = [];
    for (const e of ears) { const q = await icons(); const under = Math.max(0, ...q.filter((b) => e[0] > b[0] - 3 * u && e[0] < b[2] + 3 * u).map((b) => b[3])); const y0 = Math.max(under ? under + 2.5 * u : 0, Math.min(e[1], under ? under + 2.5 * u : e[1])); const p0 = (await g.a(bathId)).progress, [f, z] = await g.overAll([[e[0] / w, y0 / h], [(e[0] + (mid * w - e[0]) * 0.4) / w, y0 / h + 0.3]]), k = await stroke(f[0] * w, f[1] * h, z[0] * w, z[1] * h, 700); await sleep(60); const a = await g.a(bathId), p1 = a.progress; o.push({ from: [Math.round(e[0]), Math.round(y0)], iconEdge: Math.round(under), gain: +(p1 - p0).toFixed(3), pills: k }); }
    r.ok(`${N} ${tool}: every ear stroke works, no pill opens`, o.every((x) => x.gain > 0.01 && !x.pills), o);
    if (tool === 'shower') await g.shot(`R01_${w}_ears`);
    await g.sweep(tool); await sleep(500);
  }
  await sleep(400); const res = await g.play(); r.ok(`${N} level 23 done by hand`, res.phase === 'won' && res.stars === 3, { sec: +((Date.now() - t0) / 1000).toFixed(1), stars: res.stars, comfort: +res.comfort.toFixed(3) });
  // the icons themselves
  await g.start(23); await g.until(`!document.querySelector('.quest.peek')`, 12000); await sleep(200); await g.tool('sponge'); const q = await icons(), out = [];
  for (let i = 0; i < q.length; i++) { const b = q[i], x = (b[0] + b[2]) / 2; await stroke(x, b[3] + 4 * u, x, b[3] + 4 * u, 60); const under = await peek(); await g.until(`!document.querySelector('.quest.peek')`, 9000); const p0 = (await g.a(bathId)).progress; const y = (b[1] + b[3]) / 2; await stroke(x, y, x, y, 60); await sleep(120); const on = await peek(), p1 = (await g.a(bathId)).progress; await g.until(`!document.querySelector('.quest.peek')`, 9000); out.push({ i, size: [Math.round(b[2] - b[0]), Math.round(b[3] - b[1])], under, on, soap: +(p1 - p0).toFixed(3) }); }
  if (w < h) r.ok(`${N} 4u under an icon opens nothing, its middle opens that one and never soaps`, out.every((x) => !x.under.length && x.on.join() === String(x.i) && x.soap === 0), out); else r.note(`${N} the list`, out);
  if (w < h) { const b = q[0], x = (b[0] + b[2]) / 2, p0 = (await g.a(bathId)).progress; await stroke(x, (b[1] + b[3]) / 2, x, h * 0.45, 700); await sleep(80); r.ok(`${N} a stroke from an icon down to the pet reaches the pet`, (await g.a(bathId)).progress > p0, [p0, (await g.a(bathId)).progress]); }
  r.ok(`${N} no errors`, !g.errors.length, g.errors.slice(0, 3)); await g.done();
}
r.end(); srv.close(); c.close();
