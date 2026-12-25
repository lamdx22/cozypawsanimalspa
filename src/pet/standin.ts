// A pet made of balls with the exact node names and COLOR_0 mask of the asset contract (TECH_DESIGN 3).
// Used only while a pet's GLB is missing. The newer animals are built from PLANS, the first ones by hand at the end.
import {
  BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry, CapsuleGeometry, Vector3,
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

/** Where and how big: half sizes, middle (against the joint), and the mask on it. */
interface Lump { r: V3; at: V3; mask: Mask; seg?: number }
type Mask = (x: number, y: number, z: number) => [number, number, number, number];

/** One of the newer animals, in rough lumps: right in its outline, its joints and its masks, and no more than that. */
interface Plan {
  body: Lump[];
  neck: V3;
  collar: number;
  head: Lump[];
  /** Joints of the left ones; the right ones mirror them. Whatever an animal has not got is left out, its node stays empty. */
  ear?: { joint: V3; lump: Lump; lean?: number };
  arm: { joint: V3; lump: Lump };
  leg: { joint: V3; lump: Lump };
  tail?: { joint: V3; lump: Lump };
  /** Against the neck: left eye, its size; nose; mouth; top of the head. */
  eye: { at: V3; r: number };
  nose: { at: V3; r: V3; color: string };
  mouth: V3;
  hat: V3;
  /** Spines on body and head: how many, how long, and where they may stand. */
  spines?: { body: [many: number, long: number]; head: [many: number, long: number]; grow(x: number, y: number, z: number, head: boolean): boolean };
}

const all = (...m: [number, number, number, number]): Mask => () => m;
/** Bare around the eyes and the mouth. */
const face = (eye: V3, mouth: V3, r: V3, at: V3, len: number, of: Mask): Mask => (x, y, z) => {
  const px = x * r[0] + at[0], py = y * r[1] + at[1], pz = z * r[2] + at[2], m = of(x, y, z);
  const e = Math.hypot(Math.abs(px) - eye[0], py - eye[1], pz - eye[2]), k = Math.hypot(px, py - mouth[1], pz - mouth[2]);
  return [m[0], m[1], m[2], m[3] * len * step(0.07, 0.13, e) * (0.35 + 0.65 * step(0.05, 0.14, k))];
};

const PLANS: Partial<Record<PetId, Plan>> = {
  lamb: {
    body: [{ r: [0.5, 0.31, 0.36], at: [0, 0.36, -0.05], mask: (_x, y) => [0, 0, 0.6 + 0.4 * step(-1, 0, y), 1], seg: 64 }],
    neck: [0, 0.6, 0.16], collar: 0.2,
    head: [
      { r: [0.21, 0.24, 0.22], at: [0, 0.1, 0.08], mask: face([0.115, 0.13, 0.23], [0, 0, 0.29], [0.21, 0.24, 0.22], [0, 0.1, 0.08], 0.25, all(1, 0, 1, 1)), seg: 56 },
      { r: [0.24, 0.15, 0.21], at: [0, 0.27, -0.02], mask: all(0, 0, 0.95, 1), seg: 48 },
    ],
    ear: { joint: [0.2, 0.2, 0.02], lump: { r: [0.13, 0.05, 0.04], at: [0.1, -0.02, 0], mask: (_x, _y, z) => [1, step(0.3, 0.7, z), 1, 0.22] }, lean: -0.25 },
    arm: { joint: [0.17, 0.24, 0.2], lump: { r: [0.075, 0.075, 0.19], at: [0.02, -0.13, 0.13], mask: (_x, y) => [1, 0, 0.7 + 0.3 * step(-1, 0, y), 0.25] } },
    leg: { joint: [0.34, 0.22, 0.02], lump: { r: [0.08, 0.075, 0.17], at: [0.06, -0.13, 0.18], mask: (_x, y) => [1, 0, 0.7 + 0.3 * step(-1, 0, y), 0.25] } },
    tail: { joint: [0, 0.4, -0.38], lump: { r: [0.07, 0.1, 0.09], at: [0, -0.02, -0.05], mask: all(0, 0, 0.9, 1) } },
    eye: { at: [0.115, 0.13, 0.23], r: 0.062 }, nose: { at: [0, 0.055, 0.29], r: [0.036, 0.022, 0.02], color: '#d98a86' }, mouth: [0, 0.005, 0.285], hat: [0, 0.4, 0],
  },
  hedgehog: {
    body: [{ r: [0.4, 0.38, 0.35], at: [0, 0.38, 0], mask: (x, y, z) => [step(0.25, -0.05, z - Math.abs(x) * 0.6), 0, 0.65 + 0.35 * step(-1, -0.2, y), 0.75], seg: 60 }],
    neck: [0, 0.58, 0.08], collar: 0.25,
    head: [{ r: [0.29, 0.26, 0.25], at: [0, 0.14, 0.03], mask: face([0.12, 0.13, 0.24], [0, 0.02, 0.3], [0.29, 0.26, 0.25], [0, 0.14, 0.03], 0.8, (_x, y, z) => [step(0.3, -0.05, z - Math.max(0, y) * 0.5), 0, 0.95, 1]), seg: 60 }],
    ear: { joint: [0.2, 0.31, 0.08], lump: { r: [0.065, 0.065, 0.03], at: [0.02, 0.03, 0], mask: (_x, _y, z) => [0, step(0.3, 0.7, z) * 0.6, 1, 0.3] } },
    arm: { joint: [0.24, 0.42, 0.22], lump: { r: [0.06, 0.12, 0.06], at: [0.02, -0.09, 0.05], mask: (_x, y) => [0, step(-0.4, -0.8, y), 0.9, 0.5] } },
    leg: { joint: [0.17, 0.12, 0.2], lump: { r: [0.085, 0.07, 0.13], at: [0.03, -0.05, 0.1], mask: (_x, _y, z) => [0, step(0.3, 0.8, z), 0.85, 0.4] } },
    eye: { at: [0.12, 0.13, 0.24], r: 0.066 }, nose: { at: [0, 0.075, 0.31], r: [0.04, 0.034, 0.034], color: '#3a2724' }, mouth: [0, 0.015, 0.29], hat: [0, 0.42, 0.02],
    spines: { body: [260, 0.15], head: [160, 0.14], grow: (x, y, z, head) => (head ? z < 0.32 + Math.max(0, y) * 0.35 && y > -0.35 : z < Math.abs(x) * 0.55 - 0.02 && y > -0.72) },
  },
  turtle: {
    body: [
      { r: [0.46, 0.13, 0.4], at: [0, 0.2, 0], mask: (_x, y) => [0, 0, 0.6 + 0.4 * step(-1, 0, y), 0], seg: 40 },
      { r: [0.52, 0.5, 0.44], at: [0, 0.3, -0.06], mask: (x, y, z) => plates(x, y, z), seg: 120 },
    ],
    neck: [0, 0.36, 0.34], collar: 0.16,
    head: [{ r: [0.24, 0.22, 0.22], at: [0, 0.14, 0.12], mask: (x, y) => [0, 0, 0.75 + 0.25 * step(-1, 0, y - Math.abs(x) * 0.1), 0], seg: 48 }],
    arm: { joint: [0.36, 0.24, 0.2], lump: { r: [0.1, 0.16, 0.11], at: [0.06, -0.1, 0.05], mask: all(0, 0, 0.85, 0) } },
    leg: { joint: [0.36, 0.2, -0.2], lump: { r: [0.1, 0.13, 0.12], at: [0.06, -0.08, 0], mask: all(0, 0, 0.8, 0) } },
    tail: { joint: [0, 0.16, -0.42], lump: { r: [0.04, 0.04, 0.1], at: [0, 0, -0.06], mask: all(0, 0, 0.8, 0) } },
    eye: { at: [0.115, 0.17, 0.3], r: 0.066 }, nose: { at: [0, 0.12, 0.345], r: [0.02, 0.01, 0.01], color: '#5b6a3c' }, mouth: [0, 0.06, 0.325], hat: [0, 0.37, 0.12],
  },
  penguin: {
    body: [{ r: [0.33, 0.44, 0.3], at: [0, 0.45, 0], mask: (x, y, z) => [step(0.05, 0.3, z - Math.abs(x) * 0.55), 0, 0.65 + 0.35 * step(-1, -0.3, y), 1], seg: 56 }],
    neck: [0, 0.78, 0], collar: 0.22,
    head: [{ r: [0.26, 0.25, 0.24], at: [0, 0.14, 0.02], mask: face([0.1, 0.13, 0.22], [0, 0.05, 0.28], [0.26, 0.25, 0.24], [0, 0.14, 0.02], 0.9, (x, y, z) => [1, step(0.4, 0.12, z - Math.abs(Math.abs(x) - 0.42) * 0.9 + Math.min(0, 0.35 - y)), 1, 1]), seg: 60 }],
    arm: { joint: [0.27, 0.66, 0], lump: { r: [0.05, 0.22, 0.11], at: [0.05, -0.2, 0], mask: all(0, 0, 0.85, 0.7) } },
    leg: { joint: [0.13, 0.06, 0.12], lump: { r: [0.11, 0.035, 0.13], at: [0.01, -0.03, 0.1], mask: all(0, 1, 0.9, 0) } },
    tail: { joint: [0, 0.14, -0.26], lump: { r: [0.06, 0.05, 0.1], at: [0, 0, -0.05], mask: all(0, 0, 0.8, 0.8) } },
    eye: { at: [0.1, 0.13, 0.22], r: 0.055 }, nose: { at: [0, 0.07, 0.29], r: [0.05, 0.03, 0.06], color: '#e79a3f' }, mouth: [0, 0.035, 0.28], hat: [0, 0.4, 0.01],
  },
  shihtzu: {
    body: [{ r: [0.4, 0.4, 0.36], at: [0, 0.32, 0], mask: (x, y, z) => [step(0.35, 0.75, Math.abs(x) - z * 0.3), 0, 0.7 + 0.3 * step(-0.9, 0.1, y), 1], seg: 56 }],
    neck: [0, 0.58, 0.04], collar: 0.24,
    head: [
      { r: [0.3, 0.27, 0.27], at: [0, 0.15, 0.04], mask: face([0.115, 0.13, 0.28], [0, 0.02, 0.32], [0.3, 0.27, 0.27], [0, 0.15, 0.04], 1, (x) => [step(0.3, 0.6, Math.abs(x)), step(0.35, 0.15, Math.abs(x)), 1, 0.85]), seg: 60 },
      { r: [0.09, 0.1, 0.08], at: [0, 0.45, 0.02], mask: all(0, 1, 1, 1), seg: 24 },
    ],
    ear: { joint: [0.27, 0.3, 0.02], lump: { r: [0.075, 0.24, 0.12], at: [0.05, -0.2, 0], mask: all(1, 0, 0.95, 1) } },
    arm: { joint: [0.17, 0.4, 0.22], lump: { r: [0.1, 0.2, 0.1], at: [0, -0.18, 0.05], mask: all(0, 0.6, 0.85, 0.9) } },
    leg: { joint: [0.25, 0.16, 0.14], lump: { r: [0.12, 0.1, 0.16], at: [0.04, -0.07, 0.08], mask: all(0, 0, 0.8, 0.9) } },
    tail: { joint: [0.05, 0.34, -0.34], lump: { r: [0.12, 0.16, 0.1], at: [0, 0.08, -0.04], mask: all(1, 0, 0.9, 1) } },
    eye: { at: [0.115, 0.13, 0.28], r: 0.068 }, nose: { at: [0, 0.075, 0.33], r: [0.042, 0.03, 0.03], color: '#2b2023' }, mouth: [0, 0.015, 0.315], hat: [0, 0.42, 0.02],
  },
  pug: {
    body: [{ r: [0.36, 0.38, 0.32], at: [0, 0.35, 0], mask: (x, y) => [0, 0, (0.7 + 0.3 * step(-1, -0.1, y)) * wrinkle(y + Math.abs(x) * 0.2, 0.62), 0.4], seg: 64 }],
    neck: [0, 0.58, 0.05], collar: 0.25,
    head: [{ r: [0.33, 0.27, 0.27], at: [0, 0.15, 0.05], mask: face([0.14, 0.15, 0.27], [0, 0.03, 0.33], [0.33, 0.27, 0.27], [0, 0.15, 0.05], 0.35, (x, y, z) => [0, step(0.62, 0.42, Math.hypot(x * 0.9, (y + 0.42) * 1.2, z - 0.86)), wrinkle(y - Math.abs(x) * 0.35, 0.52) * wrinkle(y - Math.abs(x) * 0.35, 0.72), 1]), seg: 72 }],
    ear: { joint: [0.27, 0.33, 0.04], lump: { r: [0.075, 0.1, 0.035], at: [0.02, -0.06, 0.02], mask: all(0, 1, 1, 0.3) } },
    arm: { joint: [0.2, 0.42, 0.18], lump: { r: [0.09, 0.2, 0.09], at: [0.02, -0.2, 0.05], mask: all(0, 0, 0.9, 0.35) } },
    leg: { joint: [0.24, 0.16, 0.12], lump: { r: [0.11, 0.1, 0.18], at: [0.05, -0.07, 0.11], mask: all(0, 0, 0.82, 0.35) } },
    tail: { joint: [0.04, 0.4, -0.3], lump: { r: [0.07, 0.07, 0.05], at: [0, 0.03, -0.03], mask: all(1, 0, 0.9, 0.4) } },
    eye: { at: [0.14, 0.15, 0.27], r: 0.072 }, nose: { at: [0, 0.095, 0.33], r: [0.045, 0.03, 0.025], color: '#2b2023' }, mouth: [0, 0.03, 0.315], hat: [0, 0.42, 0.03],
  },
};

/** A fold of the skin: a dark line at this height. */
function wrinkle(y: number, at: number): number {
  return 1 - 0.5 * Math.exp(-(((y - at) / 0.045) ** 2));
}

/** Six-sided plates with grooves between them, and a rim: the mask of a turtle's shell. */
function plates(x: number, y: number, z: number): [number, number, number, number] {
  if (y < -0.1) return [0, 0, 0.6, 0];
  const a = Math.atan2(x, z) / (Math.PI * 2) + 0.5, up = Math.acos(Math.max(-1, Math.min(1, y))) / (Math.PI / 2);
  let far = 9, next = 9;
  const look = (cx: number, cy: number) => {
    const d = Math.hypot(cx, cy);
    if (d < far) {
      next = far;
      far = d;
    } else if (d < next) next = d;
  };
  look(up * 3, 0);
  for (let ring = 1; ring < 3; ring++) for (let i = 0, n = ring * 6; i < n; i++) {
    const at = ((a * n - i - ring * 0.5 + n * 1.5) % n) - n / 2;
    look(at * (up * 3 * Math.PI * 2) / n, up * 3 - ring);
  }
  // The second colour deepens from the rim of a plate to its middle: every step of it is a ring.
  const plate = step(0.03, 0.16, next - far) * step(0.98, 0.9, up);
  return [plate * (0.45 + 0.55 * Math.min(1, (next - far) / 0.9)), 1 - plate, 0.75 + 0.25 * plate, 0];
}

/** Gives a mesh the way its hair lies: from the nose back, and down. */
function groomed(g: BufferGeometry, head: boolean): BufferGeometry {
  const n = g.getAttribute('normal'), out = new Float32Array(n.count * 3), N = new Vector3(), D = new Vector3();
  for (let i = 0; i < n.count; i++) {
    N.fromBufferAttribute(n, i);
    D.set(head ? N.x * 0.7 : 0, head ? -0.25 : -1, head ? -0.8 : -0.15);
    D.addScaledVector(N, -N.dot(D)).normalize().toArray(out, i * 3);
  }
  g.setAttribute('_groom', new BufferAttribute(out, 3));
  return g;
}

/** Five-sided cones on the upper side of a lump, laid back like hair. */
function spinesOn(l: Lump, [many, long]: [number, number], grow: (x: number, y: number, z: number) => boolean): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], index: number[] = [];
  const n = new Vector3(), back = new Vector3(), way = new Vector3(), a = new Vector3(), b = new Vector3(), at = new Vector3(), p = new Vector3(), q = new Vector3();
  for (let i = 0, made = 0; made < many && i < many * 4; i++) {
    const y = 1 - (2 * (i + 0.5)) / (many * 2.1), r = Math.sqrt(Math.max(0, 1 - y * y)), turn = i * 2.39996;
    if (y < -1) break;
    n.set(Math.cos(turn) * r, y, Math.sin(turn) * r);
    if (!grow(n.x, n.y, n.z)) continue;
    made++;
    at.set(n.x * l.r[0], n.y * l.r[1], n.z * l.r[2]);
    n.set(n.x / l.r[0], n.y / l.r[1], n.z / l.r[2]).normalize();
    way.copy(n).addScaledVector(back.set(0, 0.25, -0.55), 1).normalize();
    a.crossVectors(way, back.set(0, 1, 0.2)).normalize();
    b.crossVectors(way, a);
    const first = pos.length / 3, l1 = long * (0.8 + 0.4 * ((i * 0.618) % 1));
    // Pale root, dark band, pale tip.
    for (const [k, wide, dark] of [[-0.1, 1, 0], [0.35, 0.85, 0.1], [0.62, 0.6, 1], [0.84, 0.3, 0.2]] as const) for (let s = 0; s < 5; s++) {
      q.copy(a).multiplyScalar(Math.cos((s / 5) * 6.2832)).addScaledVector(b, Math.sin((s / 5) * 6.2832));
      p.copy(at).addScaledVector(way, l1 * k).addScaledVector(q, 0.0125 * wide);
      pos.push(p.x + l.at[0], p.y + l.at[1], p.z + l.at[2]);
      nor.push(q.x, q.y, q.z);
      col.push(1 - dark * 0.8, 1 - dark * 0.87, 1 - dark * 0.9, Math.max(0, k));
    }
    p.copy(at).addScaledVector(way, l1);
    pos.push(p.x + l.at[0], p.y + l.at[1], p.z + l.at[2]);
    nor.push(way.x, way.y, way.z);
    col.push(1, 1, 1, 1);
    for (let ring = 0; ring < 3; ring++) for (let s = 0; s < 5; s++) {
      const u = first + ring * 5 + s, v = first + ring * 5 + ((s + 1) % 5);
      index.push(u, u + 5, v, v, u + 5, v + 5);
    }
    for (let s = 0; s < 5; s++) index.push(first + 15 + s, first + 20, first + 15 + ((s + 1) % 5));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(pos), 3));
  g.setAttribute('normal', new BufferAttribute(Float32Array.from(nor), 3));
  g.setAttribute('color', new BufferAttribute(Float32Array.from(col), 4));
  g.setIndex(index);
  return g;
}

function buildPlan(id: PetId, plan: Plan): Group {
  const root = new Group(), fur = mat('fur', '#ffffff');
  root.name = `pet_${id}`;
  const node = (name: string, parent: Object3D, at: V3, lumps: Lump[] = [], side = 1): Object3D => {
    const o = new Object3D();
    o.name = name;
    o.position.set(at[0] * side, at[1], at[2]);
    for (const l of lumps) o.add(new Mesh(groomed(ball(l.r, [l.at[0] * side, l.at[1], l.at[2]], side > 0 ? l.mask : (x, y, z) => l.mask(-x, y, z), l.seg ?? 32), name === 'head'), fur));
    parent.add(o);
    return o;
  };
  const body = node('body', root, [0, 0, 0], plan.body);
  const head = node('head', root, plan.neck, plan.head);
  if (plan.spines) {
    const { grow } = plan.spines, spine = mat('spine', '#ffffff');
    body.add(new Mesh(spinesOn(plan.body[0], plan.spines.body, (x, y, z) => grow(x, y, z, false)), spine));
    head.add(new Mesh(spinesOn(plan.head[0], plan.spines.head, (x, y, z) => grow(x, y, z, true)), spine));
  }
  const part = (geo: BufferGeometry, m: MeshStandardMaterial, to: Object3D, x = 0, y = 0, z = 0): void => {
    const o = new Mesh(geo, m);
    o.position.set(x, y, z);
    to.add(o);
  };
  for (const s of [1, -1]) {
    const side = s > 0 ? 'L' : 'R';
    node(`leg_${side}`, root, plan.leg.joint, [plan.leg.lump], s);
    node(`arm_${side}`, root, plan.arm.joint, [plan.arm.lump], s);
    node(`ear_${side}`, head, plan.ear?.joint ?? [0.1, plan.hat[1], 0], plan.ear ? [plan.ear.lump] : [], s).rotation.z = (plan.ear?.lean ?? 0) * s;
    const { at, r } = plan.eye, eye = node(`eye_${side}`, head, at, [], s);
    const disc = (size: number, z: number, x: number, y: number, m: MeshStandardMaterial): void => {
      const g = new SphereGeometry(size * r, 20, 14);
      g.scale(1, 1.08, 0.45);
      part(g, m, eye, x * r, y * r, z * r);
    };
    disc(1, 0, 0, 0, mat('eye_ball', '#241816'));
    disc(0.86, 0.12, 0, 0, mat('eye_iris', '#ffffff'));
    disc(0.6, 0.3, 0, 0, mat('eye_pupil', '#140c0c'));
    disc(0.24, 0.5, 0.28, 0.36, mat('eye_glint', '#ffffff'));
    const lid = new SphereGeometry(1.14 * r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    lid.scale(1, 1.08, 0.62);
    lid.rotateX(-0.95);
    part(lid, mat('lid', '#ffffff'), node(`lid_${side}`, head, at, [], s));
    part(new TorusGeometry(0.72 * r, 0.13 * r, 6, 16, Math.PI), mat('eyeHappy', '#4a2c22'), node(`eyeHappy_${side}`, head, [at[0], at[1] - 0.2 * r, at[2] + 0.55 * r], [], s));
    const brow = new CapsuleGeometry(0.1 * r, 0.55 * r, 4, 8);
    brow.rotateZ(Math.PI / 2 - 0.15 * s);
    part(brow, mat('brow', '#7a5540'), node(`brow_${side}`, head, [at[0], at[1] + 1.55 * r, at[2] - 0.05 * r], [], s));
  }
  node('tail', root, plan.tail?.joint ?? [0, 0.2, -0.2], plan.tail ? [plan.tail.lump] : []);
  node('a_collar', root, [0, plan.neck[1] + 0.01, plan.neck[2]]).scale.setScalar(plan.collar);
  const nose = new SphereGeometry(1, 18, 12);
  nose.scale(...plan.nose.r);
  part(nose, mat(id === 'penguin' ? 'beak' : `nose_${id}`, plan.nose.color), node('nose', head, plan.nose.at));
  const line = mat('mouth', '#4a2c22'), smile = new TorusGeometry(0.036, 0.006, 6, 18, Math.PI);
  smile.rotateZ(Math.PI);
  part(smile, line, node('mouth_smile', head, [0, plan.mouth[1] + 0.012, plan.mouth[2]]));
  const open = new SphereGeometry(0.042, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  open.scale(1, 1.2, 0.5);
  part(open, mat('mouth_in', '#8a2f3a'), node('mouth_open', head, plan.mouth));
  part(new TorusGeometry(0.028, 0.006, 6, 18, Math.PI), line, node('mouth_sad', head, [0, plan.mouth[1] - 0.02, plan.mouth[2]]));
  node('a_hat', head, plan.hat);
  node('a_mouth', head, [0, plan.mouth[1], plan.mouth[2] + 0.05]);
  return root;
}

export function buildStandInPet(id: PetId): Group {
  const plan = PLANS[id];
  if (plan) return buildPlan(id, plan);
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
