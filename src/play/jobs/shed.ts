// Moulting: loose tufts all over the front, combed out by five long strokes from top to bottom. What comes off rolls up into a
// ball of fluff, and with the last stroke the ball opens its eyes (M10_DESIGN, `shed`).
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { ACTS, type Act } from '../../data/gestures';
import { propGeometry } from '../../core/props';
import { clamp, damp, ease, lerp, rand, Spring } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import { BONES, type BoneId, coated } from '../../pet/model';
import type { Pet } from '../../pet/pet';
import { sightOf } from '../../pet/sight';
import type { Care, Touch } from '../../tools/types';
import { Glow } from './glow';
import type { Job } from './job';

/** Tufts of one stroke, from top to bottom. */
const ROW = 6;
/** Height of a tuft, and of the ball when it is all there: the ball is modelled much smaller. */
const TUFT = 0.135, BALL = 1.75;
/** From the middle out: the order the teaching hand takes them in. */
const ORDER = [2, 1, 3, 0, 4];

const V = new Vector3();
const W = new Vector3();
const N = new Vector3();
const P = new Vector3();
const S = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
const M = new Matrix4();
const UP = new Vector3(0, 1, 0);

interface Tuft { bone: BoneId; at: Vector3; way: Vector3; lane: number; row: number; size: number; spin: number; away: number; caught: boolean; hang: Vector3 | null; fly: number; from: Vector3 }

export class Shed implements Job {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly glow = new Glow('hair');
  private readonly plain = new Glow();
  private readonly mesh: InstancedMesh;
  private readonly tufts: Tuft[] = [];
  private readonly ball: Mesh;
  private readonly fat = new Spring(0, 190, 10);
  private readonly comb = new Vector3();
  /** Where the comb was last on the coat. */
  private readonly coat = new Vector3();
  /** Of every lane: how much of its stroke is done, 0..1. A short stroke counts, the next one goes on from there. */
  private readonly done: number[] = Array(B.SHED_STROKES).fill(0);
  /** Lanes that still have their tufts, in the order they are shown. */
  private readonly left = ORDER.slice(0, B.SHED_STROKES);
  /** The stroke going on: its lane, or -1 before it has one or after it has done its work. */
  private lane = -1;
  private touch: Touch | null = null;
  private armed = true;
  private top = 0;
  private low = 0;
  /** Pixels this stroke has gone down, and how many of them are in `done` already. */
  private counted = 0;
  private went = 0;
  private stale = 9;
  private asked = 0;
  private t = 0;
  private hue: [number, number, number];

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    const base = pet.furU.uBase.value, light = new Color().copy(base as unknown as Color).lerp(new Color('#fff3e0'), 0.34), dark = new Color().copy(base as unknown as Color).multiplyScalar(0.8);
    this.hue = [Math.sqrt(light.r), Math.sqrt(light.g), Math.sqrt(light.b)];
    this.plant();
    this.mesh = new InstancedMesh(clump(dark, light), this.glow.material, this.tufts.length);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    pet.group.add(this.mesh);
    this.ball = new Mesh(woolly(light, dark.clone().lerp(light, 0.4)), this.plain.material);
    this.ball.visible = false;
    pet.group.add(this.ball);
  }

  /** Five columns down what the player sees of body and legs, each from top to bottom. */
  private plant(): void {
    const { fur } = this.pet.model, pos = fur.getAttribute('position'), nor = fur.getAttribute('normal'), tag = fur.getAttribute('aBone'), hair = coated(fur), sight = sightOf(fur);
    const spots: number[] = [];
    let wide = 0, top = 0, foot = 9;
    for (let i = 0; i < pos.count; i++) {
      const bone = BONES[tag.getX(i)];
      if (!/^(body|arm|leg)/.test(bone) || !sight.seen[i] || sight.facing[i] < 0.28 || !hair(i)) continue;
      spots.push(i);
      wide = Math.max(wide, Math.abs(pos.getX(i)));
      top = Math.max(top, pos.getY(i));
      foot = Math.min(foot, pos.getY(i));
    }
    const lanes = B.SHED_STROKES, tall = top - foot;
    for (let n = 0; n < lanes * ROW; n++) {
      const lane = Math.floor(n / ROW), row = n % ROW, side = (lane / (lanes - 1)) * 2 - 1;
      const x = side * wide * 0.8 + rand(-0.025, 0.025), y = foot + tall * (0.93 - (row / (ROW - 1)) * 0.8) + rand(-0.02, 0.02);
      let best = spots[0], far = Infinity;
      for (const i of spots) {
        let d = Math.abs(pos.getX(i) - x) * 1.3 + Math.abs(pos.getY(i) - y) - sight.facing[i] * 0.03;
        for (const o of this.tufts) d += Math.max(0, 0.07 - V.fromBufferAttribute(pos, i).distanceTo(o.at)) * 3;
        if (d < far) {
          far = d;
          best = i;
        }
      }
      // Hair lies down; loose hair has come up out of it.
      const way = new Vector3().fromBufferAttribute(nor, best).add(V.set(rand(-0.3, 0.3), -0.5, 0.15)).normalize();
      this.tufts.push({ bone: BONES[tag.getX(best)], at: new Vector3().fromBufferAttribute(pos, best), way, lane, row, size: TUFT * rand(0.8, 1.2), spin: rand(-0.9, 0.9), away: 0, caught: false, hang: null, fly: 0, from: new Vector3() });
    }
  }

  redraw(): void {}

  private first(lane: number, row: number, out: Vector3): Vector3 {
    const t = this.tufts[lane * ROW + row];
    return this.pet.toWorld(t.bone, t.at, out);
  }

  at(out: Vector3): Vector3 {
    return this.left.length ? this.first(this.left[0], 2, out) : this.ball.getWorldPosition(out);
  }

  reach(c: Care, t: Touch): number | null {
    if (t.hit) return 40;
    // Beside the pet it still goes on, a stroke does not end between body and leg. It may start next to it as well.
    if (this.lane >= 0 && t === this.touch) return 60;
    for (const lane of this.left) {
      const p = c.px(this.first(lane, 0, V)), x = p.x, y = p.y, q = c.px(this.first(lane, ROW - 1, V)), k = clamp((t.y - y) / Math.max(1, q.y - y));
      if (Math.hypot(lerp(x, q.x, k) - t.x, lerp(y, q.y, k) - t.y) < 40 * c.k) return 40;
    }
    return null;
  }

  /** Pixels a stroke has to be long: not more than the pet is tall. */
  private need(c: Care): number {
    const y = c.px(this.first(2, 0, V)).y, foot = c.px(this.first(2, ROW - 1, V)).y;
    return Math.min(B.SHED_PX * c.k, (foot - y) * 1.05);
  }

  work(c: Care, t: Touch): boolean {
    const { k } = c;
    this.stale = 0;
    c.pet.hold = 'scrub';
    if (t !== this.touch) this.start(t, true);
    this.comb.copy(t.hit?.point ?? c.box.position);
    if (t.hit) this.coat.copy(t.hit.point);
    // Without lifting: back up again, and the next one can begin.
    this.low = Math.max(this.low, t.y);
    if (this.low - t.y > B.SHED_BACK_PX * k) this.start(t, true);
    if (!this.armed || !this.left.length) return true;
    if (this.lane < 0) this.top = Math.min(this.top, t.y);
    const down = t.y - this.top;
    if (this.lane < 0) {
      if (down < (this.done[this.left[0]] > 0 ? 5 : 14) * k) return true;
      this.lane = this.nearest(c, t);
      if (!t.hit) this.first(this.lane, ROW - 1, this.coat);
      c.audio.brush();
    }
    this.went = Math.max(this.went, down);
    const { done, lane } = this, before = done[lane], p = clamp(before + (this.went - this.counted) / this.need(c));
    done[lane] = p;
    this.counted = this.went;
    let caught = 0;
    for (let row = 0; row < ROW; row++) {
      const f = this.tufts[lane * ROW + row], was = f.caught || f.hang !== null;
      f.caught = p > (row + 0.4) / ROW;
      if (f.caught) caught++;
      if (f.caught && !was) c.audio.fluff(row);
    }
    this.a.progress = this.part();
    if (caught && Math.random() < 0.35) this.hairs(c, this.comb, 1);
    if (p >= 1 || (before > 0 && p > 0.9)) this.out(c); // nobody has to come back for the last hairs
    return true;
  }

  /** How far all of it is, half-combed lanes included. */
  private part(): number {
    let sum = this.a.count;
    for (const lane of this.left) sum += this.done[lane] * 0.999;
    return sum / B.SHED_STROKES;
  }

  /** The comb leaves a lane half way: what it has gathered stays hanging in the coat where it was, and that lane is shown next. */
  private rest(): void {
    const { lane, left, pet } = this;
    for (let row = 0; row < ROW; row++) {
      const f = this.tufts[lane * ROW + row];
      if (!f.caught) continue;
      f.caught = false;
      pet.toRest(f.bone, this.bunch(row, this.coat, W), (f.hang ??= new Vector3()));
    }
    left.splice(left.indexOf(lane), 1);
    left.unshift(lane);
  }

  /** Where a tuft hangs on a comb. */
  private bunch(row: number, comb: Vector3, out: Vector3): Vector3 {
    return out.copy(comb).add(V.set(Math.cos(row * 2.1) * 0.055, 0.03 - row * 0.012, 0.075));
  }

  private start(t: Touch, armed: boolean): void {
    if (this.lane >= 0) this.rest();
    this.went = this.counted = 0;
    this.touch = t;
    this.armed = armed;
    this.lane = -1;
    this.top = this.low = t.y;
  }

  private nearest(c: Care, t: Touch): number {
    let best = this.left[0], far = Infinity;
    for (const lane of this.left) {
      const d = Math.abs(c.px(this.first(lane, 2, V)).x - t.x);
      if (d < far) {
        far = d;
        best = lane;
      }
    }
    return best;
  }

  private hairs(c: Care, at: Vector3, n: number): void {
    for (let i = 0; i < n; i++) c.sprites.emit('hair', V.copy(at).add(W.set(rand(-0.1, 0.1), rand(-0.05, 0.08), 0.1)), { size: rand(0.05, 0.1), vel: [rand(-0.4, 0.4), rand(0.2, 0.6), 0.25], gravity: 0.4, drag: 1.4, life: rand(0.8, 1.4), rot: rand(0, 6), spin: rand(-4, 4), wobble: 0.4, color: this.hue });
  }

  /** A long stroke: its tufts let go and fly to the ball. */
  private out(c: Care): void {
    const { a, ball, pet, tufts, lane } = this;
    this.left.splice(this.left.indexOf(lane), 1);
    this.armed = false;
    this.lane = -1;
    this.low = -1e9;
    if (!ball.visible) {
      ball.visible = true;
      // On the free side of the table, its back to the player: nobody knows yet that it has a face.
      ball.position.set(0.5, 0, 0.42);
      ball.position.x = Math.min(0.56, c.stage.width / 2 / c.stage.pxPerUnit(V.copy(ball.position)) - 0.18);
      ball.rotation.y = Math.PI;
    }
    for (let row = 0; row < ROW; row++) {
      const f = tufts[lane * ROW + row];
      f.fly = 0.001 - row * 0.07;
      this.mesh.getMatrixAt(lane * ROW + row, M);
      f.from.setFromMatrixPosition(M);
    }
    a.count++;
    a.progress = a.count / B.SHED_STROKES;
    c.box.press();
    c.audio.pop('burr');
    this.hairs(c, this.comb, 7);
    const n = a.count, last = !this.left.length;
    c.tweens.after(0.42, () => {
      this.fat.v += 7;
      c.audio.bounce(n);
      c.sprites.puff(ball.getWorldPosition(new Vector3()).add(UP.clone().multiplyScalar(0.08)), 4, this.hue, 0.3);
    });
    if (last) this.wake(c);
    else if (n === 3) { // fluff in the nose
      c.tweens.after(0.35, () => {
        pet.do('sneeze');
        c.tweens.after(0.42, () => {
          c.audio.sneeze();
          this.hairs(c, pet.skel.mouth.getWorldPosition(new Vector3()), 9);
        });
      });
    } else c.tweens.after(0.2, () => pet.do('wriggle'));
    if (last) c.finish(a);
  }

  /** The ball turns round, looks up, hops and rolls away. */
  private wake(c: Care): void {
    const { ball, pet } = this;
    c.tweens.after(0.75, () => {
      c.audio.found();
      pet.do('proud');
      c.sprites.sparkle(pet.toWorld('body', pet.belly, new Vector3()), 8, 0.3);
      pet.glance(ball.getWorldPosition(new Vector3()), 2.2, 0.6);
      this.fat.v += 5;
      c.tweens.add({ dur: 0.35, ease: ease.out, update: (k) => { ball.rotation.y = Math.PI * (1 - k); } });
    });
    c.tweens.after(1.35, () => {
      c.audio.quack('!');
      const at = ball.position.clone();
      let hops = 0;
      c.tweens.add({
        dur: 1.6, ease: ease.linear,
        update: (k) => {
          const h = Math.min(2, Math.floor(k * 4)), hop = k < 0.5 ? Math.sin(((k * 4) % 1) * Math.PI) * 0.13 : 0, go = ease.in(clamp((k - 0.5) * 2));
          if (h > hops && k < 0.55) {
            hops = h;
            c.audio.bounce(6 + h);
            this.fat.v -= 4;
          }
          ball.position.set(at.x + go * 1.6, at.y + hop, at.z);
          ball.rotation.z = -go * 11;
        },
        done: () => { ball.visible = false; },
      });
    });
  }

  tick(_c: Care, dt: number, inHand: boolean): void {
    this.asked = this.a.open && inHand ? (this.lane >= 0 ? 0.35 : 1) : 0;
    if (!this.a.open) return;
    // The comb is gone in the middle of a stroke.
    if ((this.stale += dt) > 0.1 && this.lane >= 0) {
      this.start(this.touch!, false);
      this.touch = null;
    }
  }

  update(dt: number): void {
    const { tufts, mesh, pet, ball, a } = this;
    this.t += dt;
    this.glow.update(dt, Math.max(this.asked * 0.6, a.flash > 0 ? 1 : 0));
    this.plain.update(dt, 0);
    const own = pet.group.scale.x;
    tufts.forEach((f, i) => {
      if (f.fly >= 1) {
        mesh.setMatrixAt(i, GONE);
        return;
      }
      const next = f.lane === this.left[0], wave = Math.sin(this.t * (next ? 4.2 : 2.6) + i * 1.9) * (next && this.asked ? 0.2 : 0.1);
      pet.group.worldToLocal(pet.toWorld(f.bone, f.hang ?? f.at, P));
      N.copy(f.way);
      N.x += wave;
      pet.normalToWorld(f.bone, N.normalize(), N);
      f.away += ((f.caught ? 1 : 0) - f.away) * damp(f.caught ? 24 : 9, dt);
      if (f.away > 0.002) { // hangs on the comb, in a bunch
        P.lerp(pet.group.worldToLocal(this.bunch(f.row, this.comb, W)), f.away);
      }
      let size = f.size * (1 + Math.sin(a.bump * Math.PI * 3) * a.bump * 0.2 + f.away * 0.25);
      if (f.fly !== 0) {
        f.fly = Math.min(1, f.fly + dt / 0.42);
        const k = Math.max(0, f.fly);
        P.lerpVectors(f.from, V.copy(ball.position).setY(0.09), ease.inOut(k));
        P.y += Math.sin(k * Math.PI) * 0.22;
        size *= 1 - k * 0.45;
      }
      Q.setFromUnitVectors(UP, N).multiply(Q2.setFromAxisAngle(UP, f.spin + Math.max(0, f.fly) * 9));
      mesh.setMatrixAt(i, M.compose(P, Q, S.setScalar(size / own)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = tufts.some((f) => f.fly < 1);
    if (!ball.visible) return;
    const s = BALL * lerp(0.45, 1, a.count / B.SHED_STROKES), sq = clamp(this.fat.to(0, dt), -0.35, 0.35);
    ball.scale.set(s * (1 + sq * 0.5), s * (1 - sq * 0.6), s * (1 + sq * 0.5));
  }

  show(c: Care, path: number[]): Act {
    // What is half done goes on from where the bunch hangs.
    const lane = this.left[0] ?? 2, p = c.px(this.first(lane, 0, V)), x0 = p.x, y0 = p.y - 14 * c.k, q = c.px(this.first(lane, ROW - 1, V)), k = this.done[lane], x = lerp(x0, q.x, k), y = lerp(y0, q.y, k);
    path.push(x, y, q.x, Math.max(q.y, y + this.need(c) * (1 - k) * B.HAND_MORE + 14 * c.k));
    return ACTS.line;
  }

  missing(): string[] {
    return this.left.map((n) => `lane ${n + 1}${this.done[n] > 0 ? `: ${Math.ceil((1 - this.done[n]) * 100)}%` : ''}`);
  }

  dispose(): void {
    this.glow.dispose();
    this.plain.dispose();
    this.mesh.dispose();
  }
}

/** Of every lock in a tuft: which way it leans, how long and thick it is, where it stands. */
const LOCKS = [[0, 1, 0.23, 0, 0], [-0.8, 0.82, 0.2, -0.2, 0.02], [0.8, 0.86, 0.2, 0.2, -0.03], [-0.35, 0.68, 0.19, -0.1, 0.16], [0.45, 0.62, 0.19, 0.12, 0.15]] as const;

const GONE = new Matrix4().makeScale(0, 0, 0);

/** Soft locks in the shape of a drop, side by side, all curling the same way; one unit long. */
function clump(dark: Color, light: Color): BufferGeometry {
  const n = LOCKS.length, src = new SphereGeometry(1, 9, 8), from = src.getAttribute('position'), idx = src.index!;
  const pos = new Float32Array(from.count * n * 3), col = new Float32Array(from.count * n * 3), rough = new Float32Array(from.count * n * 2), hair = new Float32Array(from.count * n * 2), index: number[] = [], c = new Color(), uv = src.getAttribute('uv');
  LOCKS.forEach(([turn, long, thick, dx, dz], b) => {
    for (let i = 0; i < from.count; i++) {
      // Up the lock 0..1: round at the root, running out into a soft point that curls over.
      const y = (from.getY(i) + 1) / 2, belly = Math.sin(Math.PI * Math.min(1, y * 0.72 + 0.2)) ** 0.8 * (1 - y ** 4), o = b * from.count + i, ring = Math.hypot(from.getX(i), from.getZ(i)) || 1;
      V.set((from.getX(i) / ring) * belly * thick + dx, y * long, (from.getZ(i) / ring) * belly * thick * 0.75 + dz + y * y * 0.34);
      V.x += Math.sin(turn) * y * long * 0.6;
      V.toArray(pos, o * 3);
      c.copy(dark).lerp(light, clamp(0.25 + y * 1.1)).toArray(col, o * 3);
      rough[o * 2] = 0.95;
      hair[o * 2] = uv.getX(i) * 22 + b * 40;
      hair[o * 2 + 1] = y;
    }
    for (let i = 0; i < idx.count; i++) index.push(b * from.count + idx.getX(i));
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setAttribute('aRough', new BufferAttribute(rough, 2));
  g.setAttribute('aHair', new BufferAttribute(hair, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  g.userData.own = true;
  src.dispose();
  return g;
}

/** The ball in the colours of this coat; its eyes stay as they are. */
function woolly(light: Color, dark: Color): BufferGeometry {
  const g = propGeometry('furball').clone(), col = g.getAttribute('color') as BufferAttribute;
  for (let i = 0; i < col.count; i++) {
    const r = col.getX(i), b = col.getZ(i);
    if (r < 0.9 || b > 0.8) continue; // ink and white of the eyes
    const to = b < 0.35 ? dark : light;
    col.setXYZ(i, to.r, to.g, to.b);
  }
  g.userData.own = true;
  return g;
}
