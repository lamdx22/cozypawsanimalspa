// The small care jobs of src/play/jobs, one trial level after the other, played by what state() says is to be done next.
//   QA_FILE=<build of tests/trial_jobs> LEVELS=1,2 SIZE=360x640 node "<skill>/tools/falcon-browser.mjs" cdp -- node tests/qa/jobs.mjs
// Three pictures of every job: at the start, half way, done. Keep SCALE at 1: at 2 the browser halves the place of a finger while it takes a picture.
import { connect, Report, serve, sleep } from './lib.mjs';

const levels = (process.env.LEVELS ?? '1').split(',').map(Number), sizes = (process.env.SIZE ?? '360x640,844x390').split(',').map((s) => s.split('x').map(Number));
const srv = await serve(), b = await connect(), R = new Report('jobs');
for (const [w, h] of sizes) {
  for (const n of levels) {
    const g = await b.page(srv.url + '?level=' + n, w, h, { scale: Number(process.env.SCALE ?? 1) }), name = `${n}_${w}x${h}`;
    await g.care();
    await sleep(700);
    await g.shot(`${name}_0`);
    const t0 = Date.now();
    for (let guard = 0; guard < 40; guard++) {
      const s = await g.st();
      if (s.phase !== 'care') { if (s.phase === 'won' || s.phase === 'lost') break; await sleep(80); continue; }
      const a = s.ailments.find((x) => !x.done && x.visit === s.visit && x.stage !== 'covered');
      if (!a) { await sleep(80); continue; }
      let pictured = 0;
      const sec = a.job ? await g.chore(a.id, { onBit: async (x) => { const p = x.progress + (x.stage === 'wobbly' ? 1 : 0); if (p > 0.4 && !pictured) { pictured = 1; await g.shot(`${name}_${a.type}${a.id}_1`); } else if (x.stage === 'wobbly' && pictured === 1) { pictured = 2; await g.shot(`${name}_${a.type}${a.id}_2`); } } }) : await g.job(a.id);
      if (a.job) R.ok(`${name} ${a.type}#${a.id}`, sec !== false && sec < (a.type === 'dull_shell' ? 13 : 9), `${sec} s`);
      else if (!sec) R.ok(`${name} ${a.type}#${a.id}`, false);
      await sleep(250);
      await g.shot(`${name}_${a.type}${a.id}_9`);
    }
    const s = await g.st();
    R.ok(`${name} won`, s.phase === 'won', `${s.phase} stars ${s.stars} comfort ${s.comfort.toFixed(2)} in ${((Date.now() - t0) / 1000).toFixed(1)} s, ${s.drawCalls} calls, ${s.fps} fps ${g.log.splice(0)}`);
    R.ok(`${name} errors`, g.errors.length === 0, g.errors.slice(0, 3));
    await g.done();
  }
}
R.end(); srv.close(); b.close(); process.exit(R.bad ? 1 : 0);
