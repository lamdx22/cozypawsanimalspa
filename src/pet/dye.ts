// The stuff of the story: autumn leaves, seaweed, sand, paint, caramel. A level names the colour, and the thing comes out
// in exactly that colour; what was lighter or darker in the original (veins, cracks, highlights) stays so around it.
import { BufferAttribute, BufferGeometry, Color } from 'three';
import type { AilmentType } from '../data/levels';
import { propGeometry } from '../core/props';

/** Main colours of the things as they are modelled or drawn by the fur shader. */
export const PLAIN: Partial<Record<AilmentType, string>> = { mud: '#6B4930', grime: '#635546', rinse: '#6B4930', leaf: '#5FC23A', goo: '#FF5FA6', film: '#E9DDC0' };

const light = (r: number, g: number, b: number): number => r * 0.3 + g * 0.5 + b * 0.2;

/** Share of light every vertex has compared to the colour that covers most of the prop. */
function shades(geo: BufferGeometry): Float32Array {
  const col = geo.getAttribute('color'), tally = new Map<string, number>();
  let main = '', most = 0;
  for (let i = 0; i < col.count; i++) {
    const key = [col.getX(i), col.getY(i), col.getZ(i)].map((v) => v.toFixed(3)).join();
    const n = (tally.get(key) ?? 0) + 1;
    tally.set(key, n);
    if (n > most) {
      most = n;
      main = key;
    }
  }
  const [r, g, b] = main.split(',').map(Number), base = Math.max(0.001, light(r, g, b));
  return Float32Array.from({ length: col.count }, (_, i) => light(col.getX(i), col.getY(i), col.getZ(i)) / base);
}

const done = new Map<string, BufferGeometry>();

/** A prop in another main colour. Made once, shared by all levels. */
export function dyed(name: string, color: string): BufferGeometry {
  const key = name + color;
  let geo = done.get(key);
  if (geo) return geo;
  const source = propGeometry(name), k = shades(source), c = new Color(color), out = new Float32Array(k.length * 3);
  geo = new BufferGeometry();
  for (const [id, attr] of Object.entries(source.attributes)) geo.setAttribute(id, attr);
  geo.setIndex(source.index);
  for (let i = 0; i < k.length; i++) {
    const white = k[i] > 1 ? Math.min(0.9, (1 - 1 / k[i]) * 0.75) : 0, dark = Math.min(1, k[i]);
    out[i * 3] = c.r * dark + (1 - c.r) * white;
    out[i * 3 + 1] = c.g * dark + (1 - c.g) * white;
    out[i * 3 + 2] = c.b * dark + (1 - c.b) * white;
  }
  geo.setAttribute('color', new BufferAttribute(out, 3));
  geo.computeBoundingSphere();
  done.set(key, geo);
  return geo;
}

/** The colour for the 2D effects, 0..1 as on the screen; `white` 0..1 lightens it. */
export function screenColor(hex: string, white = 0): [number, number, number] {
  const n = parseInt(hex.slice(1), 16), mix = (v: number): number => (v / 255) * (1 - white) + white;
  return [mix(n >> 16), mix((n >> 8) & 255), mix(n & 255)];
}
