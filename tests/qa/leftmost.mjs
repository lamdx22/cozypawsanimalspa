// R-11: (a) the order of the buttons and of the quest icons as they really stand on the screen, every visit; (b) the level is played by a hand that always holds
// the LEFTMOST tool that has work, does all of its work and only then takes the next. Usage: leftmost.mjs <w>x<h> <first level> <last level> [look]   (look = (a) only,
// first visits only)
import fs from 'node:fs';
import path from 'node:path';
import { connect, serve, sleep, Report, ROOT } from './lib.mjs';
const [size = '540x960', from = '1', to = '30', only = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const md = fs.readFileSync(path.join(ROOT, 'docs/LEVELS.md'), 'utf8'), at = md.indexOf('export const LEVELS'), LEVELS = new Function('return ' + md.slice(md.indexOf('= [', at) + 2, md.indexOf('\n];', at) + 2))();
const ALL = ['sponge', 'shower', 'dryer', 'scrubber', 'grime', 'goo', 'brush', 'tweezers', 'flea', 'bandage', 'cotton', 'ointment', 'rash', 'icepack', 'thermometer', 'xray', 'wrap', 'syrup', 'stethoscope', 'eyedrops', 'magnifier', 'treat'];
const c = await connect(), srv = await serve(), r = new Report(`leftmost ${size} L${from}-${to}`);
const g = await c.page(srv.url + '?mock=1', w, h, { init: `localStorage.dev_save = ${JSON.stringify(JSON.stringify({ lessons: ALL }))};` }); await g.care();
const NEED = { 'mud:mud': 'scrubber', 'grime:caked': 'scrubber', 'goo:sticky': 'shower', 'goo:soft': 'tweezers', 'leaf:stuck': 'tweezers', 'thorn:stuck': 'tweezers', 'burr:stuck': 'tweezers', 'sting:stinger': 'tweezers', 'splinter:found': 'tweezers', 'flea:loose': 'tweezers', 'scratch:sore': 'bandage', 'cut:creamed': 'bandage', 'tangle:tangled': 'brush', 'cut:grimy': 'cotton', 'cut:clean': 'ointment', 'rash:itchy': 'ointment', 'sting:swollen': 'icepack', 'bump:swollen': 'icepack', 'fracture:hurt': 'xray', 'fracture:cracked': 'wrap', 'fever:hot': 'thermometer', 'fever:checked': 'syrup', 'tummy:heard': 'syrup', 'tummy:achy': 'stethoscope', 'red_eye:teary': 'eyedrops', 'splinter:hidden': 'magnifier' };
/** Which tool a wound asks for now. Dry grime waits for soap, goo for the shower. */
const need = (a, s) => a.type === 'bath' ? (a.stage === 'dirty' ? (a.progress < 1 ? 'sponge' : null) : a.stage === 'soapy' ? 'shower' : a.stage === 'wet' ? 'dryer' : null) : a.type === 'grime' ? (s.ailments.some((b) => b.type === 'bath' && b.visit === a.visit && b.stage === 'dirty' && b.progress < 1) ? null : 'scrubber') : NEED[`${a.type}:${a.stage}`] ?? null;
const boxes = () => g.ev(`(() => { const q = (s) => [...document.querySelectorAll(s)].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.tool ?? e.dataset.index, r.left, r.top, r.width]; }).filter((x) => x[3]); return { tools: q('.tray [data-tool]').filter((x) => x[0] !== 'treat'), quests: q('.quests .quest') }; })()`);
/** Read as people read: portrait left to right; landscape top to bottom, and in two columns row after row. */
const read = (b, land) => [...b].sort((p, q) => land ? (Math.abs(p[2] - q[2]) > 6 ? p[2] - q[2] : p[1] - q[1]) : p[1] - q[1]).map((x) => x[0]);
const check = async (n, visit) => { const L = LEVELS[n - 1], s = await g.st(), b = await boxes(), land = w > h, bad = []; const ids = []; let id = 0; L.visits.forEach((v, vi) => v.ailments.forEach((a) => ids.push({ id: id++, vi, ...a })));
  const tray = L.visits[visit].tray, tools = read(b.tools, land); if (tools.join() !== tray.join()) bad.push(['tray', tools, tray]); if (s.tools.filter((t) => t.id !== 'treat').map((t) => t.id).join() !== tray.join()) bad.push('state tools');
  const shown = L.quests.filter((q) => q.ids.some((i) => s.ailments.some((a) => a.id === i))).map((q) => q.text); if (s.quests.map((q) => q.text).join('|') !== shown.join('|')) bad.push(['quests', s.quests.map((q) => q.text), shown]);
  if (read(b.quests, land).map(Number).join() !== s.quests.map((q, i) => q.index ?? i).join() && read(b.quests, land).map(Number).some((v, i, o) => i && v < o[i - 1])) bad.push(['quest icons', read(b.quests, land)]);
  const open = s.ailments.filter((a) => a.visit === visit && !a.done), first = open.filter((a) => need(a, s) === tray[0] || (a.type === 'grime' && tray[0] === 'scrubber')); if (!first.length) bad.push(['the first tool has nothing to do', tray[0], open.map((a) => a.type + ':' + a.stage)]);
  if (open.some((a) => ['leaf', 'thorn', 'burr', 'flea'].includes(a.type) || (a.type === 'sting' && a.stage === 'stinger')) && tray[0] !== 'tweezers') bad.push(['something to pull, but tweezers are not first', tray]);
  const bi = L.quests.findIndex((q) => q.ids.some((i) => ids[i].type === 'bath')), pi = L.quests.findIndex((q) => q.ids.some((i) => ids[i].vi === visit && ids[i].appears === undefined && ['leaf', 'thorn', 'burr'].includes(ids[i].type))); if (visit === ids.find((a) => a.type === 'bath')?.vi && pi > bi && bi >= 0) bad.push(['the pulling quest stands after the bath', L.quests.map((q) => q.text)]);
  return bad; };
const total = [];
for (let n = Number(from); n <= Number(to); n++) try {
  await g.start(n); await sleep(500); const bad = await check(n, 0); r.ok(`L${n} visit 1 order`, !bad.length, bad.length ? bad : LEVELS[n - 1].visits[0].tray.join(' ')); if (only) continue;
  const held = [], falls = [], thoughts = new Set(); let live = true, lastC = (await g.st()).comfort, seen = 0; const t0 = Date.now();
  const watch = (async () => { let t = Date.now(); while (live) { const [s, th] = await Promise.all([g.st(), g.ev(`(() => { const t = document.querySelector('[data-ui=thought]'); return !t || t.hidden ? null : t.dataset.tool; })()`)]); const dt = (Date.now() - t) / 1000; t = Date.now(); if (s.comfort < lastC - 0.007 * dt - 0.012 && s.phase === 'care') falls.push([+((t - t0) / 1000).toFixed(1), s.tool, +(lastC - s.comfort).toFixed(3)]); lastC = s.comfort; if (th) thoughts.add(th); await sleep(70); } })();
  let end = null, stuck = 0;
  while (Date.now() - t0 < 150000) { const s = await g.st(); if (s.phase === 'won' || s.phase === 'lost') { end = s; break; } if (s.phase === 'treat') { await sleep(700); await g.feed(); await g.until('["won","lost"].includes(__COZY__.state().phase)', 6000).catch(() => {}); continue; } if (s.phase !== 'care') { await sleep(80); continue; }
    if (s.visit !== seen) { seen = s.visit; await sleep(500); const b2 = await check(n, 1); r.ok(`L${n} visit 2 order`, !b2.length, b2.length ? b2 : LEVELS[n - 1].visits[1].tray.join(' ')); held.push('/'); }
    const open = s.ailments.filter((a) => !a.done && a.visit === s.visit), has = (t) => open.some((a) => need(a, s) === t), tool = held.length && held.at(-1) !== '/' && has(held.at(-1)) ? held.at(-1) : s.tools.map((t) => t.id).find(has); if (!tool) { await sleep(80); if (++stuck > 150) break; continue; } stuck = 0;
    if (held.at(-1) !== tool) held.push(tool); const a = open.find((x) => need(x, s) === tool);
    if (a.type === 'bath') { await g.sweep(tool); await sleep(100); } else if (!(await g.job(a.id))) { falls.push(['stuck at', a.type, a.stage]); if (++stuck > 2) break; } }
  live = false; await watch; const again = []; for (const v of held.join().split('/')) { const k = v.split(',').filter(Boolean); k.forEach((t, i) => { if (k.indexOf(t) < i) again.push(t); }); } const may = { 4: 'tweezers', 9: 'tweezers', 25: 'tweezers', 24: 'scrubber', 30: 'scrubber' }[n] ?? null;
  const pass = end?.phase === 'won' && !falls.length && again.every((t) => t === may); total.push([n, end?.stars]);
  r.ok(`L${n} played with the leftmost tool`, pass, { end: end?.phase ?? 'not finished', stars: end?.stars, sec: Math.round((Date.now() - t0) / 1000), held: held.join(' '), again, penalties: falls, thoughts: [...thoughts] });
} catch (e) { r.ok(`L${n}`, false, String(e).slice(0, 260)); }
r.ok('no errors', !g.errors.length, g.errors.slice(0, 4)); await g.done(); r.end(); srv.close(); c.close();
