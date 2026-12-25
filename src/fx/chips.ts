// Flakes of baked-on dirt that fly off under the scrubbing brush. One pool, one draw call.
import { Color, DynamicDrawUsage, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { propMaterial } from '../core/props';
import { rand } from '../core/tween';
import { dyed } from '../pet/dye';

interface Chip { on: boolean; pos: Vector3; vel: Vector3; q: Quaternion; spin: Vector3; size: number; age: number }

const M = new Matrix4();
const S = new Vector3();
const D = new Quaternion();
const C = new Color();
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const LIFE = 0.95;

export class Chips {
  readonly mesh: InstancedMesh;
  private readonly pool: Chip[];
  private next = 0;
  private live = 0;

  constructor(max = 28) {
    this.mesh = new InstancedMesh(dyed('grime_chip', '#ffffff'), propMaterial, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = this.mesh.visible = false;
    for (let i = 0; i < max; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
      this.mesh.setColorAt(i, C);
    }
    this.pool = Array.from({ length: max }, () => ({ on: false, pos: new Vector3(), vel: new Vector3(), q: new Quaternion(), spin: new Vector3(), size: 1, age: 0 }));
  }

  /** `n` flakes off a point, thrown the way the brush moves, in the colour of the dirt. */
  burst(at: Vector3, normal: Vector3, dx: number, n: number, color: string, size = 1): void {
    C.set(color);
    this.mesh.instanceColor!.needsUpdate = true;
    for (let i = 0; i < n; i++) {
      const c = this.pool[this.next];
      this.mesh.setColorAt(this.next, C);
      this.next = (this.next + 1) % this.pool.length;
      c.on = true;
      c.age = 0;
      c.size = size * rand(0.55, 1.15);
      c.pos.copy(at).add(S.set(rand(-0.06, 0.06), rand(-0.05, 0.05), 0.04));
      c.vel.copy(normal).multiplyScalar(rand(0.5, 1.1)).add(S.set(Math.sign(dx) * rand(0.1, 0.9), rand(0.5, 1.4), rand(0.1, 0.5)));
      c.q.setFromAxisAngle(S.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), rand(0, 6));
      c.spin.set(rand(-9, 9), rand(-9, 9), rand(-9, 9));
    }
    this.live = this.pool.length;
  }

  clear(): void {
    for (const c of this.pool) c.on = false;
    this.live = 1;
  }

  update(dt: number): void {
    if (this.live === 0) return;
    let on = 0;
    this.pool.forEach((c, i) => {
      if (c.on && (c.age += dt) >= LIFE) c.on = false;
      if (!c.on) {
        this.mesh.setMatrixAt(i, HIDDEN);
        return;
      }
      on++;
      c.vel.y -= 4.6 * dt;
      c.pos.addScaledVector(c.vel, dt);
      const w = c.spin.length();
      c.q.premultiply(D.setFromAxisAngle(S.copy(c.spin).divideScalar(w), w * dt));
      this.mesh.setMatrixAt(i, M.compose(c.pos, c.q, S.setScalar(c.size * Math.min(1, (LIFE - c.age) * 5))));
    });
    this.live = on;
    this.mesh.visible = on > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
