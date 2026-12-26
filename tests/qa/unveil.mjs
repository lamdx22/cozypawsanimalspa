// How wounds under the dirt come to light in the bath: pictures all the way through rinsing and drying.
//   unveil.mjs <w>x<h> <level> [<pet>[:<coat>] ...]     (pets by name only in a build that takes ?pet=)
import { connect, serve, sleep, Report } from './lib.mjs';
const [way, level, ...pets] = process.argv.slice(2), [w, h] = way.split('x').map(Number);
const c = await connect(), srv = await serve(), r = new Report('unveil');
for (const pet of pets.length ? pets : ['']) {
  const g = await c.page(`${srv.url}?mock=1&level=${level}${pet && '&pet=' + pet}`, w, h, { scale: 2 }), tag = `un${level}_${pet.split(':')[0] || 'own'}`;
  try {
    await g.care(); await g.toBath();
    let i = 0, last = [], jump = 0, on = true;
    let shooting = null;
    // The camera starts once the shower is in hand: a tap on the tray is lost while a picture is being taken.
    const see = async () => { while (on) { const { peek, tool } = await g.ev('(({ peek, tool }) => ({ peek, tool }))(__COZY__.state())'), now = peek.map((p) => p.shown); now.forEach((v, k) => { jump = Math.max(jump, v - (last[k] ?? 0)); }); last = now; if (tool === 'shower' && !shooting) shooting = film(); await sleep(30); } };
    const film = async () => { while (on) { const p = last.map((v) => v.toFixed(2)).join('-'); await g.shot(`${tag}_${String(i++).padStart(2, '0')}_${p}`); await sleep(500); } };
    const eyes = see();
    const res = await g.play({ before: (s) => s.ailments.find((a) => a.type === 'bath').done });
    await sleep(700); on = false; await eyes; await shooting; await g.shot(`${tag}_${String(i).padStart(2, '0')}_end`);
    r.ok(`${pet || 'own'}: to the end of the bath`, res.phase === 'here', { last, jump });
    r.ok(`${pet || 'own'}: no errors`, !g.errors.length, g.errors.slice(0, 3));
  } catch (e) { r.ok(pet, false, String(e)); await g.shot(tag + '_crash'); }
  await g.done();
}
r.end(); srv.close(); c.close();
