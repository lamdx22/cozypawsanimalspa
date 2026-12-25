// The curls of a tangle: a few locks rolled up like yarn, with loose ends that stick out. Each lock is a tube of its
// own, so they can go one by one where the brush has been. Modelled flat around the origin, +Y away from the skin.
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import type { Pet } from './pet';

/** Three strands twisted into each other: every third edge lies in the groove between two of them. */
const SIDES = 9;
const TWIST = 0.62;
const TAU = Math.PI * 2;
type Curve = (u: number, out: Vector3) => Vector3;

/** A lock rolled into a spiral, highest in the middle. */
const coil = (x: number, z: number, r: number, turns: number, start: number, high: number): Curve => (u, out) => {
  const a = start + u * turns * TAU, k = r * (0.16 + 0.84 * u);
  return out.set(x + Math.cos(a) * k, high * (1 - 0.55 * u * u) + Math.sin(a * 3) * 0.002, z + Math.sin(a) * k);
};

/** A loose end: runs over the others and curls up in the air. */
const loose = (x0: number, z0: number, x1: number, z1: number, bow: number, high: number): Curve => (u, out) => {
  const dx = x1 - x0, dz = z1 - z0, s = Math.sin(u * Math.PI) * bow, tip = Math.max(0, u - 0.62) / 0.38, a = tip * 4.4;
  return out.set(x0 + dx * u - dz * s * 6 + Math.sin(a) * 0.016 * tip, high + 0.012 * Math.sin(u * Math.PI) + (1 - Math.cos(a)) * 0.012 * tip, z0 + dz * u + dx * s * 6);
};

const LOCKS: { path: Curve; thick: number; steps: number }[] = [
  { path: coil(-0.032, -0.012, 0.043, 2.3, 0.4, 0.05), thick: 0.0105, steps: 40 },
  { path: coil(0.04, 0.012, 0.037, -2.1, 2.6, 0.054), thick: 0.01, steps: 36 },
  { path: coil(-0.004, 0.056, 0.027, 1.8, 4.2, 0.046), thick: 0.0092, steps: 26 },
  { path: coil(0.02, -0.055, 0.025, -1.7, 1.1, 0.044), thick: 0.009, steps: 24 },
  { path: loose(-0.03, 0.03, -0.094, 0.052, 0.1, 0.034), thick: 0.0085, steps: 18 },
  { path: loose(0.035, -0.02, 0.098, -0.04, -0.12, 0.036), thick: 0.0085, steps: 18 },
  { path: loose(-0.05, -0.03, 0.02, 0.02, 0.09, 0.052), thick: 0.0088, steps: 16 },
];

let shape: { pos: Float32Array; nor: Float32Array; shade: Float32Array; index: number[] } | null = null;

function build(): NonNullable<typeof shape> {
  const pos: number[] = [], nor: number[] = [], shade: number[] = [], index: number[] = [];
  const p = new Vector3(), q = new Vector3(), t = new Vector3(), side = new Vector3(), up = new Vector3();
  LOCKS.forEach(({ path, thick, steps }, lock) => {
    const first = pos.length / 3;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, r = thick * Math.sqrt(Math.max(0.02, Math.min(1, Math.min(u, 1 - u) * 9))); // both ends taper
      path(u, p);
      t.copy(path(Math.min(1, u + 0.01), q)).sub(path(Math.max(0, u - 0.01), up)).normalize();
      side.set(-t.z, 0, t.x).normalize();
      up.crossVectors(side, t).normalize();
      if (up.y < 0) up.negate();
      for (let k = 0; k < SIDES; k++) {
        const groove = k % 3 === 0, a = (k / SIDES) * TAU + i * TWIST, c = Math.cos(a), s = Math.sin(a), out = r * (groove ? 0.78 : 1.1);
        const nx = side.x * c + up.x * s, ny = side.y * c + up.y * s, nz = side.z * c + up.z * s;
        pos.push(p.x + nx * out, p.y + ny * out, p.z + nz * out);
        nor.push(nx, ny, nz);
        // Dark below and in the grooves; no two strands are quite the same.
        shade.push((0.6 + 0.4 * Math.max(0, s)) * (groove ? 0.42 : 1.02 + 0.16 * Math.sin(Math.floor(k / 3) * 2.1 + lock * 1.3)));
      }
    }
    const last = first + steps * SIDES;
    for (let i = first; i < last; i += SIDES) {
      for (let k = 0; k < SIDES; k++) {
        const a = i + k, b = i + ((k + 1) % SIDES);
        index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
      }
    }
    for (let k = 1; k < SIDES - 1; k++) index.push(first, first + k, first + k + 1, last, last + k + 1, last + k);
  });
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), shade: Float32Array.from(shade), index };
}

/** The curls in one colour. */
export function knot(color: Color): BufferGeometry {
  const s = (shape ??= build()), n = s.shade.length, g = new BufferGeometry();
  const col = new Float32Array(n * 3), rough = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    color.toArray(col, i * 3);
    for (let k = 0; k < 3; k++) col[i * 3 + k] *= s.shade[i];
    rough[i * 2] = 0.85;
  }
  g.setAttribute('position', new BufferAttribute(s.pos.slice(), 3));
  g.setAttribute('normal', new BufferAttribute(s.nor.slice(), 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('aRough', new BufferAttribute(rough, 2));
  g.setIndex(s.index);
  return g;
}

/** Hair that has not seen a brush for weeks: darker and greyer than the coat, on black coats a dusty grey. The fur shader has the same sum. */
export function matted(coat: Color, out = new Color()): Color {
  const l = coat.r * 0.3 + coat.g * 0.5 + coat.b * 0.2, k = Math.max(0, Math.min(1, (l - 0.035) / 0.055)), s = k * k * (3 - 2 * k);
  const dull = (v: number, ash: number, warm: number, dark: number): number => ash * (1 - s) + ((v + (l * warm - v) * 0.4) * dark + 0.008) * s;
  return out.setRGB(dull(coat.r, 0.21, 1.12, 0.38), dull(coat.g, 0.165, 0.98, 0.31), dull(coat.b, 0.13, 0.8, 0.25));
}

/** Colour of the coat at a rest-pose point. */
export function coatAt(pet: Pet, at: Vector3, out = new Color()): Color {
  const pos = pet.model.fur.getAttribute('position'), mask = pet.model.fur.getAttribute('aMask');
  let best = Infinity, v = 0;
  for (let i = 0; i < pos.count; i++) {
    const d = (pos.getX(i) - at.x) ** 2 + (pos.getY(i) - at.y) ** 2 + (pos.getZ(i) - at.z) ** 2;
    if (d < best) {
      best = d;
      v = i;
    }
  }
  return out.copy(pet.furU.uBase.value).lerp(pet.furU.uSecond.value, mask.getX(v)).lerp(pet.furU.uAccent.value, mask.getY(v));
}
