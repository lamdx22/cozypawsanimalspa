// Group 1: A-06 (offline), A-01, A-02, A-05. A-03 is in all30.mjs, A-07 is tests/check_levels.mjs.
import { connect, serve, sleep, Report } from './lib.mjs';
const c = await connect(), srv = await serve(), r = new Report('group1'), U = srv.url;
{
  const g = await c.page(U + '?mock=1', 540, 960);
  await g.until('__qa.ev.length > 0', 5000).catch(() => {});
  const s = await g.st();
  r.ok('A-01 levelStart by itself', (await g.events()).join() === 'levelStart:0', await g.events());
  r.ok('A-01 state', s.level === 1 && s.phase === 'care' && Math.abs(s.comfort - 0.5) < 0.01 && s.tool === null && s.station === 'spa' && s.visit === 0, { phase: s.phase, comfort: s.comfort, tool: s.tool, station: s.station, visit: s.visit, fps: s.fps, q: s.quality, calls: s.drawCalls });
  r.ok('A-01 no postcard, no card', !(await g.center('[data-ui=postcard]')) && !(await g.center('.card')));
  await g.shot('A01_portrait');
  await g.sweep('sponge', { limit: 6 });
  const b = await g.a(0);
  r.ok('A-06 playable with https/wss blocked', b.progress > 0.2 || b.stage !== 'dirty', { progress: b.progress, stage: b.stage });
  r.note('A-06 requests', g.requests);
  r.ok('A-06 no errors offline', g.errors.length === 0, g.errors.slice(0, 5));
  await g.done();
}
{
  const g = await c.page(U + '?mock=1&level=3');
  await g.care();
  await g.start(3); await sleep(300); await g.start(7); await sleep(300);
  r.ok('A-02 one levelStart per entry', (await g.events()).join() === 'levelStart:2,levelStart:2,levelStart:6', await g.events());
  r.note('log_level', await g.logLevel());
  r.ok('A-02 no errors', g.errors.length === 0, g.errors.slice(0, 5));
  await g.done();
}
{
  const g = await c.page(U + '?mock=1&level=2');
  await g.care();
  await g.ev('__FALCON_GAME__.debug.win()'); await sleep(4000);
  r.ok('A-05 win then Pass, once', (await g.events()).join() === 'levelStart:1,win' && (await g.logLevel()).join() === 'Start:2,Pass:2', [await g.events(), await g.logLevel()]);
  r.ok('A-05 end card', !!(await g.center('[data-ui=ending]')) && !!(await g.center('[data-ui=next]')));
  await g.shot('A05_win');
  await g.start(7); await sleep(300);
  await g.ev('__FALCON_GAME__.debug.lose()'); await sleep(3000);
  r.ok('A-05 lose then Fail, once', (await g.events()).join() === 'levelStart:1,win,levelStart:6,lose' && (await g.logLevel()).join() === 'Start:2,Pass:2,Start:7,Fail:7', [await g.events(), await g.logLevel()]);
  r.ok('A-05 rest card', !!(await g.center('[data-ui=retry]')));
  await g.shot('A05_lose');
  r.note('lose payload', await g.ev('__qa.ev.find((e) => e[0] === "lose")[1]'));
  r.note('log_level raw', await g.ev('FalconSDK.mock.sent("log_level").map((m) => m.data)'));
  r.ok('A-05 no errors', g.errors.length === 0, g.errors.slice(0, 5));
  await g.done();
}
r.end(); srv.close(); c.close();
