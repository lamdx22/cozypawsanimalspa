// The body under the wool. A pet that is shorn in a level has its wounds there, and its plasters and its hat: this is its coat
// with all the wool taken off, for everything that has to know where the skin is going to be.
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { hideFor } from './hide';
import type { PetModel } from './model';

/** Length of cut hair, and how far wool sinks at least where the skin under it has a slope of its own: as in pet/fur.ts. */
const SHORT = 0.25, DEEP = 0.01;

const P = new Vector3();
const N = new Vector3();
const O = new Vector3();
const made = new WeakMap<BufferGeometry, BufferGeometry>();

/** The coat itself when its model does not say what is under the wool. */
export function shornOf({ fur, hide }: PetModel): BufferGeometry {
  const off = fur.getAttribute('aShorn');
  if (!off) return fur;
  let out = made.get(fur);
  if (out) return out;
  out = new BufferGeometry();
  out.setIndex(fur.index);
  for (const name of ['aBone', 'aGroom']) out.setAttribute(name, fur.getAttribute(name));
  const pos = fur.getAttribute('position'), nor = fur.getAttribute('normal'), n = pos.count;
  const p = new Float32Array(n * 3), m = new Float32Array(n * 3), mask = new Float32Array(fur.getAttribute('aMask').array);
  for (let i = 0; i < n; i++) {
    O.fromBufferAttribute(off, i);
    const deep = O.length();
    P.fromBufferAttribute(pos, i).add(O).toArray(p, i * 3);
    N.fromBufferAttribute(nor, i);
    if (deep > DEEP) N.copy(O).divideScalar(-deep);
    N.toArray(m, i * 3);
    if (deep > 0) mask[i * 4 + 3] = Math.min(mask[i * 4 + 3], SHORT);
  }
  out.setAttribute('position', new BufferAttribute(p, 3));
  out.setAttribute('normal', new BufferAttribute(m, 3));
  out.setAttribute('aMask', new BufferAttribute(mask, 4));
  hideFor(hide, out);
  made.set(fur, out);
  return out;
}

/** How far the top of the head comes down when its wool is gone. */
export function headroom(model: PetModel): number {
  const shorn = shornOf(model), wool = model.fur.getAttribute('position'), skin = shorn.getAttribute('position'), { x, z } = model.crown;
  let before = -Infinity, after = -Infinity;
  for (let i = 0; i < wool.count; i++) {
    if (Math.hypot(wool.getX(i) - x, wool.getZ(i) - z) < 0.1) before = Math.max(before, wool.getY(i));
    if (Math.hypot(skin.getX(i) - x, skin.getZ(i) - z) < 0.1) after = Math.max(after, skin.getY(i));
  }
  return Math.max(0, before - after);
}
