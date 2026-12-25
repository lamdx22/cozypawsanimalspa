// Tools and small props come from the GLBs as many one-colour meshes. Each becomes one mesh here: colour, roughness
// and metalness move into vertex attributes, so every prop costs one draw call and all share one material.
import {
  BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector3,
} from 'three';
import { loadModel } from './assets';
import { standInTool, standInProp } from './standins';

/** Its colour multiplies the colours of the prop. */
export function makePropMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 1, vertexColors: true });
  m.onBeforeCompile = perVertex;
  return m;
}

const perVertex: MeshStandardMaterial['onBeforeCompile'] = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 aRough;\nvarying vec2 vRough;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRough = aRough;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vRough;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRough.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRough.y;');
};

export const propMaterial = makePropMaterial();

const materialName = (m: Mesh): string => (Array.isArray(m.material) ? m.material[0] : m.material).name;

/** Merge everything under a node (or only the meshes `keep` picks) into one geometry, in the node's own space. */
export function flatten(node: Object3D, keep: (m: Mesh) => boolean = () => true): BufferGeometry {
  node.updateMatrixWorld(true);
  const inv = new Matrix4().copy(node.matrixWorld).invert();
  const meshes: Mesh[] = [];
  node.traverse((o) => { if (o instanceof Mesh && keep(o)) meshes.push(o); });
  let vn = 0, inn = 0;
  for (const m of meshes) {
    const g = m.geometry as BufferGeometry;
    vn += g.getAttribute('position').count;
    inn += g.index ? g.index.count : g.getAttribute('position').count;
  }
  // What can be seen through keeps how much in a fourth channel of its colour.
  const clear = meshes.some((m) => (Array.isArray(m.material) ? m.material[0] : m.material).transparent), cn = clear ? 4 : 3;
  const pos = new Float32Array(vn * 3), nor = new Float32Array(vn * 3), col = new Float32Array(vn * cn), rough = new Float32Array(vn * 2);
  const idx = new Uint32Array(inn);
  const p = new Vector3(), mat = new Matrix4(), nm = new Matrix3();
  let v = 0, i = 0;
  for (const m of meshes) {
    const g = m.geometry as BufferGeometry;
    const src = (Array.isArray(m.material) ? m.material[0] : m.material) as MeshStandardMaterial;
    const c = src.color ?? new Color(1, 1, 1);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const gp = g.getAttribute('position'), gn = g.getAttribute('normal');
    mat.multiplyMatrices(inv, m.matrixWorld);
    nm.getNormalMatrix(mat);
    for (let k = 0; k < gp.count; k++) {
      p.fromBufferAttribute(gp, k).applyMatrix4(mat).toArray(pos, (v + k) * 3);
      p.fromBufferAttribute(gn, k).applyMatrix3(nm).normalize().toArray(nor, (v + k) * 3);
      c.toArray(col, (v + k) * cn);
      if (clear) col[(v + k) * cn + 3] = src.transparent ? src.opacity : 1;
      rough[(v + k) * 2] = src.roughness ?? 0.5;
      rough[(v + k) * 2 + 1] = src.metalness ?? 0;
    }
    const n = g.index ? g.index.count : gp.count;
    for (let k = 0; k < n; k++) idx[i + k] = v + (g.index ? g.index.getX(k) : k);
    v += gp.count;
    i += n;
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(pos, 3));
  out.setAttribute('normal', new BufferAttribute(nor, 3));
  out.setAttribute('color', new BufferAttribute(col, cn));
  out.setAttribute('aRough', new BufferAttribute(rough, 2));
  out.setIndex(new BufferAttribute(vn < 65536 ? new Uint16Array(idx) : idx, 1));
  out.computeBoundingSphere();
  return out;
}

const geos = new Map<string, BufferGeometry>();
/** Named empties inside a prop (the shower and dryer nozzles), in prop space. */
const anchors = new Map<string, Vector3>();

/** Parts that move or change on their own: lifted out before the rest is merged. */
const NODE_PARTS = new Set(['screen', 'level', 'glass', 'bubble', 'ice_1', 'ice_2', 'ice_3', 'liquid', 'lid']);
const MATERIAL_PARTS: Record<string, { part: string; match: RegExp }> = {
  tool_syrup: { part: 'syrup', match: /^clinic_syrup/ },
  tool_cotton: { part: 'tip', match: /^clinic_cotton/ },
  cut_grimy: { part: 'dirt', match: /dirt/ },
};
const parts = new Map<string, { geo: BufferGeometry; at: Vector3 }>();
/** Broken pieces: where a prop has to lie to close the gap in what it belongs to. */
const places = new Map<string, Vector3>();

/** Load the tools and props once; anything missing gets a stand-in on first use. */
export async function loadProps(): Promise<void> {
  const files = await Promise.all(['tools', 'props', 'tools_clinic', 'props_clinic', 'props_m10', 'tools_m10'].map(loadModel));
  for (const scene of files) {
    if (!scene) continue;
    scene.updateMatrixWorld(true);
    for (const node of [...scene.children]) {
      if (node.name.includes('_shard_')) places.set(node.name, node.position.clone());
      node.position.set(0, 0, 0); // the origin of a prop is its contact point, wherever it was laid out
      node.updateMatrixWorld(true);
      for (const child of [...node.children]) {
        if (!NODE_PARTS.has(child.name)) continue;
        parts.set(`${node.name}/${child.name}`, { geo: child instanceof Mesh ? keepUv(child.geometry, flatten(child)) : flatten(child), at: child.position.clone() });
        child.removeFromParent();
      }
      const split = MATERIAL_PARTS[node.name];
      if (split) {
        const inPart = (m: Mesh) => split.match.test(materialName(m));
        parts.set(`${node.name}/${split.part}`, { geo: flatten(node, inPart), at: new Vector3() });
        geos.set(node.name, flatten(node, (m) => !inPart(m)));
      } else geos.set(node.name, flatten(node));
      node.traverse((o) => {
        if (o !== node && o.name.startsWith('a_')) anchors.set(`${node.name}/${o.name}`, node.worldToLocal(o.getWorldPosition(new Vector3())));
      });
    }
  }
}

/** Screens and glasses are drawn by shaders that want their UVs. */
function keepUv(from: BufferGeometry, to: BufferGeometry): BufferGeometry {
  const uv = from.getAttribute('uv');
  if (uv) to.setAttribute('uv', uv);
  return to;
}

/** A lifted-out part and its place inside the prop, or null when the model has none. */
export function propPart(prop: string, part: string): { geo: BufferGeometry; at: Vector3 } | null {
  return parts.get(`${prop}/${part}`) ?? null;
}

/** Where a broken piece belongs (`bone_shard_*`, `heart_shard_*`); the middle of the whole for any other prop. */
export function propPlace(prop: string): Vector3 {
  return places.get(prop)?.clone() ?? new Vector3();
}

export function propGeometry(name: string): BufferGeometry {
  let g = geos.get(name);
  if (!g) {
    console.warn(`[props] ${name} is missing, using the stand-in`);
    g = flatten(name.startsWith('tool_') ? standInTool(name) : standInProp(name));
    geos.set(name, g);
  }
  return g;
}

export function makeProp(name: string): Mesh {
  const m = new Mesh(propGeometry(name), propMaterial);
  m.name = name;
  return m;
}

export function propAnchor(prop: string, anchor: string, fallback: [number, number, number]): Vector3 {
  return anchors.get(`${prop}/${anchor}`)?.clone() ?? new Vector3(...fallback);
}
