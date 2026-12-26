// The broken shell of a turtle. Its pieces and the hole are drawn by the pet's own shader, in its own light and colours: a piece in
// its gap looks like the shell it came from.
import { Box2, BufferAttribute, BufferGeometry, Color, type Group, Matrix3, Matrix4, Mesh, MeshBasicMaterial, type Object3D, ShaderMaterial, Vector2, Vector3 } from 'three';
import { loadModel } from '../core/assets';
import { clamp, ease } from '../core/tween';
import type { Body, Broken, Lay } from '../play/jigsaw';
import { FUR_BONES, type FurUniforms } from './fur';
import { definesOf } from './hide';
import type { Pet } from './pet';

/** Broken edges; the soft lining under the shell, its shadows, and the lines on it where one gap meets the next; what shines. */
const EDGE = new Color('#FFF6E0'), BED = new Color('#FFE6AE'), SHADE = new Color('#C08A48'), LINE = 0.45, GOLD = new Color(1.5, 1.05, 0.42);
/** The pieces stand so far off the shell under them, and the rim and the cracks on the bed lie so far below that; how wide a crack is. */
const OFF = 0.0165, DOWN = 0.0095, CRACK = 0.0072;
/** Closing, they sink so deep: the shell itself is there, whole. */
const SINK = 0.034;

let model: Group | null = null;
/** Once, before the first level. */
export const loadShards = async (): Promise<void> => { model = await loadModel('shell_shards'); };

const P = new Vector2();
const V = new Vector3();
const V2 = new Vector3();
const N3 = new Matrix3();
const M = new Matrix4();

/** What a corner is painted with: how much of the second and of the accent colour, and how much light it gets. */
type Paint = (at: Vector3, own: readonly [number, number, number]) => readonly [second: number, accent: number, light: number];
const COAT: Paint = (_, own) => own;
const PLAIN: Paint = (_, [grey]) => [0, 0, grey];

/** Parts of the model as one geometry for the shader of the pet, in its rest pose. */
function forCoat(parts: readonly { mesh: Mesh; to: Matrix4; as: Paint }[]): BufferGeometry {
  const v = parts.reduce((n, p) => n + p.mesh.geometry.getAttribute('position').count, 0), i = parts.reduce((n, p) => n + p.mesh.geometry.index!.count, 0);
  const pos = new Float32Array(v * 3), nor = new Float32Array(v * 3), mask = new Float32Array(v * 4), index = new Uint16Array(i);
  let o = 0, n = 0;
  for (const { mesh, to, as } of parts) {
    const g = mesh.geometry as BufferGeometry, p = g.getAttribute('position'), q = g.getAttribute('normal'), c = g.getAttribute('color'), idx = g.index!;
    N3.getNormalMatrix(to);
    for (let k = 0; k < p.count; k++) {
      V.fromBufferAttribute(q, k).applyMatrix3(N3).normalize().toArray(nor, (o + k) * 3);
      V.fromBufferAttribute(p, k).applyMatrix4(to).toArray(pos, (o + k) * 3);
      mask.set(as(V, [c.getX(k), c.getY(k), c.getZ(k)]), (o + k) * 4);
    }
    for (let k = 0; k < idx.count; k++) index[n + k] = o + idx.getX(k);
    o += p.count;
    n += idx.count;
  }
  const out = new BufferGeometry(), set = (name: string, array: Float32Array, size: number) => out.setAttribute(name, new BufferAttribute(array, size));
  set('position', pos, 3);
  set('normal', nor, 3);
  set('aMask', mask, 4);
  // What the shader wants to know of every hair: there is none here, and all of it moves in one piece.
  set('aBone', new Float32Array(v), 1);
  set('aWound', new Float32Array(v).fill(-1), 1);
  set('aBath', new Float32Array(v * 4), 4);
  set('aNap', new Float32Array(v * 4), 4);
  set('aGroom', new Float32Array(v * 3), 3);
  out.setIndex(new BufferAttribute(index, 1));
  return out;
}

/** Drawn with the coat of the pet, moved by `bone` alone. */
function coated(pet: Pet, geo: BufferGeometry, bone: Matrix4, base: Color, second: Color, accent: Color, more: Record<string, string> = {}): Mesh<BufferGeometry, ShaderMaterial> {
  const own = pet.furU, { vertexShader, fragmentShader } = pet.fur.material;
  const uniforms: Partial<FurUniforms> = {
    ...own, uBones: { value: Array.from({ length: FUR_BONES }, () => bone) }, uShells: { value: 1 }, uBase: { value: base.clone() }, uSecond: { value: second.clone() }, uAccent: { value: accent.clone() },
  };
  const m = new Mesh(geo, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, defines: { ...definesOf(pet.model.fur), ...more } }));
  m.frustumCulled = false;
  return m;
}

const meshes = (o: Object3D): Mesh[] => o.children.length ? o.children.flatMap(meshes) : o instanceof Mesh ? [o] : [];
const corners = (m: Mesh, to: Matrix4): Vector3[] => {
  const p = m.geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i).applyMatrix4(to));
};
/** The same mesh with only some of its triangles. */
function only(m: Mesh, keep: (a: number, b: number, c: number) => boolean): Mesh {
  const g = m.geometry.clone(), from = m.geometry.index!, index: number[] = [];
  for (let i = 0; i < from.count; i += 3) {
    const t = [from.getX(i), from.getX(i + 1), from.getX(i + 2)] as const;
    if (keep(...t)) index.push(...t);
  }
  return new Mesh(g.setIndex(index));
}

/** The sides of a mesh that belong to one triangle only. */
function outline(m: Mesh): [Vector3, Vector3][] {
  const p = m.geometry.getAttribute('position'), index = m.geometry.index!, sides = new Map<string, [Vector3, Vector3] | null>();
  const at = (i: number) => new Vector3().fromBufferAttribute(p, i), name = (v: Vector3) => v.toArray().map((x) => x.toFixed(4)).join();
  for (let i = 0; i < index.count; i++) {
    const a = at(index.getX(i)), b = at(index.getX(i % 3 === 2 ? i - 2 : i + 1)), key = [name(a), name(b)].sort().join('|');
    sides.set(key, sides.has(key) ? null : [a, b]);
  }
  return [...sides.values()].filter((s) => s !== null);
}

/** A flat band along some lines, seen from +z. */
function ribbon(lines: readonly [Vector3, Vector3][]): Mesh {
  const pos: number[] = [], index: number[] = [], along = new Vector3(), side = new Vector3();
  for (const [a, b] of lines) {
    along.subVectors(b, a).setLength(CRACK / 2);
    side.set(-along.y, along.x, 0);
    const n = pos.length / 3;
    for (const [p, s, u] of [[a, -1, -0.6], [b, -1, 0.6], [b, 1, 0.6], [a, 1, -0.6]] as const) pos.push(p.x + side.x * s + along.x * u, p.y + side.y * s + along.y * u, p.z);
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new BufferGeometry(), one = new Float32Array(pos.length).fill(1);
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(one.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setAttribute('color', new BufferAttribute(one, 3));
  g.setIndex(index);
  return new Mesh(g);
}

const isEdge = (m: Mesh): boolean => (m.material as ShaderMaterial).name === 'shard_edge';

class Shard implements Body {
  readonly id: string;
  readonly at = new Matrix4();
  readonly box = new Box2(new Vector2(9, 9), new Vector2(-9, -9));
  /** Its gap, in the rest pose. */
  readonly seat: Matrix4;
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  readonly plate: Mesh;
  readonly edge: Mesh;
  private readonly bone = new Matrix4();
  private readonly back: Matrix4;
  private readonly plain: readonly Color[];
  private shine = 0;
  private hot = 0;

  constructor(pet: Pet, node: Object3D, shell: Matrix4) {
    this.id = node.name;
    this.seat = new Matrix4().makeTranslation(node.position).premultiply(shell);
    this.back = this.seat.clone().invert();
    const all = meshes(node);
    this.edge = all.find(isEdge)!;
    this.plate = all.find((m) => !isEdge(m))!;
    const p = this.edge.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) this.box.expandByPoint(P.set(p.getX(i), p.getY(i)));
    // A shell is the second colour with some of the accent in it: the first is free for the edges.
    const g = forCoat([{ mesh: this.plate, to: this.seat, as: COAT }, { mesh: this.edge, to: this.seat, as: PLAIN }]);
    this.plain = [EDGE, pet.furU.uSecond.value.clone(), pet.furU.uAccent.value.clone()];
    this.mesh = coated(pet, g, this.bone, ...(this.plain as [Color, Color, Color]));
    this.mesh.visible = false;
  }

  show(on: boolean): void {
    this.mesh.visible = on;
  }

  lit(k: number): void {
    this.shine = k;
  }

  /** The edges alone. */
  glowing(k: number): void {
    this.hot = k;
  }

  update(): void {
    this.bone.multiplyMatrices(this.at, this.back);
    const { uBase, uSecond, uAccent } = this.mesh.material.uniforms, [edge, shell, rim] = this.plain;
    (uBase.value as Color).copy(edge).lerp(GOLD, Math.max(this.hot, this.shine * 0.8));
    (uSecond.value as Color).copy(shell).lerp(GOLD, this.shine * 0.34 + this.hot * 0.12);
    (uAccent.value as Color).copy(rim).lerp(GOLD, this.shine * 0.34 + this.hot * 0.12);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export class Shards implements Broken {
  readonly lay: readonly [Lay, Lay] = [{ size: 1, top: -0.15, low: -0.5 }, { size: 1, top: -0.08, low: -0.36 }];
  readonly heals = { sec: 1.15, joy: 0.5, free: 0 };
  readonly bodies: readonly Shard[];
  /** The hole, with the cracks where one gap meets the next. */
  private readonly bed: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly call: Mesh<BufferGeometry, MeshBasicMaterial>;
  /** The body as it is now, and the middle of the hole in the rest pose. */
  private readonly body: Matrix4;
  private readonly mid: Vector3;

  /** `room`: what they hang in, the scene of a level or a pet that has its portrait taken. */
  constructor(pet: Pet, room: Object3D, names: readonly string[]) {
    if (!model) throw new Error('shell_shards.glb is not there');
    const shell = pet.mark('a_shell');
    model.updateMatrixWorld(true);
    this.mid = new Vector3().setFromMatrixPosition(shell);
    this.body = pet.furU.uBones.value[pet.boneIndex('body')];
    this.bodies = names.map((name) => new Shard(pet, model!.getObjectByName(name)!, shell));
    const hole = meshes(model.getObjectByName('bed')!)[0], down = new Matrix4().makeTranslation(0, 0, -DOWN), back = shell.clone().invert();
    // Where two pieces meet there is a crack on the bed, to see how the gaps lie; all the rest of their edges is the broken rim.
    const inside = this.bodies.map((b) => {
      const others = this.bodies.filter((o) => o !== b).flatMap((o) => corners(o.edge, o.seat));
      return corners(b.edge, b.seat).map((p) => others.some((q) => q.distanceTo(p) < 0.012));
    });
    const lines = this.bodies.flatMap((b, i) => {
      const to = b.seat.clone().multiply(down), { edge } = b, mine = inside[i], corner = edge.geometry.getAttribute('position');
      const within = (p: Vector3): boolean => mine.some((yes, k) => yes && V2.fromBufferAttribute(corner, k).distanceTo(p) < 0.012);
      return [
        { mesh: only(edge, (...k) => k.some((n) => !mine[n])), to, as: (() => [1, 0, 1]) as Paint },
        { mesh: ribbon(outline(b.plate).filter((e) => e.every(within))), to, as: (() => [0, LINE, 1]) as Paint },
      ];
    });
    // The rim throws a shadow into the hole, widest on the side of the window: without it the hole is a plaster on the shell.
    const rim = this.bodies.flatMap((b, i) => corners(b.edge, b.seat).filter((_, k) => !inside[i][k]));
    const deep: Paint = (at, [grey]) => {
      V2.copy(at).applyMatrix4(back);
      const window = Math.max(0, (V2.x * 0.6 + V2.y * 0.8) / Math.max(0.05, Math.hypot(V2.x, V2.y))), near = rim.reduce((d, p) => Math.min(d, p.distanceTo(at)), 9);
      const shade = 1 - ease.inOut(clamp((near - 0.012) / (0.03 + 0.065 * window)));
      return [0, shade * (0.45 + 0.4 * window), grey * (1 - 0.45 * shade)];
    };
    this.bed = coated(pet, forCoat([{ mesh: hole, to: shell, as: deep }, ...lines]), this.body, BED, EDGE, SHADE, { LINING: '' });
    this.call = new Mesh(this.bodies[0].plate.geometry, new MeshBasicMaterial({ color: '#ffab1a', transparent: true, depthWrite: false }));
    this.call.matrixAutoUpdate = this.call.frustumCulled = this.call.visible = false;
    room.add(this.bed, this.call, ...this.bodies.map((b) => b.mesh));
  }

  top(): number {
    return this.mid.y + 0.3;
  }

  heart(out: Vector3): Vector3 {
    return out.copy(this.mid).setZ(this.mid.z + 0.03).applyMatrix4(this.body);
  }

  gap(body: Body, out: Matrix4): Matrix4 {
    return out.multiplyMatrices(this.body, (body as Shard).seat);
  }

  glow(body: Body | null, k: number): void {
    this.call.visible = body !== null;
    if (!body) return;
    this.call.geometry = (body as Shard).plate.geometry;
    this.call.material.opacity = 0.8 * k;
    this.gap(body, this.call.matrix).multiply(M.makeTranslation(0, 0, -OFF * 0.3));
    this.call.matrixWorldNeedsUpdate = true;
  }

  crack(out: Vector3): Vector3 {
    const b = this.bodies[Math.floor(Math.random() * this.bodies.length)], p = b.edge.geometry.getAttribute('position');
    return out.fromBufferAttribute(p, Math.floor(Math.random() * p.count)).setZ(0.03).applyMatrix4(b.at);
  }

  mend(k: number): void {
    this.bed.visible = false;
    this.call.visible = false;
    const hot = clamp(k / 0.3) * (1 - 0.4 * clamp((k - 0.5) / 0.5)), sink = ease.inOut(clamp((k - 0.52) / 0.48)) * SINK;
    for (const b of this.bodies) {
      b.glowing(hot);
      b.at.multiply(M.makeTranslation(0, 0, -sink));
    }
  }

  update(): void {
    for (const b of this.bodies) b.update();
  }

  dispose(): void {
    for (const b of this.bodies) b.dispose();
    this.bed.removeFromParent();
    this.bed.geometry.dispose();
    this.bed.material.dispose();
    this.call.removeFromParent();
    this.call.material.dispose();
  }
}
