// Every puzzle done wrong on purpose, five times over, with real touches; then careless things that must cost nothing; then right. It never gets stuck, a wrong one costs 0.02 and 0.06 at most, two wrongs still make 3 stars.
// Usage: wrongs.mjs <w>x<h> <level> ...      Pictures: wrongs/<size>_<level>_{ask,wrong2,wrong5,slips}
import fs from 'node:fs'; import path from 'node:path';
import { connect, serve, sleep, Report, LEVELS, SHOTS, touchAt } from './lib.mjs';
import { known, n3, toJob, asked, on, gapFor } from './r9lib.mjs';
const [size, ...levels] = process.argv.slice(2), [w, h] = size.split('x').map(Number), c = await connect(), srv = await serve(), r = new Report('wrong on purpose ' + size); fs.mkdirSync(path.join(SHOTS, 'wrongs'), { recursive: true });
const KIND = { vines: 'vines', shell: 'shell', locket: 'locket' };
for (const n of levels.map(Number)) for (const many of [2, 5]) {
  const L = LEVELS[n - 1], own = L.visits.flatMap((v) => v.ailments).find((a) => a.puzzle), kind = own.puzzle.kind, stage = { germ: 'germy', bones: 'broken', mix: 'unmixed' }[kind] ?? null, tag = `L${n} ${kind} ${own.puzzle.hard}, ${many} wrong`;
  const g = await c.page(srv.url + '?mock=1&level=' + n, w, h, { init: known(n) }), pic = (s) => g.shot(`wrongs/${size}_${String(n).padStart(2, '0')}_${s}`);
  try {
    await g.care(); const a = await toJob(g, own.type, stage); let q = await asked(g, a); if (!q) throw new Error('nothing to choose from'); if (many === 2) await pic('ask');
    if (kind === 'vines') await g.tool('tweezers'); const rows = []; let stuck = 0;
    for (let i = 0; i < many; i++) {
      const s0 = await g.st(); q = s0.puzzle; if (!q || q.solved) { rows.push('solved by a wrong one'); break; }
      if (kind === 'vines') { const o = q.options.filter((x) => !x.ok)[i % Math.max(1, q.options.filter((x) => !x.ok).length)]; if (!o) { rows.push('no wrong one left'); break; } const [x, y] = o.screen; await g.drag(x, y, on(x + ((x < 0.5 ? -1 : 1) * 48 * g.k) / w), on(y + ((y > 0.62 ? -1 : 1) * 62 * g.k) / h), 420, 60); await sleep(700); }
      else if (kind === 'germ') { const o = q.options.find((x) => !x.ok); if (!o) { rows.push('no wrong one left'); break; } await g.tap(...o.screen); await sleep(1100); }
      else if (kind === 'mix') { const bad = q.options.filter((x) => !x.ok); if (!bad.length) { rows.push('no wrong one left'); break; } await g.tap(...bad[0].screen); await sleep(350); const o2 = (await g.st()).puzzle?.options ?? []; const two = o2.find((x) => !x.ok) ?? o2[0]; if (two) await g.tap(...two.screen); await sleep(3600); }
      else { // a piece into the gap of another one
        let o = q.options.find((x) => x.to), t = q.options.find((x) => x !== o && x.to && x.ok); const spare = q.options.find((x) => !x.ok); if (spare && i === 1) { t = q.options.find((x) => x.to); o = spare; }
        if (!o || !t) { const ask = q.options.find((x) => x.ok && !x.to); if (ask && stuck++ < 6) { await g.tap(...ask.screen); await sleep(500); i--; continue; } rows.push('no second gap'); break; }
        await g.down(...o.screen); await sleep(100); await g.go([gapFor(g, t.to)], 520); await sleep(90); await g.up(); await sleep(900); }
      const s1 = await g.st(); rows.push(`${n3(s0.comfort)}>${n3(s1.comfort)} wrongs ${s0.puzzle.wrongs}>${s1.puzzle?.wrongs} options ${s0.puzzle.options.length}>${s1.puzzle?.options.length}`);
      if (many === 5 && (i === 1 || i === 4)) await pic('wrong' + (i + 1));
    }
    const costs = rows.map((x) => { const m = /^([\d.]+)>([\d.]+)/.exec(x); return m ? n3(m[1] - m[2]) : null; }).filter((v) => v !== null), sum = n3(costs.reduce((p, q) => p + q, 0));
    const bad = rows.filter((x) => { const m = /^([\d.]+)>([\d.]+) wrongs (\d+)>(\d+)/.exec(x); if (!m) return false; const v = m[1] - m[2], due = Math.min(3, +m[4]) - Math.min(3, +m[3]); return Math.abs(v - due * 0.02) > 0.012; }); /* on its way to a wrong gap a piece may drop into its own: that is no mistake */ r.ok(`${tag}: 0.02 each, 0.06 at most`, !bad.length && sum < 0.075, { sum, rows });
    if (many === 5) { // careless: nothing of this may cost or lose a thing
      const s0 = await g.st(); q = s0.puzzle; const done = [];
      if (q && !q.solved) {
        if (['shell', 'bones', 'locket'].includes(kind)) { for (const to of [[0.5, 0.06], [on(0), 0.5], [0.5, 0.999], [on(1), 0.99]]) { const o = (await g.st()).puzzle.options[0]; if (!o) break; await g.down(...o.screen); await sleep(80); await g.go([to], 350); await sleep(60); await g.up(); await sleep(650); done.push('dropped at ' + to.map((v) => v.toFixed(2))); }
          const two = (await g.st()).puzzle.options; if (two.length > 1) { await g.down(...two[0].screen, 0); await sleep(60); await g.down(...two[1].screen, 1); await sleep(60); await g.go([[0.5, 0.3]], 250, 1); await g.up(1); await g.up(0); await sleep(600); done.push('two fingers on two pieces'); } }
        else if (kind === 'vines') { for (const o of q.options) { await g.tap(...o.screen); await sleep(200); } done.push('tapped all ends'); const o = (await g.st()).puzzle.options.find((x) => !x.ok); if (o) { await g.drag(o.screen[0], o.screen[1], o.screen[0] + (14 * g.k) / w, o.screen[1], 250); await sleep(400); done.push('a short pull at a wrong one'); } }
        else if (kind === 'mix') { const b = (await g.st()).puzzle.options; for (const o of b.slice(0, 1)) { await g.tap(...o.screen); await sleep(60); await g.tap(...o.screen); } await sleep(3800); done.push('tapped one bottle twice, then waited'); }
        else { await g.tap(0.5, 0.3); await g.tool('magnifier'); await g.hold(...touchAt(await g.seen(a.id)), 800); done.push('looked again'); await sleep(300); }
      }
      const s1 = await g.st(); await pic('slips');
      r.ok(`${tag}: careless things cost nothing and lose nothing`, (s1.puzzle?.options.length ?? 0) >= (s0.puzzle?.options.length ?? 0) - 1 && s0.comfort - s1.comfort < 0.012, { comfort: [n3(s0.comfort), n3(s1.comfort)], wrongs: [s0.puzzle?.wrongs, s1.puzzle?.wrongs], options: [s0.puzzle?.options.length, s1.puzzle?.options.length], done });
    }
    const e = await g.play({ limit: 150 }); r.ok(`${tag}: then it is won`, e.phase === 'won' && e.stars === 3, { phase: e.phase, stars: e.stars, comfort: n3(e.comfort), at: e.at, log: e.log }); await sleep(600);
    r.ok(`${tag}: one start, one win, no errors`, (await g.events()).join() === `levelStart:${n - 1},win` && !g.errors.length, [await g.events(), await g.logLevel(), g.errors.slice(0, 2)]);
  } catch (e) { r.ok(tag, false, String(e.stack ?? e).slice(0, 300)); await pic('broke').catch(() => {}); }
  await g.done();
}
r.end(); srv.close(); c.close();
