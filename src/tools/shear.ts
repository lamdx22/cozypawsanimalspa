// The clippers: along a lane the wool gets short right behind the blade and rolls up ahead of it. Beside the lanes they only hum.
import { Color, Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { rand } from '../core/tween';
import { Wool } from '../fx/wool';
import type { Ailment } from '../pet/ailments';
import type { Lane } from '../pet/fleece';
import { Beat, Pulse } from './common';
import type { Care, ToolAction, Touch } from './types';

/** The strip rolls this far ahead of the blade and off the wool, world units. */
const AHEAD = 0.075, OFF = 0.075;
/** Less than this share of a lane is no strip, only fluff. */
const LEAST = 0.18;
/** The phone hums along at the end of a lane, ms. */
const HUM_MS = 14;

/** The loose wool is lit without the shade its hairs throw on each other: a little darker it is the same white. */
const SHADE = 0.78;

const TINT = new Color();
const V = new Vector3();
const AT = new Vector3();
const WAY = new Vector3();

export class Clipper implements ToolAction {
  private a: Ailment | null = null;
  private wool: Wool | null = null;
  /** What waits under the wool, and the corners of the coat over each. */
  private under: { a: Ailment; over: number[] }[] = [];
  /** The lane the blade is on, and where on it. */
  private lane: Lane | null = null;
  private s = 0;
  /** Which way it goes there. */
  private way = 1;
  /** It is on a lane this frame. */
  private used = false;
  /** Share of the lane that is in the strip. */
  private long = 0;
  private lanes = 0;
  private finished = false;
  private color: [number, number, number] = [1, 1, 1];
  private readonly fluff = new Pulse();
  private readonly giggle = new Beat();

  /** Before the level starts: `a` is the wool this level has, if it has any. */
  start(c: Care, a: Ailment | undefined): void {
    if (!a?.fleece) return;
    this.a = a;
    const base = c.pet.furU.uBase.value;
    this.wool = new Wool(c.stage.scene, `#${TINT.copy(base).multiplyScalar(SHADE).getHexString()}`);
    this.color = [Math.sqrt(base.r), Math.sqrt(base.g), Math.sqrt(base.b)];
    this.wool.onLand = (at, size) => {
      c.audio.fluff(size);
      c.sprites.puff(at, 5, this.color, 0.4);
    };
    this.under = c.all.filter((o) => o.buried && o.def.appears === a.id).map((o) => ({ a: o, over: a.fleece!.around(o.point, o.bone, B.LIGHT_RADIUS) }));
  }

  work(c: Care, t: Touch, reach: readonly Ailment[], dt: number): boolean {
    const a = reach[0], f = a.fleece!, lane = f.found!; // that is how it got into reach
    const fresh = lane !== this.lane, from = fresh ? lane.s : this.s, got = f.cut(lane, from, lane.s), path = (lane.s - from) * lane.length;
    if (fresh) this.leave();
    this.lane = lane;
    this.s = lane.s;
    this.used = true;
    if (path) this.way = Math.sign(path);
    c.audio.loop('clipper', 1);
    if (got) c.audio.loop('shear', 1);
    c.pet.hold = 'tickle';
    if (this.giggle.tick(dt, 1.9)) c.audio.voice(c.pet.id, 'giggle');
    if (!got && this.long === 0) return false; // it runs over what is short already
    this.long += got / B.SHEAR_STEPS;
    a.progress = f.progress;
    // Ahead of the blade, on the wool that still stands there.
    f.spot(lane, Math.min(1, lane.s + 0.04), WAY).sub(f.spot(lane, Math.max(0, lane.s - 0.04), V)).multiplyScalar(this.way).normalize();
    if (t.hit) AT.copy(t.hit.point);
    else f.spot(lane, lane.s, AT);
    if (this.long > LEAST) {
      V.copy(c.stage.camera.position).sub(AT).normalize();
      this.wool!.grow(V.multiplyScalar(OFF).add(AT).addScaledVector(WAY, AHEAD), WAY, Math.abs(path), this.long, dt);
    }
    if (got) this.fly(c, AT, dt);
    if (lane.done) this.laneDone(c, AT);
    return got > 0;
  }

  /** The motor runs as long as it is in the hand. */
  idle(c: Care): void {
    c.audio.loop('clipper', 1);
  }

  /** The blade has left the lane: what it had rolled up falls. */
  private leave(): void {
    this.wool?.drop();
    this.lane = null;
    this.long = 0;
  }

  private laneDone(c: Care, at: Vector3): void {
    this.leave();
    c.audio.lane(this.lanes++);
    c.audio.hum(HUM_MS);
    c.sprites.sparkle(at, 6, 0.12);
    c.stage.nudge(0.006);
    c.box.press();
  }

  /** Bits of wool fly off the blade. */
  private fly(c: Care, at: Vector3, dt: number): void {
    for (let n = this.fluff.tick(dt, 26); n > 0; n--) {
      V.copy(at);
      V.x += rand(-0.07, 0.07);
      V.y += rand(-0.02, 0.05);
      V.z += 0.06;
      c.sprites.emit('puff', V, { size: rand(0.02, 0.05), grow: 0.7, vel: [rand(-0.5, 0.5), rand(0.2, 0.9), rand(0.1, 0.4)], gravity: 1.6, drag: 1.6, life: rand(0.6, 1.1), wobble: 0.3, color: this.color, alpha: 0.95 });
    }
  }

  /** Every frame, whatever the hand does: the wool falls, what lay under it comes to light, and the job ends by itself. */
  rest(c: Care, dt: number): void {
    const { a, wool, under } = this;
    if (!a || !wool) return;
    if (!this.used && this.lane) this.leave();
    this.used = false;
    wool.update(dt);
    if (a.done) return;
    for (let i = 0; i < under.length; i++) under[i].a.lit = Math.max(under[i].a.lit, a.fleece!.gone(under[i].over));
    if (this.finished || !a.fleece!.over) return;
    this.finished = true;
    a.progress = 1;
    this.light(c);
    c.finish(a);
  }

  /** So light all of a sudden: a shake from nose to tail, and a hop. */
  private light(c: Care): void {
    const { pet, sprites, tweens, audio } = c;
    pet.do('shake');
    audio.shake();
    for (let i = 0; i < 14; i++) tweens.after(0.1 + i * 0.03, () => {
      V.set(rand(-0.35, 0.45), rand(0.25, 0.85), 0.4);
      sprites.emit('puff', V, { size: rand(0.03, 0.06), grow: 0.8, vel: [rand(-0.9, 0.9), rand(0.3, 1.1), rand(0, 0.4)], gravity: 1.4, drag: 1.5, life: rand(0.7, 1.3), wobble: 0.4, color: this.color });
    });
    tweens.after(0.75, () => {
      pet.do('hop');
      audio.voice(pet.id, 'happy');
    });
  }

  /** The room changes. */
  clear(): void {
    this.wool?.clear();
  }

  dispose(): void {
    this.wool?.dispose();
    this.wool = null;
  }
}
