// Where a flat wound really goes. The level names a part and a direction; on a paw that can be a place the camera sees
// edge-on, half behind a foot, or right on the toe pads. Then the wound moves to the nearest spot on the same part that
// shows it whole.
import { Vector3 } from 'three';
import { BONES, coated, type BoneId } from './model';
import type { Pet } from './pet';
import { belowRim, clearOf, EYE, facing, sightOf } from './sight';

/** A place this good is left alone. */
const FINE = { whole: 0.9, facing: 0.62 };
/** Two wounds this close would be one blob under the finger. */
const APART = 0.22;

const P = new Vector3();
const N = new Vector3();

/** Half a dot of a rash. */
const DOT = 0.014;

/** Tells of a rest-pose place on a part whether a dot on it shows: nothing hangs or stands in front of it, no toe pad either. */
export function openOn(pet: Pet, bone: BoneId): (at: Vector3) => boolean {
  const fur = pet.model.fur, sight = sightOf(fur), pos = fur.getAttribute('position'), tag = fur.getAttribute('aBone');
  const b = BONES.indexOf(bone), pads = pet.nap.padded, clear = clearOf(fur, b);
  const toes = pet.model.detail.getAttribute('position'), toe = pet.model.detail.getAttribute('aBone'), paw = /^(arm|leg)_/.test(bone);
  return (at) => {
    // Toes stand out from the paw and hide what lies right behind them.
    const d = EYE.z - at.z, x = (at.x - EYE.x) / d, y = (at.y - EYE.y) / d;
    for (let i = 0; paw && i < toes.count; i++) {
      const e = EYE.z - toes.getZ(i);
      if (toe.getX(i) === b && Math.hypot((toes.getX(i) - EYE.x) / e - x, (toes.getY(i) - EYE.y) / e - y) * d < DOT) return false;
    }
    let near = -1, least = Infinity;
    for (let i = 0; i < pos.count; i++) {
      const d = tag.getX(i) === b ? P.fromBufferAttribute(pos, i).distanceToSquared(at) : Infinity;
      if (d >= least) continue;
      least = d;
      near = i;
    }
    return near >= 0 && sight.seen[near] === 1 && clear[near] === 1 && !pads[near];
  };
}

/** The spot itself, or a better one near it. `radius` is the half width of the wound, `taken` the places of all others,
 * `free` how much room counts against the way there, `tub` says the pet sits in it. */
export function settle(pet: Pet, bone: BoneId, point: Vector3, normal: Vector3, radius: number, taken: readonly Vector3[], free = 1, tub = false): { point: Vector3; normal: Vector3 } {
  const fur = pet.model.fur, sight = sightOf(fur);
  const pos = fur.getAttribute('position'), nor = fur.getAttribute('normal'), hair = coated(fur), tag = fur.getAttribute('aBone');
  const b = BONES.indexOf(bone), mine: number[] = [];
  for (let i = 0; i < pos.count; i++) if (tag.getX(i) === b) mine.push(i);
  const pads = pet.nap.padded, clear = clearOf(fur, b);
  const good = mine.map((i) => (sight.seen[i] && clear[i] && sight.facing[i] > 0.3 && hair(i) && !pads[i] && !(tub && belowRim(P.fromBufferAttribute(pos, i))) ? 1 : 0));
  /** Share of the skin under the wound that the player can see and that is plain coat. */
  const whole = (p: Vector3, n: Vector3): number => {
    let sum = 0, all = 0;
    mine.forEach((j, k) => {
      if (P.fromBufferAttribute(pos, j).distanceToSquared(p) > radius * radius || N.fromBufferAttribute(nor, j).dot(n) < 0.1) return;
      all++;
      sum += good[k];
    });
    return all ? sum / all : 0;
  };
  const here = { point: point.clone(), normal: normal.clone() };
  if (facing(point, normal) >= FINE.facing && whole(point, normal) >= FINE.whole) return here;
  const worth = (p: Vector3, n: Vector3): number => {
    let v = whole(p, n) * free + 0.6 * Math.min(0.9, facing(p, n)) - p.distanceTo(point) * 1.3;
    for (const t of taken) v -= 1.5 * Math.max(0, 1 - t.distanceTo(p) / APART);
    return v;
  };
  let best = worth(point, normal);
  const p = new Vector3(), n = new Vector3();
  mine.forEach((i, k) => {
    if (!good[k]) return;
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nor, i).normalize();
    const v = worth(p, n);
    if (v <= best) return;
    best = v;
    here.point.copy(p);
    here.normal.copy(n);
  });
  return here;
}
