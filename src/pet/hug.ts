// Lays a flat prop on the skin it belongs to. The prop is unrolled over the coat like a wet cloth: from the spot the skin
// is walked step by step, across first and then up and down, and every corner of the prop goes where its own way over the
// skin ends. It works on any shape: a forehead, a thin leg, a paw that bends away. No edge can stand off in the air.
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { BONES, type BoneId } from './model';
import type { Pet, SkinSpot } from './pet';
import { facing } from './sight';

/** Length of one step over the skin. */
const STEP = 0.014;
/** How far a look for the skin starts above it, and how deep it goes. */
const ABOVE = 0.06, BELOW = 0.1;
/** Round a sharp edge the skin is looked for from ever further ahead. */
const LEANS = [0, 0.5, 1.1, 2.2];
/** The smallest a wound may get on a thin leg. */
const SMALLEST = 0.62;

const A = new Vector3();
const P = new Vector3();
const N = new Vector3();
const X = new Vector3();
const Z = new Vector3();
const O = new Vector3();
const D = new Vector3();
const Q = new Quaternion();

/** Half sizes of a prop across and up, for `new Hug`. */
export function halves(geo: BufferGeometry, size: number): [x: number, z: number] {
  if (!geo.boundingBox) geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  return [Math.max(-min.x, max.x) * size, Math.max(-min.z, max.z) * size];
}

export class Hug {
  /** What a prop has to shrink to so that a thin leg shows it whole; 1 where there is room. */
  readonly fit: number;
  /** The prop's own X in the rest pose, along the skin. */
  readonly axis: Vector3;
  private readonly bone: BoneId;
  private readonly nx: number;
  private readonly nz: number;
  /** Nine numbers per node: point, normal, the prop's own X along the skin. */
  private readonly grid: Float32Array;
  /** From the rest pose into the space of the attached prop. */
  private readonly inside = new Matrix4();
  private readonly tris: Float32Array;

  /** `spin` is the turn the prop will be attached with; `hx`, `hz` its half sizes; `fit` is given when a second prop must match the first. */
  constructor(pet: Pet, bone: BoneId, point: Vector3, normal: Vector3, spin: number, hx: number, hz: number, fit?: number) {
    this.bone = bone;
    const holder = new Mesh();
    pet.attach(bone, holder, point, normal, spin);
    holder.updateMatrix();
    holder.removeFromParent();
    this.inside.copy(pet.boneInverse(bone)).invert().multiply(holder.matrix).invert();
    this.tris = skinNear(pet, bone, point, Math.max(hx, hz) + 0.12);
    const x = X.setFromMatrixColumn(A2.copy(this.inside).invert(), 0).normalize().clone();
    this.axis = x.clone().addScaledVector(normal, -normal.dot(x)).normalize();
    this.fit = fit ?? Math.min(this.room(point, normal, x, hx), this.room(point, normal, x.clone().cross(normal).normalize(), hz));
    this.nx = Math.ceil((hx * this.fit) / STEP);
    this.nz = Math.ceil((hz * this.fit) / STEP);
    this.grid = new Float32Array((2 * this.nx + 1) * (2 * this.nz + 1) * 9);
    for (const side of [1, -1]) {
      const p = point.clone(), n = normal.clone(), across = x.clone();
      for (let i = 0; i <= this.nx; i++) {
        if (i > 0) this.walk(p, n, across, across, side);
        for (const up of [1, -1]) {
          const q = p.clone(), m = n.clone(), a = across.clone();
          for (let j = 0; j <= this.nz; j++) {
            if (j > 0) this.walk(q, m, Z.crossVectors(a, m).normalize(), a, up);
            const o = this.node(i * side, j * up);
            q.toArray(this.grid, o);
            m.toArray(this.grid, o + 3);
            a.toArray(this.grid, o + 6);
          }
        }
      }
    }
  }

  private node(i: number, j: number): number {
    return ((j + this.nz) * (2 * this.nx + 1) + i + this.nx) * 9;
  }

  /** One step from `p` along `way`; the normal and the prop's X turn with the skin. */
  private walk(p: Vector3, n: Vector3, way: Vector3, x: Vector3, side: number): void {
    const w = W.copy(way).multiplyScalar(side);
    for (const lean of LEANS) {
      D.copy(n).addScaledVector(w, lean).normalize();
      O.copy(p).addScaledVector(w, STEP);
      if (!this.under(O, D)) continue;
      // Steps are counted along the skin: where it falls away the look goes less far out.
      const far = HIT.distanceTo(p);
      if (far > STEP * 1.15 && lean < 2) {
        O.copy(p).addScaledVector(w, (STEP * STEP) / far);
        if (!this.under(O, D)) continue;
      }
      if (HIT.distanceTo(p) > STEP * 2.5) continue;
      p.copy(HIT);
      Q.setFromUnitVectors(n, HIT_N);
      n.copy(HIT_N);
      x.applyQuaternion(Q).addScaledVector(n, -x.dot(n)).normalize();
      return;
    }
  }

  /** Nearest skin below `at`, seen from outside along `out`. Fills HIT and HIT_N. */
  private under(at: Vector3, out: Vector3): boolean {
    const t = this.tris, ox = at.x + out.x * ABOVE, oy = at.y + out.y * ABOVE, oz = at.z + out.z * ABOVE;
    const dx = -out.x, dy = -out.y, dz = -out.z;
    let best = Infinity;
    for (let i = 0; i < t.length; i += 18) {
      // Moeller and Trumbore; only faces that look at the ray count.
      const e1x = t[i + 3], e1y = t[i + 4], e1z = t[i + 5], e2x = t[i + 6], e2y = t[i + 7], e2z = t[i + 8];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (det < 1e-12) continue;
      const tx = ox - t[i], ty = oy - t[i + 1], tz = oz - t[i + 2], u = tx * px + ty * py + tz * pz;
      if (u < 0 || u > det) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = dx * qx + dy * qy + dz * qz;
      if (v < 0 || u + v > det) continue;
      const far = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (far < 0 || far > ABOVE + BELOW || Math.abs(far - ABOVE) >= best) continue;
      best = Math.abs(far - ABOVE);
      HIT.set(ox + dx * far, oy + dy * far, oz + dz * far);
      const a = 1 - (u + v) / det, b = u / det, c = v / det;
      HIT_N.set(t[i + 9] * a + t[i + 12] * b + t[i + 15] * c, t[i + 10] * a + t[i + 13] * b + t[i + 16] * c, t[i + 11] * a + t[i + 14] * b + t[i + 17] * c).normalize();
    }
    return best < Infinity;
  }

  /** How much of `half` can be walked both ways before the skin turns away from the camera. */
  private room(point: Vector3, normal: Vector3, way: Vector3, half: number): number {
    let least = 1;
    for (const side of [1, -1]) {
      const p = point.clone(), n = normal.clone(), w = way.clone();
      let far = 0;
      for (; far < half; far += STEP) {
        this.walk(p, n, w, w, side);
        if (facing(p, n) < 0.24) break;
      }
      least = Math.min(least, far / half);
    }
    return Math.max(SMALLEST, least);
  }

  /** Where the flat spot (x, z) comes to lie, in the rest pose. Fills P, N and X. */
  private at(x: number, z: number): void {
    const { nx, nz, grid: g } = this;
    const u = Math.max(-nx, Math.min(nx - 1e-4, x / STEP)), v = Math.max(-nz, Math.min(nz - 1e-4, z / STEP));
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const a = this.node(i, j), b = this.node(i + 1, j), c = this.node(i, j + 1), d = this.node(i + 1, j + 1);
    const wa = (1 - fu) * (1 - fv), wb = fu * (1 - fv), wc = (1 - fu) * fv, wd = fu * fv;
    const mix = (k: number): number => g[a + k] * wa + g[b + k] * wb + g[c + k] * wc + g[d + k] * wd;
    P.set(mix(0), mix(1), mix(2));
    N.set(mix(3), mix(4), mix(5)).normalize();
    X.set(mix(6), mix(7), mix(8)).addScaledVector(N, -N.dot(X)).normalize();
  }

  /** The skin at a flat spot, `x` and `z` in the prop's own sizes before it shrank. */
  spot(x: number, z: number): SkinSpot {
    this.at(x * this.fit, z * this.fit);
    return { bone: this.bone, point: P.clone(), normal: N.clone() };
  }

  /**
   * The prop as it lies on the skin. `size` is the scale the mesh is shown with, `flat` how much of its own thickness is
   * left, `lift` how far it stands off. With `stiff` its high parts keep pointing the way of the middle: a lump stays round.
   */
  bend(source: BufferGeometry, size = 1, flat = 1, lift = 0, stiff = 0): BufferGeometry {
    const geo = source.clone();
    geo.userData.own = true; // made for one pet: goes with it
    this.lay(source, geo, size, flat, lift, stiff);
    geo.computeBoundingSphere();
    return geo;
  }

  /** The same into a geometry `bend` made before; `width` shrinks it along the skin, `only` names the corners that have moved. */
  lay(source: BufferGeometry, into: BufferGeometry, size: number, flat: number, lift = 0, stiff = 0, width = 1, only?: readonly number[]): void {
    const from = source.getAttribute('position'), turned = source.getAttribute('normal');
    const pos = into.getAttribute('position') as BufferAttribute, nor = into.getAttribute('normal') as BufferAttribute;
    const wide = size * this.fit * width, high = size * this.fit * flat;
    this.at(0, 0);
    MID.copy(N);
    for (let i = 0, n = only ? only.length : from.count; i < n; i++) {
      const v = only ? only[i] : i;
      this.at(from.getX(v) * wide, from.getZ(v) * wide);
      const h = from.getY(v) * high;
      Z.crossVectors(X, N);
      A.copy(N);
      if (stiff > 0) A.addScaledVector(MID, stiff * Math.min(1, Math.max(0, h) / 0.04)).normalize();
      P.addScaledVector(A, h + lift).applyMatrix4(this.inside).divideScalar(size);
      pos.setXYZ(v, P.x, P.y, P.z);
      // Flattening tips every slope towards the skin's own normal.
      N.multiplyScalar(turned.getY(v)).addScaledVector(X, turned.getX(v) * flat).addScaledVector(Z, turned.getZ(v) * flat).transformDirection(this.inside);
      nor.setXYZ(v, N.x, N.y, N.z);
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }

  /** Rest-pose points of the skin a prop covers, for `Nap.press`. */
  footprint(source: BufferGeometry, size: number): Float32Array {
    const from = source.getAttribute('position'), out = new Float32Array(from.count * 3), wide = size * this.fit;
    for (let v = 0; v < from.count; v++) {
      this.at(from.getX(v) * wide, from.getZ(v) * wide);
      P.toArray(out, v * 3);
    }
    return out;
  }
}

const A2 = new Matrix4();
const W = new Vector3();
const MID = new Vector3();
const HIT = new Vector3();
const HIT_N = new Vector3();

/** Triangles of one part around a point, eighteen numbers each: a corner, two edges, three normals. */
function skinNear(pet: Pet, bone: BoneId, at: Vector3, radius: number): Float32Array {
  const fur = pet.model.fur, pos = fur.getAttribute('position'), nor = fur.getAttribute('normal'), tag = fur.getAttribute('aBone'), index = fur.index!;
  const b = BONES.indexOf(bone), out: number[] = [], p = new Vector3();
  for (let t = 0; t < index.count; t += 3) {
    const v = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    if (tag.getX(v[0]) !== b || !v.some((i) => p.fromBufferAttribute(pos, i).distanceToSquared(at) < radius * radius)) continue;
    const c = v.map((i) => new Vector3().fromBufferAttribute(pos, i));
    out.push(...c[0].toArray(), ...c[1].sub(c[0]).toArray(), ...c[2].sub(c[0]).toArray());
    for (const i of v) out.push(nor.getX(i), nor.getY(i), nor.getZ(i));
  }
  return Float32Array.from(out);
}
