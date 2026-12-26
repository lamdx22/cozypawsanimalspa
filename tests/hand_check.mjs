// The teaching hand has to show more than the game asks for: whoever copies it a little short must still get it done. Plays every gesture of
// src/data/gestures.ts against the rules of the tools with the numbers of src/data/balance.ts, and says how many times over it does the job.
//
//   node tests/hand_check.mjs [--all] [--set PULL_PX.goo=90,ICE_SEC=3]
//
// --set tries other numbers: the gestures follow them. A step of STEPS (src/data/care.ts) without a line in NEEDS below is an error. Where the
// way of the finger depends on the pet (peeling, combing, a knot...), src/play/jobs and hints.ts multiply what they ask for by HAND_MORE or
// take it from PULLS. Exit code 1 when a gesture shows less than LEAST times enough.
import fs from 'node:fs';
import ts from 'typescript';
import { argv, at, opt } from './m10/load.mjs';

const LEAST = 1.25, FPS = 60;
const js = (file) => ts.transpileModule(fs.readFileSync(at(file), 'utf8').replace(/^import .*$/gm, ''), { compilerOptions: { target: 'es2022', module: 'esnext' } }).outputText;
const load = (code) => import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const set = (opt('--set', '') || '').split(',').filter(Boolean).map((s) => s.split('=')).map(([key, v]) => `BALANCE.${key} = ${Number(v)};`).join('\n');
const { BALANCE: B, ACTS, PULLS, TILT, PAST, trace } = await load(`${js('src/data/balance.ts')}\n${set}\nconst B = BALANCE;\n${js('src/data/gestures.ts')}`);
const { STEPS } = await load(js('src/data/care.ts'));

/** The finger of a copy, frame by frame: x, y from the spot, the way since the last frame, its speed as the level smooths it. */
function* finger(act, { path, beat = () => 0, before = 0 } = {}) {
  const out = { x: 0, y: 0 }, dt = 1 / FPS;
  let px = NaN, py = NaN, speed = before;
  for (let t = 0; t <= act.sec + 1e-6; t += dt) {
    trace(act, Math.min(1, t / act.sec), 1, path ? [path[0], path[1]] : [0, 0], path, beat(t), out);
    const way = Number.isNaN(px) ? 0 : Math.hypot(out.x - px, out.y - py);
    speed += (way / dt - speed) * (1 - Math.exp(-12 * dt));
    yield { t, dt, x: out.x, y: out.y, dx: Number.isNaN(px) ? 0 : out.x - px, dy: Number.isNaN(py) ? 0 : out.y - py, way, speed };
    px = out.x;
    py = out.y;
  }
}
const sum = (act, f, how) => { let n = 0; for (const q of finger(act, how)) n += f(q); return n; };
/** Seconds on the spot, not further from it than `px`; one that must not move only counts while it does not. */
const held = (act, need, px = 12, still = Infinity) => sum(act, (q) => (Math.hypot(q.x, q.y) < px && q.speed < still ? q.dt : 0)) / need;
const pull = (id) => PULLS[id] / B.PULL_PX[id];

/** The eye is shut now and then and winces after every drop: the worst moment to start. */
function drops() {
  let worst = Infinity;
  for (let from = 0; from < B.EYE_OPEN_SEC + B.EYE_SHUT_SEC; from += 0.05) {
    let eye = from, wince = 0, land = 9, good = 0, on = false;
    for (const q of finger(ACTS.eyedrops)) {
      if (wince > 0) { wince -= q.dt; eye = 0; } else eye = (eye + q.dt) % (B.EYE_OPEN_SEC + B.EYE_SHUT_SEC);
      if (land > 0 && (land -= q.dt) <= 0) { good++; wince = B.EYE_WINCE_SEC; }
      const press = Math.sin((q.t / ACTS.eyedrops.sec) * ACTS.eyedrops.times * Math.PI * 2) > 0.5;
      if (press && !on && wince <= 0 && eye < B.EYE_OPEN_SEC) land = 0.2;
      on = press;
    }
    worst = Math.min(worst, good);
  }
  return worst;
}
/** The rule of src/tools/wrap.ts on a leg of 90 px. */
function wrapped() {
  let side = 0, way = 0, run = 0, hx = 0, hy = 0, counted = false, halves = 0, count = 0;
  for (const q of finger(ACTS.wrap, { path: [0, 90, 0, 0] })) {
    const now = Math.abs(q.x) > B.WRAP_SIDE_PX ? Math.sign(q.x) : 0;
    let turn = !!(now && side && now !== side);
    if (now) side = now;
    way += q.way;
    if (way > B.WRAP_PATH_PX) turn = true;
    if (q.dx * hx + q.dy * hy < 0) { run = 0; counted = false; }
    run += q.way;
    if (q.way) [hx, hy] = [q.dx, q.dy];
    if (turn) { count += Math.max(0, 1 - halves); way = halves = 0; } else if (!counted && run > B.WRAP_STROKE_PX) { counted = true; halves += 0.5; count += 0.5; }
  }
  return count;
}
/** The rule of src/play/jobs/bucket.ts. */
function swings() {
  const px = ACTS.wiggle.px;
  let lo = 0, hi = 0, way = 0, n = 0;
  for (const { x } of finger(ACTS.wiggle, { path: [-px, 0, px, 0] })) {
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
    const side = way < 1 && x - lo >= B.WIGGLE_PX ? 1 : way > -1 && hi - x >= B.WIGGLE_PX ? -1 : 0;
    if (side) { n++; way = side; lo = hi = x; }
  }
  return n;
}
/** The rule of src/play/jobs/polish.ts: the way it makes, and how far round it goes. */
function polished() {
  let way = NaN, bx = NaN, by = NaN, turns = 0;
  for (const q of finger(ACTS.polish)) {
    turns += q.way / B.POLISH_PX;
    if (Number.isNaN(bx)) [bx, by] = [q.x, q.y];
    if (Math.hypot(q.x - bx, q.y - by) < 6) continue;
    const now = Math.atan2(q.y - by, q.x - bx);
    if (!Number.isNaN(way)) turns += Math.abs(Math.atan2(Math.sin(now - way), Math.cos(now - way))) / (Math.PI * 2);
    [bx, by, way] = [q.x, q.y, now];
  }
  return turns;
}
/** The dots of a rash: one in the middle, six around it. Each asks for a bit of way, from the first one on. */
function dotted() {
  const unit = 240, dots = Array.from({ length: 7 }, (_, i) => (i ? [Math.cos(i) * B.CREAM_RASH_RING * unit, Math.sin(i) * B.CREAM_RASH_RING * unit] : [0, 0]));
  const far = Math.max(...dots.map(([x, y]) => { let near = 1e9; for (const q of finger(ACTS.rash)) near = Math.min(near, Math.hypot(q.x - x, q.y - y)); return near; }));
  return far > B.CREAM_RASH_PX ? 0 : sum(ACTS.rash, (q) => q.way) / (B.CREAM_RASH_STEP_PX * (dots.length - 1));
}
/** The five dots down a limb of 70 to 190 px: the one that has the least time. */
const scanned = () => Math.min(...[70, 110, 150, 190].flatMap((long) => Array.from({ length: B.XRAY_DOTS }, (_, i) => {
  const from = B.XRAY_FROM * long, to = B.XRAY_TO * long, y = from + ((to - from) * i) / (B.XRAY_DOTS - 1);
  return sum(ACTS.line, (q) => (Math.abs(q.y - y) < B.XRAY_MIN_PX ? q.dt : 0), { path: [0, from, 0, to] }) / B.XRAY_DOT_SEC;
})));
/** Breaths the mask is on for long enough; the hand comes down and goes with the pet. */
const breaths = () => {
  const len = B.BREATH_IN_SEC + B.BREATH_OUT_SEC, on = sum(ACTS.breathe, (q) => ((q.t / len) % 1 < 0.5 && Math.hypot(q.x, q.y) < B.MASK_PX ? q.dt : 0), { beat: (t) => (t / len) % 1 });
  return Math.min(ACTS.breathe.sec / len / B.BREATHS, on / (ACTS.breathe.sec / len) / (B.BREATH_IN_SEC * B.BREATH_HELD));
};
const poured = () => { let flow = 0; return sum(ACTS.tip, (q) => { flow += ((q.t > ACTS.tip.sec - ACTS.tip.rest ? 1 : 0) - flow) * (1 - Math.exp(-14 * q.dt)); return flow * q.dt; }, { path: [0, 0, 60, -60] }) / B.EAR_POUR_SEC; };

/** How many times over the gesture does what the step asks for. A text: it has no amount to it, and why. */
const NEEDS = {
  'bath:dirty:sponge': 'goes on through what is still bare', 'bath:soapy:shower': 'the same', 'bath:wet:dryer': 'the same',
  'rinse:stained:shower': 'the same', 'rinse:wet:dryer': 'the same',
  'mud:mud:scrubber': () => sum(ACTS.mud, (q) => q.way) / B.MUD_PATH_PX,
  'grime:caked:scrubber': () => sum(ACTS.grime, (q) => q.way * (q.speed < B.SCRUB_SLOW_PX_PER_SEC ? B.SCRUB_SLOW_RATE : 1)) / B.SCRUB_PATH_PX,
  'tangle:tangled:brush': () => sum(ACTS.tangle, (q) => q.dt * (q.speed < B.MOVE_PX_PER_SEC ? B.STILL_RATE : 1)) / B.BRUSH_SEC,
  'cut:grimy:cotton': () => sum(ACTS.cut, (q) => q.way * (q.speed > B.COTTON_FAST_PX_PER_SEC ? B.COTTON_FAST_RATE : 1)) / B.COTTON_PATH_PX,
  'cut:clean:ointment': () => sum(ACTS.cut, (q) => q.way) / (B.CREAM_CUT_STEP_PX * (B.CREAM_CUT_DOTS - 1)),
  'rash:itchy:ointment': dotted,
  'goo:sticky:shower': () => held(ACTS.goo, B.GOO_SEC),
  'goo:soft:tweezers': () => pull('goo'), 'leaf:stuck:tweezers': () => pull('leaf'), 'thorn:stuck:tweezers': () => pull('thorn'), 'burr:stuck:tweezers': () => pull('burr'),
  'sting:stinger:tweezers': () => pull('stinger'), 'splinter:found:tweezers': () => pull('splinter'),
  'flea:loose:tweezers': 'one touch', 'scratch:sore:bandage': 'one touch', 'cut:creamed:bandage': 'one touch',
  'sting:swollen:icepack': () => held(ACTS.icepack, B.ICE_SEC, 12, B.ICE_STILL_PX_PER_SEC), 'bump:swollen:icepack': () => held(ACTS.icepack, B.ICE_SEC, 12, B.ICE_STILL_PX_PER_SEC),
  'fever:hot:thermometer': () => held(ACTS.thermometer, B.THERMO_SEC),
  'fever:checked:syrup': () => held(ACTS.spoon, B.SYRUP_SEC), 'tummy:heard:syrup': () => held(ACTS.spoon, B.SYRUP_SEC),
  'tummy:achy:stethoscope': () => held(ACTS.stethoscope, B.STETHO_SEC, 1),
  'splinter:hidden:magnifier': () => held(ACTS.lens, B.LENS_SEC, 1),
  'fracture:hurt:xray': scanned,
  'fracture:cracked:wrap': () => wrapped() / B.WRAP_TURNS,
  'red_eye:teary:eyedrops': () => ACTS.eyedrops.times / B.EYE_DROPS * (drops() >= B.EYE_DROPS ? 1 : 0),
  'stuck:jammed:glove': () => swings() / B.WIGGLE_COUNT,
  'stuck:wobbly:glove': () => PULLS.lift / B.BUCKET_LIFT_PX,
  'sand_ear:sandy:glove': () => Math.min(poured(), TILT / B.EAR_TILT_DEG),
  'quill:stuck:tweezers': () => PULLS.quill / B.QUILL_PX,
  'shed:shedding:brush': () => PULLS.shed / B.SHED_PX,
  'ice:frozen:dryer': () => held(ACTS.ice, B.MELT_SEC),
  'cough:wheezy:mist': breaths,
  'dull_shell:dull:polish': () => polished() / B.POLISH_TURNS,
  'film:dried:tweezers': () => B.HAND_MORE,
  'gash:gaping:ribbon': 'through the middle of every hole', 'gash:laced:ribbon': () => PULLS.lace / B.LACE_PULL_PX,
  'vines:tied:tweezers': () => PULLS.vine / B.VINE_PULL_PX,
  'fleece:shaggy:clipper': () => (1 + 2 * PAST) / B.SHEAR_ENOUGH,
  'shell:broken:glove': 'to the middle of the gap', 'locket:broken:glove': 'to the middle of the gap',
};

let bad = 0;
for (const key of Object.entries(STEPS).flatMap(([type, steps]) => steps.map(([stage, tool]) => `${type}:${stage}:${tool}`))) {
  const need = NEEDS[key], n = typeof need === 'function' ? need() : null, ok = need !== undefined && (n === null || n >= LEAST);
  if (!ok) bad++;
  if (!ok || argv.includes('--all')) console.log(`${ok ? '    ' : 'BAD '} ${key.padEnd(28)} ${need === undefined ? 'has no line in NEEDS' : n === null ? need : `shows ${n.toFixed(2)} of what is asked`}`);
}
console.log(bad ? `${bad} gestures show too little (at least ${LEAST})` : `all gestures show at least ${LEAST} of what is asked`);
process.exit(bad ? 1 : 0);
