// All runs of R-13 (c) and the wide sweeps for build 08, one after the other, each in its own process on the browser that is already open. Usage: r13c.mjs [belly|parts|patch|missing|late|again|wide ...]
//   belly   level 14, only the belly for 25 s, three steps: 540x960 ±86 and ±110, 844x390 ±60, and ±86 40 px higher as in the picture of Q3-1. No step may end.
//   parts   the shortcut needs head AND feet: belly + head, belly + feet, at 540x960; no step may end either. The heights are px from the middle of the belly.
//   patch   the whole belly up and down, not one line (Q4-1: build 08 ends by itself at 14 s when the chin got wet): no step may end.
//   missing stop97.mjs, everything in broad strokes but the head, the feet or ONE hind leg, neither the water nor (build 12b on) the finger near that part: no step may end, the missed part glows, and two strokes on it finish.
//   legs    the part of `missing` that was there before: head, feet, ears, ONE hind leg.
//   arms    the part of `missing` that leaves out arm_L, arm_R or both (build 10); with 390x844 or 844x390 behind it only that size.   latearms   the same on levels 12 and 19.
//   late    levels 12 and 19, where the bath is the second visit: missing head, feet, one leg, and the wide sweep.      again   R-13 (a): the hand keeps rubbing the place it took last.
//   wide    looker.mjs, the hand that only looks, wide strokes: levels 1, 4, 14, 23, 28 in both ways of holding. Every step within 14 s of rubbing.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOTS } from './lib.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), only = process.argv.slice(2), want = (n) => !only.length || only.includes(n), RUNS = [];
if (want('belly')) RUNS.push(['zone.mjs', '14', '540x960', '86'], ['zone.mjs', '14', '540x960', '110'], ['zone.mjs', '14', '844x390', '60'], ['zone.mjs', '14', '540x960', '86', '25', 'sponge,shower,dryer', '-40']);
if (want('parts')) RUNS.push(['zone.mjs', '14', '540x960', '86', '25', 'sponge,shower,dryer', '0,-190'], ['zone.mjs', '14', '540x960', '86', '25', 'sponge,shower,dryer', '0,120']);
if (want('patch')) for (const a of ['23 844x390 45 20 shower,dryer -25,0,25', '14 844x390 45 20 shower,dryer -25,0,25', '1 844x390 45 20 sponge,shower,dryer -25,0,25', '4 844x390 45 20 shower,dryer -25,0,25', '23 540x960 77 20 shower,dryer -38,0,38', '23 540x960 77 20 shower,dryer -55,0,55', '14 540x960 43 20 shower -43,0,43', '4 540x960 77 20 sponge,shower,dryer -38,0,38', '1 540x960 77 20 sponge,shower,dryer -50,0,50']) RUNS.push(['zone.mjs', ...a.split(' ')]);
if (want('missing') || want('legs')) for (const L of ['1', '4', '14', '23']) for (const s of ['390x844', '844x390']) for (const p of L === '4' ? ['foot'] : L === '23' ? ['feet', 'head', 'ears', 'foot'] : ['feet', 'head', 'foot']) RUNS.push(['stop97.mjs', L, s, p]);
const ARMS = ['arm_L', 'arm_R', 'arms']; if (want('missing') || want('arms')) for (const s of ['390x844', '844x390']) for (const L of ['1', '4', '14', '23']) for (const p of ARMS) if (!only.some((o) => /^\d+x/.test(o)) || only.includes(s)) RUNS.push(['stop97.mjs', L, s, p]);
if (want('latearms')) for (const s of ['390x844', '844x390']) for (const L of ['12', '19']) for (const p of ARMS) RUNS.push(['stop97.mjs', L, s, p]);
if (want('late')) for (const s of ['390x844', '844x390']) for (const L of ['12', '19']) RUNS.push(['stop97.mjs', L, s, 'feet'], ['stop97.mjs', L, s, 'head'], ['stop97.mjs', L, s, 'foot'], ['looker.mjs', L, s, '700', 'wide']);
if (want('again')) for (const a of ['1 390x844 400', '1 390x844 700', '1 390x844 1000', '1 844x390 400', '1 844x390 700', '1 844x390 1000', '4 390x844 700', '14 844x390 700', '23 390x844 700', '23 844x390 700', '28 844x390 700']) RUNS.push(['looker.mjs', ...a.split(' '), 'again']);
if (want('wide')) for (const L of ['1', '4', '14', '23', '28']) for (const s of ['390x844', '844x390']) RUNS.push(['looker.mjs', L, s, '700', 'wide']);
const all = [];
for (const [script, ...args] of RUNS) {
  const name = `${script.replace('.mjs', '')}_${args.join('_').replace(/,/g, '~')}`, t0 = Date.now(); let out = '';
  await new Promise((done) => { const p = spawn(process.execPath, [path.join(HERE, script), ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); p.on('close', done); });
  fs.writeFileSync(path.join(SHOTS, name + '.log'), out); const last = out.trim().split('\n').at(-1) ?? 'nothing came back', fail = out.split('\n').filter((l) => l.startsWith('FAIL')), good = /all ok/.test(last); all.push([name, good]);
  console.log(`${good ? 'ok  ' : 'FAIL'} ${name}  ${Math.round((Date.now() - t0) / 1000)} s`); for (const l of good ? out.split('\n').filter((x) => x.startsWith('ok  ') && /done within|one place|whole body/.test(x)) : fail.length ? fail : [last]) console.log('     ' + l.slice(0, 420));
}
console.log(`== r13c: ${all.filter((x) => !x[1]).length} of ${all.length} FAILED`);
