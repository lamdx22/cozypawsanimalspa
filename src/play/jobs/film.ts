// Something has dried onto the coat, paint or an old flake of the shell: take the corner that sticks up and pull across. The
// piece rolls up with the hand; torn off in haste, the rest stays to be peeled (M10_DESIGN, `film`).
import { BufferAttribute, BufferGeometry, Color, Mesh, type MeshStandardMaterial, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { ACTS, type Act } from '../../data/gestures';
import { clamp, damp, ease, rand } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import { screenColor } from '../../pet/dye';
import { Hug } from '../../pet/hug';
import { spinAcross } from '../../pet/looks';
import type { Pet } from '../../pet/pet';
import { Beat, pxTo } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import { Glow } from './glow';
import type { Job } from './job';

/** The piece before it is bent: half its size, corners along and across, how thick, how high it lies in the hair. */
const HALF = B.PEEL_WIDE / 2, HIGH = HALF * 0.68, ALONG = 32, ACROSS = 14, THICK = 0.007, LIES = 0.011;
/** It comes off from a corner, so the fold runs askew: the way of the pull, across and down. */
const SLANT = 0.62, DX = Math.cos(SLANT), DZ = -Math.sin(SLANT);
/** The roll: its core and the gap between two turns. The corner that waits for a hand is bent wider, but far enough over to
 * show its pale underside. */
const CORE = 0.017, TURN = 0.013, CORNER = 0.105, OPEN = 0.031;
/** It clings: the hand goes so much further than the fold. */
const CLINGS = 1.3;
/** The last bit lets go by itself. */
const TAIL = 0.035;
/** The hair under it comes free in so many strips. */
const STRIPS = 4;

const V = new Vector3();
const W = new Vector3();
const WHITE = new Color('#fffaf0');

/** Dried paint: plates with cracks between them, a chalky rim, and only a stretch of it for a piece that was torn. */
class Crust {
  readonly glow = new Glow();
  /** The part of the piece that is there, as lengths along the pull. */
  readonly part = { value: [-9, 9] };
  /** Where the fold is: the roll throws a shadow there. */
  readonly fold = { value: 9 };

  constructor(seed: number) {
    const m = this.material, plain = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      plain.call(m, s, r);
      s.uniforms.uPart = this.part;
      s.uniforms.uFold = this.fold;
      s.uniforms.uSeed = { value: seed };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aFilm;\nvarying vec4 vFilm;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFilm = aFilm;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec4 vFilm; // flat place, along the pull, how near the rim
uniform vec2 uPart;
uniform float uFold;
uniform float uSeed;
vec2 toss(vec2 p) { p = fract(p * vec2(0.1031, 0.1030) + uSeed * 0.137); p += dot(p, p.yx + 33.33); return fract((p.xx + p.yx) * p.xy * 7.13); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(toss(i).x, toss(i + vec2(1.0, 0.0)).x, f.x), mix(toss(i + vec2(0.0, 1.0)).x, toss(i + 1.0).x, f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float ragged = (soft(vFilm.xy * 130.0) - 0.5) * 0.02;
if (vFilm.z + ragged < uPart.x || vFilm.z + ragged > uPart.y) discard;
vec2 cell = vFilm.xy * 15.0 + (vec2(soft(vFilm.xy * 30.0), soft(vFilm.yx * 30.0 + 7.0)) - 0.5) * 0.5, home = floor(cell);
float d1 = 9.0, d2 = 9.0;
vec2 mine = home;
for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
  vec2 o = home + vec2(float(i), float(j)), to = o + 0.15 + 0.7 * toss(o) - cell;
  float d = length(to);
  if (d < d1) { d2 = d1; d1 = d; mine = o; } else d2 = min(d2, d);
}
// Not every crack goes all the way: some plates still hang together.
float gape = 0.085 * smoothstep(0.3, 0.62, soft(vFilm.xy * 21.0 + 5.0)), split = d2 - d1, fine = fwidth(split);
float crack = (1.0 - smoothstep(gape - fine, gape + fine, split)) * step(0.001, gape);
float lip = smoothstep(gape + 0.16, gape + 0.02, split) * smoothstep(0.02, 0.06, gape);
float rim = smoothstep(0.9, 0.96, vFilm.w);
diffuseColor.rgb *= 0.9 + 0.2 * toss(mine + 3.0).x;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.14 * lip + 0.3 * rim);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb * 0.45, crack);
diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(uFold - 0.075, uFold + 0.01, vFilm.z) * step(vFilm.z, uFold + 0.02);`)
        .replace('float roughnessFactor = vRough.x;', 'float roughnessFactor = min(1.0, vRough.x + 0.5 * max(crack, rim));');
    };
    m.customProgramCacheKey = () => 'film';
  }

  get material(): MeshStandardMaterial {
    return this.glow.material;
  }
}

export class Film implements Job {
  holding = false;
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly hug: Hug;
  private readonly turn: number;
  private readonly mesh: Mesh;
  private readonly crust: Crust;
  /** The piece lying flat, and the same with what is loose rolled up. `at` holds x, z, the way along the pull and the rim. */
  private readonly flat: BufferGeometry;
  private readonly at4: Float32Array;
  private readonly loose: number[] = [];
  private readonly strips: ((amount: number) => void)[] = [];
  private readonly down = new Float32Array(STRIPS).fill(1);
  /** Lengths along the pull: the corner, where the fold is at the start, where it is at the end, where it is now, where the piece begins. */
  private readonly tip: number;
  private readonly start: number;
  private readonly end: number;
  private fold: number;
  private edge: number;
  /** Flat place of the corner. */
  private readonly corner: [number, number] = [0, 0];
  /** Rest-pose places: what the hand takes, and the way it goes from the first fold to the last. */
  private readonly grip = new Vector3();
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private x0 = 0;
  private y0 = 0;
  private p0 = 0;
  /** 1 the corner stands up and waits, 0 rolled up tight. */
  private open = 1;
  private strain = 0;
  private want = 0;
  private call = 0;
  private rasp = 0;
  private haste = 0;
  private asked = 0;
  private laid = NaN;
  private t: number;
  private readonly dots = new Beat();
  private readonly cry = new Beat();

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    this.t = a.id * 1.7;
    // The corner is on the outer side: the pull goes over the pet, where there is room for a hand.
    this.turn = spinAcross(pet, a.bone, a.normal) + (pet.toWorld(a.bone, a.point, V).x < -0.03 ? Math.PI : 0) + (((a.id * 0.618) % 1) - 0.5) * 0.3;
    this.hug = new Hug(pet, a.bone, a.point, a.normal, this.turn, HALF * 1.06, HIGH * 1.06);
    a.fit = this.hug.fit;
    this.flat = sheet(a.id, new Color(a.color));
    this.at4 = this.flat.getAttribute('aFilm').array as Float32Array;
    let tip = -9, end = 9;
    for (let i = 0; i < this.at4.length; i += 4) {
      end = Math.min(end, this.at4[i + 2]);
      if (this.at4[i + 2] <= tip) continue;
      tip = this.at4[i + 2];
      this.corner = [this.at4[i], this.at4[i + 1]];
    }
    this.tip = this.edge = tip;
    this.fold = this.start = tip - CORNER;
    this.end = end + TAIL;
    this.crust = new Crust((a.id * 3.7) % 11);
    this.mesh = new Mesh(this.hug.bend(this.flat, 1, 1, LIES), this.crust.material);
    a.prop = this.mesh;
    pet.attach(a.bone, this.mesh, a.point, a.normal, this.turn);
    this.pressDown();
    this.spot(this.start, this.from);
    this.spot(this.end, this.to);
    this.curl();
  }

  /** The hair lies flat under it, strip by strip along the pull. */
  private pressDown(): void {
    const all = this.hug.footprint(this.flat, 1), wide = (this.tip - this.end + TAIL) / STRIPS;
    for (let n = 0; n < STRIPS; n++) {
      const own: number[] = [];
      for (let i = 0; i < all.length / 3; i++) if (Math.min(STRIPS - 1, Math.floor((this.tip - this.at4[i * 4 + 2]) / wide)) === n) own.push(all[i * 3], all[i * 3 + 1], all[i * 3 + 2]);
      this.strips.push(this.pet.nap.press(this.a.bone, Float32Array.from(own)));
    }
    this.strips.forEach((press) => press(this.a.shown));
  }

  /** The place on the skin where the corner comes by on its way, in the rest pose. */
  private spot(along: number, out: Vector3): Vector3 {
    const back = this.tip - along;
    return out.copy(this.hug.spot(this.corner[0] - DX * back, this.corner[1] - DZ * back).point);
  }

  /** Bends everything past the fold, or only what is loose. */
  private curl(): void {
    const { at4, flat, fold, loose } = this, pos = flat.getAttribute('position') as BufferAttribute, nor = flat.getAttribute('normal') as BufferAttribute;
    const all = this.laid !== fold;
    if (all) {
      loose.length = 0;
      for (let i = 0; i < pos.count; i++) if (at4[i * 4 + 2] > fold) loose.push(i);
      this.spot(fold + Math.min(0.045, (this.edge - fold) * 0.6), this.grip).addScaledVector(this.a.normal, 0.03);
    }
    const long = this.edge - fold, tight = Math.sqrt(CORE * CORE + (long * TURN) / Math.PI), wave = this.flutter();
    const r = tight + ((OPEN * (1 + wave)) / Math.max(0.04, this.a.shown * this.a.shown) - tight) * this.open, gap = TURN * (1 - this.open) + 1e-4;
    for (let k = 0, n = all ? pos.count : loose.length; k < n; k++) {
      const i = all ? k : loose[k], x = at4[i * 4], z = at4[i * 4 + 1], s = (at4[i * 4 + 2] - fold) * (1 + this.strain * 0.55), up = i < pos.count / 2 ? 1 : -1, rim = at4[i * 4 + 3];
      const thick = THICK * 0.5 * up * Math.sqrt(Math.max(0, 1 - rim * rim));
      if (s <= 0) {
        const out = rim > 0.999 ? 0.8 : 0, l = Math.hypot(x, z) || 1;
        pos.setXYZ(i, x, thick, z);
        nor.setXYZ(i, (x / l) * out, up * (1 - out * 0.3), (z / l) * out);
        continue;
      }
      // An evenly wound roll: every turn is a little tighter than the one around it.
      const q = Math.sqrt(Math.max(CORE * CORE * 0.5, r * r - (s * gap) / Math.PI)), turn = ((2 * Math.PI) / gap) * (r - q), sin = Math.sin(turn), cos = Math.cos(turn);
      const go = q * sin - thick * sin - s / (1 + this.strain * 0.55), high = r - q * cos + thick * cos;
      pos.setXYZ(i, x + DX * go, high, z + DZ * go);
      nor.setXYZ(i, -sin * DX * up, cos * up, -sin * DZ * up);
    }
    this.hug.lay(flat, this.mesh.geometry, 1, 1, LIES, 0, 1, all ? undefined : loose);
    this.laid = this.crust.fold.value = fold;
  }

  /** Two quick waves and a rest; it cannot keep still when it is talked to. */
  private flutter(): number {
    const beat = this.t % 1.9, wave = beat < 0.95 ? Math.sin((beat / 0.95) * Math.PI * 4) * Math.sin((beat / 0.95) * Math.PI) : 0;
    return 0.12 + wave * 0.4 + this.call * Math.sin(this.t * 34) * 0.3;
  }

  redraw(): void {}

  at(out: Vector3): Vector3 {
    return this.pet.toWorld(this.a.bone, this.grip, out);
  }

  /** The way of the hand on the screen, y down, from the first fold to the last. */
  private way(c: Care, out: Vector3): Vector3 {
    const p = c.px(this.pet.toWorld(this.a.bone, this.from, out)), x = p.x, y = p.y, q = c.px(this.pet.toWorld(this.a.bone, this.to, out));
    return out.set(q.x - x, q.y - y, 0).multiplyScalar(CLINGS);
  }

  reach(c: Care, t: Touch): number | null {
    const px = pxTo(c, t, this.at(W));
    if (px < B.PEEL_GRAB_PX * c.k) return px;
    // Anywhere else on it: the corner waves, nothing is wrong.
    return pxTo(c, t, this.pet.toWorld(this.a.bone, this.a.point, W)) < HALF * this.a.fit * c.stage.pxPerUnit(W) ? px : null;
  }

  work(c: Care, t: Touch, dt: number): boolean {
    const { a, pet } = this, { k } = c;
    if (!this.holding) {
      if (pxTo(c, t, this.at(W)) >= B.PEEL_GRAB_PX * k) {
        this.call = 1;
        return false;
      }
      this.holding = true;
      this.x0 = t.x;
      this.y0 = t.y;
      this.p0 = a.progress;
      this.rasp = a.progress;
      this.haste = 0;
      a.nudge(0.6);
      c.audio.stretch(0);
    }
    const way = this.way(c, W), long = way.length(), dx = t.x - this.x0, dy = t.y - this.y0, dist = Math.hypot(dx, dy), along = (dx * way.x + dy * way.y) / long;
    const off = dist > 10 * k && along < Math.cos((B.PEEL_OFF_DEG * Math.PI) / 180) * dist;
    c.box.grip = 1;
    pet.hold = 'tickle';
    pet.pullX = pet.pullY = 0;
    this.haste += (t.path / Math.max(dt, 1e-3) - this.haste) * damp(40, dt);
    this.want = off ? clamp(dist / (70 * k)) : 0;
    if (off) {
      // It only stretches, and the coat comes along.
      pet.hold = 'pull';
      pet.pullX = clamp(-dx / (90 * k), -0.7, 0.7);
      pet.pullY = clamp(dy / (90 * k), -0.5, 0.5);
      if (this.cry.tick(dt, 0.25) && t.speed > 10) c.audio.creak(this.want * 0.5);
      return false;
    }
    const was = a.progress;
    a.progress = Math.max(was, clamp(this.p0 + along / long));
    if (a.progress - this.rasp > 0.09) {
      this.rasp = a.progress;
      c.audio.peel(a.progress);
      this.crumbs(c, 2);
    }
    if (a.progress >= 1) this.off(c, way);
    else if (this.haste > B.PEEL_TEAR_PX_PER_SEC * k && a.progress > 0.15 && a.progress < 0.7) this.tear(c, way);
    return a.progress > was || dist < 6 * k;
  }

  private crumbs(c: Care, n: number): void {
    this.at(V);
    for (let i = 0; i < n; i++) c.sprites.emit('dot', V, { size: rand(0.014, 0.03), vel: [rand(-0.25, 0.25), rand(0.05, 0.4), 0.25], gravity: 1.8, spin: rand(-6, 6), life: rand(0.4, 0.7), color: screenColor(this.a.color, rand(0, 0.3)) });
  }

  /** `mesh` flies off to where it was pulled, turning over. */
  private fling(c: Care, mesh: Mesh, way: Vector3, done: () => void): void {
    c.stage.scene.attach(mesh);
    const at = mesh.position.clone(), side = Math.sign(way.x) || 1, z = mesh.rotation.z, s = mesh.scale.x;
    // It spins around the roll, not around the middle of where it lay.
    const hub = this.at(new Vector3()).sub(at), turned = new Vector3();
    c.tweens.add({
      dur: 0.95, ease: ease.linear,
      update: (k) => {
        const size = 1 - ease.in(clamp((k - 0.45) / 0.55)), spin = -side * k * 5;
        turned.copy(hub).applyAxisAngle(Z, spin).multiplyScalar(size);
        mesh.position.set(at.x + hub.x - turned.x + side * k * 0.6, at.y + hub.y - turned.y + Math.sin(k * 2.5) * 0.4 - k * k * 0.42, at.z + hub.z - turned.z + 0.05 + k * 0.3);
        mesh.rotation.z = z + spin;
        mesh.scale.setScalar(Math.max(0.001, s * size));
      },
      done,
    });
  }

  /** Too fast: what was loose flies off, the rest has a new corner. */
  private tear(c: Care, way: Vector3): void {
    const { a, mesh, crust } = this, off = new Mesh(mesh.geometry.clone(), undefined as unknown as MeshStandardMaterial), skin = new Crust((a.id * 3.7) % 11);
    skin.part.value = [this.fold, this.edge];
    off.material = skin.material;
    mesh.parent!.add(off);
    off.position.copy(mesh.position);
    off.quaternion.copy(mesh.quaternion);
    this.fling(c, off, way, () => {
      off.removeFromParent();
      off.geometry.dispose();
      skin.glow.dispose();
    });
    this.edge = this.fold;
    crust.part.value = [-9, this.edge];
    this.fold = Math.max(this.end + 0.02, this.fold - CORNER * 0.8);
    a.progress = (this.start - this.fold) / (this.start - this.end);
    this.open = 1;
    this.laid = NaN;
    this.letGo(c);
    c.audio.rip();
    this.crumbs(c, 8);
    a.nudge();
    this.call = 1;
    c.pet.do('startle');
  }

  private off(c: Care, way: Vector3): void {
    const { a, mesh, pet } = this;
    this.letGo(c);
    this.fold = this.end;
    this.curl();
    this.at(V);
    a.prop = null;
    c.audio.rip();
    c.audio.pop('leaf');
    this.crumbs(c, 6);
    c.sprites.puff(V, 4, screenColor(a.color, 0.55), 0.45);
    c.sprites.emit('ring', V, { size: 0.12, grow: 2.6, life: 0.28 });
    c.sprites.hearts(V, 3);
    this.fling(c, mesh, way, () => mesh.removeFromParent());
    pet.do('relief', V);
    c.finish(a);
  }

  private letGo(c: Care): void {
    this.holding = false;
    this.want = 0;
    c.box.grip = 0;
  }

  release(c: Care): void {
    if (!this.holding) return;
    this.letGo(c);
    this.a.nudge(0.5);
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    this.asked = this.a.open && inHand ? (this.holding ? 0.2 : 1) : 0;
    if (!this.asked || c.box.grip > 0 || !this.dots.tick(dt, 0.16)) return;
    // Little lights run from the corner across the piece: that way.
    const k = (this.t * 0.8) % 1.5;
    if (k > 1) return;
    this.pet.toWorld(this.a.bone, V.copy(this.grip).lerp(this.to, k), W).z += 0.07;
    c.sprites.emit('dot', W, { size: 0.034, grow: 0.4, life: 0.5, color: [1, 0.82, 0.34], alpha: 0.95 });
  }

  update(dt: number): void {
    const { a, mesh, pet } = this;
    this.t += dt;
    this.call = Math.max(0, this.call - dt * 1.6);
    // Nothing of it is left: the last hair stands up.
    const on = a.done ? 0 : Math.min(1, a.shown * 1.6), wide = (this.start - this.end) / STRIPS;
    for (let n = 0; n < STRIPS; n++) {
      const want = a.progress > 0 && this.fold < this.start - wide * (n + 0.9) ? 0 : on;
      if (this.down[n] === want) continue;
      this.down[n] = want > this.down[n] ? want : Math.max(want, this.down[n] - dt / 0.3);
      this.strips[n](this.down[n]);
    }
    if (a.prop !== mesh) return;
    if (a.done) { // healed from outside
      mesh.visible = false;
      return;
    }
    mesh.visible = !a.unseen;
    this.crust.glow.update(dt, Math.max(this.asked, a.flash > 0 ? 1 : 0));
    // The roll follows the finger softly, but never lags behind by more than a hair.
    const due = this.start - (this.start - this.end) * a.progress;
    if (this.fold > due) this.fold = Math.max(due, this.fold + (due - this.fold) * damp(38, dt) - 0.0004);
    const rolled = this.edge - this.fold > CORNER * 1.3;
    this.open += ((this.holding || rolled ? (this.holding ? 0 : 0.12) : 1) - this.open) * damp(12, dt);
    this.strain += (this.want - this.strain) * damp(14, dt);
    this.curl();
    pet.attach(a.bone, mesh, a.point, a.normal, this.turn);
    mesh.scale.setScalar(1 + Math.sin(a.bump * Math.PI * 3) * a.bump * 0.07 + (a.flash > 0 ? Math.sin(a.flash * 12) * 0.05 : 0));
    if (a.shown < 1) mesh.position.addScaledVector(V.copy(a.normal).transformDirection(pet.boneInverse(a.bone)), -0.02 * (1 - a.shown)); // rises through the wet hair
  }

  show(c: Care, path: number[]): Act {
    const p = c.px(this.at(W)), x = p.x, y = p.y, way = this.way(c, W), left = B.HAND_MORE - this.a.progress;
    path.push(x, y, x + way.x * left, y + way.y * left);
    return ACTS.tug;
  }

  missing(): string[] {
    return this.a.done ? [] : ['peel'];
  }

  dispose(): void {
    this.flat.dispose();
    this.crust.glow.dispose();
  }
}

const Z = new Vector3(0, 0, 1);

/** A splash with an uneven outline, top and underside: all of it lies on y = 0. */
function sheet(seed: number, color: Color): BufferGeometry {
  const nx = ALONG + 1, nz = ACROSS + 1, half = nx * nz, n = half * 2;
  const at = new Float32Array(n * 4), col = new Float32Array(n * 3), rough = new Float32Array(n * 2), index: number[] = [];
  const top = color.clone().lerp(WHITE, 0.06), back = color.clone().lerp(WHITE, 0.4), s = seed * 2.4;
  for (let v = 0; v < n; v++) {
    const i = v % nx, j = Math.floor((v % half) / nx), a = (i / ALONG) * 2 - 1, b = (j / ACROSS) * 2 - 1, rim = Math.max(Math.abs(a), Math.abs(b)), way = Math.atan2(b, a), cos = Math.cos(way), sin = Math.sin(way);
    // A square with round corners, swollen here and drawn in there.
    const r = Math.pow(Math.pow(Math.abs(cos) / HALF, 3) + Math.pow(Math.abs(sin) / HIGH, 3), -1 / 3) * (0.93 + 0.05 * Math.sin(3 * way + s) + 0.035 * Math.sin(5 * way + s * 1.7) + 0.025 * Math.sin(9 * way + s * 2.3));
    const x = cos * r * rim, z = sin * r * rim;
    at.set([x, z, x * DX + z * DZ, rim], v * 4);
    (v < half ? top : back).toArray(col, v * 3);
    rough[v * 2] = v < half ? 0.34 : 0.55;
    if (i === ALONG || j === ACROSS) continue;
    if (v < half) index.push(v, v + nx, v + 1, v + 1, v + nx, v + nx + 1);
    else index.push(v, v + 1, v + nx, v + 1, v + nx + 1, v + nx);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 0 ? at[(i / 3) * 4] : i % 3 === 2 ? at[((i - 2) / 3) * 4 + 1] : 0)), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? (i / 3 < half ? 1 : -1) : 0)), 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('aRough', new BufferAttribute(rough, 2));
  g.setAttribute('aFilm', new BufferAttribute(at, 4));
  g.setIndex(index);
  return g;
}
