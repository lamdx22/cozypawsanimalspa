// The whole-body bath of one visit: soap, rinse and dry by cover, the heavy dirt that holds it up, the foam and the
// water in the tub that show how far it is. GDD section 5.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import type { RubberTool } from '../data/care';
import { clamp, rand } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { BathField, BathStage } from '../pet/bath';
import type { SkinHit } from '../pet/pet';
import type { Care, Touch } from '../tools/types';

const V = new Vector3();
const W = new Vector3();
const NEEDS: Record<BathStage, RubberTool> = { dirty: 'sponge', soapy: 'shower', wet: 'dryer' };
/** One ball of foam for this many counted points. */
const BALL_EVERY = 3;
/** The bar goes no further while a part of the pet is left out. */
const HELD = 0.97;
/** No ball this close to heavy dirt: they creep down the coat and would end up on top of it. */
const HEAVY_CLEAR = 0.19;

export class BathRun {
  readonly a: Ailment;
  readonly field: BathField;
  /** Enough of this step is done; only heavy dirt still holds the bath up. */
  full = false;
  private readonly c: Care;
  private readonly balled: Uint8Array;
  private cover = 0;
  /** Seconds of real rubbing in this step: the finger on the pet with the right tool. */
  private rubbed = 0;
  /** Seconds since the cover last went up by a step worth seeing, and the cover it had then. */
  private quiet = 0;
  private from = 0;
  /** Seconds of strokes since then, wherever the water went. */
  private vain = 0;
  /** Where the finger itself was on the coat a frame ago, in the rest pose. */
  private readonly under = new Vector3();
  private onSkin = false;
  /** It is known what shows in this step. Best found out in the pause before the first stroke: it takes a phone a frame. */
  private looked = false;
  private miss = 0;
  private dripAt = 0;
  private readonly last = new Vector3(0, 0.5, 0.5);
  /** Wounds under the dirt that this bath brings to light, and the points of the coat right over each of them. */
  private readonly buried: readonly Ailment[];
  private over: readonly Int32Array[] = [];
  /** The points of the field that `over` was picked from. */
  private pickedFrom: Int32Array | null = null;

  constructor(c: Care, a: Ailment) {
    this.c = c;
    this.a = a;
    this.field = c.pet.bath;
    this.balled = new Uint8Array(this.field.points.length);
    for (const o of this.heavy) this.field.stain(o.point, 0.2);
    this.buried = c.all.filter((o) => o.buried && o.def.appears === a.id);
  }

  get stage(): BathStage | 'done' {
    return this.a.stage as BathStage | 'done';
  }

  /** Thick mud and baked-on dirt still in the way. */
  get heavy(): Ailment[] {
    return this.c.all.filter((o) => o.visit === this.a.visit && !o.done && (o.type === 'mud' || o.type === 'grime'));
  }

  /** Baked-on dirt only gives way to the scrubbing brush where there is soap; mud never minds. */
  soaped(o: Ailment): boolean {
    return o.type === 'mud' || this.stage !== 'dirty' || this.full || this.field.soapAround(o.point, B.SCRUB_SOAP_RADIUS) >= B.SCRUB_SOAP_MIN;
  }

  /** A world point lies on heavy dirt the scrubbing brush could take off right now. */
  onHeavy(at: Vector3): boolean {
    for (const o of this.c.all) {
      if (o.visit !== this.a.visit || o.done || (o.type !== 'mud' && o.type !== 'grime')) continue;
      if (o.world(this.c.pet, V).distanceTo(at) < o.radius && this.soaped(o)) return true;
    }
    return false;
  }

  /** What the bath asks for now; with enough soap on, the tool of the heavy dirt nearest to a world point. */
  needs(near: Vector3 | null): RubberTool {
    if (this.stage === 'done') return 'dryer';
    if (this.stage === 'dirty' && this.full) {
      let best: Ailment | null = null, bd = Infinity;
      for (const o of this.heavy) {
        const d = near ? o.world(this.c.pet, V).distanceTo(near) : o.id;
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best) return best.cure!;
    }
    return NEEDS[this.stage];
  }

  /** One frame of the right tool on the coat; `slow` is what a finger that rests is worth. */
  sweep(t: Touch, dt: number, slow = 1): void {
    const { stage, field, c } = this;
    if (stage === 'done' || !t.hit) return;
    this.last.copy(t.rest);
    if (this.full) return;
    if (!this.looked) this.look();
    this.rubbed += dt;
    field.sweep(stage, t.prev, t.rest, dt * slow);
    if (stage === 'dirty') this.lather(t.rest);
    this.count();
    if (stage === 'dirty') c.water.cloud(0.25 + this.a.progress * 0.6, '#b89f93');
    else if (stage === 'soapy') c.water.cloud(0.85 * (1 - this.a.progress), '#cfc3cf');
    if (this.a.progress >= 1) this.complete(stage);
  }

  /**
   * Held by the handle, the shower and the dryer work beside the finger: one that never leaves the pet does not get to its feet
   * or its far ear. Once the bar stands still although the finger goes on, the place under the finger is done as well, until
   * the step ends. True when it was.
   */
  help(t: Touch, skin: () => SkinHit | null, dt: number): boolean {
    const { stage, field, c } = this;
    if (stage === 'done' || this.full || !this.looked) return false;
    if (this.vain < B.BATH_UNDER_SEC) {
      // Once a part lights up, a small child presses on it and keeps still: that counts as well.
      if (this.held || (this.cover >= B.BATH_MISSED_FROM && t.speed > B.MOVE_PX_PER_SEC * c.k)) this.vain += dt;
      return false;
    }
    const hit = skin(), was = this.onSkin && t.age > dt;
    this.onSkin = hit !== null;
    if (!hit) return false;
    c.pet.toRest(hit.bone, hit.point, V);
    if (!was) this.under.copy(V);
    this.rubbed += t.hit ? 0 : dt;
    field.sweep(stage, this.under, V, dt);
    this.under.copy(V);
    this.last.copy(V);
    this.count();
    if (this.a.progress >= 1) this.complete(stage);
    return true;
  }

  private count(): void {
    if (this.stage === 'done') return;
    this.cover = this.field.coverage(this.stage);
    if (this.cover >= this.from + B.BATH_MISSED_STEP) {
      this.from = this.cover;
      this.quiet = 0;
      if (this.vain < B.BATH_UNDER_SEC) this.vain = 0;
    }
    // Whoever forgot the head or a foot is not done, however long the belly was rubbed: it lights up instead.
    this.a.progress = Math.max(this.a.progress, clamp(this.cover / this.enough, 0, this.field.allOver ? 1 : HELD));
  }

  /** Everything else is done, the step only waits for a part that was left out. */
  private get held(): boolean {
    return this.stage !== 'done' && !this.full && this.a.progress >= HELD && !this.field.allOver;
  }

  /** The longer someone has been rubbing, the less it takes: no hand may ever get stuck in a bath. */
  private get enough(): number {
    if (this.rubbed >= B.BATH_SURE_SEC && this.cover >= B.BATH_SURE_COVER) return B.BATH_SURE_COVER;
    const k = clamp((this.rubbed - B.BATH_EASE_FROM_SEC) / (B.BATH_EASE_TO_SEC - B.BATH_EASE_FROM_SEC));
    return B.BATH_ENOUGH + (B.BATH_ENOUGH_LEAST - B.BATH_ENOUGH) * k;
  }

  /** Only what can be seen the way the pet sits now is asked for. */
  private look(): void {
    if (this.c.pet.air > 0) return; // still on its way into the tub
    this.looked = true;
    this.field.recount(this.c.pet.furU.uBones.value);
  }

  /** Balls of foam give the soap some body. They sit on counted points, so they are spread evenly. */
  private lather(near: Vector3): void {
    const { field, c } = this, pts = field.points;
    for (let i = 0; i < pts.length; i += BALL_EVERY) {
      if (this.balled[i] || field.soapAt(pts[i]) < 0.6 || field.pointAt(pts[i], V).distanceTo(near) > B.SOAP_RADIUS) continue;
      this.balled[i] = 1;
      if (this.nearSight(V)) continue;
      c.foam.stick(this.a.id, field.boneAt(pts[i]), V, field.normalAt(pts[i], W), rand(0.018, 0.043), pts[i]);
    }
  }

  /** Things the player has to see get no ball on top. */
  private nearSight(at: Vector3): boolean {
    return this.c.all.some((o) => o.open && o.stage !== 'covered' && o.type !== 'bath' && o.point.distanceTo(at) < (o.type === 'mud' || o.type === 'grime' ? HEAVY_CLEAR : B.FOAM_CLEAR * 1.3));
  }

  private complete(stage: BathStage): void {
    const { c, field, a } = this;
    this.full = true;
    this.miss = 0;
    field.finish(stage, this.last);
    c.audio.bathStep();
    const pts = field.points;
    for (let i = 0; i < 26; i++) {
      const v = pts[Math.floor((i / 26) * pts.length)];
      c.tweens.after(rand(0, 0.5), () => c.sprites.sparkle(c.pet.toWorld(field.boneAt(v), field.pointAt(v, V), W).add(V.set(0, 0, 0.08)), 1, 0.03));
    }
    if (stage === 'dirty') {
      if (this.heavy.length) {
        for (const o of this.heavy) o.flash = 1e4; // they blink until they are gone
        return;
      }
      this.crown();
    }
    c.finish(a);
  }

  /** A piece of heavy dirt is gone; it may have been the last thing the soap was waiting for. */
  settle(): void {
    if (this.stage !== 'dirty' || !this.full || this.heavy.length) return;
    this.crown();
    this.c.finish(this.a);
  }

  /** The next step starts from nothing. */
  next(): void {
    this.full = false;
    this.cover = this.from = 0;
    this.rubbed = 0;
    this.looked = false;
    this.quiet = this.vain = 0;
    this.count();
  }

  /** A whipped top on the head. */
  private crown(): void {
    const { field, c } = this;
    let top = field.points[0];
    for (const v of field.points) if (field.boneAt(v) === 'head' && (field.boneAt(top) !== 'head' || field.pointAt(v, V).y > field.pointAt(top, W).y)) top = v;
    field.pointAt(top, V);
    const up = new Vector3(0, 1, 0);
    for (const [x, y, z, r] of [[0, 0.01, 0, 0.07], [-0.06, 0, 0.02, 0.05], [0.06, 0, 0.01, 0.052], [0.015, 0.06, 0, 0.056], [-0.025, 0.055, 0.02, 0.04], [0.01, 0.105, 0, 0.036]]) {
      c.foam.stick(this.a.id, 'head', W.set(V.x * 0.4 + x, V.y + y, V.z * 0.5 + z), up, r, top);
    }
  }

  update(dt: number): void {
    const { c, field } = this, u = c.pet.furU.uMiss.value;
    if (!this.looked && this.stage !== 'done' && this.quiet > 0.6) this.look();
    const before = this.quiet;
    this.quiet += dt;
    // Early on the bare coat speaks for itself, unless someone keeps rubbing the same place. The last bits light up at once.
    const stuck = this.quiet > B.BATH_MISSED_SEC && (this.cover >= B.BATH_MISSED_FROM || this.rubbed > B.BATH_EASE_FROM_SEC);
    const lost = this.stage !== 'done' && !this.full && (stuck || this.held || this.cover >= B.BATH_LAST_FROM);
    if (lost && stuck && before <= B.BATH_MISSED_SEC) this.look();
    this.glow(dt, lost || this.hint > 0);
    this.hint = Math.max(0, this.hint - dt);
    this.ask(dt);
    u.set(this.stage === 'dirty' ? 1 : 0, this.stage === 'soapy' ? 1 : 0, this.stage === 'wet' ? 1 : 0, this.miss);
    this.drip(dt);
    this.unveil();
  }

  /** Where the foam has gone what lies under it can be seen, and clearer still where the hair is dry again: never less than
   * before. Only to look at: for the rules it is hidden until the bath is done. */
  private unveil(): void {
    const { field, buried, stage } = this;
    if (!buried.length || stage === 'dirty' || stage === 'done') return;
    if (this.pickedFrom !== field.counted) {
      this.pickedFrom = field.counted;
      this.over = buried.map((o) => field.around(o.point, o.bone, B.LIGHT_RADIUS));
    }
    const half = this.c.pet.model.hide === 'skin' ? B.LIGHT_BARE : B.LIGHT_WET;
    for (let i = 0; i < buried.length; i++) buried[i].lit = Math.max(buried[i].lit, field.light(this.over[i], stage, half));
  }

  private glow(dt: number, on: boolean): void {
    this.miss += clamp((on ? 1 : 0) - this.miss, -dt * 3, dt * 4);
  }

  /** While the step waits for a part that was left out, that part alone lights up, and brighter than anything did before. */
  private ask(dt: number): void {
    const { held, field } = this, { uAsk, uAskChin } = this.c.pet.furU, on = uAsk.value, chin = uAskChin.value, step = dt * 4;
    for (let i = 0; i < on.length; i++) on[i] += clamp((held ? field.call(i) : 1) - on[i], -step, step);
    chin.set(chin.x + clamp((held ? 0 : 1) - chin.x, -step, step), field.eyes);
  }

  /** Lights up what is not covered yet for a moment. */
  hint = 0;

  /** Wet hair drips until it is dry. */
  private drip(dt: number): void {
    this.dripAt -= dt;
    if (this.dripAt > 0) return;
    this.dripAt = 0.09;
    const { c, field } = this, v = field.points[Math.floor(Math.random() * field.points.length)];
    if (field.wetAt(v) < 0.6 || field.soapAt(v) > 0.3) return;
    c.pet.toWorld(field.boneAt(v), field.pointAt(v, V), W);
    c.drops.emit(W.add(c.pet.normalToWorld(field.boneAt(v), field.normalAt(v, V), V).multiplyScalar(0.03)), V.set(0, -0.08, 0.03), rand(0.008, 0.013), rand(0.7, 1.1), 0.7);
  }

  stop(): void {
    this.c.pet.furU.uMiss.value.set(0, 0, 0, 0);
    this.c.pet.furU.uAsk.value.fill(1);
    this.c.pet.furU.uAskChin.value.x = 1;
  }

  /** Up to `most` places that are still bare, as world points: a path from the finger to the nearest one and so on. */
  todo(most: number): Vector3[] {
    const { stage, field, c, held } = this;
    if (stage === 'done' || this.full) return [];
    // One point stands for its neighbours: the tool is much wider than the spacing.
    const rests: Vector3[] = [], left: Vector3[] = [];
    for (const v of field.counted) {
      if (field.isFull(stage, v) || (held && !field.missing(v))) continue;
      field.pointAt(v, V);
      if (rests.some((p) => p.distanceTo(V) < 0.11)) continue;
      rests.push(V.clone());
      left.push(c.pet.toWorld(field.boneAt(v), V, new Vector3()));
    }
    const out: Vector3[] = [];
    let start = 0;
    const cost = (i: number): number => (this.cover ? rests[i].distanceTo(this.last) : rests[i].x * 0.3 - rests[i].y); // before the first stroke: top left
    for (let i = 1; i < rests.length; i++) if (cost(i) < cost(start)) start = i;
    let at: Vector3 | null = left[start] ?? null;
    while (at && out.length < most) {
      out.push(at);
      left.splice(left.indexOf(at), 1);
      const from: Vector3 = at;
      at = left.length ? left.reduce((a, b) => (b.distanceToSquared(from) < a.distanceToSquared(from) ? b : a)) : null;
    }
    return out;
  }
}
