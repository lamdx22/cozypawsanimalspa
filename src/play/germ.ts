// The germ puzzle: the magnifying glass finds who makes the pet ill, and only the medicine with its portrait on the label helps.
import { type BufferGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BALANCE as B } from '../data/balance';
import { GERMS, type Germ, type Hard } from '../data/puzzles';
import { makeProp, makePropMaterial, propGeometry, propPart } from '../core/props';
import { clamp, ease, lerp, rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { Care } from '../tools/types';
import type { Board, Choice } from './puzzle';

/** The label on a bottle: its middle, and how big a germ is on it. */
const LABEL = new Vector3(0, 0.066, 0.0475), PORTRAIT = 0.5, FLAT = 0.2;
/** A bottle as it is modelled. */
const TALL = 0.173, WIDE = 0.1;
/** The dots as they are modelled are too small to count on a label: this much bigger, each around its own middle. */
const DOT = 1.75, DOT_CORNERS = 17;
/** The board with the bottles hangs on the front edge of the table, so far in front. */
const FRONT = 0.8, DEEP = 0.24;
/** Found, it is so big. */
const BIG = 1.8;
/** Portrait, and landscape, where the screen is low. Bottles: how big, from one to the next. How high the board is, and how far a germ on a tummy climbs to look over them. */
const UPRIGHT = { size: 2.1, step: 0.25, top: -0.15, climb: 0.1 }, LYING = { size: 2.25, step: 0.3, top: -0.08, climb: 0.15 };
/** Seconds: the bottle comes up, pours, and the spoon is full. */
const RISE = 0.34, POUR = 0.62, AWAY = 0.4;
/** Over the spoon the bottle is turned so far. */
const TILT = 1.95;

const V = new Vector3();
const X = new Vector3();
const F = new Vector3();
const U = new Vector3();
const M = new Matrix4();

const made = new Map<string, BufferGeometry>();

function once(key: string, make: () => BufferGeometry): BufferGeometry {
  let g = made.get(key);
  if (!g) made.set(key, (g = make()));
  return g;
}

function dots(name: string): BufferGeometry {
  const g = propGeometry(name).clone(), pos = g.getAttribute('position');
  for (let i = 0; i + DOT_CORNERS <= pos.count; i += DOT_CORNERS) {
    V.set(0, 0, 0);
    for (let k = 0; k < DOT_CORNERS; k++) V.add(X.fromBufferAttribute(pos, i + k));
    V.divideScalar(DOT_CORNERS);
    for (let k = 0; k < DOT_CORNERS; k++) {
      X.fromBufferAttribute(pos, i + k).sub(V);
      pos.setXYZ(i + k, V.x + X.x * DOT, V.y + X.y * DOT, V.z + X.z * DOT);
    }
  }
  return g;
}

const key = (g: Germ): string => `germ_${g.shape}${g.dots ? `_dots${g.dots}` : ''}`;

/** The germ with its dots, as one thing: it lies flat, its face up. */
const germGeometry = (g: Germ): BufferGeometry => once(key(g), () => (g.dots ? mergeGeometries([propGeometry(`germ_${g.shape}`), dots(key(g))]) : propGeometry(`germ_${g.shape}`)));

/** All bottles are the pink one: a cap that differs, or that has the colour of a germ, looks like a clue. */
const jarGeometry = (g: Germ): BufferGeometry => once(`jar${key(g)}`, () => {
  const label = germGeometry(g).clone();
  label.applyMatrix4(M.makeRotationX(Math.PI / 2).scale(V.set(PORTRAIT, FLAT, PORTRAIT)).setPosition(LABEL));
  return mergeGeometries([propGeometry('medicine_4'), label]);
});

interface Jar {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly choice: Choice;
  readonly germ: Germ;
  /** Seconds since it came. */
  age: number;
  /** 1 .. 0 while it hops, shakes its head, lights up. */
  hop: number;
  shake: number;
  flash: number;
  /** 0 on the board .. 1 out of the picture. */
  away: number;
  leaving: boolean;
}

export class GermHunt implements Board {
  readonly kind = 'germ';
  readonly hard: Hard;
  /** The glass has found it: now it stays to be seen, and the bottles are here. */
  found = false;
  private readonly c: Care;
  private readonly a: Ailment;
  private readonly germ: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly shelf = new Group();
  private readonly board: Mesh;
  private readonly jars: Jar[];
  private readonly spoon: Mesh;
  private readonly syrup: Mesh | null = null;
  private readonly stream: Mesh;
  private readonly right: number;
  private readonly poured: () => void;
  private t = 0;
  private up = 0;
  private size = 0;
  private pulse = 0;
  /** Seconds since the right bottle was picked, below 0 before. */
  private pour = -1;
  private wave = 1.2;
  private touched = false;
  private popped = false;

  /** `poured` is called when the medicine is in the spoon. */
  constructor(c: Care, a: Ailment, poured: () => void) {
    this.c = c;
    this.a = a;
    this.poured = poured;
    this.hard = a.def.puzzle!.hard;
    const def = GERMS[this.hard] ?? GERMS[2]!;
    this.right = def.sick;
    this.germ = new Mesh(germGeometry(def.jars[def.sick]), makePropMaterial());
    this.germ.matrixAutoUpdate = this.germ.frustumCulled = this.germ.visible = false;
    c.pet.group.add(this.germ);

    const wide = def.jars.length * UPRIGHT.step + 0.05;
    this.board = new Mesh(once(`board${def.jars.length}`, () => new RoundedBoxGeometry(wide, 0.06, DEEP, 3, 0.024)), new MeshStandardMaterial({ color: '#fff3e2', roughness: 0.5 }));
    this.board.position.y = -0.03;
    this.shelf.add(this.board);
    this.jars = def.jars.map((germ, i) => {
      const mesh = new Mesh(jarGeometry(germ), makePropMaterial());
      this.shelf.add(mesh);
      const jar: Jar = { mesh, germ, age: -i * 0.09, hop: 0, shake: 0, flash: 0, away: 0, leaving: false, choice: { id: key(germ).slice(5), ok: i === def.sick, at: (out) => this.middle(jar, out) } };
      return jar;
    });
    this.spoon = makeProp(`tool_${this.medicine}`);
    this.spoon.visible = false;
    const fill = propPart(`tool_${this.medicine}`, 'syrup');
    if (fill) {
      this.syrup = new Mesh(fill.geo, this.spoon.material);
      this.syrup.position.copy(fill.at);
      this.spoon.add(this.syrup);
    }
    this.stream = new Mesh(once('stream', () => new RoundedBoxGeometry(0.03, 1, 0.03, 3, 0.015).translate(0, -0.5, 0)), new MeshStandardMaterial({ color: '#ff6f9c', roughness: 0.25 }));
    this.stream.visible = false;
    this.shelf.add(this.spoon, this.stream);
    this.shelf.visible = false;
    c.stage.scene.add(this.shelf);
  }

  private get lay(): typeof UPRIGHT {
    return this.c.stage.landscape ? LYING : UPRIGHT;
  }

  /** The tool that gives what the bottle holds. */
  get medicine(): 'syrup' | 'ointment' {
    return this.a.steps.some((s) => s[1] === 'syrup') ? 'syrup' : 'ointment';
  }

  /** The bottles are in the picture, or still putting themselves away. */
  get here(): boolean {
    return this.found && this.pour < RISE + POUR + AWAY;
  }

  // ---- the question --------------------------------------------------------------------------------------------

  choices(): readonly Choice[] {
    return this.found && this.pour < 0 ? this.jars.filter((j) => !j.leaving).map((j) => j.choice) : [];
  }

  next(): Choice | null {
    return this.found && this.pour < 0 ? this.jars[this.right].choice : null;
  }

  nudge(c: Choice): void {
    const jar = this.of(c);
    jar.hop = 2;
    jar.flash = 1.4;
  }

  drop(c: Choice): void {
    this.of(c).leaving = true;
  }

  private of(c: Choice): Jar {
    return this.jars.find((j) => j.choice === c)!;
  }

  // ---- what the player does ------------------------------------------------------------------------------------

  /** The glass rests on the sore place. */
  look(dt: number): void {
    const { a, c } = this;
    if (this.found) return;
    c.puzzle?.touched();
    a.progress = Math.min(0.5, a.progress + (dt / B.LENS_SEC) * 0.5);
    if (a.progress < 0.5) return;
    this.found = true;
    this.pulse = 1;
    c.puzzle?.right();
    c.audio.found();
    c.pet.do('startle');
    const at = this.spot(V);
    c.sprites.emit('ring', at, { size: 0.16, grow: 2.6, life: 0.5, color: [1, 0.92, 0.7] });
    c.sprites.sparkle(at, 6);
  }

  /** A finger comes down. True when it is on a bottle. */
  tap(x: number, y: number): boolean {
    if (!this.found || this.pour >= 0) return false;
    const { c } = this;
    let best: Jar | null = null, near = Infinity;
    for (const j of this.jars) {
      if (j.leaving || j.age < 0.1) continue;
      const at = this.middle(j, V), u = c.stage.pxPerUnit(at) * j.mesh.scale.y, p = c.px(at), dx = Math.abs(p.x - x), dy = y - p.y, half = (u * TALL) / 2;
      // Room for a finger beside and below; above the cap a paw may be waiting for a plaster.
      if (dx > (u * WIDE) / 2 + 10 * c.k || dy < -half || dy > half + 12 * c.k || dx >= near) continue;
      near = dx;
      best = j;
    }
    if (!best) return false;
    this.touched = true;
    if (best.choice.ok) this.cure(best);
    else this.refuse(best);
    return true;
  }

  /** The spoon came without medicine: look for it here. */
  ask(): void {
    if (!this.found) {
      this.c.remind('magnifier');
      return;
    }
    for (const j of this.jars) j.shake = 0.6;
    this.c.audio.tick(0.5);
  }

  /** Not this one: it shakes its head, and the germ shows itself again. */
  private refuse(j: Jar): void {
    const { c } = this;
    j.shake = 1;
    this.pulse = 1;
    c.audio.wrong(true);
    c.pet.do('flinch', this.spot(V));
    c.sprites.emit('ring', this.spot(V), { size: 0.17, grow: 1.8, life: 0.6, color: [1, 1, 0.9] });
    c.puzzle?.wrong(j.choice);
  }

  private cure(j: Jar): void {
    const { c, a } = this;
    this.pour = 0;
    j.flash = 0.5;
    c.audio.pop('stinger');
    c.puzzle?.solve();
    c.sprites.sparkle(this.middle(j, V), 8, 0.1);
    a.progress = 1;
    c.finish(a);
  }

  // ---- every frame ---------------------------------------------------------------------------------------------

  update(dt: number): void {
    this.t += dt;
    this.showGerm(dt);
    const { shelf } = this, want = this.here ? 1 : 0;
    this.up += clamp(want - this.up, -dt * 3.4, dt * 3);
    shelf.visible = this.up > 0.001;
    if (!shelf.visible) return;
    const { lay } = this;
    shelf.position.set(0, lay.top - 0.62 * (1 - ease.out(this.up)), FRONT);
    this.board.scale.x = lay.step / UPRIGHT.step;
    // Until the first try they take turns to hop: one of us!
    if (this.found && !this.touched && this.pour < 0 && (this.wave -= dt) <= 0) {
      this.wave = 3;
      this.jars.forEach((j, i) => { j.hop = 1 + i * 0.22; });
    }
    this.jars.forEach((j, i) => this.place(j, (i - (this.jars.length - 1) / 2) * lay.step, lay.size, dt));
    if (this.pour >= 0) this.pouring(dt, lay.size);
  }

  private place(j: Jar, x: number, size: number, dt: number): void {
    const { mesh } = j;
    j.age += dt;
    j.hop = Math.max(0, j.hop - dt * 1.9);
    j.shake = Math.max(0, j.shake - dt * 1.6);
    j.flash = Math.max(0, j.flash - dt);
    if (j.leaving) j.away = Math.min(1, j.away + dt * 2.2);
    if (this.pour >= 0 && !j.choice.ok) j.leaving = true;
    // Its own bit of a wave starts when the count falls below 1.
    const beat = j.hop > 1 ? (this.touched || j.flash > 0 ? j.hop - 1 : 0) : j.hop, high = Math.abs(Math.sin(beat * Math.PI)) * 0.075, come = ease.back(clamp(j.age / 0.36));
    mesh.visible = j.age > 0 && j.away < 1;
    const left = 1 - j.away * j.away;
    mesh.position.set(x, high + Math.sin(j.away * Math.PI) * 0.12, 0);
    mesh.rotation.set(0, j.away * 5, Math.sin(j.shake * 22) * 0.2 * j.shake);
    mesh.scale.set(size * left, size * Math.max(0.01, come * left) * (1 + high * 0.6), size * left);
    const lit = j.flash > 0 ? 0.5 - 0.5 * Math.cos(j.flash * 13) : 0;
    mesh.material.emissive.setRGB(lit * 0.5, lit * 0.4, lit * 0.15);
  }

  /** The bottle rises, tips over the spoon and fills it. */
  private pouring(dt: number, size: number): void {
    const was = this.pour, t = (this.pour += dt), { spoon, stream, syrup } = this, jar = this.jars[this.right], at = jar.mesh.position;
    const rise = ease.inOut(clamp(t / RISE)), down = ease.in(clamp((t - RISE - POUR) / AWAY));
    const mouth = TALL * size, bowl = X.set(-0.1, TALL * size * 0.75 + 0.02, 0.05), over = V.set(bowl.x - Math.sin(TILT) * mouth, bowl.y + 0.13 - Math.cos(TILT) * mouth, 0.05);
    at.lerp(over, rise);
    at.y -= down * 0.9;
    jar.mesh.rotation.z = -TILT * rise * (1 - down * 0.5);
    spoon.visible = t < RISE + POUR + AWAY;
    spoon.position.copy(bowl);
    spoon.position.y -= down * 0.9;
    spoon.scale.setScalar(1.25 * ease.back(clamp(t / 0.26)));
    const run = clamp((t - RISE) / POUR);
    if (syrup) {
      syrup.visible = run > 0.1;
      syrup.scale.setScalar(0.4 + 0.6 * run);
    }
    stream.visible = run > 0 && run < 1;
    stream.position.set(bowl.x, bowl.y + 0.13, 0.05);
    stream.scale.set(1 - run * 0.4, 0.12 * clamp(run * 6), 1 - run * 0.4);
    const { audio, sprites } = this.c;
    if (was < RISE && t >= RISE) audio.gulp();
    if (was < RISE + POUR && t >= RISE + POUR) {
      sprites.sparkle(this.shelf.localToWorld(V.copy(bowl)), 10, 0.1);
      audio.ding();
      this.poured();
    }
  }

  /** Under the glass it peeps out; once it is found it is big, looks at the player and stays until the medicine works. */
  private showGerm(dt: number): void {
    // Syrup has to be swallowed first. Cream goes on the spots, so there the germ flees as soon as it sees the tube.
    const { a, c, germ } = this, { pet } = c, u = pet.furU.uLens.value, home = this.home, gone = a.done || (this.pour > RISE + POUR && this.medicine === 'ointment');
    if (this.popped) return;
    const near = u.w > 0 && Math.hypot(u.x - home.x, u.y - home.y, u.z - home.z) < u.w + 0.05;
    const want = gone ? 0 : this.found ? BIG : near && a.stage === 'germy' ? 0.75 + a.progress * 0.8 : 0;
    this.pulse = Math.max(0, this.pulse - dt * 1.3);
    this.size += (want - this.size) * (1 - Math.exp(-dt * (want ? 13 : 9)));
    germ.visible = this.size > 0.03;
    if (gone && this.size < BIG * 0.7) {
      this.popped = true;
      germ.visible = false;
      c.sprites.puff(this.spot(V), 7, [1, 0.96, 0.85], 0.5);
      c.audio.bubble();
      return;
    }
    if (!germ.visible) return;
    const s = this.size * (1 + Math.sin(this.pulse * Math.PI * 3) * 0.22 * this.pulse + Math.sin(this.t * 5) * 0.02), roll = Math.sin(this.t * 2.6) * 0.13;
    F.set(0, 0.16, 1).normalize();
    if (!this.found) F.lerp(pet.normalToWorld(a.bone, a.normal), 0.7).normalize();
    U.set(Math.sin(roll), Math.cos(roll), 0);
    X.crossVectors(U, F).normalize();
    U.crossVectors(F, X).normalize();
    const at = this.spot(V);
    M.copy(pet.group.matrixWorld).invert();
    germ.matrix.makeBasis(X.multiplyScalar(s), F.multiplyScalar(s), U.multiplyScalar(-s)).setPosition(at).premultiply(M);
    germ.matrixWorldNeedsUpdate = true;
    const lit = Math.sin(this.pulse * Math.PI) * 0.4;
    germ.material.emissive.setRGB(lit, lit * 0.9, lit * 0.5);
  }

  /** Where it sits, in the rest pose: a sore tummy is felt all over, the germ is in the middle of it. */
  private get home(): Vector3 {
    return this.a.type === 'tummy' ? this.c.pet.belly : this.a.point;
  }

  /** The same place in the world, a little off the coat. */
  private spot(out: Vector3): Vector3 {
    this.c.pet.toWorld(this.a.bone, this.home, out);
    out.z += this.found ? 0.1 : 0.03;
    if (this.found && this.a.type === 'tummy') out.y += this.lay.climb;
    return out;
  }

  private middle(j: Jar, out: Vector3): Vector3 {
    return out.copy(j.mesh.position).setY(j.mesh.position.y + (TALL * j.mesh.scale.y) / 2).add(this.shelf.position);
  }

  dispose(): void {
    this.shelf.removeFromParent();
    this.germ.removeFromParent();
    this.germ.material.dispose();
    for (const j of this.jars) j.mesh.material.dispose();
    (this.board.material as MeshStandardMaterial).dispose();
    (this.stream.material as MeshStandardMaterial).dispose();
  }
}
