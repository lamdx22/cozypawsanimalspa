// On the pet some things are too small for a finger. While they are mended they stand big in front of it, and then they go back.
import { Box2, BufferAttribute, BufferGeometry, type Color, Group, Matrix4, Mesh, MeshBasicMaterial, type MeshStandardMaterial, Quaternion, type Scene, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makePropMaterial } from '../core/props';
import { clamp, ease } from '../core/tween';
import type { Body, Broken, Lay } from './jigsaw';

/** Seconds from the pet to the front. */
const FLY = 0.42;
/** Between two gaps a line of the ground shows, half as wide as this. */
const LINE = 0.004;

const A = new Vector3();
const B = new Vector3();
const V = new Vector3();
const QA = new Quaternion();
const QB = new Quaternion();

/** The outline of a piece as a flat thing at height `z`. */
function shadow(geo: BufferGeometry, seat: Vector3, box: Box2, z: number): BufferGeometry {
  const from = geo.getAttribute('position'), idx = geo.index!, pos = new Float32Array(from.count * 3), index: number[] = [], mid = box.getCenter(new Vector2()), size = box.getSize(new Vector2());
  const kx = 1 - (2 * LINE) / size.x, ky = 1 - (2 * LINE) / size.y;
  for (let i = 0; i < from.count; i++) pos.set([seat.x + mid.x + (from.getX(i) - mid.x) * kx, seat.y + mid.y + (from.getY(i) - mid.y) * ky, z], i * 3);
  for (let i = 0; i < idx.count; i += 3) {
    const [a, b, c] = [idx.getX(i) * 3, idx.getX(i + 1) * 3, idx.getX(i + 2) * 3];
    if ((pos[b] - pos[a]) * (pos[c + 1] - pos[a + 1]) - (pos[c] - pos[a]) * (pos[b + 1] - pos[a + 1]) > 1e-8) index.push(a / 3, b / 3, c / 3);
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(pos, 3));
  out.setIndex(index);
  return out;
}

/** One of its pieces: a prop with a material of its own, to shine alone. */
export class Chip implements Body {
  readonly id: string;
  readonly at: Matrix4;
  readonly box: Box2;
  readonly spare: boolean;
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  /** Its gap, in the space of the whole. */
  readonly seat = new Matrix4();
  readonly gap: BufferGeometry | null;

  /** `seat`: where it belongs, nowhere if it is one too many. `deep`: how high the bottom of the gap is. */
  constructor(id: string, geo: BufferGeometry, seat: Vector3 | null, deep: number) {
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!;
    this.id = id;
    this.spare = seat === null;
    this.box = new Box2(new Vector2(min.x, min.y), new Vector2(max.x, max.y));
    this.gap = seat && shadow(geo, seat, this.box, deep);
    if (seat) this.seat.setPosition(seat);
    this.mesh = new Mesh(geo, makePropMaterial());
    this.mesh.matrixAutoUpdate = this.mesh.frustumCulled = this.mesh.visible = false;
    this.at = this.mesh.matrix;
  }

  show(on: boolean): void {
    this.mesh.visible = on;
  }

  lit(k: number): void {
    this.mesh.material.emissive.setRGB(k * 0.5, k * 0.36, k * 0.1);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
    this.gap?.dispose();
  }
}

export abstract class Grown implements Broken {
  abstract readonly lay: readonly [Lay, Lay];
  abstract readonly heals: { readonly sec: number; readonly joy: number; readonly free: number };
  readonly bodies: readonly Chip[];
  /** Everything of it but the pieces; its matrix is where the whole is. */
  protected readonly group = new Group();
  /** 0 on the pet .. 1 in front of it. */
  protected out = 0;
  /** While it mends it goes back at this moment. */
  protected abstract readonly back: number;
  /** All gaps, and the one that calls. */
  protected readonly holes: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly call: Mesh<BufferGeometry, MeshBasicMaterial>;

  constructor(scene: Scene, bodies: readonly Chip[], hole: Color, call: Color) {
    this.bodies = bodies;
    this.group.matrixAutoUpdate = false;
    const gaps = bodies.flatMap((b) => b.gap ?? []);
    this.holes = new Mesh(mergeGeometries(gaps), new MeshBasicMaterial({ color: hole }));
    this.call = new Mesh(gaps[0], new MeshBasicMaterial({ color: call, transparent: true, depthWrite: false }));
    this.call.position.z = 0.001;
    this.call.visible = false;
    this.group.add(this.holes, this.call);
    this.group.traverse((o) => { o.frustumCulled = false; });
    scene.add(this.group, ...bodies.map((b) => b.mesh));
  }

  /** On the pet, in the world: where, which way (+z to whoever looks at it) and how big. */
  protected abstract home(at: Vector3, turn: Quaternion): number;
  /** In front of it. */
  protected abstract front(at: Vector3, turn: Quaternion): number;
  protected abstract get shown(): boolean;

  move(dt: number, out: boolean, whole: number): void {
    this.out = clamp(this.out + (out && whole < this.back ? dt : -dt) / FLY);
    const k = ease.inOut(this.out), small = this.home(A, QA), big = this.front(B, QB);
    A.lerp(B, k);
    A.y += Math.sin(k * Math.PI) * 0.06;
    this.group.matrix.compose(A, QA.slerp(QB, k), V.setScalar(small * (big / small) ** k));
    this.group.visible = this.shown;
  }

  gap(body: Body, out: Matrix4): Matrix4 {
    return out.multiplyMatrices(this.group.matrix, (body as Chip).seat);
  }

  glow(body: Body | null, k: number): void {
    this.call.visible = body !== null;
    if (!body) return;
    this.call.geometry = (body as Chip).gap!;
    this.call.material.opacity = k;
  }

  crack(out: Vector3): Vector3 {
    const b = this.bodies[Math.floor(Math.random() * this.bodies.length)], p = (b.gap ?? this.bodies[0].gap!).getAttribute('position');
    return out.fromBufferAttribute(p, Math.floor(Math.random() * p.count)).setZ(0.05).applyMatrix4(this.group.matrix);
  }

  heart(out: Vector3): Vector3 {
    return out.setFromMatrixPosition(this.group.matrix);
  }

  abstract top(lying: boolean): number;
  abstract mend(k: number): void;

  update(): void {
    this.group.matrixWorldNeedsUpdate = true;
    for (const b of this.bodies) b.mesh.matrixWorldNeedsUpdate = true;
  }

  /** What a kind adds to the group it takes care of itself. */
  dispose(): void {
    for (const b of this.bodies) b.dispose();
    this.group.removeFromParent();
    this.holes.geometry.dispose();
    this.holes.material.dispose();
    this.call.material.dispose();
  }
}
