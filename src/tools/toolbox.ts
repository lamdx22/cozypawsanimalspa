// The 3D tool in the player's hand: where it floats, how it leans, how it squashes. No rules here.
import { Color, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Ray, Vector3 } from 'three';
import type { Scene } from 'three';
import type { ToolId } from '../data/levels';
import type { SkinHit } from '../pet/pet';
import { makeProp, makePropMaterial, propAnchor, propPart } from '../core/props';
import type { Stage } from '../core/stage';
import { clamp, damp, Spring } from '../core/tween';
import type { Glass } from '../fx/glass';
import type { XRay } from '../fx/xray';

/**
 * How a tool is held: its place relative to the touched point (x right, y up, z to the camera), what it faces, and how
 * far it is turned around the view to hang handle down: the finger holds it there, see tools/aim.ts.
 * `spot` is for tools that work from afar: the finger holds the point `by` of the model at FRONT, and what comes out, `dip`
 * below straight ahead in the model, points at the touched place. `hang`: the handle hangs below that line.
 */
interface Grip {
  at: [number, number, number];
  face: 'skin' | 'spot' | 'camera' | 'lens';
  scale: number;
  turn?: number;
  by?: [number, number, number];
  dip?: number;
  hang?: boolean;
}

const HOLD: Record<ToolId, Grip> = {
  tweezers: { at: [0, 0, 0.05], face: 'camera', scale: 0.95 },
  sponge: { at: [0, 0, 0.035], face: 'skin', scale: 0.7 },
  scrubber: { at: [0, 0, 0.05], face: 'skin', scale: 0.78 },
  shower: { at: [0, 0, 0], face: 'spot', scale: 0.72, by: [0, 0.293, 0.269], dip: 0.663, hang: true },
  dryer: { at: [0, 0, 0], face: 'spot', scale: 0.7, by: [0, -0.121, 0.347], dip: 0.279 },
  bandage: { at: [0, 0, 0.05], face: 'skin', scale: 0.72 },
  brush: { at: [0, 0, 0.055], face: 'skin', scale: 0.85 },
  treat: { at: [0, 0, 0.1], face: 'camera', scale: 0.8 },
  cotton: { at: [0, 0, 0.045], face: 'skin', scale: 0.8, turn: Math.PI },
  ointment: { at: [0, 0, 0.055], face: 'skin', scale: 0.8 },
  icepack: { at: [0, 0, 0.055], face: 'skin', scale: 0.82 },
  xray: { at: [0, 0, 0.2], face: 'lens', scale: 0.85, turn: Math.PI },
  wrap: { at: [0, 0, 0.06], face: 'skin', scale: 0.72 },
  thermometer: { at: [0, 0, 0.05], face: 'skin', scale: 0.85 },
  syrup: { at: [0, -0.01, 0.1], face: 'camera', scale: 0.8, turn: -Math.PI * (97 / 180) },
  stethoscope: { at: [0, 0, 0.045], face: 'skin', scale: 0.82 },
  eyedrops: { at: [0, 0.1, 0.12], face: 'camera', scale: 0.8 },
  magnifier: { at: [0, 0, 0.2], face: 'lens', scale: 0.85, turn: -Math.PI * (140 / 180) },
  glove: { at: [0, 0, 0.06], face: 'camera', scale: 0.85 },
  polish: { at: [0, 0, 0.05], face: 'skin', scale: 0.8 },
  mist: { at: [0, 0, 0.03], face: 'camera', scale: 0.85 },
  ribbon: { at: [0, 0, 0.05], face: 'camera', scale: 0.65, turn: Math.PI },
  clipper: { at: [0, 0, 0.035], face: 'skin', scale: 0.85, turn: 0 },
};
const TOOLS = Object.keys(HOLD) as ToolId[];
/** World z where a tool that works from afar is held: every pet in the tub ends at 0.51, so it never runs into one. */
const FRONT = 0.78;
/**
 * Every tool is drawn this share of the way to the eye and as much smaller. On the screen that is the same picture, but the whole
 * pet and the rim of the tub are behind it: a long shaft does not sink into a paw, and beside the pet no tool slips behind its back.
 */
const NEAR = 0.25;
/** A tool that stands upright in the hand leans over to the touched place: radians for each unit the finger is beside it. */
const HANDLE_LEAN = 0.9;
/** Radius of the glass inside the X-ray and the magnifier, before scaling. */
const LENS = 0.15;

export class Toolbox {
  readonly group = new Group();
  /** Where water, air or a drop leaves the tool, in the world. */
  readonly nozzle = new Vector3();
  /** Middle of the glass, or of the listening end, in the world. */
  readonly lens = new Vector3();
  readonly lensRadius = LENS * HOLD.xray.scale;
  private readonly meshes = {} as Record<ToolId, Mesh>;
  private readonly nozzles = {} as Partial<Record<ToolId, Vector3>>;
  private readonly glasses = {} as Partial<Record<ToolId, Vector3>>;
  private mercury: Mesh | null = null;
  private liquid: Mesh | null = null;
  private readonly bud = makePropMaterial();
  private bag: Mesh | null = null;
  private readonly film = makePropMaterial();
  private id: ToolId | null = null;
  private vis = 0;
  private readonly pos = new Vector3(0.3, 0.3, 0.9);
  private readonly place = new Vector3();
  private readonly quat = new Quaternion();
  private depth = 4.1;
  private readonly leanX = new Spring(0, 120, 13);
  private readonly leanY = new Spring(0, 120, 13);
  private readonly squash = new Spring(0, 260, 16);
  private readonly kick = new Spring(0, 170, 13);
  private readonly last = new Vector3();
  private t = 0;
  private off = 1;
  /** How far the handle is turned to the right from straight down. */
  swing = 0;
  /** The finger itself: a tool that works from afar is held there. */
  readonly hand = new Ray();
  /** 0..1 how far the tweezers are closed. */
  grip = 0;
  /** 0..1 how high the thermometer stands. */
  level = 0;
  /** 0..1 how full the spoon is. */
  syrup = 1;
  /** 0..1 how dirty the cotton is. */
  stain = 0;
  /** World point it is drawn to this frame: the mask sits on the mouth, wherever exactly the finger is. */
  cling: Vector3 | null = null;
  /** 0..1 how full the bag of the mask is, and how fogged up it is. */
  air = 0.4;
  fog = 0;
  /** 0..1 the ice pack does not like to be waved about. */
  shake = 0;

  constructor(scene: Scene) {
    scene.add(this.group);
    this.group.visible = false;
  }

  /** After the props are loaded. */
  build(stage: Stage, xray: XRay, glass: Glass): void {
    const part = (id: ToolId, name: string, dress: (m: Mesh, at: Vector3) => void) => {
      const p = propPart(`tool_${id}`, name);
      if (!p) return;
      const m = makeProp(`tool_${id}`);
      m.geometry = p.geo;
      m.position.copy(p.at);
      dress(m, p.at);
      this.meshes[id].add(m);
    };
    for (const id of TOOLS) {
      const m = makeProp(`tool_${id}`);
      m.visible = false;
      m.rotation.z = HOLD[id].turn ?? 0;
      this.meshes[id] = m;
      this.group.add(m);
    }
    part('xray', 'screen', (m, at) => {
      m.material = xray.screen;
      this.glasses.xray = at;
    });
    part('magnifier', 'glass', (m, at) => {
      glass.mount(m, stage);
      this.glasses.magnifier = at;
    });
    part('thermometer', 'level', (m) => {
      m.material = new MeshStandardMaterial({ color: '#ff4a5e', roughness: 0.3, emissive: new Color('#a01526'), emissiveIntensity: 0.5 });
      this.mercury = m;
    });
    part('syrup', 'syrup', (m) => { this.liquid = m; });
    part('cotton', 'tip', (m) => { m.material = this.bud; });
    part('mist', 'bubble', (m) => {
      this.film.transparent = true;
      this.film.opacity = 0.8;
      m.material = this.film;
      m.renderOrder = 3;
      this.bag = m;
    });
    this.glasses.stethoscope = new Vector3(0, 0, 0.02);
    this.nozzles.shower = propAnchor('tool_shower', 'a_shower_nozzle', [0, 0.06, 0.08]);
    this.nozzles.dryer = propAnchor('tool_dryer', 'a_dryer_nozzle', [0, 0.03, 0.09]);
    this.nozzles.eyedrops = new Vector3(0, -0.01, 0);
  }

  get visible(): boolean {
    return this.vis > 0.02;
  }

  /** Where it is held, on the coat: not where it is drawn, see NEAR. */
  get position(): Vector3 {
    return this.place;
  }

  /** The tool jumps back a little: a wrong move. */
  recoil(): void {
    this.kick.v += 3.2;
  }

  press(): void {
    this.squash.v += 5;
  }

  hide(): void {
    this.vis = 0;
    this.group.visible = false;
    this.id = null;
  }

  /**
   * One frame. `ray` is the place it works on, `hit` the skin there (null off the pet), `held` false lets the tool sink away.
   * `rub` 0..1 is how hard it works right now.
   */
  update(dt: number, id: ToolId | null, held: boolean, ray: Ray, hit: SkinHit | null, eye: Vector3, rub: number): void {
    this.t += dt;
    if (held && id && id !== this.id) {
      this.id = id;
      for (const other of TOOLS) this.meshes[other].visible = other === id;
      this.vis = Math.min(this.vis, 0.25);
    }
    const want = held && this.id !== null && this.id === id ? 1 : 0;
    const fresh = this.vis < 0.02 && want === 1;
    this.off += ((want ? 0 : 1) - this.off) * damp(8, dt);
    this.vis = want ? Math.min(1, this.vis + dt * 9) : Math.max(0, this.vis - dt * (this.vis > 0.999 ? 2 : 4.5));
    this.group.visible = this.vis > 0.02;
    if (!this.id || !this.group.visible) return;

    const h = HOLD[this.id], flat = h.face === 'lens', far = h.face === 'spot', s = h.scale * this.vis * (2 - this.vis);
    if (want) {
      // The depth eases between skin and air; across the screen the tool stays exactly under the finger.
      const d = hit ? hit.point.distanceTo(ray.origin) : Math.min(this.depth, ray.origin.z - 0.42);
      this.depth = fresh ? d : this.depth + (d - this.depth) * damp(hit && !far ? 24 : 6, dt); // from afar a step in the coat only turns the tool
      if (flat || h.face === 'camera') {
        // Lifted towards the eye, not towards +z: the middle stays on the finger.
        TOUCH.copy(ray.origin).addScaledVector(ray.direction, this.depth - h.at[2]);
        P.set(TOUCH.x + h.at[0], TOUCH.y + h.at[1], TOUCH.z);
      } else {
        TOUCH.copy(ray.origin).addScaledVector(ray.direction, this.depth);
        N.set(0, 0, 1);
        if (hit) N.lerp(hit.normal, 0.62).normalize();
        if (far) this.point(h, s, this.nozzles[this.id]!);
        else P.copy(TOUCH).addScaledVector(N, h.at[2]);
      }
      if (this.cling) P.lerp(this.cling, 0.92);
      if (fresh) {
        this.pos.copy(P);
        this.last.copy(P);
      } else this.pos.lerp(P, far ? 1 : damp(60, dt));

      if (!far) {
        if (flat) M.lookAt(eye, this.pos, UP);
        else M.lookAt(ZERO, D.copy(N).negate(), UP);
        Q.setFromRotationMatrix(M);
        if (h.face === 'camera') Q.identity();
        this.quat.slerp(Q, fresh ? 1 : damp(14, dt));
      }
    } else this.pos.y -= dt * 0.7 * this.off;

    // Lean into the motion.
    D.copy(this.pos).sub(this.last).divideScalar(Math.max(dt, 1e-3));
    this.last.copy(this.pos);
    const lx = this.leanX.to(clamp(D.x * 0.32, -0.55, 0.55), dt), ly = this.leanY.to(clamp(D.y * 0.26, -0.45, 0.45), dt);
    const sq = this.squash.to(rub * 0.22 + (this.id === 'sponge' ? Math.sin(this.t * 21) * 0.09 * rub : 0), dt);
    const kick = this.kick.to(0, dt);

    const g = this.group;
    g.position.copy(this.pos);
    E.copy(eye).sub(this.pos).normalize();
    g.position.addScaledVector(E, Math.max(0, kick) * 0.6);
    g.quaternion.copy(this.quat);
    if (!flat && !far) g.quaternion.multiply(Q.setFromAxisAngle(FWD, -lx * (this.id === 'tweezers' ? 0.5 : 0.8))).multiply(Q.setFromAxisAngle(RIGHT, ly * 0.6));
    const m = this.meshes[this.id];
    if (this.id === 'tweezers') m.scale.set(1 - this.grip * 0.55, 1, 1);
    else if (this.id === 'sponge' || this.id === 'scrubber' || this.id === 'icepack') m.scale.set(1 + sq * 0.4, 1 + sq * 0.4, 1 - clamp(sq, -0.3, 0.6));
    else m.scale.setScalar(1 - clamp(sq - rub * 0.22, -0.2, 0.2) * 0.5);
    if (this.id === 'shower' || this.id === 'dryer') m.rotation.z = Math.sin(this.t * 34) * 0.012 * rub;
    if (this.id === 'icepack') m.rotation.z = Math.sin(this.t * 31) * 0.14 * this.shake;
    this.shake = 0;
    if (this.id === 'clipper') m.position.set(Math.sin(this.t * 173) * 0.003 * rub, Math.sin(this.t * 211) * 0.0025 * rub, 0);
    if (h.turn !== undefined) m.rotation.z = h.turn + this.swing;
    this.parts();
    this.place.copy(g.position);
    g.scale.setScalar(s);
    g.updateMatrixWorld(true);
    const nz = this.nozzles[this.id];
    if (nz) this.nozzle.copy(nz).applyMatrix4(m.matrixWorld);
    else this.nozzle.copy(this.pos);
    const glass = this.glasses[this.id];
    if (glass) this.lens.copy(glass).applyMatrix4(m.matrixWorld);
    // Water, light and all that ask for a place got the real one. Only the picture comes closer.
    g.position.lerp(eye, NEAR);
    g.scale.setScalar(s * (1 - NEAR));
    g.updateMatrixWorld(true);
    this.cling = null;
    this.fog = 0;
  }

  /**
   * A tool that works from afar: the handle stays in the finger, and the tool turns around it until water or air comes
   * down at TOUCH. Sets the place P and the turn of the whole tool.
   */
  private point(h: Grip, s: number, nozzle: Vector3): void {
    const { origin, direction } = this.hand;
    P.copy(origin).addScaledVector(direction, (FRONT - origin.z) / direction.z);
    const lean = clamp(P.x - TOUCH.x, -0.5, 0.5) * HANDLE_LEAN;
    if (h.hang) N.set(0, -1, 0);
    else N.set(-Math.sin(lean), Math.cos(lean), 0);
    BY.fromArray(h.by!).multiplyScalar(s);
    Q.setFromAxisAngle(RIGHT, h.dip!); // from here on what comes out goes straight ahead, along -z
    // The nozzle sits `over` the finger, so the line from finger to TOUCH is tipped by the angle that makes up for it.
    const over = E.copy(nozzle).multiplyScalar(s).sub(BY).applyQuaternion(Q).y;
    D.copy(TOUCH).sub(P);
    const far = D.length(), sin = clamp(over / far, -0.9, 0.9), cos = Math.sqrt(1 - sin * sin);
    D.divideScalar(far);
    N.addScaledVector(D, -N.dot(D)).normalize();
    E.copy(D).multiplyScalar(-cos).addScaledVector(N, sin); // back to the hand
    N.multiplyScalar(cos).addScaledVector(D, sin);
    M.makeBasis(D.crossVectors(N, E), N, E);
    this.quat.setFromRotationMatrix(M).multiply(Q);
    P.sub(BY.applyQuaternion(this.quat));
  }

  private parts(): void {
    if (this.id === 'thermometer' && this.mercury) this.mercury.scale.y = Math.max(0.02, 0.06 + this.level * 0.94);
    else if (this.id === 'syrup' && this.liquid) {
      this.liquid.visible = this.syrup > 0.03;
      this.liquid.scale.setScalar(0.4 + 0.6 * this.syrup);
    } else if (this.id === 'mist' && this.bag) {
      this.bag.scale.setScalar(0.75 + this.air * 0.85);
      this.film.color.setRGB(0.36 + this.fog * 0.64, 0.8 + this.fog * 0.2, 1);
      this.film.opacity = 0.8 + this.fog * 0.2;
    } else if (this.id === 'cotton') this.bud.color.setRGB(1 - this.stain * 0.3, 1 - this.stain * 0.42, 1 - this.stain * 0.52);
  }
}

const TOUCH = new Vector3();
const BY = new Vector3();
const P = new Vector3();
const N = new Vector3();
const D = new Vector3();
const E = new Vector3();
const Q = new Quaternion();
const M = new Matrix4();
const UP = new Vector3(0, 1, 0);
const FWD = new Vector3(0, 0, 1);
const RIGHT = new Vector3(1, 0, 0);
const ZERO = new Vector3();
