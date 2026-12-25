// Two small bolts beside the leg that hurts, so it can be told apart before the X-ray has seen it.
import { BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { Ailment } from './ailments';
import type { Pet } from './pet';

const RED = new Color('#E8303A'), CREAM = new Color('#FFF3E0');
/** One bolt along +x: its upper and lower edge, from the end near the leg outwards. */
const TOP: [number, number][] = [[0, 0.004], [0.03, 0.024], [0.034, 0.008], [0.09, 0.026]];
const LOW: [number, number][] = [[0, -0.004], [0.036, -0.006], [0.04, -0.02], [0.09, 0.02]];
/** Room between the middle of the paw and the bolts, in lengths of the leg. */
const OUT = 0.31;

let shared: BufferGeometry | null = null;

function bolts(): BufferGeometry {
  if (shared) return shared;
  const at: number[] = [], col: number[] = [], index: number[] = [];
  const one = (y: number, turn: number, grow: number, z: number, c: Color): void => {
    const cos = Math.cos(turn), sin = Math.sin(turn), base = at.length / 3, mid = 0.045;
    TOP.forEach((p, i) => {
      for (const [x0, y0, up] of [[...p, 1], [...LOW[i], -1]] as [number, number, number][]) {
        const px = mid + (x0 - mid) * (1 + grow * 14), py = y0 + up * grow;
        at.push(px * cos - py * sin, y + px * sin + py * cos, z);
        col.push(c.r, c.g, c.b);
      }
      if (i) index.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2, base + i * 2 - 1, base + i * 2 + 1);
    });
  };
  for (const s of [1, -1]) {
    one(s * 0.042, s * 0.32, 0.009, 0, CREAM);
    one(s * 0.042, s * 0.32, 0, 0.002, RED);
  }
  shared = new BufferGeometry();
  shared.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  shared.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  shared.setIndex(index);
  return shared;
}

const A = new Vector3();
const X = new Vector3();
const Y = new Vector3();
const Z = new Vector3();
const M = new Matrix4();

export class Ache {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly mesh = new Mesh(bolts(), new MeshBasicMaterial({ vertexColors: true, transparent: true, side: 2, depthWrite: false }));
  private t = 0;
  private on = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 4;
    pet.group.add(this.mesh);
  }

  update(dt: number, want: boolean): void {
    this.t += dt;
    this.on += Math.max(-dt * 4, Math.min(dt * 3, (want ? 1 : 0) - this.on));
    this.mesh.visible = this.on > 0.01;
    if (!this.mesh.visible) return;
    const { a, pet } = this, l = a.limb!.length, group = pet.group;
    // Beside the paw, on the side away from the body.
    a.limbAt(pet, 0.72, A);
    X.set(A.x < group.position.x ? -1 : 1, 0.12, 0).normalize();
    Z.set(0, 0, 1);
    Y.crossVectors(Z, X);
    const beat = 0.5 + 0.5 * Math.sin(this.t * 6.2), s = this.on * (1.02 + beat * 0.14);
    A.addScaledVector(X, l * OUT + beat * 0.008).addScaledVector(Z, 0.09);
    this.mesh.material.opacity = this.on * (0.5 + beat * 0.5);
    this.mesh.matrix.makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z).setPosition(A).premultiply(M.copy(group.matrixWorld).invert());
  }
}
