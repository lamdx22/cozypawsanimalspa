// Sticky candy strings between the coat and the lump the tweezers pull away: they sag, thin out and snap.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { clamp } from '../core/tween';

const STRINGS = 7, STEPS = 9, SIDES = 6;
const CANDY = '#ff5fa6';
const A = new Vector3();
const C = new Vector3();
const T = new Vector3();
const U = new Vector3();
const W = new Vector3();
const DOWN = new Vector3(0, -1, 0);

export class Strands {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private snap = -1;
  private readonly root = new Vector3();
  private readonly end = new Vector3();

  constructor() {
    const g = new BufferGeometry(), n = STRINGS * STEPS * SIDES;
    this.pos = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('normal', new BufferAttribute(this.nor, 3).setUsage(DynamicDrawUsage));
    const index: number[] = [];
    for (let s = 0; s < STRINGS; s++) {
      for (let i = 0; i < STEPS - 1; i++) {
        for (let k = 0; k < SIDES; k++) {
          const a = (s * STEPS + i) * SIDES + k, b = (s * STEPS + i) * SIDES + ((k + 1) % SIDES);
          index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
      }
    }
    g.setIndex(index);
    this.mesh = new Mesh(g, new MeshStandardMaterial({ color: CANDY, roughness: 0.16 }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** From the coat to the lump; `k` 0..1 is how close they are to snapping. */
  stretch(root: Vector3, end: Vector3, k: number, color = CANDY): void {
    this.snap = -1;
    this.mesh.material.color.set(color);
    this.root.copy(root);
    this.end.copy(end);
    this.mesh.visible = k > 0.02;
    this.draw(k, 0);
  }

  /** They give: both ends spring back. */
  release(): void {
    if (this.mesh.visible) this.snap = 0;
  }

  hide(): void {
    this.mesh.visible = false;
    this.snap = -1;
  }

  update(dt: number): void {
    if (this.snap < 0) return;
    this.snap += dt / 0.22;
    if (this.snap >= 1) this.hide();
    else this.draw(1, this.snap);
  }

  private draw(k: number, snap: number): void {
    const len = this.root.distanceTo(this.end);
    let o = 0;
    for (let s = 0; s < STRINGS; s++) {
      const a = s * 2.4, r = 0.018 + (s % 3) * 0.024, early = 0.62 + ((s * 37) % 10) * 0.04; // the outer ones give first
      A.set(this.root.x + Math.cos(a) * r * 1.5, this.root.y + Math.sin(a) * r * 1.5, this.root.z);
      C.set(this.end.x + Math.cos(a) * r * 0.7, this.end.y + Math.sin(a) * r * 0.7, this.end.z);
      const gone = snap > 0 ? snap : clamp((k - early) * 5);
      for (let i = 0; i < STEPS; i++) {
        const u = i / (STEPS - 1), left = u < 0.5;
        // A broken string shrinks to its two ends.
        const v = gone > 0 ? (left ? u * (1 - gone) : 1 - (1 - u) * (1 - gone)) : u;
        W.copy(A).lerp(C, v).addScaledVector(DOWN, Math.sin(v * Math.PI) * len * 0.12 * (1 + (s % 2) * 0.6));
        const waist = 0.35 + 0.65 * (2 * u - 1) ** 2;
        let thick = 0.02 * (1 - k * 0.55) * waist * (0.7 + (s % 3) * 0.25);
        if (gone > 0) thick *= (1 - gone * 0.6) * (Math.abs(u - 0.5) < 0.07 ? 0.05 : 1);
        T.copy(C).sub(A).normalize();
        U.set(-T.y, T.x, 0).normalize();
        const V2x = T.y * 0 - T.z * U.y, V2y = T.z * U.x - T.x * 0, V2z = T.x * U.y - T.y * U.x;
        for (let q = 0; q < SIDES; q++, o += 3) {
          const c = Math.cos((q / SIDES) * 6.2832), e = Math.sin((q / SIDES) * 6.2832);
          const nx = U.x * c + V2x * e, ny = U.y * c + V2y * e, nz = V2z * e;
          this.nor[o] = nx;
          this.nor[o + 1] = ny;
          this.nor[o + 2] = nz;
          this.pos[o] = W.x + nx * thick;
          this.pos[o + 1] = W.y + ny * thick;
          this.pos[o + 2] = W.z + nz * thick;
        }
      }
    }
    const g = this.mesh.geometry;
    g.getAttribute('position').needsUpdate = true;
    g.getAttribute('normal').needsUpdate = true;
  }
}
