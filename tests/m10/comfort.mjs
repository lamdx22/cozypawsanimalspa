// Comfort against players of different kinds, on every level of every step, with the rule that it stops falling when nobody touches the screen
// (M10_LEVELS.md section 3). Usage: node tests/m10/comfort.mjs [--levels docs/M10_LEVELS.md]
import { timed } from './load.mjs';
import { extraPuzzle, needsOf } from './rules.mjs';

const START = 0.5, GAIN = 0.6, WRONG = 0.05, LOSE_AT = 0.001, STAR3 = 0.7, STAR2 = 0.4;
export const DRAIN_IDLE_SEC = 8;
const DT = 1 / 30;

/**
 * Plays one level. `slow`: how many times longer than the estimate the work takes, Infinity for a player who gets nothing done.
 * `touchEvery`: seconds between two touches (a touch lasts 0.3 s), 0 for a finger that is nearly always down, Infinity for nobody there.
 * `wrongEvery`: seconds between two mistakes. `mistakes`: how many at most; they come one second apart from the start when wrongEvery is 0.
 */
export function play(t, { slow = 1, touchEvery = 0, wrongEvery = Infinity, mistakes = Infinity, idleStops = true, limit = 1800 }) {
  const jobs = t.all.reduce((n, a) => n + needsOf(a, t.L.pet).length + (extraPuzzle(a) ? 1 : 0), 0), each = (t.care * slow) / jobs;
  let c = START, low = START, done = 0, wrong = 0, quiet = 0;
  for (let time = 0; time < limit; time += DT) {
    quiet = touchEvery === Infinity || time % touchEvery > 0.3 ? quiet + DT : 0;
    if (!touchEvery) quiet = 0;
    if (!idleStops || quiet < DRAIN_IDLE_SEC) c -= t.L.drain * DT;
    if (wrong < mistakes && time >= (wrong + 1) * (wrongEvery || 1)) { c -= WRONG; wrong++; }
    c = Math.max(0, c);
    low = Math.min(low, c);
    if (c <= LOSE_AT) return { lost: true, time, wrong, comfort: c };
    if (time >= (done + 1) * each) { done++; c = Math.min(1, c + GAIN / jobs); }
    if (done >= jobs) return { lost: false, time, wrong, comfort: c, stars: c >= STAR3 ? 3 : c >= STAR2 ? 2 : 1, low };
  }
  return { lost: false, time: limit, wrong, comfort: c, low, open: true };
}

if (process.argv[1].endsWith('comfort.mjs')) {
  let bad = 0;
  const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${text}`); };
  const all = [1, 2, 3, 4, 5, 6].flatMap((s) => timed(s).map((t) => ({ ...t, step: s }))), later = all.filter((t) => t.L.drain > 0), last = later.filter((t) => t.step === 6);
  const range = (rs, f) => { const v = rs.map(f); return `${Math.min(...v).toFixed(2)}-${Math.max(...v).toFixed(2)}`; }, secs = (rs) => { const v = rs.map((r) => r.time); return `${Math.min(...v).toFixed(0)}-${Math.max(...v).toFixed(0)} s`; };
  const of = (ts, how) => ts.map((t) => play(t, how));

  let r = of(later, { slow: Infinity, touchEvery: Infinity }); say(r.every((x) => x.open), `nobody there: never lost, Comfort stays at ${range(r, (x) => x.comfort)}`);
  r = of(later, { slow: Infinity, touchEvery: Infinity, idleStops: false }); say(r.every((x) => x.lost), `the same without the rule: lost after ${secs(r)}`);
  r = of(all, { slow: Infinity, mistakes: 10, wrongEvery: 0 }); say(r.every((x) => x.lost && x.wrong <= 10), `only mistakes: lost on every level, after ${Math.min(...r.map((x) => x.wrong))}-${Math.max(...r.map((x) => x.wrong))} of them`);
  r = of(later, { slow: Infinity }); say(r.every((x) => x.lost), `a finger that gets nothing done: lost on every level from 4 on, after ${secs(r)}`);
  r = of(later, { slow: Infinity, touchEvery: 12 }); say(r.every((x) => x.lost), `a tap every 12 s, nothing done: lost after ${secs(r)}`);
  r = of(later, { slow: 5 }); say(r.every((x) => x.lost), 'five times slower than the estimate: lost on every level from 4 on');
  r = of(later, { slow: 3 }); say(r.every((x) => !x.lost), `three times slower: never lost, ends at ${range(r, (x) => x.comfort)}, ${[...new Set(r.map((x) => x.stars))].join(' or ')} star(s)`);
  r = of(later, { slow: 2, wrongEvery: 6 }); say(r.some((x) => x.lost), `twice as slow and a mistake every 6 s: lost on ${r.filter((x, k) => x.lost && later[k].step === 6).length} of ${last.length} levels at step 6`);
  r = of(later, {}); say(r.every((x) => x.stars === 3), `no mistakes: ${range(r, (x) => x.comfort)}, 3 stars`);
  r = of(later, { slow: 1.3 }); say(r.every((x) => x.stars === 3), `no mistakes, 1.3 times slower: ${range(r, (x) => x.comfort)}, 3 stars`);
  r = of(later, { mistakes: 2, wrongEvery: 4 }); say(r.every((x) => x.stars === 3), `two mistakes: ${range(r, (x) => x.comfort)}, 3 stars`);
  r = of(later, { mistakes: 3, wrongEvery: 4 }); say(r.every((x) => x.stars === 2), `three mistakes: ${range(r, (x) => x.comfort)}, 2 stars`);
  console.log(bad ? `${bad} wrong` : 'all good');
  process.exitCode = bad ? 1 : 0;
}
