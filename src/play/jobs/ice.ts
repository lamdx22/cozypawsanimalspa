// Paws frozen into a block of ice: warm air on each of its faces until all have melted (M10_DESIGN, `ice`).
import { Box3, BufferAttribute, CircleGeometry, Color, Mesh, Vector3 } from 'three';
import { BALANCE as B } from '../../data/balance';
import { ACTS, type Act } from '../../data/gestures';
import { propPart } from '../../core/props';
import { clamp, damp, ease, lerp, rand } from '../../core/tween';
import type { Ailment } from '../../pet/ailments';
import type { Pet, SkinHit } from '../../pet/pet';
import { Beat, Pulse } from '../../tools/common';
import type { Care, Touch } from '../../tools/types';
import { Glow } from './glow';
import type { Job } from './job';

/** The block as it is modelled: half its width, half its depth, its height. */
const MADE = { half: 0.335, deep: 0.195, tall: 0.235 };
/** Room between the paws and the outside of the ice. */
const COAT = { side: 0.125, front: 0.08 };

const V = new Vector3();
const W = new Vector3();

interface Lump { mesh: Mesh; melt: number; shown: number }

export class Ice implements Job {
  private readonly a: Ailment;
  private readonly pet: Pet;
  private readonly glow = new Glow('clear');
  private readonly wet = new Glow('clear');
  private readonly lumps: Lump[] = [];
  private readonly puddle: Mesh;
  private readonly size: number;
  private readonly drips = new Pulse();
  private readonly steam = new Pulse();
  private readonly ticks = new Beat();
  /** The one the air is on; the next one to be shown starts there. */
  private near = 1;
  private warm = 0;
  /** Seconds the finger itself has been on the ice, with the air beside it. */
  private vain = 0;
  private asked = 0;
  private chatter = 1.4;
  private after = 0;

  constructor(a: Ailment, pet: Pet) {
    this.a = a;
    this.pet = pet;
    // Whichever paws are in front are in it.
    const low = (name: 'arm_L' | 'leg_L'): Box3 => pet.lowest(name, 0.2), arm = low('arm_L'), leg = low('leg_L');
    const legs = arm.isEmpty() || leg.max.z > arm.max.z, paw = legs ? leg : arm;
    pet.fixed = legs ? 'leg' : 'arm';
    pet.cold = 1;
    const s = (this.size = (paw.max.x + COAT.side) / MADE.half), z = paw.max.z + (COAT.front - MADE.deep) * s;
    for (let i = 1; i <= 3; i++) {
      const part = propPart('ice', `ice_${i}`);
      if (!part) continue;
      const mesh = new Mesh(part.geo, this.glow.material);
      mesh.position.copy(part.at).multiplyScalar(s).add(V.set(0, 0, z));
      mesh.scale.setScalar(s);
      mesh.renderOrder = 2;
      pet.group.add(mesh);
      pet.solids.push(mesh);
      this.lumps.push({ mesh, melt: 0, shown: 1 });
    }
    this.glow.material.opacity = 1.3; // times that of the model
    this.puddle = new Mesh(pool(), this.wet.material);
    this.puddle.position.set(0, 0.004, z + 0.05 * s);
    this.puddle.renderOrder = 2;
    this.puddle.visible = false;
    pet.group.add(this.puddle);
  }

  redraw(): void {
    if (this.a.done) this.pet.fixed = null;
  }

  private get left(): Lump[] {
    return this.lumps.filter((l) => l.melt < 1);
  }

  /** Middle of what is still there of a lump. */
  private middle(l: Lump, out: Vector3): Vector3 {
    return this.pet.group.localToWorld(out.copy(l.mesh.position).setY(MADE.tall * this.size * 0.5 * l.shown));
  }

  /** The lump the air was on last, else the one closest to it. */
  private next(): Lump {
    const { lumps, near } = this;
    if (lumps[near].melt < 1) return lumps[near];
    let best = lumps[near], far = Infinity;
    for (const l of lumps) {
      const d = Math.abs(l.mesh.position.x - lumps[near].mesh.position.x);
      if (l.melt < 1 && d < far) {
        far = d;
        best = l;
      }
    }
    return best;
  }

  /** On the front of the lump: in the middle of it the ice itself is in the way. */
  at(out: Vector3): Vector3 {
    this.middle(this.next(), out).z += MADE.deep * this.size * 0.8;
    return out;
  }

  /** The lump under the tool at x, y: the closest one, unless that has melted and the tool is still over its place. */
  private pick(c: Care, x: number, y: number): { lump: Lump; px: number } | null {
    let lump: Lump | null = null, px = Infinity;
    for (const l of this.lumps) {
      if (l.melt >= 1) continue;
      const p = c.px(this.middle(l, V)), d = Math.hypot(p.x - x, p.y - y);
      if (d < px) {
        px = d;
        lump = l;
      }
    }
    return lump && px < 0.17 * this.size * c.stage.pxPerUnit(this.middle(lump, V)) + 14 * c.k ? { lump, px } : null;
  }

  reach(c: Care, t: Touch): number | null {
    return this.pick(c, t.x, t.y)?.px ?? null;
  }

  work(c: Care, t: Touch, dt: number): boolean {
    const hit = this.pick(c, t.x, t.y);
    return hit !== null && this.thaw(c, hit.lump, dt);
  }

  /** The air never gets to the lump a finger presses on: after a while the finger melts it as well. */
  help(c: Care, t: Touch, _skin: () => SkinHit | null, dt: number): boolean {
    const hit = this.pick(c, t.fx, t.fy);
    if (!hit || this.pick(c, t.x, t.y)) return false;
    this.vain += dt;
    return this.vain >= B.BATH_UNDER_SEC && this.thaw(c, hit.lump, dt);
  }

  private thaw(c: Care, lump: Lump, dt: number): boolean {
    const { a, lumps } = this;
    this.near = lumps.indexOf(lump);
    this.warm = 0.25;
    c.pet.hold = 'soothe';
    lump.melt = Math.min(1, lump.melt + dt / B.MELT_SEC);
    a.progress = lumps.reduce((n, l) => n + l.melt, 0) / lumps.length;
    if (this.ticks.tick(dt, 0.16)) c.audio.drip(lump.melt);
    if (lump.melt >= 1) this.gone(c, lump);
    return true;
  }

  private gone(c: Care, l: Lump): void {
    const { a } = this, at = this.pet.group.localToWorld(V.copy(l.mesh.position)).setY(0.05);
    a.count++;
    c.audio.thaw(a.count);
    c.sprites.sparkle(at, 6);
    for (let i = 0; i < 14; i++) c.drops.emit(at, W.set(rand(-0.8, 0.8), rand(0.5, 1.5), rand(0.1, 0.7)), rand(0.007, 0.014), rand(0.3, 0.5), 5);
    this.pet.solids.splice(this.pet.solids.indexOf(l.mesh), 1);
    if (a.count < this.lumps.length) return;
    c.finish(a);
    // The toes can move again: it stamps them warm.
    this.pet.do('stamp');
    c.tweens.after(0.35, () => c.audio.voice(this.pet.id, 'giggle'));
    c.tweens.after(1.05, () => {
      this.pet.do('relief', this.puddle.getWorldPosition(new Vector3()));
      c.sprites.hearts(this.pet.toWorld('head', this.pet.toRest('head', this.pet.skel.hat.getWorldPosition(new Vector3())), new Vector3()), 3);
    });
  }

  tick(c: Care, dt: number, inHand: boolean): void {
    const { a, pet } = this;
    this.asked = a.open && inHand ? (this.warm > 0 ? 0.55 : 1) : 0;
    this.warm -= dt;
    if (!a.open) return;
    // Cold air hangs around it; under warm air it steams and drips.
    const on = this.warm > 0, l = this.lumps[this.near];
    for (let n = this.steam.tick(dt, on ? 9 : 1.3); n > 0; n--) {
      const from = on ? l : this.lumps[(Math.random() * 3) | 0];
      if (from.melt >= 1) continue;
      this.middle(from, V).add(W.set(rand(-0.1, 0.1), 0.05, 0.12));
      c.sprites.emit('puff', V, { size: rand(0.05, 0.09), grow: 2.4, vel: [rand(-0.05, 0.05), on ? rand(0.25, 0.45) : rand(-0.08, 0), 0.05], drag: 0.6, life: rand(0.7, 1.2), color: on ? [1, 1, 1] : [0.82, 0.93, 1], alpha: on ? 0.3 : 0.24 });
    }
    if (on) {
      for (let n = this.drips.tick(dt, 16); n > 0; n--) {
        this.middle(l, V).add(W.set(rand(-0.13, 0.13) * this.size, MADE.tall * this.size * 0.4 * l.shown, rand(0.08, 0.15)));
        c.drops.emit(V, W.set(rand(-0.05, 0.05), -0.1, 0.05), rand(0.008, 0.014), Math.sqrt((2 * Math.max(0.02, V.y)) / 2.4), 2.4);
      }
      return;
    }
    if ((this.chatter -= dt) > 0) return;
    this.chatter = rand(2.4, 3.8);
    c.audio.chatter();
    pet.do('shiver');
    pet.glance(this.middle(l, V), 1, 0.7);
  }

  update(dt: number): void {
    const { a, pet, puddle } = this, flash = a.flash > 0 ? 1 : 0;
    this.glow.update(dt, Math.max(this.asked, flash));
    this.wet.update(dt, 0);
    pet.cold += ((a.done ? 0 : 1 - a.progress * 0.6 - (this.warm > 0 ? 0.3 : 0)) - pet.cold) * damp(4, dt);
    const bump = Math.sin(a.bump * Math.PI * 3) * a.bump * 0.04;
    for (const l of this.lumps) {
      l.shown = 1 - ease.inOut(l.melt) * 0.86;
      const thin = this.size * (1 - l.melt * 0.22);
      l.mesh.visible = l.melt < 1;
      l.mesh.scale.set(thin * (1 + bump), this.size * l.shown * (1 - bump), thin * (1 + bump));
    }
    // What melts stays as water for a while, then the warm room dries it.
    if (a.done) this.after += dt;
    const wide = Math.sqrt(a.done ? 1 : a.progress) * (1 - ease.inOut(clamp((this.after - 1.6) / 1.4)));
    puddle.visible = wide > 0.02;
    puddle.scale.set(lerp(0.2, 0.5, wide) * this.size, 1, lerp(0.12, 0.3, wide) * this.size);
    puddle.material = this.wet.material;
    this.wet.material.opacity = clamp(wide * 1.6);
  }

  show(c: Care, path: number[]): Act {
    const p = c.px(this.at(V));
    path.push(p.x, p.y);
    return ACTS.ice;
  }

  missing(): string[] {
    return this.left.map((l) => `face ${this.lumps.indexOf(l) + 1}: ${Math.ceil((1 - l.melt) * 100)}%`);
  }

  dispose(): void {
    this.glow.dispose();
    this.wet.dispose();
  }
}

/** Water on the table: flat, with an uneven rim, clear at the edge. */
function pool(): CircleGeometry {
  const g = new CircleGeometry(1, 40), pos = g.getAttribute('position'), n = pos.count, col = new Float32Array(n * 4), rough = new Float32Array(n * 2), water = new Color('#8fd4f2');
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), a = Math.atan2(y, x), r = i === 0 ? 0 : 1 + Math.sin(a * 3 + 0.6) * 0.07 + Math.sin(a * 7) * 0.035;
    pos.setXYZ(i, x * r, 0, -y * r);
    water.toArray(col, i * 4);
    col[i * 4 + 3] = i === 0 ? 0.42 : 0.6;
    rough[i * 2] = 0.06;
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  g.setAttribute('color', new BufferAttribute(col, 4));
  g.setAttribute('aRough', new BufferAttribute(rough, 2));
  g.userData.own = true;
  return g;
}
