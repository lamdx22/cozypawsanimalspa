// Water: one instanced pool of stretched drops for the shower jets, splashes, shake-offs, drips and tears.
import { DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, Vector3 } from 'three';

interface Drop { on: boolean; pos: Vector3; vel: Vector3; size: number; life: number; age: number; g: number }

const UP = new Vector3(0, 1, 0);
const M = new Matrix4();
const Q = new Quaternion();
const S = new Vector3();
const D = new Vector3();
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

export class Drops {
  readonly mesh: InstancedMesh;
  private readonly pool: Drop[];
  private next = 0;
  private used = 0;
  /** How many drops fell into the tub this frame. */
  onSplash?: (n: number) => void;

  constructor(max: number) {
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vN, vV;
        void main() {
          vec4 w = instanceMatrix * vec4(position, 1.0);
          vN = mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));
          vV = cameraPosition - w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN, vV;
        void main() {
          vec3 n = normalize(vN), v = normalize(vV);
          float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 1.6);
          float spec = pow(clamp(dot(n, normalize(vec3(0.5, 0.75, 0.6) + v)), 0.0, 1.0), 24.0);
          vec3 col = mix(vec3(0.55, 0.85, 1.0), vec3(0.93, 0.985, 1.0), rim + spec);
          gl_FragColor = vec4(col, 0.5 + rim * 0.4 + spec * 0.6);
        }`,
    });
    this.mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), mat, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.count = 0;
    // A slot starts as the identity: a ball as big as the room, if anything draws it before a drop has been there.
    for (let i = 0; i < max; i++) this.mesh.setMatrixAt(i, HIDDEN);
    this.pool = Array.from({ length: max }, () => ({ on: false, pos: new Vector3(), vel: new Vector3(), size: 0, life: 1, age: 0, g: 3 }));
  }

  emit(pos: Vector3, vel: Vector3, size: number, life: number, gravity = 4): void {
    const d = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    d.on = true;
    d.pos.copy(pos);
    d.vel.copy(vel);
    d.size = size;
    d.life = life;
    d.age = 0;
    d.g = gravity;
  }

  clear(): void {
    for (const d of this.pool) d.on = false;
  }

  update(dt: number): void {
    let top = 0, fell = 0;
    for (let i = 0; i < this.pool.length; i++) {
      const d = this.pool[i];
      if (d.on) {
        d.age += dt;
        d.vel.y -= d.g * dt;
        d.pos.addScaledVector(d.vel, dt);
        if (d.pos.y < 0.03) fell++;
        if (d.age >= d.life || d.pos.y < 0.03) d.on = false;
      }
      if (!d.on) {
        if (i < this.used) this.mesh.setMatrixAt(i, HIDDEN);
        continue;
      }
      const speed = d.vel.length();
      const fade = Math.min(1, (d.life - d.age) * 9);
      const stretch = 1 + Math.min(4.5, speed * 1.5);
      D.copy(d.vel).divideScalar(speed || 1);
      Q.setFromUnitVectors(UP, D);
      const thin = d.size * fade / Math.sqrt(1 + stretch * 0.16);
      S.set(thin, d.size * fade * stretch * 0.62, thin);
      this.mesh.setMatrixAt(i, M.compose(d.pos, Q, S));
      top = i + 1;
    }
    if (fell) this.onSplash?.(fell);
    this.used = top;
    this.mesh.count = top;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
