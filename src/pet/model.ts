// Turns a pet scene (GLB or stand-in) into something cheap to draw: the node tree stays as a skeleton for animation
// and raycasts, while all fur becomes one geometry and all face parts another, each vertex tagged with its bone.
import {
  Box3, BufferAttribute, BufferGeometry, Color, Group, InstancedBufferGeometry, Material, Matrix3, Matrix4, Mesh,
  MeshBasicMaterial, Object3D, Vector3,
} from 'three';
import { loadModel } from '../core/assets';
import type { PetId } from '../data/levels';
import { SPECIES } from '../data/species';
import { Tint } from './details';
import { hideFor, makeOf, type Hide } from './hide';
import { spinesOf, type SpineModel } from './spines';
import { buildStandInPet } from './standin';

/** Fur bones first: the fur shader only uploads these. The lids of the older pets have no fur, their bones are here all the same. */
export const BONES = [
  'body', 'leg_L', 'leg_R', 'arm_L', 'arm_R', 'tail', 'head', 'ear_L', 'ear_R', 'lid_L', 'lid_R', 'eyeHappy_L', 'eyeHappy_R',
  'nose', 'eye_L', 'eye_R', 'brow_L', 'brow_R',
  'mouth_smile', 'mouth_open', 'mouth_sad',
] as const;
export type BoneId = (typeof BONES)[number];
const EMPTIES = ['a_collar', 'a_hat', 'a_mouth'] as const;
type EmptyId = (typeof EMPTIES)[number];
/** The first of the bones that open and shut an eye: hair on them is nothing a tool can reach. */
export const LIDS = BONES.indexOf('lid_L');
const LAST_FUR = BONES.indexOf('eyeHappy_R');

/** Hair (or skin, on a pet that has none) a tool can work on. What is shorter belongs to eyes, noses and pads. */
export function coated(fur: BufferGeometry): (vertex: number) => boolean {
  const mask = fur.getAttribute('aMask'), tag = fur.getAttribute('aBone'), { bare } = makeOf(fur);
  return (i) => tag.getX(i) < LIDS && mask.getW(i) >= bare;
}

export interface PetModel {
  /** The kind of coat it is drawn with. */
  hide: Hide;
  fur: BufferGeometry;
  /** Hard spines that stand in the coat. */
  spines: SpineModel | null;
  detail: BufferGeometry;
  /** Second and accent colour of the coat around the brows. */
  brow: readonly [second: number, accent: number];
  /** Inverse rest matrix per bone, in BONES order. */
  invRest: Matrix4[];
  /** A fresh skeleton: a clone of the node tree whose meshes only serve raycasts. */
  skeleton(): PetSkeleton;
  /** Highest point of the rest pose and its half width, for framing. */
  top: number;
  half: number;
  /** Radius of an eyeball, from its bone. */
  eye: number;
  /** How far above the place for hats an open crown stands: on the tips of the hair around it, or the coat swallows its rim. */
  rim: number;
  /** The place for hats in the rest pose. */
  crown: Vector3;
}

export interface PetSkeleton {
  root: Group;
  bones: Record<BoneId, Object3D>;
  collar: Object3D;
  hat: Object3D;
  mouth: Object3D;
  /** Fur meshes by part, for raycasts. */
  skin: Partial<Record<BoneId, Mesh[]>>;
}

const cache = new Map<PetId, Promise<PetModel>>();

export function loadPet(id: PetId): Promise<PetModel> {
  let hit = cache.get(id);
  if (!hit) {
    hit = loadModel(`pets/${id}`).then((scene) => {
      if (scene) {
        const missing = [...BONES, ...EMPTIES].filter((n) => !scene.getObjectByName(n));
        if (!missing.includes('body') && !missing.includes('head')) {
          if (missing.length) console.warn(`[pet] ${id}.glb misses nodes: ${missing.join(', ')}`);
          if (SPECIES[id].cropped) crop(scene);
          return buildModel(scene, SPECIES[id].hide);
        }
        console.warn(`[pet] ${id}.glb has no body or head, using the stand-in`);
      }
      return buildModel(buildStandInPet(id), SPECIES[id].hide);
    });
    cache.set(id, hit);
  }
  return hit;
}

/** Hair the model can lose goes for good, in the picture and under the finger. */
function crop(scene: Group): void {
  scene.traverse((o) => {
    const off = o instanceof Mesh && (o.geometry as BufferGeometry).getAttribute('_shorn');
    if (!off) return;
    const g = (o as Mesh).geometry, from = g.getAttribute('position'), to = new Float32Array(from.count * 3);
    for (let i = 0; i < from.count; i++) P.fromBufferAttribute(from, i).add(N.fromBufferAttribute(off, i)).toArray(to, i * 3);
    g.setAttribute('position', new BufferAttribute(to, 3));
    g.deleteAttribute('_shorn').deleteAttribute('_curl');
  });
}

const invisible = new MeshBasicMaterial({ visible: false });

const firstMaterial = (m: Mesh): Material => (Array.isArray(m.material) ? m.material[0] : m.material);
const isFur = (m: Mesh): boolean => /^fur/i.test(firstMaterial(m).name);
const isSpine = (m: Mesh): boolean => /^spine/i.test(firstMaterial(m).name);

function boneOf(o: Object3D, map: Map<Object3D, number>): number {
  for (let p: Object3D | null = o; p; p = p.parent) {
    const i = map.get(p);
    if (i !== undefined) return i;
  }
  return 0;
}

export function buildModel(scene: Group, wanted: Hide): PetModel {
  scene.position.set(0, 0, 0);
  scene.updateMatrixWorld(true);
  // An empty stand-in for any missing node keeps the animation code free of null checks.
  for (const name of [...BONES, ...EMPTIES]) {
    if (scene.getObjectByName(name)) continue;
    const o = new Object3D();
    o.name = name;
    (scene.getObjectByName('head') ?? scene).add(o);
  }
  scene.updateMatrixWorld(true);

  const index = new Map<Object3D, number>();
  BONES.forEach((name, i) => index.set(scene.getObjectByName(name)!, i));
  const invRest = BONES.map((name) => new Matrix4().copy(scene.getObjectByName(name)!.matrixWorld).invert());

  const furMeshes: Mesh[] = [];
  const detailMeshes: Mesh[] = [];
  const spineMeshes: Mesh[] = [];
  scene.traverse((o) => {
    if (o instanceof Mesh) (isFur(o) ? furMeshes : isSpine(o) ? spineMeshes : detailMeshes).push(o);
  });

  const top = { y: 0 };
  const fur = mergeFur(furMeshes, index, top);
  const hide = hideFor(wanted, fur);
  const detail = mergeDetails(detailMeshes, index, fur);
  const crown = new Vector3().setFromMatrixPosition(scene.getObjectByName('a_hat')!.matrixWorld);
  const spines = spineMeshes.length ? spinesOf(mergeFur(spineMeshes, index, top), fur) : null;

  return {
    hide,
    fur,
    spines,
    detail,
    brow: beside(P.setFromMatrixPosition(scene.getObjectByName('brow_L')!.matrixWorld), fur),
    invRest,
    top: top.y,
    half: reach(fur, (x) => Math.abs(x)),
    eye: eyeRadius(detail, invRest),
    rim: hide === 'plush' ? 0.045 : 0.07 * makeOf(fur).depth * around(crown, fur) - 0.015,
    crown,
    skeleton() {
      const root = scene.clone(true) as Group;
      const bones = {} as Record<BoneId, Object3D>;
      for (const name of BONES) bones[name] = root.getObjectByName(name)!;
      const skin: PetSkeleton['skin'] = {};
      const back = new Map<Object3D, number>();
      BONES.forEach((name, i) => back.set(bones[name], i));
      const drop: Object3D[] = [];
      root.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        if (isFur(o)) {
          const bone = boneOf(o, back);
          if (bone >= LIDS) o.geometry = EMPTY; // an eye is no place to touch
          else (skin[BONES[bone]] ??= []).push(o);
          o.material = invisible;
        } else if (index.size && back.has(o)) {
          o.material = invisible; // the node itself is a mesh: keep it as a bone, stop drawing it
          o.geometry = EMPTY;
        } else drop.push(o);
      });
      for (const o of drop) o.removeFromParent();
      const e = (n: EmptyId) => root.getObjectByName(n)!;
      return { root, bones, skin, collar: e('a_collar'), hat: e('a_hat'), mouth: e('a_mouth') };
    },
  };
}

function reach(g: BufferGeometry, by: (x: number) => number): number {
  const p = g.getAttribute('position');
  let most = 0;
  for (let i = 0; i < p.count; i++) most = Math.max(most, by(p.getX(i)));
  return most;
}

function eyeRadius(g: BufferGeometry, invRest: Matrix4[]): number {
  const p = g.getAttribute('position'), bone = g.getAttribute('aBone'), b = BONES.indexOf('eye_L');
  let most = 0;
  for (let i = 0; i < p.count; i++) if (bone.getX(i) === b) most = Math.max(most, P.fromBufferAttribute(p, i).applyMatrix4(invRest[b]).length());
  return most || 0.1;
}

const EMPTY = new BufferGeometry();
EMPTY.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));

interface Sink {
  pos: Float32Array;
  nor: Float32Array;
  bone: Float32Array;
  idx: Uint32Array;
  v: number;
  i: number;
}

function sink(meshes: Mesh[]): Sink {
  let v = 0, i = 0;
  for (const m of meshes) {
    const g = m.geometry as BufferGeometry;
    v += g.getAttribute('position').count;
    i += g.index ? g.index.count : g.getAttribute('position').count;
  }
  return { pos: new Float32Array(v * 3), nor: new Float32Array(v * 3), bone: new Float32Array(v), idx: new Uint32Array(i), v: 0, i: 0 };
}

const P = new Vector3();
const N = new Vector3();
const N3 = new Matrix3();

/** Append one mesh in rest-pose pet space; returns the first vertex it wrote. */
function append(s: Sink, m: Mesh, bone: number, top?: { y: number }): number {
  const g = m.geometry as BufferGeometry;
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
  N3.getNormalMatrix(m.matrixWorld);
  const start = s.v;
  for (let i = 0; i < pos.count; i++) {
    P.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
    if (top && P.y > top.y) top.y = P.y;
    P.toArray(s.pos, (start + i) * 3);
    P.fromBufferAttribute(nor, i).applyMatrix3(N3).normalize();
    P.toArray(s.nor, (start + i) * 3);
    s.bone[start + i] = bone;
  }
  const n = g.index ? g.index.count : pos.count;
  for (let i = 0; i < n; i++) s.idx[s.i + i] = start + (g.index ? g.index.getX(i) : i);
  s.v += pos.count;
  s.i += n;
  return start;
}

function finish(s: Sink, g: BufferGeometry): void {
  g.setAttribute('position', new BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new BufferAttribute(s.nor, 3));
  g.setAttribute('aBone', new BufferAttribute(s.bone, 1));
  g.setIndex(new BufferAttribute(s.v < 65536 ? new Uint16Array(s.idx) : s.idx, 1));
}

/** What a model may say about its hair, corner by corner: which way it lies, how far the wool sinks when it is cut, and where in
 * its curl a corner is (u and v halved, and the phase). */
const MORE = [['_groom', 'aGroom', 'way'], ['_shorn', 'aShorn', 'far'], ['_curl', 'aCurl', 'plain']] as const;

function mergeFur(meshes: Mesh[], index: Map<Object3D, number>, top: { y: number }): BufferGeometry {
  const s = sink(meshes);
  const mask = new Float32Array((s.pos.length / 3) * 4);
  const more = MORE.filter(([own]) => meshes.some((m) => m.geometry.getAttribute(own))).map(([own, name, how]) => ({ own, name, how, out: new Float32Array(s.pos.length) }));
  for (const m of meshes) {
    const bone = boneOf(m, index), start = append(s, m, bone <= LAST_FUR ? bone : BONES.indexOf('head'), top);
    const col = m.geometry.getAttribute('color');
    m.geometry.userData.first = start; // its corners in the merged coat
    N3.setFromMatrix4(m.matrixWorld);
    for (const { own, how, out } of more) {
      const from = m.geometry.getAttribute(own);
      for (let i = 0; from && i < from.count; i++) {
        P.fromBufferAttribute(from, i);
        if (how !== 'plain') P.applyMatrix3(N3);
        if (how === 'way') P.normalize();
        P.toArray(out, (start + i) * 3);
      }
    }
    if (!col) console.warn(`[pet] fur mesh ${m.name} has no COLOR_0`);
    for (let i = 0; i < m.geometry.getAttribute('position').count; i++) {
      const o = (start + i) * 4;
      mask[o] = col ? col.getX(i) : 0;
      mask[o + 1] = col ? col.getY(i) : 0;
      mask[o + 2] = col ? col.getZ(i) : 1;
      mask[o + 3] = col && col.itemSize > 3 ? col.getW(i) : 1;
    }
  }
  const g = new BufferGeometry();
  finish(s, g);
  g.setAttribute('aMask', new BufferAttribute(mask, 4));
  for (const { name, out } of more) g.setAttribute(name, new BufferAttribute(out, 3));
  return g;
}

/** The shell version of a fur geometry: shares its buffers, draws `shells + 1` instances. `own` is what every pet has for itself. */
export function shellGeometry(fur: BufferGeometry, shells: number, own: Record<string, BufferAttribute>): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.index = fur.index;
  for (const [name, attr] of Object.entries(fur.attributes)) g.setAttribute(name, attr);
  for (const [name, attr] of Object.entries(own)) g.setAttribute(name, attr);
  g.instanceCount = shells + 1;
  return g;
}

/** Takes a shell version out of the memory of the graphics card, all but `keep`: buffers that others still draw with. */
export function freeShells(g: BufferGeometry, keep: BufferGeometry): void {
  g.index = null;
  for (const name of Object.keys(keep.attributes)) g.deleteAttribute(name);
  g.dispose();
}

/** Second and accent colour of the coat of the head at the place nearest to `at`: chins and lower lids have no mask of their own. */
function beside(at: Vector3, fur: BufferGeometry): [second: number, accent: number] {
  const pos = fur.getAttribute('position'), mask = fur.getAttribute('aMask'), tag = fur.getAttribute('aBone'), head = BONES.indexOf('head'), hair = coated(fur);
  let best = Infinity, near = 0;
  for (let i = 0; i < pos.count; i++) {
    if (tag.getX(i) !== head) continue;
    const d = (pos.getX(i) - at.x) ** 2 + (pos.getY(i) - at.y) ** 2 + (pos.getZ(i) - at.z) ** 2;
    if (d >= best || !hair(i)) continue;
    best = d;
    near = i;
  }
  return [mask.getX(near), mask.getY(near)];
}

/** Mean length of the hair where the rim of a crown stands. */
function around(hat: Vector3, fur: BufferGeometry): number {
  const pos = fur.getAttribute('position'), mask = fur.getAttribute('aMask');
  let sum = 0, n = 0;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i) - hat.x, pos.getZ(i) - hat.z);
    if (r < 0.09 || r > 0.16 || Math.abs(pos.getY(i) - hat.y) > 0.12) continue;
    sum += mask.getW(i);
    n++;
  }
  return n ? sum / n : 0;
}

function mergeDetails(meshes: Mesh[], index: Map<Object3D, number>, fur: BufferGeometry): BufferGeometry {
  const s = sink(meshes);
  const mouths = new Box3();
  let mask = false; // a jaw that is dark in the model goes with a dark muzzle, whatever hair is nearest to it
  for (const m of meshes) {
    if (!/^jaw/i.test(firstMaterial(m).name) || !/^mouth/.test(BONES[boneOf(m, index)])) continue;
    mouths.expandByObject(m);
    mask ||= (firstMaterial(m) as Material & { color: Color }).color.g < 0.1;
  }
  // Lids with hair on them come with brows that are tufts of it, not lines drawn on the face.
  const hairy = fur.getAttribute('aBone').array.some((b) => b >= LIDS);
  const chin = mask ? [1, 0] : beside(mouths.isEmpty() ? P.set(0, 0, 0) : mouths.getCenter(P), fur);
  const color = new Float32Array(s.pos.length);
  const kind = new Float32Array((s.pos.length / 3) * 2);
  for (const m of meshes) {
    const bone = boneOf(m, index);
    const start = append(s, m, bone);
    const mat = firstMaterial(m) as Material & { color?: Color; roughness?: number };
    const name = mat.name.toLowerCase();
    const tint = name.includes('iris') ? Tint.iris : name.includes('eye_white') || name.includes('eye_ball') ? Tint.white : name.includes('glint') ? Tint.glint
      : name.includes('lid') && BONES[bone] === 'head' ? Tint.skin : name.includes('lid_second') ? Tint.lid2 : name.includes('lid') ? Tint.lid : name.includes('brow') ? (hairy ? Tint.tuft : Tint.brow) : name.startsWith('jaw') ? Tint.coat : name === 'lash_light' ? Tint.lash : Tint.none;
    const gloss = /eye|glint/.test(name) ? (name.includes('happy') ? 0 : 0.85) : name.includes('nose') ? 0.6
      : /pad|brow|lid|lash|mouth|whisker|jaw|ear_skin/.test(name) ? 0.05 : name.includes('tongue') ? 0.4 : 1 - (mat.roughness ?? 0.7);
    // COLOR_0 on these parts is real light and dark; the iris keeps only that, its hue comes from the coat.
    const plain = tint === Tint.iris || tint === Tint.lid || tint === Tint.lid2 || !mat.color, masked = tint === Tint.coat || tint === Tint.skin;
    const c = plain ? new Color(1, 1, 1) : masked ? new Color(chin[0], chin[1], 1) : mat.color!;
    const shade = m.geometry.getAttribute('color');
    const n = m.geometry.getAttribute('position').count;
    for (let i = start; i < start + n; i++) {
      if (tint === Tint.skin) [c.r, c.g] = beside(P.fromArray(s.pos, i * 3), fur);
      color[i * 3] = c.r * (shade && !masked ? shade.getX(i - start) : 1);
      color[i * 3 + 1] = c.g * (shade && !masked ? shade.getY(i - start) : 1);
      color[i * 3 + 2] = c.b * (shade ? shade.getZ(i - start) : 1);
      kind[i * 2] = gloss;
      kind[i * 2 + 1] = tint;
    }
  }
  const g = new BufferGeometry();
  finish(s, g);
  g.setAttribute('aColor', new BufferAttribute(color, 3));
  g.setAttribute('aKind', new BufferAttribute(kind, 2));
  return g;
}
