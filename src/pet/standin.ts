// A pet made of balls with the exact node names and COLOR_0 mask of the asset contract (TECH_DESIGN 3).
// Used only while a pet's GLB is missing.
import {
  BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry, CapsuleGeometry,
} from 'three';
import type { PetId } from '../data/levels';

type V3 = [number, number, number];
const mats = new Map<string, MeshStandardMaterial>();
const mat = (name: string, color: string): MeshStandardMaterial => {
  let m = mats.get(name);
  if (!m) {
    m = new MeshStandardMaterial({ color });
    m.name = name;
    mats.set(name, m);
  }
  return m;
};

/** mask(x, y, z) in unit-ball space returns [second, accent, ao, length]. */
function ball(r: V3, at: V3, mask: (x: number, y: number, z: number) => [number, number, number, number], seg = 40): BufferGeometry {
  const g = new SphereGeometry(1, seg, Math.round(seg * 0.75));
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) c.set(mask(p.getX(i), p.getY(i), p.getZ(i)), i * 4);
  g.setAttribute('color', new BufferAttribute(c, 4));
  g.scale(...r);
  g.translate(...at);
  return g;
}

const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function buildStandInPet(id: PetId): Group {
  const root = new Group();
  root.name = `pet_${id}`;
  const node = (name: string, parent: Object3D, at: V3, geo?: BufferGeometry, m = mat('fur', '#ffffff')) => {
    const o = geo ? new Mesh(geo, m) : new Object3D();
    o.name = name;
    o.position.set(...at);
    parent.add(o);
    return o;
  };
  const panda = id === 'panda', cat = id === 'kitten', bun = id === 'bunny';

  node('body', root, [0, 0, 0], ball([0.31, 0.36, 0.28], [0, 0.34, 0], (_x, y) => [panda ? step(0.3, 0.42, y) : 0, 0, 0.65 + 0.35 * step(-0.9, 0.2, y) * (1 - step(0.55, 0.95, y) * 0.5), 1], 48));
  for (const s of [1, -1]) {
    const side = s > 0 ? 'L' : 'R';
    const leg = node(`leg_${side}`, root, [0.2 * s, 0.13, 0.12], ball([0.12, 0.12, 0.24], [0.04 * s, 0, 0.16], (_x, y, z) => [panda ? 1 : 0, 0, 0.7 + 0.3 * step(-0.6, 0.4, y), 1 - step(0.9, 0.97, z) * 0.7]));
    const pad = new SphereGeometry(1, 16, 10);
    pad.scale(0.055, 0.045, 0.02);
    pad.translate(0.04 * s, -0.02, 0.395);
    leg.add(new Mesh(pad, mat('pad', '#f49aa6')));
    node(`arm_${side}`, root, [0.25 * s, 0.55, 0.05], ball([0.095, 0.2, 0.1], [0.06 * s, -0.16, 0.03], (_x, y) => [panda ? 1 : 0, 0, 0.72 + 0.28 * step(-1, 0.3, y), 1]));
  }
  node('tail', root, [0, 0.16, -0.25], ball(cat ? [0.06, 0.25, 0.06] : [0.08, 0.08, 0.1], cat ? [0.16, 0.2, -0.05] : [0, 0.05, -0.05], () => [panda ? 1 : 0, 0, 0.9, 1], 20));
  node('a_collar', root, [0, 0.64, 0]).scale.setScalar(0.23);

  const eyeAt = (s: number): V3 => [0.15 * s, 0.24, 0.3];
  const head = node('head', root, [0, 0.62, 0], ball([0.375, 0.32, 0.33], [0, 0.25, 0.02], (x, y, z) => {
    const px = x * 0.375, py = y * 0.32 + 0.25, pz = z * 0.33 + 0.02;
    const eye = Math.min(...[1, -1].map((s) => Math.hypot(px - 0.15 * s, py - 0.24, pz - 0.3)));
    const muzzle = Math.hypot(px, (py - 0.13) * 1.2, pz - 0.33);
    const second = panda ? 1 - step(0.1, 0.14, eye) : cat ? step(0.05, 0.12, Math.abs(px) - 0.03) * step(-0.1, 0.1, y) : 0;
    const cheek = Math.min(...[1, -1].map((s) => Math.hypot(px - 0.25 * s, py - 0.13, pz - 0.25)));
    return [second, (1 - step(0.02, 0.1, cheek)) * 0.5, 0.6 + 0.4 * step(-0.95, -0.3, y), Math.min(step(0.075, 0.11, eye), step(0.07, 0.13, muzzle) * 0.7 + 0.3)];
  }, 64));
  for (const s of [1, -1]) {
    const side = s > 0 ? 'L' : 'R';
    const bare = panda || id === 'puppy';
    const inner = (_x: number, _y: number, z: number): [number, number, number, number] =>
      bare ? [1, 0, 1, 1] : [0, step(0.35, 0.6, z), 1, 1 - step(0.35, 0.6, z)];
    const ear = bun ? ball([0.085, 0.26, 0.06], [0, 0.22, 0], inner) : cat ? ball([0.12, 0.15, 0.06], [0, 0.07, 0], inner)
      : panda ? ball([0.11, 0.11, 0.07], [0, 0.05, 0], inner) : ball([0.09, 0.19, 0.06], [0.03 * s, -0.13, 0], inner);
    const at: V3 = bun ? [0.13 * s, 0.5, 0] : cat ? [0.22 * s, 0.46, 0] : panda ? [0.26 * s, 0.46, 0] : [0.33 * s, 0.4, 0.04];
    node(`ear_${side}`, head, at, ear).rotation.z = bun ? -0.12 * s : cat ? -0.35 * s : panda ? -0.4 * s : 0.12 * s;

    const eye = node(`eye_${side}`, head, eyeAt(s));
    const disc = (r: number, z: number, x: number, y: number, m: MeshStandardMaterial, flat = 0.45) => {
      const g = new SphereGeometry(r, 24, 16);
      g.scale(1, 1.12, flat);
      const o = new Mesh(g, m);
      o.position.set(x, y, z);
      eye.add(o);
    };
    disc(0.085, 0, 0, 0, mat('eye_white', '#ffffff'));
    disc(0.066, 0.016, 0, -0.004, mat('eye_iris', '#ffffff'));
    disc(0.043, 0.032, 0, -0.004, mat('eye_pupil', '#140c0c'));
    disc(0.019, 0.046, 0.024, 0.032, mat('eye_glint', '#ffffff'));
    disc(0.009, 0.05, -0.022, -0.03, mat('eye_glint', '#ffffff'));

    const lid = new SphereGeometry(0.094, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    lid.scale(1, 1.12, 0.6);
    lid.rotateX(-0.95);
    node(`lid_${side}`, head, eyeAt(s), lid, mat('lid', '#ffffff'));

    node(`eyeHappy_${side}`, head, [0.15 * s, 0.215, 0.345], new TorusGeometry(0.06, 0.012, 8, 20, Math.PI), mat('eyeHappy', '#4a2c22'));
    const brow = new CapsuleGeometry(0.011, 0.06, 4, 8);
    brow.rotateZ(Math.PI / 2 - 0.15 * s);
    node(`brow_${side}`, head, [0.15 * s, 0.38, 0.305], brow, mat('brow', '#7a5540'));
  }
  const nose = new SphereGeometry(0.042, 20, 14);
  nose.scale(1.15, 0.8, 0.8);
  node('nose', head, [0, 0.165, 0.365], nose, mat('nose', cat || bun ? '#ff8fa3' : '#3b2a28'));
  const smile = new TorusGeometry(0.045, 0.008, 8, 20, Math.PI);
  smile.rotateZ(Math.PI);
  node('mouth_smile', head, [0, 0.115, 0.35], smile, mat('mouth', '#4a2c22'));
  const open = new SphereGeometry(0.055, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  open.scale(1, 1.2, 0.5);
  node('mouth_open', head, [0, 0.12, 0.338], open, mat('mouth_in', '#8a2f3a'));
  node('mouth_sad', head, [0, 0.075, 0.345], new TorusGeometry(0.035, 0.008, 8, 20, Math.PI), mat('mouth', '#4a2c22'));
  node('a_hat', head, [0, 0.565, 0.02]);
  node('a_mouth', head, [0, 0.1, 0.4]);
  return root;
}
