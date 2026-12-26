// What the teaching hand acts out: its numbers, and the way it goes over the screen. What the game asks for stands in balance.ts, and the
// hand shows HAND_MORE times that, so whoever copies it a little short still gets it done. tests/hand_check.mjs plays every gesture
// against the rules.
import { BALANCE as B } from './balance';

export type HandKind =
  | 'tap' | 'taps' | 'carry' | 'spoon' | 'hold' | 'rub' | 'scrub' | 'spiral' | 'search' | 'circle'
  | 'sweep' | 'line' | 'zigzag' | 'wiggle' | 'tug' | 'tip' | 'breathe';

export interface Act {
  readonly kind: HandKind;
  /** Seconds it takes. */
  readonly sec: number;
  /** How often: there and back, once around, one press, one breath. */
  readonly times: number;
  /** How far to each side, px at a screen of 360. */
  readonly px: number;
  /** The last seconds, in which it stays where it is. */
  readonly rest: number;
}

const M = B.HAND_MORE;
const act = (kind: HandKind, sec: number, { times = 1, px = 0, rest = 0 } = {}): Act => ({ kind, sec, times, px, rest });
/** To and fro until it comes to `path` pixels and `sec` seconds; there and back takes `beat`. */
const strokes = (kind: HandKind, px: number, beat: number, path: number, sec = 0): Act => {
  const times = Math.ceil(2 * Math.max((path * M) / (4 * px), (sec * M) / beat)) / 2;
  return act(kind, times * beat, { times, px });
};
const hold = (sec: number): Act => act('hold', Math.max(2, sec * M));
/** Comes there first, then stays. */
const stay = (kind: HandKind, come: number, sec: number): Act => act(kind, come + sec * M, { rest: sec * M });

/** Around the shell: the way it makes counts as well. */
const RING = 26, TURN = 1 + (2 * Math.PI * RING) / B.POLISH_PX;
const turns = Math.ceil(((B.POLISH_TURNS * M) / TURN) * 4) / 4;
/** The plaster: one side after the other. The first only says where it starts. */
const sides = Math.ceil(B.WRAP_TURNS * M) + 1, swings = Math.ceil(B.WIGGLE_COUNT * M) + 1;
const drops = Math.ceil(B.EYE_DROPS * M), breaths = Math.ceil(B.BREATHS * M);

export const ACTS = {
  tap: act('tap', 0.9),
  carry: act('carry', 0.6),
  spoon: act('spoon', Math.max(1.3, B.SYRUP_SEC * M)),
  bath: act('sweep', 4.2),
  line: act('line', 2.6),
  tug: act('tug', 1.2),
  mud: strokes('rub', 27, 0.9, B.MUD_PATH_PX),
  grime: strokes('scrub', 24, 0.3, B.SCRUB_PATH_PX),
  tangle: strokes('rub', 27, 0.8, 0, B.BRUSH_SEC),
  cut: strokes('rub', 17, 0.85, B.COTTON_PATH_PX),
  rash: act('spiral', 2.8, { times: 2.5, px: 24 }),
  goo: hold(B.GOO_SEC),
  ice: hold(B.MELT_SEC),
  icepack: hold(B.ICE_SEC),
  thermometer: hold(B.THERMO_SEC),
  lens: stay('search', 1.8, Math.max(0.9, B.LENS_SEC)),
  stethoscope: { ...stay('circle', 1.8, B.STETHO_SEC), px: 26 },
  /** Each drop makes the eye wince; the next one comes when it is open again. */
  eyedrops: act('taps', drops * (B.EYE_WINCE_SEC + 0.45), { times: drops }),
  wrap: act('zigzag', sides * 0.4, { times: sides / 2, px: 30 }),
  wiggle: act('wiggle', swings * 0.36, { times: swings / 2, px: B.WIGGLE_PX * 0.9 }),
  tip: stay('tip', 1.3, B.EAR_POUR_SEC),
  polish: act('circle', turns * 1.1, { times: turns, px: RING }),
  breathe: act('breathe', breaths * (B.BREATH_IN_SEC + B.BREATH_OUT_SEC), { times: breaths }),
} as const satisfies Record<string, Act>;

/** How far the hand pulls, px at a screen of 360, where that is not a matter of the place itself. */
export const PULLS = {
  ...(Object.fromEntries(Object.entries(B.PULL_PX).map(([id, px]) => [id, px * M])) as Record<keyof typeof B.PULL_PX, number>),
  lift: B.BUCKET_LIFT_PX * M,
  quill: B.QUILL_PX * M,
  lace: B.LACE_PULL_PX * M,
  vine: B.VINE_PULL_PX * M,
  shed: B.SHED_PX * M,
};
/** The ear is turned so far, degrees. */
export const TILT = B.EAR_TILT_DEG * M;
/** A lane of wool: so much of it the hand goes past each end. */
export const PAST = Math.max(0, (B.SHEAR_ENOUGH * M - 1) / 2);

/** One soft curve for a gesture that starts and ends gently. */
const soft = (x: number): number => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};

/** Where the hand is at `a`, 0..1. `to` is the spot, `path` the way for those that have one, `beat` the breath of the pet; `k` is one
 * pixel of a screen of 360. */
export function trace(g: Act, a: number, k: number, to: readonly [number, number], path: readonly number[] | undefined, beat: number, out: { x: number; y: number }): void {
  const turn = a * g.times * Math.PI * 2, px = g.px * k, near = g.rest ? Math.max(0, 1 - a / (1 - g.rest / g.sec)) : 0;
  out.x = to[0];
  out.y = to[1];
  switch (g.kind) {
    case 'rub':
      out.x += Math.sin(turn) * px;
      out.y += Math.sin(turn * 2) * px * 0.18;
      break;
    case 'scrub':
      out.x += Math.sin(turn) * px;
      out.y += Math.sin(a * Math.PI * 5) * px * 0.3;
      break;
    case 'spiral':
      out.x += Math.cos(turn) * a * px;
      out.y += Math.sin(turn) * a * px;
      break;
    case 'search':
      out.x += Math.sin(near * 5) * near * 44 * k;
      out.y += Math.cos(near * 4) * near * 30 * k;
      break;
    case 'circle': { // round and round, or once around and to the middle
      const at = g.rest ? near * Math.PI * 2 : turn, r = g.rest ? Math.min(1, near * 3) * px : px;
      out.x += Math.cos(at) * r;
      out.y += Math.sin(at) * r;
      break;
    }
    case 'breathe': {
      const up = beat < 0.5 ? Math.max(0, 1 - beat * 14) : Math.min(1, (beat - 0.5) * 9);
      out.x += up * 14 * k;
      out.y += up * 30 * k;
      break;
    }
    case 'wiggle': // from side to side, wide
      along(path!, 0.5 + 0.5 * Math.sin(turn), out);
      break;
    case 'tug': // takes hold, then moves away with it
      along(path!, soft((a - 0.2) / 0.8), out);
      break;
    case 'tip': // brings it there and stays
      along(path!, soft(1 - near), out);
      break;
    case 'sweep':
    case 'line':
      along(path!, a, out);
      break;
    case 'zigzag': {
      along(path!, a, out);
      const dx = path![2] - path![0], dy = path![3] - path![1], l = Math.hypot(dx, dy) || 1, s = Math.sin(turn) * px;
      out.x += (-dy / l) * s;
      out.y += (dx / l) * s;
      break;
    }
  }
}

/** A soft curve through the points, at an even pace from one to the next. */
function along(pts: readonly number[], a: number, out: { x: number; y: number }): void {
  const n = pts.length / 2, at = Math.min(0.9999, a) * (n - 1), i = Math.floor(at), f = at - i;
  const g = (j: number, axis: number): number => pts[Math.max(0, Math.min(n - 1, j)) * 2 + axis];
  const curve = (axis: number): number => {
    const p0 = g(i - 1, axis), p1 = g(i, axis), p2 = g(i + 1, axis), p3 = g(i + 2, axis);
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  };
  out.x = curve(0);
  out.y = curve(1);
}
