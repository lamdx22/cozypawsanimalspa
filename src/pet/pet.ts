// One living pet: skeleton, face, springs, moods and reactions. Rules live elsewhere; this only acts.
import {
  Box3, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Quaternion, Raycaster, SRGBColorSpace,
  Triangle, Vector3,
} from 'three';
import type { Intersection, ShaderMaterial } from 'three';
import type { Coat } from '../data/coats';
import type { PartId, PetId } from '../data/levels';
import type { Species } from '../data/species';
import { BALANCE as B } from '../data/balance';
import { clamp, damp, lerp, rand, Spring } from '../core/tween';
import { BathField, bathAttribute } from './bath';
import { Shine } from './shine';
import { Stain } from './stain';
import { makeDetailMaterial, type DetailUniforms } from './details';
import { shellsFor } from './hide';
import { DUST, FUR_BONES, makeFurMaterial, MAX_SPOTS, type FurUniforms, type Part } from './fur';
import { BONES, freeShells, LIDS, shellGeometry, type BoneId, type PetModel, type PetSkeleton } from './model';
import { Nap } from './nap';
import { shornOf } from './shorn';
import { Spines, spineNear } from './spines';
import { Trim } from './trim';
import { MAX_WOUNDS, turnWounds, Wound, WoundSheet, type WoundKind } from './wound';

/** What is being done to it right now. The first four react to the part under the finger. */
export type Hold = 'none' | 'scrub' | 'rinse' | 'dry' | 'pet' | 'pull' | 'dab' | 'soothe' | 'cool' | 'measure' | 'listen' | 'tickle' | 'watch' | 'wince' | 'pour' | 'breathe';
export type Act = 'relief' | 'shake' | 'wrong' | 'flinch' | 'hop' | 'hello' | 'startle' | 'proud' | 'giggle' | 'sneeze' | 'shiver' | 'gulp' | 'wriggle' | 'stamp' | 'cough' | 'sigh';
export type Stage = 'normal' | 'treat' | 'glad' | 'win' | 'lose';

export interface SkinHit {
  bone: BoneId;
  /** World point and normal on the skin. */
  point: Vector3;
  normal: Vector3;
}

/** One leg as a stick, in the rest pose: from the joint to the far end of the paw. */
export interface Limb { bone: BoneId; from: Vector3; axis: Vector3; length: number }

/** A place on the skin in the rest pose. */
export interface SkinSpot { bone: BoneId; point: Vector3; normal: Vector3 }

type Zone = 'head' | 'ear' | 'belly' | 'arm' | 'leg';

/** One coat of every make that has been on the stage: as long as it lives its shader stays built, and the next pet with the
 * same needs does not have to wait for it. */
const KEPT = new Map<string, ShaderMaterial>();

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
/** Part of a jump that is spent in the air; the rest is landing. */
const AIRBORNE = 0.74;
/** How a sore leg is pulled up, in radians: 20 degrees, and a little towards the body. */
const SORE = { up: 0.35, in: 0.08 };
/** One bow and the sitting up after it. */
const BOW_SEC = 2.5;
const ACT_SEC: Record<Act, number> = {
  relief: 0.7, shake: 0.8, wrong: 0.7, flinch: 0.45, hop: 0.6, hello: 1.1, startle: 0.8, proud: 1, giggle: 0.7, sneeze: 0.85, shiver: 0.5, gulp: 1.1, wriggle: 0.8, stamp: 1, cough: 0.95, sigh: 2,
};

/** From the middle of the head to where the left ear would be. Straight ahead of an ear is the middle of the face. */
const TEMPLE: readonly [number, number, number] = [0.62, 0.62, 0.48];

/** "No": one swing of the head to each side of straight ahead, this far. Both eyes show all the time. */
const NO_YAW = 22 * DEG;

/** Resting faces by comfort (GDD section 8), saddest first. */
const MOODS = [
  { lid: 40, brow: -22, raise: 0, mouth: 'sad', pitch: 11, ears: 1, wag: 0, wagHz: 0, sway: 0, down: 0.5, breath: 1.4 },
  { lid: 28, brow: -16, raise: 0, mouth: 'sad', pitch: 6, ears: 0.6, wag: 0, wagHz: 0, sway: 0.2, down: 0.35, breath: 0.8 },
  { lid: 8, brow: 0, raise: 0, mouth: 'smile', pitch: 0, ears: 0, wag: 0.22, wagHz: 1.6, sway: 0.5, down: 0, breath: 1 },
  { lid: 0, brow: 4, raise: 0.012, mouth: 'open', pitch: -3, ears: -0.25, wag: 0.42, wagHz: 3.2, sway: 1, down: 0, breath: 1.15 },
] as const;
const MOOD_AT = [0.25, 0.55, 0.8];
/** The two happy ones while something still hurts: brave, but no smile. */
const BRAVE = [
  { lid: 16, brow: -10, raise: 0, mouth: 'sad', pitch: 3, ears: 0.35, wag: 0.08, wagHz: 1.2, sway: 0.3, down: 0.15, breath: 0.9 },
  { lid: 8, brow: -7, raise: 0.004, mouth: 'sad', pitch: 0, ears: 0.15, wag: 0.16, wagHz: 1.6, sway: 0.5, down: 0.05, breath: 1 },
] as const;

const FACE = BONES.filter((name) => /^(eye|lid|brow|nose|mouth)/.test(name));

const V = new Vector3();
const V2 = new Vector3();
const Q = new Quaternion();
const M = new Matrix4();
const ZERO = new Matrix4().makeScale(0, 0, 0);
const SMILES = [BONES.indexOf('eyeHappy_L'), BONES.indexOf('eyeHappy_R')];
/** A lid comes down this far, degrees. Bare all the way down it looks like an empty socket: from there on a line says that the eye is shut. A blink is too short for that. */
const LID_LOW = 62;

export class Pet {
  /** Place this in the scene. */
  readonly group = new Group();
  readonly skel: PetSkeleton;
  readonly model: PetModel;
  readonly nature: Species;
  /** Its coat, or what is under the wool of a pet that is shorn in this level: what a wound lies on. */
  readonly body: BufferGeometry;
  readonly fur: Mesh<BufferGeometry, ShaderMaterial>;
  readonly face: Mesh;
  readonly furU: FurUniforms;
  readonly faceU: DetailUniforms;
  stage: Stage = 'normal';
  hold: Hold = 'none';
  /** World point the pet reacts to while held: the finger, or where the pull comes from. */
  readonly holdAt = new Vector3();
  /** World point it watches; null looks at the player. */
  gaze: Vector3 | null = null;
  /** 0..1 how close the treat is. */
  hunger = 0;
  /** 1 moves freely, lower while a finger rests on it. */
  calm = 1;
  /** Part of the pet under the finger. */
  zone: BoneId | null = null;
  /** Height above the seat while it jumps in or out. */
  air = 0;
  /** 0..1 how wide the mouth opens for a spoon. */
  gape = 0;
  /** Something sits over its head: there is no face to see, and it feels its way about. */
  blind = false;
  /** The front legs may feel about in the dark: not one that is being cared for. */
  readonly feels = { left: true, right: true };
  /** 0..1 it is cold and shivers all the time. */
  cold = 0;
  /** 0..1 how full its lungs are, for a breath one can see and time; null: it breathes by itself. */
  lungs: number | null = null;
  /** 0..1 its spines stand on end; sinks by itself. */
  bristle = 0;
  /** These two paws are held fast. */
  fixed: 'arm' | 'leg' | null = null;
  /** An ear in somebody's hand: `on` 0..1, turned round z by `turn` and forward by `lean`, radians. */
  readonly lugs = { ear_L: { on: 0, turn: 0, lean: 0 }, ear_R: { on: 0, turn: 0, lean: 0 } };
  /** Things in front of the coat a finger or a stream of water meets first: a bucket, a block of ice. */
  readonly solids: Mesh[] = [];
  /** Sore eyes keep shutting, in a steady beat so a drop can be timed. */
  soreEyes = false;
  /** Seconds the eyes stay shut after a drop went in. */
  wince = 0;
  private eyeT = 0;
  /** Eyes shut tight or asleep, no smile: 0 not at all, up to 0.5 the lids come down, from there on the line bends. */
  private shut = 0;
  /** That line is the smiling one of the other eye, turned over. Left, right: the space around the eye, the way back into it, and the way into it for the line of the other eye. */
  private readonly droop: { out: Matrix4; back: Matrix4; into: Matrix4 }[];
  /** 1: the hair around its eyes is too light for the pale lashes of a black patch. */
  private inkLash = 0;
  private ink = 0;
  /** Wound round with vines: arms and feet cannot do much. */
  tied = false;
  /** A sore leg it keeps off the ground. */
  sparing: BoneId | null = null;
  readonly id: PetId;
  /** Middle of the tummy in the rest pose. */
  readonly belly: Vector3;
  /** A part starts to enjoy the bath. */
  onFeel?: (zone: Zone, how: Hold) => void;

  private readonly rest: Matrix4[];
  private readonly home = new Map<Object3D, { p: Vector3; q: Quaternion }>();
  private readonly earUp: boolean;
  /** How the left ear hangs when it is saddest, radians; null for ears that hang anyway. */
  private readonly earSad: readonly [x: number, y: number, z: number] | null;
  /** The head is not always in the middle. */
  private readonly headX: number;
  /** How much steeper its sad brows are than those of a soft toy. */
  private readonly slant: number;
  /** The same for the brows of an act: soft toys take those as they are written. */
  private readonly bend: number;
  /** How far the eyes sit above the head's pivot. */
  private readonly eyeUp: number;
  private mood = 1;
  private moodMix = { lid: 28, brow: -12, raise: 0, pitch: 6, ears: 0.6, wag: 0, sway: 0.2, down: 0.35, breath: 0.8 };
  private act: Act | null = null;
  private actT = 0;
  private readonly actFrom = new Vector3();
  private t = rand(0, 50);
  private wagPhase = 0;
  private blinkAt = rand(1, 3);
  private blinkT = 1;
  private twitchAt = rand(3, 6);
  private twitchT = 1;
  private twitchSide = 1;
  private glanceLeft = 0;
  private readonly glanceTo = new Vector3();
  /** 0..1 how far the whole head goes with a glance, and where that is heading. */
  private deep = 0;
  private deepTo = 0;
  private readonly idleLook = { x: 0, y: 0, tx: 0, ty: 0, next: 2 };
  private happyL = 0;
  private happyR = 0;
  private lidL = 28;
  private lidR = 28;
  private readonly sp = {
    yaw: new Spring(0, 90, 13), pitch: new Spring(0, 90, 13), roll: new Spring(0, 80, 11),
    leanX: new Spring(0, 70, 10), leanZ: new Spring(0, 70, 10), squash: new Spring(0, 220, 13), hop: new Spring(0, 160, 16),
    earL: new Spring(0, 95, 7), earR: new Spring(0, 95, 7), earFL: new Spring(0, 95, 7), earFR: new Spring(0, 95, 7),
    armL: new Spring(0, 90, 11), armR: new Spring(0, 90, 11), tail: new Spring(0, 120, 9),
  };
  private lastRoll = 0;
  private lastYaw = 0;
  /** Where the head was turned when the current act began. */
  private yawFrom = 0;
  private mouthNow: 'smile' | 'open' | 'sad' = 'sad';
  private mouthPop = 1;
  private spots = 0;
  private readonly feel = { zone: null as Zone | null, side: 1, how: 'none' as Hold, amt: 0, t: 0, on: false, off: 0 };
  private spare = 0;
  private readonly bathAttr: BufferAttribute;
  /** How the hair lies: pressed flat, combed, where foam may stand. */
  readonly nap: Nap;
  readonly spines: Spines | null;
  private trim: Trim | null = null;
  private field: BathField | null = null;
  private readonly wounds: WoundSheet;
  /** Hair over the left and the right eye. */
  /** There is dust or water on the coat, or will be. */
  private lidsGo = false;
  private lidHair: [number[], number[]] | null = null;
  private readonly shown = new Set<BoneId>();

  constructor(id: PetId, model: PetModel, coat: Coat, nature: Species, shells: number, shorn = false) {
    this.id = id;
    this.nature = nature;
    this.model = model;
    this.body = shorn ? shornOf(model) : model.fur;
    this.skel = model.skeleton();
    this.group.add(this.skel.root);
    this.rest = model.invRest.map((m) => m.clone().invert());
    this.droop = SMILES.map((i, side) => {
      const at = new Vector3().setFromMatrixPosition(this.rest[i]), out = at.clone().sub(V.setFromMatrixPosition(this.rest[BONES.indexOf(side ? 'eye_R' : 'eye_L')])).normalize();
      const right = new Vector3(0, 1, 0).cross(out).normalize(), frame = new Matrix4().makeBasis(right, out.clone().cross(right), out).setPosition(at), back = frame.clone().invert();
      const mirror = new Matrix4().makeScale(-1, 1, 1).setPosition(at.x + this.rest[SMILES[1 - side]].elements[12], 0, 0);
      return { out: frame, back, into: back.clone().multiply(mirror) };
    });
    this.bend = nature.sad ? nature.sad.brow / MOODS[0].brow : 1;
    this.slant = nature.sad ? this.bend : nature.brow;
    if (nature.sad) {
      const { bold = 1, pout = 0 } = nature.sad, b = this.skel.bones;
      b.brow_L.scale.setScalar(bold);
      b.brow_R.scale.setScalar(bold);
      b.mouth_sad.rotation.x = pout * DEG;
    }
    this.eyeUp = this.rest[BONES.indexOf('eye_L')].elements[13] - this.rest[BONES.indexOf('head')].elements[13];
    for (const name of BONES) {
      const o = this.skel.bones[name];
      this.home.set(o, { p: o.position.clone(), q: o.quaternion.clone() });
    }
    this.wounds = new WoundSheet(this.body);
    const furMat = makeFurMaterial(this.wounds.map, this.wounds.left, model.fur);
    const faceMat = makeDetailMaterial();
    this.furU = furMat.uniforms;
    this.faceU = faceMat.uniforms;
    if (model.hide === 'skin') this.faceU.uLidHair.value = 0;
    this.bathAttr = bathAttribute(model.fur);
    this.nap = new Nap(model, this.body);
    shells = shellsFor(model.hide, shells);
    this.fur = new Mesh(shellGeometry(model.fur, shells, this.own()), furMat);
    this.face = new Mesh(model.detail, faceMat);
    this.fur.frustumCulled = this.face.frustumCulled = false;
    this.fur.renderOrder = 1;
    this.furU.uShells.value = shells;
    // The drawn meshes follow the bones, not their own place in the tree.
    this.fur.matrixAutoUpdate = this.face.matrixAutoUpdate = false;
    this.group.add(this.fur, this.face);
    this.spines = model.spines ? new Spines(model.spines, this.furU, this.bathAttr) : null;
    if (this.spines) this.group.add(this.spines.mesh);
    this.setCoat(coat);
    const ear = this.skel.skin.ear_L?.[0];
    if (ear) {
      ear.geometry.computeBoundingBox();
      this.earUp = ear.geometry.boundingBox!.getCenter(V).y > 0;
    } else this.earUp = true;
    const face = nature.sad;
    this.earSad = face?.ear.some((v) => v !== 0) ? [face.ear[0] * DEG, face.ear[1] * DEG, face.ear[2] * DEG] : this.earUp ? [0.12, 0, -0.42] : null;
    this.headX = this.rest[BONES.indexOf('head')].elements[12];
    this.faceU.uEyeL.value.y = (this.rest[BONES.indexOf('eye_L')].elements[12] + this.rest[BONES.indexOf('eye_R')].elements[12]) / 2;
    if (face) for (const name of ['lid', 'brow', 'ear'] as const) this.skel.bones[`${name}_L`].rotation.order = this.skel.bones[`${name}_R`].rotation.order = 'YZX';
    this.belly = this.place('body', [0, -0.1, 1]).point;
    this.update(0.0001);
  }

  setCoat(c: Coat): void {
    this.furU.uBase.value.set(c.base);
    this.furU.uSecond.value.set(c.second);
    this.furU.uAccent.value.set(c.accent);
    this.faceU.uIris.value.set(c.iris);
    const dust = c.dust ? new Color(c.dust) : null, [r, g, b] = dust ? [dust.r, dust.g, dust.b] : DUST;
    this.furU.uDust.value.set(r, g, b, this.furU.uDust.value.w);
    this.faceU.uLidDust.value.set(r, g, b, this.faceU.uLidDust.value.w);
    // Dark brown eyes read as black holes on a phone: lift them, keep the hue.
    const iris = this.faceU.uIris.value, light = Math.max(iris.r, iris.g, iris.b);
    if (light < 0.22) iris.multiplyScalar(0.22 / light);
    this.faceU.uLid.value.set(c.base).multiplyScalar(0.92);
    this.faceU.uLid2.value.set(c.second).multiplyScalar(0.92);
    const { r: r2, g: g2, b: b2 } = this.faceU.uLid2.value;
    this.inkLash = r2 * 0.21 + g2 * 0.72 + b2 * 0.07 > 0.06 ? 1 : 0;
    // Brows: a dark take on the coat, always readable against it.
    const dark = new Color(c.second).lerp(new Color('#4a2c20'), 0.72);
    this.faceU.uBrow.value.copy(dark);
    this.faceU.uBase.value.set(c.base);
    this.faceU.uSecond.value.set(c.second);
    this.faceU.uAccent.value.set(c.accent);
    // A tuft of hair instead of a drawn line: hardly darker than the coat around it.
    if (this.nature.sad) {
      const tuft = this.faceU.uBrow.value.set(c.base).lerp(new Color(c.second), this.model.brow[0]).lerp(new Color(c.accent), this.model.brow[1]);
      const black = Math.max(tuft.r, tuft.g, tuft.b) < 0.1; // there only lighter hair shows
      tuft.lerp(dark, 0.35).multiplyScalar(this.nature.sad.ink === undefined ? 1 : black ? 2.4 : this.nature.sad.ink);
    }
  }

  /** What only this pet has on its coat; the rest of the mesh is shared by its kind. */
  private own(): Record<string, BufferAttribute> {
    return { aBath: this.bathAttr, aNap: this.nap.attr, aWound: this.wounds.near, ...(this.trim && { aTrim: this.trim.attr }) };
  }

  setShells(most: number): void {
    const n = shellsFor(this.model.hide, most);
    const old = this.fur.geometry;
    this.fur.geometry = shellGeometry(this.model.fur, n, this.own());
    freeShells(old, this.fur.geometry);
    this.furU.uShells.value = n;
  }

  /** The coat has this on it, or will have. While the level is being built that is free; later on its shader is built anew. */
  use(part: Part): void {
    const m = this.fur.material;
    if (part in m.defines) return;
    m.defines[part] = '';
    m.needsUpdate = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    freeShells(this.fur.geometry, this.model.fur);
    this.group.traverse((o) => {
      if (o instanceof InstancedMesh) o.dispose();
      if (o instanceof Mesh && o.geometry.userData.own) o.geometry.dispose();
    });
    const kind = Object.keys(this.fur.material.defines).sort().join();
    if (KEPT.has(kind)) this.fur.material.dispose();
    else KEPT.set(kind, this.fur.material);
    this.wounds.dispose();
    this.spines?.dispose();
    (this.face.material as ShaderMaterial).dispose();
  }

  /** Dirt, soap and water on the coat; made on first use, most pets never need it. */
  get bath(): BathField {
    if (!this.field) this.use('DIRT');
    this.lidsGo = true;
    return (this.field ??= new BathField(this.model.fur, this.bathAttr, this.nap, this.rest[BONES.indexOf('eye_L')].elements[13]));
  }

  /** One part is dirty, the rest is not. A pet has no more than one of these, and none that also gets a bath: they share the
   * same dust and the same water. */
  stain(part: BoneId, from: Vector3, color: string, grit: boolean): Stain {
    this.use('DIRT');
    const c = new Color(color);
    this.furU.uStain.value.set(c.r, c.g, c.b, 1);
    this.furU.uDust.value.w = grit ? 1 : 0;
    this.faceU.uLidDust.value.set(c.r, c.g, c.b, 0.8);
    this.lidsGo = true;
    return new Stain(this.model.fur, this.bathAttr, part, from, this.rest[BONES.indexOf('eye_L')].elements[13], grit);
  }

  /** A shell that has lost its shine, all of it. */
  shine(): Shine {
    this.use('DIRT');
    this.furU.uDull.value.set(1, 0);
    return new Shine(this.model.fur, this.bathAttr);
  }

  /** How much of the hair has been cut, corner by corner; made on first use. */
  get shear(): Trim {
    if (!this.trim) {
      this.use('TRIM');
      this.trim = new Trim(this.model.fur);
      this.fur.geometry.setAttribute('aTrim', this.trim.attr);
    }
    return this.trim;
  }

  /** The lids are as dusty and as wet as the hair next to them. */
  private wetLids(): void {
    this.lidHair ??= [this.hairOver('eye_L'), this.hairOver('eye_R')];
    const coat = this.bathAttr.array as Uint8Array, v = this.faceU.uLidCoat.value;
    this.lidHair.forEach((hairs, side) => {
      let dust = 0, wet = 0;
      for (const i of hairs) {
        dust += coat[i * 4];
        wet += coat[i * 4 + 2];
      }
      const n = 255 * Math.max(1, hairs.length);
      v.setComponent(side * 2, dust / n);
      v.setComponent(side * 2 + 1, smooth((wet / n - 0.3) / 0.25));
    });
  }

  private hairOver(eye: 'eye_L' | 'eye_R'): number[] {
    const pos = this.model.fur.getAttribute('position'), tag = this.model.fur.getAttribute('aBone'), head = BONES.indexOf('head');
    const at = this.place(eye, [0, 0, 1]).point, out: number[] = [];
    for (let i = 0; i < pos.count; i++) if (tag.getX(i) === head && pos.getY(i) > at.y && V.fromBufferAttribute(pos, i).distanceTo(at) < this.model.eye * 1.9) out.push(i);
    return out;
  }

  boneIndex(bone: BoneId): number {
    return BONES.indexOf(bone);
  }

  /** From the rest pose into a bone's own space. */
  boneInverse(bone: BoneId): Matrix4 {
    return this.model.invRest[BONES.indexOf(bone)];
  }

  // ---- skin ----------------------------------------------------------------------------------------------------

  private readonly hits: Intersection[] = [];

  /** Nearest skin point under a ray, on any part or only on `part`. */
  raycast(ray: Raycaster, part?: BoneId): SkinHit | null {
    this.hits.length = 0;
    for (const name of part ? [part] : BONES) {
      const list = this.skel.skin[name];
      if (list) for (const m of list) m.raycast(ray, this.hits);
    }
    if (!part) for (const m of this.solids) if (m.visible) m.raycast(ray, this.hits);
    let best: Intersection | null = null;
    for (const h of this.hits) if (!best || h.distance < best.distance) best = h;
    if (!best) return null;
    let o: Object3D | null = best.object;
    while (o && !this.home.has(o)) o = o.parent;
    const bone = (o ? o.name : 'body') as BoneId;
    return {
      bone,
      point: best.point.clone(),
      normal: best.face!.normal.clone().transformDirection(best.object.matrixWorld),
    };
  }

  /** The part itself, or the one it would sit on: a turtle has no ears, but a level may still name them. */
  part(id: PartId): PartId {
    return id.startsWith('eye') || this.skel.skin[id] ? id : id.startsWith('ear') ? 'head' : 'body';
  }

  /** Where a direction from the middle of a part leaves the skin, in the rest pose (LEVELS.md, "Cach doc du lieu"). */
  place(part: PartId, dir: readonly [number, number, number]): { point: Vector3; normal: Vector3; missed: boolean } {
    const on = this.part(part);
    if (on === 'head' && part !== on) dir = part === 'ear_L' ? TEMPLE : [-TEMPLE[0], TEMPLE[1], TEMPLE[2]];
    part = on;
    const pos = this.model.fur.getAttribute('position'), bone = this.model.fur.getAttribute('aBone');
    const index = this.model.fur.index!;
    const b = BONES.indexOf(part);
    if (part === 'eye_L' || part === 'eye_R') return { point: new Vector3().setFromMatrixPosition(this.rest[b]).add(V.set(0, 0, this.model.eye)), normal: new Vector3(0, 0, 1), missed: false };
    const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9);
    for (let i = 0; i < pos.count; i++) {
      if (bone.getX(i) !== b) continue;
      V.fromBufferAttribute(pos, i);
      lo.min(V);
      hi.max(V);
    }
    const c = lo.add(hi).multiplyScalar(0.5);
    const d = new Vector3(...dir).normalize();
    const ray = new Raycaster(c.clone().addScaledVector(d, 2), d.clone().negate()).ray;
    let best = Infinity;
    const point = new Vector3(), normal = new Vector3(), own = this.body.getAttribute('position'), out = this.body.getAttribute('normal');
    const A = new Vector3(), B = new Vector3(), C = new Vector3(), H = new Vector3();
    for (let i = 0; i < index.count; i += 3) {
      const ia = index.getX(i), ib = index.getX(i + 1), ic = index.getX(i + 2);
      if (bone.getX(ia) !== b) continue;
      A.fromBufferAttribute(pos, ia);
      B.fromBufferAttribute(pos, ib);
      C.fromBufferAttribute(pos, ic);
      if (!ray.intersectTriangle(A, B, C, true, H)) continue;
      const dist = H.distanceTo(ray.origin);
      if (dist >= best) continue;
      best = dist;
      point.copy(H);
      if (this.body !== this.model.fur && Triangle.getBarycoord(H, A, B, C, V2)) {
        // Shot at the wool, as the levels are written, and from there to the skin that lies under it.
        point.fromBufferAttribute(own, ia).multiplyScalar(V2.x).addScaledVector(V.fromBufferAttribute(own, ib), V2.y).addScaledVector(V.fromBufferAttribute(own, ic), V2.z);
      }
      normal.fromBufferAttribute(out, ia).add(V.fromBufferAttribute(out, ib)).add(V.fromBufferAttribute(out, ic)).normalize();
    }
    if (best < Infinity) return { point, normal, missed: false };
    for (let i = 0; i < pos.count; i++) {
      if (bone.getX(i) !== b) continue;
      const dist = ray.distanceSqToPoint(V.fromBufferAttribute(pos, i));
      if (dist < best) {
        best = dist;
        point.fromBufferAttribute(own, i);
        normal.fromBufferAttribute(out, i);
      }
    }
    return { point, normal, missed: true };
  }

  /** The spine nearest to a rest-pose place, or null on a pet that has none there. */
  spine(bone: BoneId, at: Vector3): { root: Vector3; tip: Vector3 } | null {
    return this.model.spines && spineNear(this.model.spines, BONES.indexOf(bone), at);
  }

  /** A place the model has marked on its body, in the rest pose: +z is out of the skin. */
  mark(name: string): Matrix4 {
    const o = this.skel.root.getObjectByName(name);
    if (!o) throw new Error(`${this.id}.glb has no ${name}`);
    o.updateMatrix();
    return this.rest[BONES.indexOf('body')].clone().multiply(o.matrix);
  }

  spotAt(mark: string): SkinSpot & { missed: boolean } {
    const m = this.mark(mark);
    return { bone: 'body', point: new Vector3().setFromMatrixPosition(m), normal: new Vector3().setFromMatrixColumn(m, 2).normalize(), missed: false };
  }

  /** Rest-pose point to where it is now, in the world. */
  toWorld(bone: BoneId, rest: Vector3, out = new Vector3()): Vector3 {
    const i = BONES.indexOf(bone);
    return out.copy(rest).applyMatrix4(this.model.invRest[i]).applyMatrix4(this.skel.bones[bone].matrixWorld);
  }

  normalToWorld(bone: BoneId, rest: Vector3, out = new Vector3()): Vector3 {
    const i = BONES.indexOf(bone);
    return out.copy(rest).transformDirection(this.model.invRest[i]).transformDirection(this.skel.bones[bone].matrixWorld);
  }

  /** Height of the eyes in the rest pose. */
  get eyes(): number {
    return this.rest[BONES.indexOf('eye_L')].elements[13];
  }

  /** World point on a bone back to the rest pose, the space spots live in. */
  toRest(bone: BoneId, world: Vector3, out = new Vector3()): Vector3 {
    const i = BONES.indexOf(bone);
    return out.copy(world).applyMatrix4(M.copy(this.skel.bones[bone].matrixWorld).invert()).applyMatrix4(this.rest[i]);
  }

  /** Fix a prop to the skin: +Y of the prop points out along the normal. */
  attach(bone: BoneId, prop: Object3D, restPoint: Vector3, restNormal: Vector3, spin = 0): void {
    const i = BONES.indexOf(bone);
    const inv = this.model.invRest[i];
    this.skel.bones[bone].add(prop);
    prop.position.copy(restPoint).applyMatrix4(inv);
    V.copy(restNormal).transformDirection(inv);
    prop.quaternion.setFromUnitVectors(V2.set(0, 1, 0), V).multiply(Q.setFromAxisAngle(V2, spin));
  }

  /** The skin around a rest-pose point, looked for along its normal: where a dot of cream or a red patch really lies. */
  drape(at: Vector3, normal: Vector3): SkinSpot {
    const pos = this.body.getAttribute('position'), nor = this.body.getAttribute('normal'), bone = this.body.getAttribute('aBone');
    const index = this.body.index!, tail = BONES.indexOf('tail');
    const ray = new Raycaster(at.clone().addScaledVector(normal, 0.25), normal.clone().negate()).ray;
    const A = new Vector3(), B = new Vector3(), C = new Vector3(), H = new Vector3();
    const out: SkinSpot = { bone: 'body', point: at.clone(), normal: normal.clone() };
    let best = 0.5;
    for (let i = 0; i < index.count; i += 3) {
      const ia = index.getX(i);
      if (bone.getX(ia) === tail || bone.getX(ia) >= LIDS) continue;
      A.fromBufferAttribute(pos, ia);
      if (A.distanceToSquared(at) > 0.09) continue;
      B.fromBufferAttribute(pos, index.getX(i + 1));
      C.fromBufferAttribute(pos, index.getX(i + 2));
      if (!ray.intersectTriangle(A, B, C, true, H)) continue;
      const d = H.distanceTo(ray.origin);
      if (d >= best) continue;
      best = d;
      out.point.copy(H);
      out.normal.fromBufferAttribute(nor, ia).add(V.fromBufferAttribute(nor, index.getX(i + 1))).add(V.fromBufferAttribute(nor, index.getX(i + 2))).normalize();
      out.bone = BONES[bone.getX(ia)];
    }
    return out;
  }

  /** Room a part takes up in the rest pose. */
  bounds(bone: BoneId): Box3 {
    const pos = this.body.getAttribute('position'), tag = this.body.getAttribute('aBone'), b = BONES.indexOf(bone), out = new Box3();
    for (let i = 0; i < pos.count; i++) if (tag.getX(i) === b) out.expandByPoint(V.fromBufferAttribute(pos, i));
    return out;
  }

  /** The same of what lies lower than `y`: empty when it does not reach down that far. */
  lowest(bone: BoneId, y: number): Box3 {
    const pos = this.model.fur.getAttribute('position'), tag = this.model.fur.getAttribute('aBone'), b = BONES.indexOf(bone), out = new Box3();
    for (let i = 0; i < pos.count; i++) if (tag.getX(i) === b && pos.getY(i) < y) out.expandByPoint(V.fromBufferAttribute(pos, i));
    return out;
  }

  limb(bone: BoneId): Limb {
    const pos = this.model.fur.getAttribute('position'), tag = this.model.fur.getAttribute('aBone'), b = BONES.indexOf(bone);
    const from = new Vector3().setFromMatrixPosition(this.rest[b]), tip = from.clone();
    let far = 0;
    for (let i = 0; i < pos.count; i++) {
      if (tag.getX(i) !== b) continue;
      const d = V.fromBufferAttribute(pos, i).distanceToSquared(from);
      if (d <= far) continue;
      far = d;
      tip.copy(V);
    }
    const axis = tip.sub(from), length = Math.max(0.01, axis.length());
    return { bone, from, axis: axis.divideScalar(length), length };
  }

  /** A patch of mud, baked-on dirt (`color` says what it is made of), tangle or sore skin; returns the setter for its amounts, 0..1 each. */
  addSpot(rest: Vector3, radius: number, color?: string): (mud: number, crust: number, tangle: number, sore?: number) => void {
    const i = this.spots;
    if (i >= MAX_SPOTS) return () => {};
    this.spots++;
    this.furU.uSpot.value[i].set(rest.x, rest.y, rest.z, radius);
    if (color) {
      const c = new Color(color);
      this.furU.uSpotCol.value[i].set(c.r, c.g, c.b, 1);
    }
    this.furU.uSpotCount.value = this.spots;
    const amt = this.furU.uSpotAmt.value[i].set(0, 0, 0, 0);
    return (mud, crust, tangle, sore = 0) => {
      if (mud > 0 || crust > 0) this.use('DIRT');
      if (tangle > 0) this.use('KNOT');
      amt.set(mud, crust, tangle, sore);
    };
  }

  /** A wound drawn into skin and hair. `axis` lies along it, `fit` is what a thin leg shrinks it to. */
  addWound(bone: BoneId, point: Vector3, normal: Vector3, axis: Vector3, fit: number, kind: WoundKind, art: Uint8Array): Wound | null {
    this.use('WOUND');
    return this.wounds.count < MAX_WOUNDS ? new Wound(this.furU, this.wounds, BONES.indexOf(bone), point, normal, axis, fit, kind, art) : null;
  }

  // ---- acting --------------------------------------------------------------------------------------------------

  /** Comfort 0..1; dropping to a lower mood needs 0.03 more, so the face never flickers on a threshold. */
  setComfort(c: number): void {
    let level = 0;
    for (let i = 0; i < 3; i++) if (c >= MOOD_AT[i] - (this.mood > i ? 0.03 : 0)) level = i + 1;
    this.mood = level;
  }

  /** A wound that hurts is still there: whatever the comfort, the pet does not smile by itself. */
  hurting = false;

  get moodLevel(): number {
    return this.mood;
  }

  do(act: Act, from?: Vector3): void {
    this.act = act;
    this.actT = 0;
    this.yawFrom = this.sp.yaw.x;
    if (from) this.actFrom.copy(from);
    if (act === 'hop' || act === 'relief') this.sp.squash.v -= 2.2;
    if (act === 'relief') this.sp.hop.v += 0.75;
    if (act === 'hop') this.sp.hop.v += 1.25;
    if (act === 'flinch') this.sp.squash.v -= 1.4;
    if (act === 'startle') {
      this.sp.hop.v += 0.7;
      this.sp.squash.v += 1.6;
    }
    if (act === 'proud') this.sp.hop.v += 0.6;
  }

  /** Air blowing over the coat: world direction, strength 0..1, centre and radius. */
  blow(dir: Vector3 | null, strength = 0, at?: Vector3, radius = 0.3): void {
    const w = this.furU.uWind.value;
    if (!dir) {
      w.w = 0;
      return;
    }
    w.set(dir.x, dir.y, dir.z, strength);
    if (at) this.furU.uWindAt.value.set(at.x, at.y, at.z, radius);
  }

  /** The seat is hit: squash and spring back. */
  land(): void {
    this.sp.squash.v -= 3.4;
    this.sp.earFL.v += 5;
    this.sp.earFR.v += 5;
  }

  /** A free ear twitches: 1 the left one, -1 the right one. */
  flick(side: number): void {
    (side > 0 ? this.sp.earL : this.sp.earR).v += 9;
  }

  /** Sore or not, the eyes are open right now. */
  get eyesOpen(): boolean {
    return !this.soreEyes || (this.wince <= 0 && this.eyeT < B.EYE_OPEN_SEC);
  }

  /** Eyes open and not in the middle of a blink: a good moment for a picture. */
  get awake(): boolean {
    return this.eyesOpen && this.blinkT >= 1;
  }

  /** The beat of sore eyes starts with them open. */
  openEyes(): void {
    this.eyeT = this.wince = 0;
  }

  /** Half a second on one part starts its reaction, which lingers a little after the finger has left. */
  private sense(dt: number): void {
    const f = this.feel, touched = this.zone !== null && (this.hold === 'scrub' || this.hold === 'rinse' || this.hold === 'dry');
    const name = this.zone ?? '';
    const zone: Zone | null = !touched ? null : name === 'head' ? 'head' : name.startsWith('ear') ? 'ear' : name.startsWith('arm') ? 'arm' : name.startsWith('leg') ? 'leg' : 'belly';
    const side = name.endsWith('_R') ? -1 : name.endsWith('_L') ? 1 : f.side;
    if (zone && zone === f.zone && this.hold === f.how && side === f.side) {
      f.t += dt;
      f.off = 0;
      if (!f.on && f.t > 0.5) {
        f.on = true;
        this.onFeel?.(zone, f.how);
      }
    } else if ((f.off += dt) > 0.4 || !f.on) {
      f.on = false;
      if (f.amt < 0.05 && zone) {
        f.zone = zone;
        f.side = side;
        f.how = this.hold;
        f.t = 0;
        f.off = 0;
      }
    }
    f.amt += ((f.on ? 1 : 0) - f.amt) * damp(f.on ? 6 : 9, dt);
  }

  update(dt: number): void {
    this.sense(dt);
    if (this.wince > 0) {
      this.wince -= dt;
      this.eyeT = 0;
    } else this.eyeT = (this.eyeT + dt) % (B.EYE_OPEN_SEC + B.EYE_SHUT_SEC);
    this.t += dt;
    const t = this.t, sp = this.sp, b = this.skel.bones;
    const m = this.hurting && this.mood >= 2 ? BRAVE[this.mood - 2] : MOODS[this.mood], mix = this.moodMix, k = damp(7, dt);
    for (const key of ['lid', 'brow', 'raise', 'pitch', 'ears', 'wag', 'sway', 'down', 'breath'] as const) {
      mix[key] += (m[key] - mix[key]) * k;
    }

    // Targets start from the mood; what happens right now writes over them.
    let lidL: number = mix.lid, lidR: number = mix.lid;
    let brow: number = mix.brow * (mix.brow < 0 ? this.slant : 1), raise: number = mix.raise;
    let mouth: 'smile' | 'open' | 'sad' = m.mouth;
    let smileEyes = false, wink = 0;
    let pitch = mix.pitch * DEG, yaw = 0, roll = Math.sin(t * 0.7) * 0.02 * (0.4 + mix.sway);
    let leanX = 0, leanZ = Math.sin(t * 1.9) * 0.025 * mix.sway;
    let ears = mix.ears, earBlow = 0;
    let armL = 0, armR = 0;
    let kickL = 0, kickR = 0, jiggle = 0, stretch = 0, cross = 0;
    let wag = mix.wag, wagHz: number = m.wagHz, tailUp = 0;
    let swing: number | null = null; // the head's yaw while an act alone decides it
    let turn = 0, jump = 0, rise = 0; // the whole pet: around itself, off the seat, and how fast that goes
    let bow = 0; // how far the chest is down, radians
    const calm = this.calm;

    // Where it looks.
    const il = this.idleLook;
    il.next -= dt;
    if (il.next <= 0) {
      il.next = rand(1.6, 4.2);
      il.tx = Math.random() < 0.45 ? 0 : rand(-0.35, 0.35);
      il.ty = Math.random() < 0.45 ? 0 : rand(-0.12, 0.16);
    }
    const kl = damp(3.5, dt);
    let lookX = il.tx, lookY = il.ty - mix.down * 0.5;
    this.glanceLeft -= dt;
    const gaze = this.gaze ?? (this.glanceLeft > 0 ? this.glanceTo : null);
    if (gaze) {
      b.head.getWorldPosition(V);
      V.y += this.eyeUp;
      V2.copy(gaze).sub(V);
      this.group.getWorldQuaternion(Q);
      V2.applyQuaternion(Q.invert());
      const far = Math.max(0.35, V2.z + 0.55);
      lookX = clamp(Math.atan2(V2.x, far), -0.75, 0.75);
      lookY = clamp(Math.atan2(V2.y, far), -0.55, 0.6);
    }
    const kg = Math.min(1, kl * (gaze ? 1.8 : 1));
    il.x += (lookX - il.x) * kg;
    il.y += (lookY - il.y) * kg;
    this.deep += ((this.glanceLeft > 0 ? this.deepTo : 0) - this.deep) * kg;
    yaw += il.x * 0.5;
    pitch -= il.y * (0.42 + 0.3 * this.deep);
    if (il.y < 0) lidL = lidR = lidL - il.y * 22 * this.deep; // the lids go down with the eyes

    const calmly = this.hurting ? 'sad' : 'smile';
    // Side of the finger, -1..1 across the pet.
    const side = clamp((this.holdAt.x - this.group.position.x - this.headX) / 0.35, -1, 1);
    switch (this.hold) {
      case 'pet':
      case 'scrub':
      case 'soothe':
        smileEyes = true;
        roll += -side * 0.13 + Math.sin(t * 9) * 0.012;
        yaw += side * 0.1;
        leanZ += -side * 0.035;
        brow = 5;
        raise = 0.008;
        if (this.hold !== 'scrub') mouth = m.mouth === 'sad' ? 'smile' : m.mouth;
        else mouth = this.mood >= 2 ? 'open' : 'smile';
        wag = Math.max(wag, 0.3);
        wagHz = Math.max(wagHz, 2.2);
        break;
      case 'rinse':
        lidL = lidR = 34;
        roll += -side * 0.05;
        mouth = this.mood >= 1 ? 'smile' : 'sad';
        ears = Math.max(ears, 0.35);
        brow = 3;
        break;
      case 'dab': // careful with a sore spot: bites its lip and holds still
        lidL = lidR = 22;
        brow = -10 * this.bend;
        mouth = 'sad';
        roll += side * 0.06;
        leanZ += side * 0.02;
        break;
      case 'wince':
        smileEyes = true;
        brow = this.nature.sad ? -8 * this.bend : 14;
        mouth = 'sad';
        roll += side * 0.1;
        leanX -= 0.05;
        break;
      case 'cool':
        smileEyes = true;
        mouth = 'smile';
        roll += -side * 0.06;
        brow = 4;
        break;
      case 'measure': // squints up at the thing on its forehead
        lidL = lidR = 0;
        lookX = 0;
        cross = 1;
        yaw *= 0.2;
        roll *= 0.3;
        mouth = calmly;
        raise = 0.012;
        ears = 0.1;
        break;
      case 'listen': // holds its breath
        lidL = lidR = 6;
        mouth = calmly;
        roll *= 0.3;
        break;
      case 'tickle':
        smileEyes = true;
        mouth = 'open';
        jiggle = 0.8;
        roll += side * 0.07;
        break;
      case 'watch':
        lidL = lidR = 4;
        raise = 0.01;
        pitch += 0.07;
        mouth = calmly;
        break;
      case 'breathe': { // still, eyes on the mask: wide while the air goes in, shut while it comes out
        const l = clamp(this.lungs ?? 0);
        lidL = lidR = lerp(74, 0, smooth((l - 0.12) / 0.3));
        lookX = 0;
        lookY = -0.7;
        yaw *= 0.15;
        roll *= 0.2;
        pitch -= 0.06 * l;
        brow = -9 * this.bend;
        raise = 0.012 * l;
        mouth = calmly;
        break;
      }
      case 'dry':
        lidL = lidR = this.nature.sad ? 34 : 45; // a real eye half shut over a smile looks sly
        roll += side * 0.1;
        yaw += -side * 0.16;
        leanZ += side * 0.03;
        earBlow = -side || 0.4;
        mouth = this.mood >= 1 ? 'smile' : 'sad';
        break;
      case 'pull':
        wink = side >= 0 ? 1 : -1;
        brow = this.nature.sad ? -8 * this.bend : 14; // drawn down over an open eye the brows of a real animal look cross
        raise = -0.008;
        roll += -side * 0.12;
        leanZ += clamp(-this.pullX, -1, 1) * 0.11;
        leanX += clamp(-this.pullY, -1, 1) * -0.05;
        mouth = 'sad';
        break;
      case 'pour': // tips its head like after a swim, one eye shut, and looks where it all goes
        wink = side >= 0 ? 1 : -1;
        roll += -side * 0.17 + Math.sin(t * 11) * 0.01;
        leanZ += -side * 0.03;
        pitch += 0.04;
        lookX = side * 0.4;
        brow = 6;
        raise = 0.008;
        mouth = this.mood >= 1 ? 'open' : 'smile';
        break;
    }

    const f = this.feel;
    if (f.amt > 0.03 && f.zone) {
      const a = f.amt, s = f.side;
      if (f.how === 'scrub') {
        if (f.zone === 'head') { // pushes its crown up into the hand
          pitch -= 0.1 * a;
          stretch = 0.022 * a;
          roll += Math.sin(t * 5) * 0.03 * a;
        } else if (f.zone === 'ear') {
          roll += s * -0.1 * a;
          if (a > 0.4) {
            wink = s;
            smileEyes = false;
          }
          earBlow += Math.sin(f.t * 30) * Math.max(0, 1 - Math.abs(f.t - 0.75) * 3) * 1.4;
          ears = 0.7;
        } else if (f.zone === 'belly') {
          mouth = 'open';
          jiggle = a;
          pitch += 0.07 * a;
          leanX += 0.03 * a;
        } else if (f.zone === 'arm') {
          if (s > 0) armL = 0.13 * a;
          else armR = 0.13 * a;
        } else {
          const kick = Math.max(0, Math.sin(t * 17)) * 0.15 * a;
          if (s > 0) kickL = kick;
          else kickR = kick;
          mouth = 'open';
        }
      } else if (f.how === 'rinse') {
        if (f.zone === 'head') { // water in the face: eyes shut tight, ears down
          lidL = lidR = 74;
          ears = 1;
          pitch += 0.06 * a;
          mouth = 'sad';
          brow = -6 * this.bend;
        } else if (f.zone === 'ear') ears = 1;
        else if (f.zone === 'belly') {
          smileEyes = a > 0.4;
          stretch = -0.012 * a;
          mouth = 'smile';
        } else if (f.zone === 'arm') {
          const shake = Math.sin(f.t * 24) * Math.max(0, 1 - Math.abs(f.t - 0.85) * 2.4) * 0.16;
          if (s > 0) armL = 0.05 * a + shake;
          else armR = 0.05 * a + shake;
        } else if (s > 0) kickL = 0.05 * a;
        else kickR = 0.05 * a;
      } else if (f.how === 'dry') {
        if (f.zone === 'head') roll += Math.sin(t * 8) * 0.04 * a;
        else if (f.zone === 'ear') earBlow *= 1 + a;
        else if (f.zone === 'belly') {
          lidL = lidR = 14;
          pitch += 0.09 * a;
          raise = 0.012;
          mouth = 'open';
        } else if (f.zone === 'arm') {
          if (s > 0) armL = 0.1 * a;
          else armR = 0.1 * a;
        } else if (s > 0) kickL = 0.12 * a;
        else kickR = 0.12 * a;
      }
    }

    // The bath has brought a wound to light: warm water and warm air are nice, but nobody smiles now.
    if (this.hurting && (this.hold === 'rinse' || this.hold === 'dry')) mouth = 'sad';

    // Short acts.
    if (this.act) {
      this.actT += dt;
      const both = this.nature.cheer.paws === 'both' ? 1 : 0.15; // who sits on its front legs keeps them down
      const len = ACT_SEC[this.act], p = this.actT / len, fade = Math.max(0, 1 - p);
      switch (this.act) {
        case 'relief':
          mouth = 'open';
          smileEyes = p < 0.85;
          armL = armR = Math.sin(Math.min(1, p * 1.3) * Math.PI) * 0.7 * both;
          wag = 0.5;
          wagHz = 4;
          break;
        case 'shake': {
          const s = Math.sin(p * Math.PI * 6) * fade;
          sp.roll.x = s * 0.34;
          sp.yaw.x += Math.cos(p * Math.PI * 6) * fade * 0.05;
          sp.leanZ.x = -s * 0.12;
          smileEyes = true;
          mouth = 'smile';
          break;
        }
        case 'wrong': { // it was looking at the finger: that goes first, or one swing would be wider than the other
          const on = smooth(p / 0.2);
          swing = this.yawFrom * (1 - on) + Math.sin(p * TAU) * NO_YAW * on * smooth((1 - p) / 0.15);
          mouth = 'sad';
          brow = -18 * this.bend;
          lidL = lidR = 30;
          ears = 1;
          leanX -= 0.08 * fade;
          break;
        }
        case 'flinch':
          leanX -= 0.06 * fade;
          roll += (this.actFrom.x > this.group.position.x ? 0.16 : -0.16) * fade;
          lidL = lidR = 20;
          break;
        case 'startle':
          mouth = p < 0.55 ? 'open' : 'sad';
          lidL = lidR = -4;
          raise = 0.02;
          brow = 6;
          ears = -0.5;
          leanX -= 0.05 * fade;
          break;
        case 'proud':
          mouth = 'open';
          smileEyes = p > 0.25;
          pitch += p < 0.45 ? 0.12 : -0.06;
          wag = 0.5;
          wagHz = 4;
          break;
        case 'giggle':
          mouth = 'open';
          smileEyes = true;
          jiggle = Math.max(jiggle, fade);
          break;
        case 'sneeze': // breathes in, then out through the bubble
          smileEyes = true;
          mouth = p < 0.55 ? 'open' : 'smile';
          pitch += p < 0.5 ? -0.2 * Math.sin(p * Math.PI) : 0.22 * fade * 2;
          if (p > 0.5 && p - dt / len <= 0.5) sp.squash.v -= 2;
          break;
        case 'cough': { // twice, out of the chest
          const one = Math.max(0, Math.sin(clamp((p - 0.12) / 0.28) * Math.PI)), two = Math.max(0, Math.sin(clamp((p - 0.48) / 0.34) * Math.PI)), k = Math.max(one, two);
          pitch += 0.2 * k - 0.05;
          leanX += 0.07 * k;
          stretch -= 0.02 * k;
          smileEyes = false;
          lidL = lidR = lerp(24, 72, Math.min(1, k * 2));
          brow = -14 * this.bend;
          mouth = k > 0.25 ? 'open' : 'sad';
          ears = Math.max(ears, 0.5 + 0.4 * k);
          break;
        }
        case 'sigh': { // a deep breath in, a long one out, and everything sinks
          const up = p < 0.28 ? Math.sin((p / 0.28) * Math.PI * 0.5) : 1 - smooth((p - 0.28) / 0.35);
          pitch += -0.16 * up + 0.05 * (1 - up);
          raise = 0.014 * up;
          smileEyes = p > 0.3;
          lidL = lidR = 0;
          brow = 4;
          mouth = 'open';
          wag = Math.max(wag, p > 0.45 ? 0.4 : 0);
          break;
        }
        case 'shiver':
          sp.leanZ.x += Math.sin(this.actT * 70) * 0.006 * fade;
          smileEyes = true;
          break;
        case 'gulp': // a wrinkled nose, then: oh, it is sweet
          smileEyes = true;
          mouth = p < 0.3 ? 'sad' : 'open';
          brow = p < 0.3 ? 16 : 5;
          roll += p < 0.3 ? 0.08 : 0;
          break;
        case 'stamp': { // one front paw after the other, and the feet along
          const beat = Math.sin(this.actT * 19), up = fade * 0.9 + 0.1;
          armL = Math.max(0, beat) * 0.55 * up;
          armR = Math.max(0, -beat) * 0.55 * up;
          kickL = Math.max(0, beat) * 0.22 * up;
          kickR = Math.max(0, -beat) * 0.22 * up;
          jiggle = fade;
          mouth = 'open';
          smileEyes = p > 0.3;
          break;
        }
        case 'wriggle':
          sp.leanZ.x += Math.sin(this.actT * 16) * 0.008 * fade;
          roll += Math.sin(this.actT * 13) * 0.05 * fade;
          break;
        case 'hop':
        case 'hello':
          if (this.mood >= 2 && !this.hurting) { // a sad one hops with a sad face
            mouth = 'open';
            smileEyes = this.act === 'hello' ? p < 0.7 : p < 0.5;
          }
          armL = Math.sin(Math.min(1, p * 1.2) * Math.PI) * 1.1 * (this.act === 'hello' ? 1 : both);
          armR = this.act === 'hello' ? 0 : armL;
          break;
      }
      if (this.act === 'shake') {
        this.happyL = this.happyR = Math.max(this.happyL, 0.9);
      }
      if (p >= 1) this.act = null;
    }

    if (this.blind) {
      // The head turns this way and that, and one paw after the other reaches out into the dark.
      const reach = Math.sin(t * 1.6), far = this.nature.cheer.paws === 'both' ? 0.9 : 0.5, free = this.hold === 'none' ? 1 : 0.25;
      yaw = Math.sin(t * 0.8) * 0.3 * free;
      roll += Math.sin(t * 1.1 + 1) * 0.06 * free;
      pitch = (0.05 + Math.sin(t * 1.4) * 0.05) * free;
      leanX = 0.03 * Math.abs(reach) * free;
      if (this.feels.left) armL = Math.max(armL, reach * far * free);
      if (this.feels.right) armR = Math.max(armR, -reach * far * free);
      ears = 0.35;
    }

    if (this.stage === 'treat') {
      lidL = lidR = -4;
      brow = 6;
      raise = 0.014;
      smileEyes = false;
      mouth = this.hunger > 0.25 ? 'open' : 'smile';
      ears = -0.4;
      pitch -= 0.05 * this.hunger;
      wag = 0.45;
      wagHz = 3.6;
    } else if (this.stage === 'glad') {
      // All better: it beams at the player, wide awake, and cannot sit quite still.
      const T = (this.cheerT += dt), up = smooth(T / 0.25);
      lidL = lidR = -4 * up;
      brow = 6;
      raise = 0.014;
      smileEyes = false;
      mouth = 'open';
      ears = -0.4;
      pitch -= 0.08 * up;
      wag = 0.6;
      wagHz = 4;
      jump = Math.max(jump, 0.035 * Math.abs(Math.sin(T * 7)) * up);
    } else if (this.stage === 'win') {
      smileEyes = true;
      brow = 6;
      raise = 0.014;
      ears = -0.4;
      armL = armR = 0;
      lidL = lidR = 0;
      const c = this.nature.cheer;
      wag = c.wag;
      wagHz = c.wagHz;
      if (this.chewing) mouth = Math.sin(t * 15.7) > 0 ? 'open' : 'smile';
      else {
        mouth = 'open';
        const T = (this.cheerT += dt), go = Math.min(1, T * 3), beat = Math.sin(T * c.beat * TAU), cast = this.spared;
        tailUp = c.tailUp;
        if (c.paws !== 'none') {
          const left = c.paws === 'both' || cast === 'arm_R', right = c.paws === 'both' || !left;
          if (left && cast !== 'arm_L') armL = c.lift + beat * c.swing;
          if (right && cast !== 'arm_R') armR = c.lift - beat * c.swing * (this.nature.wings ? -1 : 1);
        }
        roll += beat * c.sway + clamp(beat * 2.5, -1, 1) * c.tilt * go;
        const rump = Math.sin(this.wagPhase) * c.rump * go;
        turn += rump;
        leanZ += beat * c.sway - rump * 0.3;
        if (c.hop) {
          const n = T * c.beat, a = (n % 1) / AIRBORNE, up = Math.max(0, Math.sin(Math.min(1, a) * Math.PI));
          if (a < 1) {
            jump = c.hop * 4 * a * (1 - a);
            rise = ((c.hop * 4 * (1 - 2 * a)) / AIRBORNE) * c.beat;
            kickL = kickR = -0.4 * up;
            turn += up * c.twist * (Math.floor(n) % 2 ? -1 : 1);
          } else if (n % 1 - dt * c.beat <= AIRBORNE) sp.squash.v -= 2.2;
        }
        if (c.bow) {
          const p = T % BOW_SEC, down = smooth(p / 0.3) - smooth((p - 1.5) / 0.35);
          bow = c.bow * down;
          jump = bow * 0.12;
          pitch -= bow * 0.85;
          kickL = kickR = bow; // the feet stay where they are
        }
        if (c.slowBlink) {
          smileEyes = T % 2 > 1.1;
        }
      }
    } else if (this.stage === 'lose') {
      this.loseT += dt;
      const yawn = this.loseT < 1.1;
      smileEyes = false;
      lidL = lidR = yawn ? 50 : 75;
      brow = -8 * this.bend;
      mouth = yawn && this.loseT > 0.15 ? 'open' : 'smile';
      pitch = yawn ? -0.16 : 0.26;
      roll += yawn ? 0 : 0.13;
      yaw *= 0.2;
      ears = 0.9;
      wag = 0;
      leanZ = Math.sin(t * 1.1) * 0.012;
    }

    if (this.gape > 0.05 && this.stage === 'normal') {
      mouth = 'open';
      pitch -= 0.05 * this.gape;
    }

    // Blinks and ear twitches never stop.
    this.blinkAt -= dt;
    if (this.blinkAt <= 0) {
      this.blinkAt = Math.random() < 0.2 ? 0.28 : rand(2, 5);
      this.blinkT = 0;
    }
    this.blinkT += dt / 0.17;
    const blink = this.blinkT < 1 ? Math.sin(this.blinkT * Math.PI) : 0;
    this.twitchAt -= dt;
    if (this.twitchAt <= 0) {
      this.twitchAt = rand(4, 7);
      this.twitchT = 0;
      this.twitchSide = Math.random() < 0.5 ? -1 : 1;
    }
    this.twitchT += dt / 0.32;
    const twitch = this.twitchT < 1 ? Math.sin(this.twitchT * Math.PI * 3) * (1 - this.twitchT) * 0.22 : 0;

    if (this.tied) {
      armL *= 0.12;
      armR *= 0.12;
      kickL *= 0.15;
      kickR *= 0.15;
    }

    // Springs carry everything, so poses always blend.
    if (swing === null) sp.yaw.to(yaw * lerp(0.35, 1, calm), dt);
    else {
      sp.yaw.v = (swing - sp.yaw.x) / Math.max(dt, 1e-3);
      sp.yaw.x = swing;
    }
    sp.pitch.to(pitch, dt);
    sp.roll.to(roll * lerp(0.45, 1, calm), dt);
    sp.leanX.to(leanX, dt);
    sp.leanZ.to(leanZ * (this.hold === 'pull' ? 1 : lerp(0.4, 1, calm)), dt);
    sp.squash.to(0, dt);
    sp.hop.to(0, dt);
    const most = this.fixed === 'arm' ? 0 : this.nature.paw ?? 9;
    sp.armL.to(Math.min(armL, most), dt);
    sp.armR.to(Math.min(armR, most), dt);

    const breathe = this.lungs ?? Math.sin(t * 2.1 * mix.breath) * 0.5 + 0.5, deep = this.lungs === null ? 1 : 2.2;
    const tremble = Math.sin(t * 46) * (this.stage !== 'normal' ? 0 : Math.max(this.mood === 0 ? 0.0025 : 0, this.cold * 0.0042));
    const root = this.skel.root;
    root.position.set(tremble + Math.sin(t * 25) * 0.0035 * jiggle, this.air + jump + Math.max(-0.01, sp.hop.x), 0);
    const sq = clamp(sp.squash.x, -0.2, 0.2) + sp.hop.v * 0.02 + stretch + Math.sin(t * 21) * 0.008 * jiggle;
    root.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    root.rotation.set(sp.leanX.x + bow, turn, sp.leanZ.x);

    b.body.scale.set(1 + breathe * 0.012 * deep, 1 + breathe * 0.008 * deep, 1 + breathe * 0.022 * deep);
    this.pose(b.head, sp.pitch.x, sp.yaw.x, sp.roll.x, 0, breathe * 0.006 * deep, 0);
    if (this.lungs !== null) this.furU.uBelly.value.set(this.belly.x, this.belly.y + 0.05, this.belly.z, breathe * 0.05);
    else if (this.puffed) this.furU.uBelly.value.w = 0;
    this.puffed = this.lungs !== null;

    // Ears lag behind the head and drop with the mood.
    const dRoll = (sp.roll.x - this.lastRoll) / Math.max(dt, 1e-3), dYaw = (sp.yaw.x - this.lastYaw) / Math.max(dt, 1e-3);
    this.lastRoll = sp.roll.x;
    this.lastYaw = sp.yaw.x;
    const drag = this.earUp ? 0.09 : -0.11;
    const flutter = earBlow ? Math.sin(t * 27) * 0.09 : 0;
    const el = sp.earL.to(clamp(dRoll * drag, -0.7, 0.7) + earBlow * 0.35 + flutter, dt);
    const er = sp.earR.to(clamp(dRoll * drag, -0.7, 0.7) + earBlow * 0.35 - flutter, dt);
    const fl = sp.earFL.to(clamp(dYaw * 0.06, -0.5, 0.5) - (sp.hop.v + rise) * 0.25, dt);
    const fr = sp.earFR.to(clamp(-dYaw * 0.06, -0.5, 0.5) - (sp.hop.v + rise) * 0.25, dt);
    if (this.earSad) {
      const [ex, ey, ez] = this.earSad, down = Math.max(0, ears);
      this.poseEar('ear_L', fl + down * ex, down * ey, ears * ez + el + (this.twitchSide > 0 ? twitch : 0));
      this.poseEar('ear_R', fr + down * ex, down * -ey, -ears * ez + er - (this.twitchSide < 0 ? twitch : 0));
    } else {
      const out = -ears * 0.12 + 0.02;
      this.poseEar('ear_L', fl * 0.7, 0, out + el + (this.twitchSide > 0 ? Math.abs(twitch) : 0) + Math.max(0, sp.hop.v) * 0.2);
      this.poseEar('ear_R', fr * 0.7, 0, -out + er - (this.twitchSide < 0 ? Math.abs(twitch) : 0) - Math.max(0, sp.hop.v) * 0.2);
    }

    this.wagPhase += dt * wagHz * Math.PI * 2;
    this.tailUp += (tailUp - this.tailUp) * damp(5, dt);
    const reach = this.nature.tail ?? 9;
    wag = Math.min(wag, reach);
    this.pose(b.tail, this.tailUp, clamp(sp.tail.to(Math.sin(this.wagPhase) * wag, dt), -reach, reach), Math.cos(this.wagPhase) * wag * 0.2);
    // A sore leg is pulled up, and barely moves with the rest.
    this.spare += ((this.sparing ? 1 : 0) - this.spare) * damp(6, dt);
    if (this.sparing) this.spared = this.sparing;
    const hurt = (name: BoneId) => (this.spared === name ? this.spare : 0);
    const hl = hurt('arm_L'), hr = hurt('arm_R');
    const out = this.nature.wings ? 1.3 : 0.75, up = this.nature.wings ? 0.2 : 1.15;
    this.pose(b.arm_L, lerp(-sp.armL.x * up, -SORE.up, hl) - bow * 1.5, 0, (sp.armL.x * out + Math.sin(t * 1.3) * 0.02) * (1 - hl * 0.8) - hl * SORE.in);
    this.pose(b.arm_R, lerp(-sp.armR.x * up, -SORE.up, hr) - bow * 1.5, 0, (-sp.armR.x * out - Math.sin(t * 1.3 + 1) * 0.02) * (1 - hr * 0.8) + hr * SORE.in);
    const kick = this.fixed === 'leg' ? 0 : 0.02 + mix.sway * 0.035;
    if (this.fixed === 'leg') kickL = kickR = 0;
    const beat = Math.sin(t * 1.7), ll = hurt('leg_L'), lr = hurt('leg_R');
    this.pose(b.leg_L, lerp(Math.max(0, beat) * -kick - kickL, -SORE.up, ll), 0, Math.sin(t * 1.1) * 0.015 * (1 - ll));
    this.pose(b.leg_R, lerp(Math.max(0, -beat) * -kick - kickR, -SORE.up, lr), 0, Math.sin(t * 1.3) * 0.015 * (1 - lr));

    const sore = this.soreEyes && this.stage !== 'lose'; // asleep they are shut like all others
    if (sore) { // they must stay in view, and only the beat shuts them
      smileEyes = false;
      wink = 0;
    }
    // Face. From a smile to eyes shut tight and back the line goes flat and bends the other way: they do not open in between.
    const tight = sore ? !this.eyesOpen : !smileEyes && Math.min(lidL, lidR) > LID_LOW + 2;
    if (tight) wink = 0;
    this.shut = approach(this.shut, tight ? 1 : 0, dt * 13);
    if (Math.max(this.happyL, this.happyR) > 0.5) this.shut = tight ? 0.5 : Math.min(this.shut, 0.5);
    this.happyL = approach(this.happyL, smileEyes || wink > 0 ? 1 : 0, dt * 9);
    this.happyR = approach(this.happyR, smileEyes || wink < 0 ? 1 : 0, dt * 9);
    if (this.shut > 0.5) this.happyL = this.happyR = smileEyes ? 0.5 : Math.min(this.happyL, this.happyR, 0.5);
    this.ink = approach(this.ink, sore || this.shut + this.happyL + this.happyR > 0 ? 1 : 0, dt * 26);
    this.faceU.uLash.value.w = this.inkLash * this.ink;
    const kf = damp(14, dt);
    this.lidL += (lidL - this.lidL) * kf;
    this.lidR += (lidR - this.lidR) * kf;
    const lid = (v: number) => Math.max(lerp(Math.min(v, sore ? 10 : LID_LOW), LID_LOW, clamp(this.shut * 2)), sore ? 0 : blink * 76);
    this.cross += (cross - this.cross) * kf;
    const far = 1 + 1.3 * this.deep;
    this.eye('L', this.happyL, lid(this.lidL), lerp(il.x * far, -1.1, this.cross), lerp(il.y * far, 1.3, this.cross));
    this.eye('R', this.happyR, lid(this.lidR), lerp(il.x * far, 1.1, this.cross), lerp(il.y * far, 1.3, this.cross));
    this.browL += (brow - this.browL) * kf;
    this.browY += (raise - this.browY) * kf;
    const slope = (this.browL + (this.nature.sad?.level ?? 0)) * DEG;
    this.pose(b.brow_L, 0, 0, slope, 0, this.browY, 0);
    this.pose(b.brow_R, 0, 0, -slope, 0, this.browY, 0);
    if (mouth !== this.mouthNow) {
      this.mouthNow = mouth;
      this.mouthPop = 0.55;
    }
    this.mouthPop += (1 - this.mouthPop) * damp(16, dt);
    for (const id of ['smile', 'open', 'sad'] as const) {
      const bone = `mouth_${id}` as const;
      this.show(bone, id === mouth);
      const s = this.mouthPop;
      const open = id !== 'open' ? 1 : this.stage === 'treat' ? 0.55 + this.hunger * 0.55 : this.gape > 0.05 && this.stage === 'normal' ? 0.4 + this.gape * 0.75 : 1;
      b[bone].scale.set(lerp(1, s, 0.4), s * open, 1);
    }
    this.show('nose', true);
    this.show('brow_L', true);
    this.show('brow_R', true);
    if (this.blind) for (const name of FACE) this.show(name, false);

    this.group.updateMatrixWorld(true);
    if (this.lidsGo) this.wetLids();
    const fu = this.furU.uBones.value, du = this.faceU.uBones.value;
    for (let i = 0; i < BONES.length; i++) {
      const name = BONES[i];
      if (i < LIDS || this.shown.has(name)) du[i].multiplyMatrices(b[name].matrixWorld, this.model.invRest[i]);
      else du[i].copy(ZERO);
      if (i < FUR_BONES) fu[i].copy(du[i]);
    }
    // A line that is not bent all the way: the hair of the lid around it stays as it is.
    const line = this.shut >= 0.5 && this.happyL <= 0.5 && this.happyR <= 0.5;
    this.faceU.uShut.value = line ? 0.04 : 0;
    for (let side = 0; side < 2; side++) {
      const { out, back, into } = this.droop[side], happy = side ? this.happyR : this.happyL, up = line ? -clamp(this.shut * 1.6 - 0.4) : clamp((happy - 0.5) * 2.4, 0.15, 1);
      if (!line && (happy <= 0.5 || up === 1)) continue;
      du[SMILES[line ? 1 - side : side]].multiplyMatrices(fu[SMILES[side]], out).multiply(M.makeScale(1, up, 1)).multiply(line ? into : back);
      if (!line) this.faceU.uShut.value = 0.04 * (1 - up);
    }
    turnWounds(this.furU, fu, this.wounds.count);
    if (this.spines) {
      const up = this.spines.bristle;
      up.value += (this.bristle - up.value) * damp(14, dt);
      this.bristle = Math.max(0, this.bristle - dt * 3);
      this.spines.update();
    }
    this.furU.uTime.value = t % 1000;
  }

  /** A towel wrapped around body and arms, cut from the pet's own shape. Its origin is the lower hem. */
  blanket(): Mesh {
    const src = this.model.fur, pos = src.getAttribute('position'), nor = src.getAttribute('normal'), bone = src.getAttribute('aBone');
    const wraps = (i: number) => bone.getX(i) === 0 || BONES[bone.getX(i)].startsWith('arm');
    let bottom = 9, top = -9;
    for (let i = 0; i < pos.count; i++) if (bone.getX(i) === 0) { bottom = Math.min(bottom, pos.getY(i)); top = Math.max(top, pos.getY(i)); }
    const lo = lerp(bottom, top, 0.34), hi = lerp(bottom, top, 0.86), y = (i: number) => pos.getY(i) + nor.getY(i) * 0.05;
    const p: number[] = [], n: number[] = [], uv: number[] = [], index: number[] = [], seen = new Map<number, number>();
    const add = (i: number): number => {
      let at = seen.get(i);
      if (at === undefined) {
        seen.set(i, (at = p.length / 3));
        const h = clamp(y(i), lo, hi), out = 0.085;
        p.push(pos.getX(i) + nor.getX(i) * out, h - lo, pos.getZ(i) + nor.getZ(i) * out);
        n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
        uv.push(0.5, (h - lo) / (hi - lo));
      }
      return at;
    };
    const idx = src.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const t = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
      if (t.every(wraps) && t.some((v) => y(v) > lo && y(v) < hi)) index.push(...t.map(add));
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    // Woven stripes, darker where the cloth folds at the hem and under the chin.
    const cv = document.createElement('canvas');
    cv.width = 1;
    cv.height = 128;
    const c = cv.getContext('2d')!;
    for (let v = 0; v < 128; v++) {
      const k = v / 127, stripe = (k > 0.1 && k < 0.2) || (k > 0.25 && k < 0.28) || (k > 0.72 && k < 0.75) || (k > 0.8 && k < 0.9);
      c.fillStyle = stripe ? '#fff6f1' : `hsl(${342 + k * 6} 92% ${66 + 8 * Math.sin(k * Math.PI)}%)`;
      c.fillRect(0, 127 - v, 1, 1);
    }
    const map = new CanvasTexture(cv);
    map.colorSpace = SRGBColorSpace;
    const m = new Mesh(g, new MeshStandardMaterial({ map, roughness: 1, side: DoubleSide }));
    m.position.set(0, lo, 0).applyMatrix4(this.model.invRest[0]);
    this.skel.bones.body.add(m);
    return m;
  }

  /** Pull vector on screen while tweezers hold something, -1..1. */
  pullX = 0;
  pullY = 0;
  chewing = false;
  private loseT = 0;
  /** Seconds since the biscuit was gone. */
  private cheerT = 0;
  private tailUp = 0;
  private browL = -12;
  private puffed = false;
  private browY = 0;
  private cross = 0;
  private spared: BoneId | null = null;

  setStage(s: Stage): void {
    this.stage = s;
    this.loseT = this.cheerT = 0;
  }

  private show(name: BoneId, on: boolean): void {
    if (on) this.shown.add(name);
    else this.shown.delete(name);
  }

  private eye(side: 'L' | 'R', happy: number, lid: number, lookX: number, lookY: number): void {
    const b = this.skel.bones, closed = happy > 0.5 || this.shut >= 0.5;
    this.show(`eye_${side}`, !closed);
    this.show(`lid_${side}`, !closed);
    this.show(`eyeHappy_${side}`, closed);
    this.pose(b[`eye_${side}`], -lookY * 0.13, lookX * 0.13, 0);
    this.pose(b[`lid_${side}`], this.lidAngle(lerp(lid, LID_LOW, clamp(happy * 2))) * DEG, 0, this.lidTilt(lid, happy) * (side === 'L' ? DEG : -DEG));
  }

  /** The moods are written for the round eyes of a soft toy. A real lid is sad much sooner. */
  private lidAngle(v: number): number {
    const s = this.nature.sad?.lid[0];
    return s === undefined ? v : v < 28 ? (v / 28) * (s - 4) : v < 40 ? s - 4 + (v - 28) / 3 : lerp(s, 75, (v - 40) / 36);
  }

  /** Sad brows pull the outer corner of the lid down with them; a shut eye lies straight. */
  private lidTilt(v: number, happy: number): number {
    const s = this.nature.sad;
    if (!s) return 0;
    const down = this.lidAngle(lerp(v, 76, clamp(happy * 2)));
    return s.lid[1] * clamp(this.browL / s.brow) * (1 - Math.max(smooth((v - 40) / 30), clamp(happy * 2))) + (s.shut ?? 0) * smooth(down / 24) * (1 - 0.5 * smooth((down - 50) / 24));
  }

  private pose(o: Object3D, rx: number, ry: number, rz: number, x = 0, y = 0, z = 0): void {
    const h = this.home.get(o)!;
    o.rotation.set(rx, ry, rz);
    Q.copy(h.q);
    o.quaternion.premultiply(Q);
    o.position.set(h.p.x + x, h.p.y + y, h.p.z + z);
  }

  private poseEar(name: 'ear_L' | 'ear_R', rx: number, ry: number, rz: number): void {
    const { on, turn, lean } = this.lugs[name];
    this.pose(this.skel.bones[name], lerp(rx, lean, on), ry * (1 - on), lerp(rz, turn, on));
  }

  /** Look at something for a moment, then back at the player. `deep`: with the whole head, 0..1. */
  glance(at: Vector3, seconds = 1.1, deep = 0): void {
    this.glanceLeft = seconds;
    this.glanceTo.copy(at);
    this.deepTo = deep;
  }
}

const smooth = (x: number): number => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};

function approach(x: number, target: number, step: number): number {
  return x < target ? Math.min(target, x + step) : Math.max(target, x - step);
}
