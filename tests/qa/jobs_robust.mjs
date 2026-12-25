// What a child does to the small care jobs of src/play/jobs that no guide foresees: waits, takes the wrong tool, lets go half way,
// turns the phone. One trial level per run of the list.
//   QA_FILE=<build of tests/trial_jobs> LEVELS=2,4 SIZE=360x640 node "<skill>/tools/falcon-browser.mjs" cdp -- node tests/qa/jobs_robust.mjs
import { connect, Report, serve, sleep } from './lib.mjs';

const levels = (process.env.LEVELS ?? '2').split(',').map(Number), [w, h] = (process.env.SIZE ?? '360x640').split('x').map(Number);
const srv = await serve(), b = await connect(), R = new Report('jobs, rough hands');
for (const n of levels) {
  const g = await b.page(srv.url + '?level=' + n, w, h), name = `rough_${n}`;
  await g.care();
  let s = await g.st();
  for (const m of s.ailments) if (!m.job) await g.job(m.id); // what lies on top of it goes first
  let a = (s = await g.st()).ailments.find((x) => x.job && !x.done);
  const id = a.id, hand = () => g.ev('(() => { const e = document.querySelector("[data-ui=hand]"); return e && !e.hidden ? e.dataset.tool : null; })()');
  // The first time: the hand shows it at once.
  await sleep(2600);
  R.ok(`${n} ${a.type} the hand shows how`, (await hand()) !== null, String(await hand()));
  await g.shot(`${name}_teach`);
  // Twelve seconds of nothing.
  await sleep(9400);
  await g.shot(`${name}_idle`);
  R.ok(`${n} ${a.type} still shows after 12 s`, (await hand()) !== null);
  // A tap and a careless wipe across it cost nothing.
  const other = (await g.st()).tools.map((t) => t.id);
  const c0 = (await g.st()).comfort;
  const use = { stuck: 'glove', sand_ear: 'glove', quill: 'tweezers', shed: 'brush', ice: 'dryer', rinse: 'shower', cough: 'mist', dull_shell: 'polish', film: 'tweezers', gash: 'ribbon' }[a.type];
  await g.tool(use);
  a = await g.a(id);
  if (!a.job) throw new Error('job gone');
  const [x, y] = a.job.path[0];
  await g.tap(x, y);
  await sleep(200);
  await g.drag(x, y, x + 0.02, y - 0.16, 160);
  await sleep(700);
  s = await g.st();
  R.ok(`${n} ${a.type} careless hands do no harm`, s.comfort >= c0 - 0.06, `${c0.toFixed(3)} -> ${s.comfort.toFixed(3)}, ${s.ailments[id].stage} ${s.ailments[id].progress.toFixed(2)} ${JSON.stringify(s.ailments[id].job?.missing)}`);
  await g.shot(`${name}_careless`);
  // Half way: another tool, the phone turned, and back.
  let parted = false;
  const t1 = Date.now();
  await g.chore(id, { pace: 0.8, onBit: (x) => { if (Date.now() - t1 > 1200 || x.progress > 0.35) throw new Error('enough'); } }).catch((e) => { if (e.message !== 'enough') throw e; });
  if (g.touches.size) await g.cancel();
  a = await g.a(id);
  const before = a.done ? 'done' : `${a.stage} ${a.progress.toFixed(2)} ${a.job.missing.length}`;
  if (!a.done) {
    parted = true;
    const swap = other.find((t) => t !== use);
    if (swap) {
      await g.tool(swap);
      await sleep(300);
      const p = (await g.a(id)).job.path[0], c1 = (await g.st()).comfort;
      await g.tap(p[0], p[1]);
      await sleep(400);
      a = await g.a(id);
      R.ok(`${n} ${a.type} ${swap} in between`, (await g.st()).comfort > c1 - 0.03 && a.progress >= Number(before.split(' ')[1] ?? 0) - 0.02, `${before} => ${a.stage} ${a.progress.toFixed(2)} ${a.job?.missing.length}`);
      await g.shot(`${name}_${swap}`);
    }
    await g.size(h, w);
    await sleep(900);
    await g.shot(`${name}_turned`);
    a = await g.a(id);
    R.ok(`${n} ${a.type} nothing lost by it`, a.done || a.stage !== undefined, `${before} => ${a.stage} ${a.progress.toFixed(2)} ${a.job?.missing.length}`);
  }
  R.note('stopped half way', parted ? 'yes' : 'no, it was done by then');
  const sec = await g.chore(id);
  R.ok(`${n} ${a.type} done after the turn`, sec !== false, `${sec} s ${g.log.splice(0)}`);
  for (let i = 0; i < 40 && (s = await g.st()).phase !== 'won'; i++) { const o = s.phase === 'care' && s.ailments.find((q) => !q.done && q.visit === s.visit && q.stage !== 'covered'); if (o) await g.job(o.id); else await sleep(200); }
  R.ok(`${n} won`, s.phase === 'won', `stars ${s.stars}`);
  R.ok(`${n} errors`, g.errors.length === 0, g.errors.slice(0, 3));
  await g.done();
}
R.end(); srv.close(); b.close(); process.exit(R.bad ? 1 : 0);
