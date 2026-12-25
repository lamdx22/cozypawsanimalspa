// Does the row of quests swallow touches meant for the pet? The row gets no DOM events: the game compares the touch with the icons, so this judges
// by what happens: does a pill open (`peek`), and does the sponge soap the place under the finger. Usage: quest_row.mjs [w x h ...]
import { connect, serve, sleep, Report } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('quest row'), sizes = process.argv.slice(2);
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
for (const [w, h] of (sizes.length ? sizes : ['360x640', '390x844', '540x960', '844x390']).map((s) => s.split('x').map(Number))) {
  const g = await c.page(srv.url + '?mock=1', w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
  const bad = [], near = [], u = Math.min(1.5, Math.min(w, h) / 360), peek = () => g.ev(`document.querySelectorAll('.quest.peek').length`);
  const touch = async (x, y, ms) => { const p = [{ x, y, radiusX: 12, radiusY: 12, id: 0 }]; await g.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p }); await sleep(ms); const n = await peek(); await g.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return n; };
  for (let n = 1; n <= 30; n++) {
    await g.start(n); await g.until(`!document.querySelector('.quest.peek')`, 12000); await sleep(150);
    const s = await g.st(), q = await g.ev(`[...document.querySelectorAll('.quest')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })`);
    const pts = s.ailments.filter((a) => a.visit === s.visit).flatMap((a) => (a.type === 'bath' ? a.todo.map((p) => ['bath', p]) : a.screen ? [[`${a.type}#${a.id}`, a.screen]] : []));
    for (const [name, p] of pts) {
      const x = p[0] * w, y = p[1] * h, gap = Math.min(...q.map((b) => Math.max(b[0] - x, x - b[2], b[1] - y, y - b[3]))); if (gap > 12 * u) continue;
      if (name === 'bath') await g.tool('sponge'); const a = name === 'bath' ? (await g.a(0)) ?? null : null, before = (await g.st()).ailments.find((z) => z.type === 'bath')?.progress ?? 0;
      const open = await touch(x, y, name === 'bath' ? 260 : 60); await sleep(40); const after = (await g.st()).ailments.find((z) => z.type === 'bath')?.progress ?? 0;
      const row = `L${n} ${name} ${gap.toFixed(0)}px from an icon${name === 'bath' ? ` soap +${((after - before) * 100).toFixed(1)}%` : ''}${open ? ' -> THE ROW TOOK IT' : ''}`; near.push(row); if (open || (name === 'bath' && after <= before)) bad.push(row);
      if (open) await g.until(`!document.querySelector('.quest.peek')`, 12000);
    }
  }
  r.ok(`${w}x${h}: every wound and bath point close to the row belongs to the pet`, !bad.length, bad); r.note('points close to it', `${near.length}: ${near.join(' | ').slice(0, 900)}`); r.ok(`${w}x${h} no errors`, !g.errors.length, g.errors.slice(0, 3)); await g.done();
}
r.end(); srv.close(); c.close();
