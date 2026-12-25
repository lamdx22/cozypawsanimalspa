// What comes off a sheep: the wool rolls up ahead of the blade into one long strip, tumbles down when its lane is done, and makes
// a heap on either side. All strips are one draw call, made once.
import { DynamicDrawUsage, Group, InstancedMesh, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { Mesh, Scene } from 'three';
import { makeProp, propMaterial } from '../core/props';
import { clamp, damp, rand, Spring } from '../core/tween';
import { dyed } from '../pet/dye';

/** Strips in the air at once: one rolls while the ones before it still fall. */
const STRIPS = 6;
/** A strip in its full size and the size it starts with. */
const FULL = 1.4, FIRST = 0.6;
/** Radius of the roll: how far it turns on its way. */
const ROUND = 0.11;
const GRAVITY = 6.2;
/** Where the heaps lie, beside the pet and a little behind it: nothing on the pet must be hidden by them. */
const HEAPS: readonly (readonly [x: number, y: number, z: number])[] = [[-0.56, 0.05, 0.06], [0.72, 0.05, 0.0]];
/** This much wool makes a heap as big as it gets, and that high up it is met. */
const HEAP_FULL = 3, LANDS = 0.14;

const X = new Vector3(1, 0, 0);
const Q = new Quaternion();
const AIM = new Vector3();
const NONE = new Matrix4().makeScale(0, 0, 0);
/** The side of the roll, where one sees that it is one, is turned a little to the player. */
const SHOWN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.6);

interface Strip { at: Object3D; vel: Vector3; axis: Vector3; spin: number; size: number; heap: number; state: 'off' | 'rolling' | 'falling' | 'landing' }

export class Wool {
  /** A strip has reached its heap: where, and how big it was, 0..1. */
  onLand?: (at: Vector3, size: number) => void;
  private readonly group = new Group();
  private readonly mesh: InstancedMesh;
  private readonly strips: Strip[];
  private readonly heaps: { mesh: Mesh; amount: number; size: number; bounce: Spring }[];
  private roll: Strip | null = null;
  private turn = 0;

  constructor(scene: Scene, color: string) {
    this.mesh = new InstancedMesh(dyed('wool_strip', color), propMaterial, STRIPS);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.strips = Array.from({ length: STRIPS }, () => ({ at: new Object3D(), vel: new Vector3(), axis: new Vector3(1, 0, 0), spin: 0, size: 0, heap: 0, state: 'off' as const }));
    this.heaps = HEAPS.map(([x, y, z], i) => {
      const mesh = makeProp('wool_pile');
      mesh.geometry = dyed('wool_pile', color);
      mesh.position.set(x, y, z);
      mesh.rotation.y = i ? 0.5 : -0.4;
      mesh.visible = false;
      this.group.add(mesh);
      return { mesh, amount: 0, size: 0, bounce: new Spring(0, 190, 11) };
    });
    this.group.add(this.mesh);
    scene.add(this.group);
  }

  /** The strip ahead of the blade: `at` is where it lies, `way` where the blade is going, `long` 0..1 how much wool it has taken up. */
  grow(at: Vector3, way: Vector3, path: number, long: number, dt: number): void {
    let r = this.roll;
    if (!r) {
      r = this.roll = this.strips.find((s) => s.state === 'off') ?? this.strips[0];
      r.state = 'rolling';
      r.size = 0.05;
      r.at.position.copy(at);
      this.turn = 0;
    }
    r.size += (FIRST + (FULL - FIRST) * Math.sqrt(clamp(long)) - r.size) * damp(16, dt);
    r.at.position.lerp(at, damp(30, dt));
    // It lies across the way of the blade and rolls along in front of it.
    this.turn += path / ROUND;
    r.axis.set(way.y, -way.x, 0);
    if (r.axis.lengthSq() < 1e-4) r.axis.copy(X);
    r.axis.normalize();
    r.at.quaternion.setFromUnitVectors(X, r.axis).premultiply(SHOWN).multiply(Q.setFromAxisAngle(X, -this.turn));
    r.at.scale.setScalar(r.size);
  }

  /** The strip comes off and tumbles down onto the nearer heap. */
  drop(): void {
    const r = this.roll;
    if (!r) return;
    this.roll = null;
    r.state = 'falling';
    r.heap = r.at.position.x < (HEAPS[0][0] + HEAPS[1][0]) / 2 ? 0 : 1;
    const [x, y, z] = HEAPS[r.heap], t = rand(0.72, 0.86);
    AIM.set(x + rand(-0.08, 0.08), y + LANDS, z + 0.16).sub(r.at.position);
    r.vel.set(AIM.x / t, AIM.y / t + (GRAVITY * t) / 2, AIM.z / t);
    r.spin = rand(6, 9) * (r.heap ? -1 : 1);
    r.axis.set(rand(-0.4, 0.4), rand(-0.3, 0.3), 1).normalize();
  }

  update(dt: number): void {
    for (const s of this.strips) {
      const o = s.at;
      if (s.state === 'falling') {
        s.vel.y -= GRAVITY * dt;
        o.position.addScaledVector(s.vel, dt);
        o.quaternion.premultiply(Q.setFromAxisAngle(s.axis, s.spin * dt));
        if (s.vel.y < 0 && o.position.y <= HEAPS[s.heap][1] + LANDS) {
          const heap = this.heaps[s.heap];
          s.state = 'landing';
          heap.amount = Math.min(1, heap.amount + s.size / FULL / HEAP_FULL);
          heap.bounce.v -= 3;
          this.onLand?.(o.position, s.size / FULL);
        }
      } else if (s.state === 'landing') {
        o.position.y -= dt * 0.25;
        o.scale.multiplyScalar(Math.max(0.001, 1 - dt * 7));
        if (o.scale.x < 0.12) s.state = 'off';
      }
    }
    this.mesh.visible = false;
    for (let i = 0; i < STRIPS; i++) {
      const { at, state } = this.strips[i], on = state !== 'off';
      if (on) at.updateMatrix();
      this.mesh.setMatrixAt(i, on ? at.matrix : NONE);
      this.mesh.visible ||= on;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const h of this.heaps) {
      if (h.amount === 0) continue;
      h.size += (Math.cbrt(h.amount) - h.size) * damp(9, dt);
      const b = h.bounce.to(0, dt) * 0.6;
      h.mesh.visible = h.size > 0.05;
      h.mesh.scale.set(h.size * (1 - b * 0.5), h.size * (1 + b), h.size * (1 - b * 0.5));
    }
  }

  /** The room changes: nothing of it stays. */
  clear(): void {
    this.roll = null;
    for (const s of this.strips) s.state = 'off';
    for (const h of this.heaps) {
      h.amount = h.size = 0;
      h.mesh.visible = false;
    }
  }

  dispose(): void {
    this.group.removeFromParent(); // the shapes of strips and heaps belong to the props
    this.mesh.dispose();
  }
}
