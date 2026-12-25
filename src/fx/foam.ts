// Soap foam: pearly balls that grow where the sponge rubs, creep down the coat, and get washed off by the shower.
import { DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, Vector3 } from 'three';
import type { Pet } from '../pet/pet';
import type { BoneId } from '../pet/model';
import { LIGHT_GLSL, petLight } from '../pet/fur';
import { damp, rand } from '../core/tween';

interface Blob {
  mode: 0 | 1 | 2 | 3; // free, on the coat, falling, in the tub
  bone: BoneId;
  rest: Vector3;
  normal: Vector3;
  pos: Vector3;
  vel: Vector3;
  r: number;
  target: number;
  squash: number;
  owner: number;
  /** Vertex of the coat whose soap holds it; -1 stays until it is dropped. */
  vertex: number;
  age: number;
}

const material = () => new ShaderMaterial({
  uniforms: { ...petLight },
  vertexShader: /* glsl */ `
    varying vec3 vN, vV;
    void main() {
      vec4 w = instanceMatrix * vec4(position, 1.0);
      vN = mat3(instanceMatrix) * normal;
      vV = cameraPosition - w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vN, vV;
    ${LIGHT_GLSL}
    void main() {
      vec3 n = normalize(vN), v = normalize(vV);
      float ndv = clamp(dot(n, v), 0.0, 1.0);
      vec3 col = mix(vec3(0.56, 0.52, 0.86), vec3(1.0, 0.975, 0.99), smoothstep(-0.6, 0.8, dot(n, uKeyDir) + n.y * 0.25));
      vec3 lit = col * (petLight(n, 1.0, 0.8) * 0.72 + 0.3);
      lit += pow(1.0 - ndv, 3.0) * vec3(0.30, 0.26, 0.40);
      lit += pow(clamp(dot(n, normalize(uKeyDir + v)), 0.0, 1.0), 60.0) * 0.5;
      gl_FragColor = vec4(lit, 1.0);
      #include <colorspace_fragment>
    }`,
});

const M = new Matrix4();
const Q = new Quaternion();
const S = new Vector3();
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/** Open water inside the rim of the tub, half axes. */
const POOL = { x: 0.78, z: 0.5 };
const inPool = (p: Vector3): number => (p.x / POOL.x) ** 2 + (p.z / POOL.z) ** 2;

export class Foam {
  readonly mesh: InstancedMesh;
  private readonly blobs: Blob[];
  private next = 0;
  private used = 0;
  /** Called when a ball lands in the tub or bursts. */
  onPop?: (at: Vector3) => void;
  /** Soap left at a vertex, 0..1. A ball lets go when the coat under it is rinsed. */
  soap: ((vertex: number) => number) | null = null;
  /** Height of the bath water, or null: balls on the water ride on it. */
  surface: number | null = null;

  constructor(max: number) {
    this.mesh = new InstancedMesh(new IcosahedronGeometry(1, 2), material(), max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.blobs = Array.from({ length: max }, () => ({
      mode: 0, bone: 'body', rest: new Vector3(), normal: new Vector3(), pos: new Vector3(), vel: new Vector3(), r: 0, target: 0, squash: 1, owner: -1, vertex: -1, age: 0,
    }) as Blob);
    for (let i = 0; i < max; i++) this.mesh.setMatrixAt(i, HIDDEN);
    this.mesh.count = 0;
  }

  private take(): Blob {
    const n = this.blobs.length;
    for (let i = 0; i < n; i++) {
      const b = this.blobs[(this.next + i) % n];
      if (b.mode === 0) {
        this.next = (this.next + i + 1) % n;
        return b;
      }
    }
    const b = this.blobs[this.next];
    this.next = (this.next + 1) % n;
    return b;
  }

  clear(): void {
    for (const b of this.blobs) b.mode = 0;
  }

  /** A ball on the coat, in rest-pose coordinates. */
  stick(owner: number, bone: BoneId, rest: Vector3, normal: Vector3, target: number, vertex = -1): void {
    const b = this.take();
    b.mode = 1;
    b.owner = owner;
    b.vertex = vertex;
    b.bone = bone;
    b.rest.copy(rest);
    b.normal.copy(normal);
    b.r = 0.004;
    b.target = target;
    b.squash = 1;
    b.age = 0;
  }

  /** A ball resting in the tub. */
  settle(x: number, y: number, z: number, r: number, instant = false): void {
    const b = this.take();
    b.mode = 3;
    b.owner = -2;
    b.pos.set(x, y, z);
    b.r = instant ? r : 0.004;
    b.target = r;
    b.age = 0;
  }

  private loosen(b: Blob, pet: Pet, from?: Vector3): void {
    pet.toWorld(b.bone, b.rest, b.pos);
    b.mode = 2;
    b.age = 0;
    b.vel.set(rand(-0.25, 0.25), rand(-0.1, 0.25), rand(0.12, 0.4));
    if (from) b.vel.x += (b.pos.x - from.x) * 1.6;
  }

  /** Everything still on one patch falls. */
  dropAll(owner: number, pet: Pet): void {
    for (const b of this.blobs) if (b.mode === 1 && b.owner === owner) this.loosen(b, pet);
  }

  update(dt: number, pet: Pet | null): void {
    const k = damp(9, dt);
    let top = 0;
    for (let i = 0; i < this.blobs.length; i++) {
      const b = this.blobs[i];
      if (b.mode === 0) {
        if (i < this.used) this.mesh.setMatrixAt(i, HIDDEN);
        continue;
      }
      b.age += dt;
      b.r += (b.target - b.r) * k;
      if (b.mode === 1 && b.vertex >= 0 && this.soap && this.soap(b.vertex) < 0.5) {
        if (pet) this.loosen(b, pet);
      }
      if (b.mode === 1 && pet) {
        // Foam is heavy: it creeps down the coat, slower as it dries in place.
        b.rest.y -= dt * 0.011 * Math.max(0, 1 - b.age * 0.12);
        pet.toWorld(b.bone, b.rest, b.pos);
        pet.normalToWorld(b.bone, b.normal, S);
        b.pos.addScaledVector(S, b.r * 0.45 + 0.03);
        b.squash = 1 + Math.sin(b.age * 5 + i) * 0.03;
      } else if (b.mode === 2) {
        b.vel.y -= 3.6 * dt;
        b.pos.addScaledVector(b.vel, dt);
        b.squash = 1.12;
        b.target *= Math.exp(-0.7 * dt);
        const floor = this.surface ?? 0.05;
        if (b.pos.y < floor && this.surface !== null && Math.random() < 0.4 && inPool(b.pos) < 1) {
          // Some of it stays on the water for a while.
          b.mode = 3;
          b.age = 0;
          b.target = b.r * 1.1;
          b.vel.set(b.pos.x * 0.12, 0, b.pos.z * 0.05 + 0.03);
        } else if (b.pos.y < floor || b.age > 1.6) {
          this.onPop?.(b.pos);
          b.mode = 0;
          this.mesh.setMatrixAt(i, HIDDEN);
          continue;
        }
      } else if (b.mode === 3) {
        if (this.surface !== null) {
          b.pos.y = this.surface + b.r * 0.3;
          b.pos.addScaledVector(b.vel, dt);
          b.vel.multiplyScalar(Math.exp(-0.6 * dt));
          const out = inPool(b.pos);
          if (out > 1) b.pos.multiplyScalar(1 / Math.sqrt(out)).setY(this.surface + b.r * 0.3); // it bumps along the rim
        } else b.target = 0;
        if (b.age > 9) b.target = 0;
        if (b.r < 0.004 && b.target === 0) b.mode = 0;
        b.squash = 1 + Math.sin(b.age * 1.3 + i * 1.7) * 0.02;
      }
      S.set(b.r / Math.sqrt(b.squash), b.r * b.squash, b.r / Math.sqrt(b.squash));
      this.mesh.setMatrixAt(i, M.compose(b.pos, Q, S));
      top = i + 1;
    }
    this.used = top;
    this.mesh.count = top;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
