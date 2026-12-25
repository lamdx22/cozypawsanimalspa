// The heart on a neck. Small it hangs on the chest with its lid in pieces; to be mended it comes to the front, big. Whole, it opens:
// Quack is in it.
import { type BufferGeometry, CatmullRomCurve3, Color, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TubeGeometry, Vector3 } from 'three';
import { makeProp, propGeometry, propMaterial, propPart, propPlace } from '../core/props';
import { clamp, ease, lerp } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { Pet } from '../pet/pet';
import type { Care } from '../tools/types';
import { Chip, Grown } from './grown';
import type { Lay } from './jigsaw';

/** On the chest, and in front of the pet: held upright, held sideways. */
const WORN = 0.5, UPRIGHT = { y: 0.34, size: 1.95 }, LYING = { y: 0.34, size: 1.8 }, FAR = 0.58;
const TILT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.12);
/** Half its height. */
const HALF = 0.16;
/** The ground the gaps are cut in lies so high over its back: under it, out of sight, is Quack. */
const GROUND = 0.0212;
/** 0 .. 1 of the mending: the pieces are one, the lid opens, and shuts again. */
const ONE = 0.09, OPEN = [0.14, 0.32], SHUT = [0.7, 0.82];
/** How far the lid turns, and how far the heart makes room for it. */
const WIDE = -2.5, ASIDE = 0.15;
/** The ribbon it hangs on, in the rest pose: half as thick, and so far over the skin in front and at the sides. */
const RIBBON = 0.01, OVER = [0.045, 0.012];

const X = new Vector3();
const Y = new Vector3();
const Z = new Vector3();
const M = new Matrix4();

/** Around the neck, and in front down to `low`. */
function ribbon(pet: Pet, low: number): Mesh<BufferGeometry, MeshStandardMaterial> {
  const neck = pet.toRest('body', pet.skel.collar.getWorldPosition(new Vector3())), path: Vector3[] = [];
  for (let i = 0; i < 18; i++) {
    const turn = (i / 18) * Math.PI * 2, out = new Vector3(Math.sin(turn), 0, Math.cos(turn)), side = clamp(Math.acos(out.z) / 1.2);
    const on = pet.drape(new Vector3(neck.x + out.x * 0.2, lerp(low, neck.y, side), neck.z + out.z * 0.2), out);
    path.push(on.point.addScaledVector(on.normal, lerp(OVER[0], OVER[1], side)));
  }
  const mesh = new Mesh<BufferGeometry, MeshStandardMaterial>(new TubeGeometry(new CatmullRomCurve3(path, true), 54, RIBBON, 5, true), new MeshStandardMaterial({ color: '#b23a8f', roughness: 0.55 }));
  mesh.geometry.applyMatrix4(pet.boneInverse('body'));
  pet.skel.bones.body.add(mesh);
  return mesh;
}

export class Locket extends Grown {
  readonly lay: readonly [Lay, Lay] = [{ size: 1.5, top: -0.5, low: -0.74, rows: 2 }, { size: 1.55, top: -0.2, low: -0.44 }];
  readonly heals = { sec: 3.4, joy: ONE, free: 0.86 };
  protected readonly back = 0.83;
  private readonly c: Care;
  private readonly a: Ailment;
  private readonly lid: Mesh;
  private readonly ground: Mesh;
  private readonly ribbon: ReturnType<typeof ribbon>;
  private open = 0;

  constructor(c: Care, a: Ailment, names: readonly string[], spare?: string) {
    super(c.stage.scene, names.map((n) => new Chip(n, propGeometry(n), n === spare ? null : propPlace(n), GROUND + 0.001)), new Color('#a5376a'), new Color('#ffb01f'));
    this.c = c;
    this.a = a;
    const lid = propPart('heart_whole', 'lid')!;
    this.lid = new Mesh(lid.geo, propMaterial);
    this.lid.position.copy(lid.at);
    this.lid.visible = false;
    // The ground of the gaps is the lid itself, pressed flat: of it only the golden rim and lines along the cracks can be seen.
    this.ground = new Mesh(lid.geo, propMaterial);
    this.ground.position.set(lid.at.x, lid.at.y, GROUND - 0.0003);
    this.ground.scale.set(1, 1, 0.01);
    this.group.add(makeProp('heart_whole'), this.lid, this.ground);
    this.ribbon = ribbon(c.pet, a.point.y + HALF * WORN * 0.6);
    this.group.traverse((o) => { o.frustumCulled = false; });
  }

  protected get shown(): boolean {
    return !this.a.unseen && !this.a.asleep;
  }

  protected home(at: Vector3, turn: Quaternion): number {
    const { a, c } = this;
    c.pet.normalToWorld(a.bone, a.normal, Z);
    X.set(1, 0, 0).addScaledVector(Z, -Z.x).normalize();
    turn.setFromRotationMatrix(M.makeBasis(X, Y.crossVectors(Z, X), Z));
    a.seat(c.pet, at);
    return WORN * Math.max(0.001, ease.back(a.shown));
  }

  protected front(at: Vector3, turn: Quaternion): number {
    const lay = this.c.stage.landscape ? LYING : UPRIGHT;
    at.set(this.open * ASIDE * lay.size, lay.y, FAR);
    turn.copy(TILT);
    return lay.size;
  }

  move(dt: number, out: boolean, whole: number): void {
    super.move(dt, out, whole);
    this.ribbon.visible = this.shown;
  }

  top(lying: boolean): number {
    const { y, size } = lying ? LYING : UPRIGHT;
    return y + HALF * size + 0.02;
  }

  mend(k: number): void {
    const { c } = this, was = this.open, light = Math.sin(clamp(k / (ONE * 1.8)) * Math.PI), one = k >= ONE;
    this.lid.visible = one;
    this.ground.visible = this.holes.visible = !one;
    for (const b of this.bodies) {
      if (one) b.show(false);
      else b.lit(light);
    }
    this.open = ease.back(clamp((k - OPEN[0]) / (OPEN[1] - OPEN[0]))) * (1 - ease.inOut(clamp((k - SHUT[0]) / (SHUT[1] - SHUT[0]))));
    this.lid.rotation.y = WIDE * this.open;
    if (k >= 1) return;
    if (was <= 0.02 && this.open > 0.02 && k < SHUT[0]) c.audio.click(3);
    if (was < 0.6 && this.open >= 0.6) this.hello();
    if (was > 0.02 && this.open <= 0.02) c.audio.click(1);
  }

  /** There is Quack! */
  private hello(): void {
    const { c } = this;
    this.heart(X);
    X.z += 0.1;
    c.audio.quack('Quack');
    c.sprites.sparkle(X, 14, 0.2);
    c.sprites.hearts(X, 7);
    c.pet.do('giggle', X);
  }

  dispose(): void {
    super.dispose();
    this.ribbon.removeFromParent();
    this.ribbon.geometry.dispose();
    this.ribbon.material.dispose();
  }
}
