// The shower and the dryer are held by the handle (TECH_DESIGN section 20): while the coat is rinsed and dried, is every place the finger has to go on the screen,
// 12 px or more from its edges, under no button and far enough from the water for a hand not to hide it? And does a touch there wash what lies beside it?
// Usage: grip.mjs [<w>x<h> ...]      one level for each kind of pet; sizes: 360x640 390x844 844x390 768x1024
import { connect, serve, sleep, Report } from './lib.mjs';
const sizes = process.argv.length > 2 ? process.argv.slice(2) : ['360x640', '390x844', '844x390', '768x1024'], LEVELS = { puppy: 1, panda: 4, pug: 11, fox: 12, kitten: 14, bunny: 23 };
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const c = await connect(), srv = await serve(), r = new Report('grip ' + sizes.join(' '));
for (const size of sizes) {
  const [w, h] = size.split('x').map(Number), g = await c.page(srv.url + '?mock=1', w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` });
  for (const [pet, level] of Object.entries(LEVELS)) {
    await g.start(level); await g.toBath(); const bath = async () => (await g.st()).ailments.find((a) => a.type === 'bath');
    for (const a of (await g.st()).ailments.filter((x) => !x.done && ['leaf', 'thorn', 'burr', 'mud'].includes(x.type) && x.visit === (level === 12 ? 1 : 0))) await g.job(a.id);
    await g.sweep('sponge'); for (const a of (await g.st()).ailments.filter((x) => x.type === 'grime' && !x.done)) await g.job(a.id);
    for (const [stage, tool] of [['soapy', 'shower'], ['wet', 'dryer']]) {
      await g.until(`__COZY__.state().ailments.find((a) => a.type === 'bath').stage === '${stage}'`, 6000); await sleep(500); await g.tool(tool);
      const b = await bath(), p0 = b.progress, mid = [0, 1].map((k) => b.todo.reduce((s, q) => s + q[k], 0) / b.todo.length), off = (i) => Math.hypot(b.todo[i][0] - mid[0], b.todo[i][1] - mid[1]);
      const three = b.todo.map((_, i) => i).sort((m, n) => off(m) - off(n)).slice(0, 3); let p1 = p0; // the innermost: the tip of an ear swings away, and between two ears there is nothing
      for (const i of three) { await g.hold(...b.finger[i], 450); p1 = (await bath()).progress; if (p1 > p0 + 0.02) break; }
      let edge = 1e9, near = 1e9, n = 0, live = true; const under = new Set();
      const eye = (async () => { while (live) { const a = await bath(); if (a.stage !== stage) break; if (a.finger) for (const [i, [x, y]] of a.finger.entries()) { n++; edge = Math.min(edge, x * w, y * h, w - x * w, h - y * h); near = Math.min(near, Math.hypot((x - a.todo[i][0]) * w, (y - a.todo[i][1]) * h)); }
        for (const what of await g.ev(`${JSON.stringify(a.finger ?? [])}.map(([x, y]) => document.elementFromPoint(x * innerWidth, y * innerHeight)).filter((e) => e && e.id !== 'game').map((e) => e.closest('[data-ui],[data-tool]')?.outerHTML.slice(0, 60) ?? e.className)`)) under.add(what); await sleep(60); } })();
      const sec = await g.sweep(tool); live = false; await eye; const over = await bath();
      r.ok(`${pet} (level ${level}) ${size} ${tool}`, p1 > p0 + 0.02 && edge >= 12 && near >= 55 && !under.size && (over.done || over.stage !== stage || over.progress >= 1), { firstTouch: +(p1 - p0).toFixed(3), looked: n, toEdge: Math.round(edge), toWater: Math.round(near), under: [...under], sec: +sec.toFixed(1) });
    }
  }
  r.ok(`${size}: no errors`, !g.errors.length, g.errors.slice(0, 3)); await g.done();
}
r.end(); srv.close(); c.close();
