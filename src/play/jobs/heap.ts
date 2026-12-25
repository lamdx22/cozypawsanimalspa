// A little hill of sand: a dome with lumps and grains, base on y = 0, one unit wide each way and one high. Scale it to size.
import { BufferAttribute, type BufferGeometry, Color, Mesh, SphereGeometry } from 'three';
import type { Material } from 'three';

const noise = (x: number, z: number): number => Math.sin(x * 7.1 + z * 3.3) * 0.5 + Math.sin(x * 3.7 - z * 8.9 + 1.7) * 0.5;

export function makeHeap(light: string, dark: string, material: Material): Mesh {
  const g: BufferGeometry = new SphereGeometry(1, 26, 11, 0, Math.PI * 2, 0, Math.PI / 2), pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3), rough = new Float32Array(pos.count * 2), a = new Color(light), b = new Color(dark), mix = new Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.min(1, Math.hypot(x, z)), n = noise(x, z), wide = 1 + n * 0.1 * r;
    // A hill, not half a ball: it runs out flat at the foot.
    pos.setXYZ(i, x * wide, (0.5 + 0.5 * Math.cos(r * Math.PI)) * (1 + n * 0.12), z * wide);
    mix.copy(a).lerp(b, ((i * 7919) % 13) / 13 * 0.75 + r * 0.25);
    mix.toArray(col, i * 3);
    rough[i * 2] = 0.95;
  }
  g.deleteAttribute('uv');
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('aRough', new BufferAttribute(rough, 2));
  g.computeVertexNormals();
  g.userData.own = true; // the pet throws it away with itself
  return new Mesh(g, material);
}
