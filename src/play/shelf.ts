// The board on the front edge of the table: what a puzzle lays out for the finger stands on it. It comes up when it is needed.
import { type BufferGeometry, Group, Mesh, MeshStandardMaterial, type Scene } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp, ease } from '../core/tween';

/** So far in front of the pet, and so deep. */
export const FRONT = 0.8;
const DEEP = 0.24;

const made = new Map<number, BufferGeometry>();

export class Shelf {
  /** Its top is at 0. */
  readonly group = new Group();
  private readonly board: Mesh<BufferGeometry, MeshStandardMaterial>;
  private up = 0;

  constructor(scene: Scene, wide: number, color = '#fff3e2') {
    let geo = made.get(wide);
    if (!geo) made.set(wide, (geo = new RoundedBoxGeometry(wide, 0.06, DEEP, 3, 0.024)));
    this.board = new Mesh(geo, new MeshStandardMaterial({ color, roughness: 0.5 }));
    this.board.position.y = -0.03;
    this.group.add(this.board);
    this.group.visible = false;
    scene.add(this.group);
  }

  /** `top`: how high it is, `stretch`: how much wider than made, `deep`: how far behind the front. True while any of it can be seen. */
  update(dt: number, wanted: boolean, top: number, stretch = 1, deep = 0): boolean {
    this.up += clamp((wanted ? 1 : 0) - this.up, -dt * 3.4, dt * 3);
    this.group.visible = this.up > 0.001;
    this.group.position.set(0, top - 0.62 * (1 - ease.out(this.up)), FRONT - deep);
    this.board.scale.x = stretch;
    return this.group.visible;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.board.material.dispose();
  }
}
