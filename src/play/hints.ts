// Teaching by showing (GDD section 11): which lesson is due, what the ghost hand acts out, and the quiet nudges later on.
import { Vector3 } from 'three';
import { BALANCE as B } from '../data/balance';
import { ACTS, PAST, PULLS, type Act } from '../data/gestures';
import type { AilmentType, ToolId } from '../data/levels';
import type { Save } from '../core/save';
import type { StageId } from '../data/care';
import type { Ailment } from '../pet/ailments';
import { aimOf, fingerFor, unitPx } from '../tools/aim';
import { emptyTube } from '../tools/drip';
import { grabbed } from '../tools/pick';
import type { Care } from '../tools/types';
import type { Hand } from '../ui/hand';
import type { Hud } from '../ui/hud';

const V = new Vector3();
const W = new Vector3();

/** What a job teaches: mostly its tool; some ailments ask for a gesture of their own. Mud is the plain lesson of the scrubber. */
const OWN: readonly AilmentType[] = ['grime', 'goo', 'flea', 'stuck', 'sand_ear', 'quill', 'shed', 'ice', 'rinse', 'cough', 'dull_shell', 'film', 'gash', 'vines', 'shell', 'locket'];
export function lessonOf(type: AilmentType, tool: ToolId, stage: StageId): string {
  if (stage === 'unmixed') return 'mix';
  if (tool === 'magnifier' && type !== 'splinter') return 'germ';
  if (tool === 'glove' && type === 'fracture') return 'bones';
  if (OWN.includes(type)) return type;
  return type === 'rash' && tool === 'ointment' ? 'rash' : tool;
}

/** What the hand does with a tool, or with an ailment where the tool has several uses. */
const MOVES: Partial<Record<ToolId | AilmentType, Act>> = {
  sponge: ACTS.mud, brush: ACTS.tangle, cotton: ACTS.cut, icepack: ACTS.icepack, thermometer: ACTS.thermometer, eyedrops: ACTS.eyedrops, magnifier: ACTS.lens,
  mud: ACTS.mud, grime: ACTS.grime, goo: ACTS.goo, cut: ACTS.cut, rash: ACTS.rash,
  bandage: ACTS.tap, flea: ACTS.tap,
};

export interface Classroom {
  care: Care;
  hand: Hand;
  hud: Hud;
  save: Save;
  readonly treating: boolean;
  readonly tool: ToolId | null;
  /** The tools of this visit from left to right: the order the work is done in. */
  readonly tray: readonly ToolId[];
  mouthPx(): [number, number];
}

interface Lesson { key: string; tool: ToolId; a: Ailment }

export class Hints {
  private readonly room: Classroom;
  /** Something in this level is new to the player. */
  private readonly taught: boolean;
  /** Seconds since anything got on, whatever the finger does. */
  private idle = 0;
  /** As far as all the open jobs together have come. */
  private best = 0;
  /** Seconds without a finger. */
  private calm = 0;
  private still = 0;
  private soft = 0;
  private lastTouch = 0;
  private showing = '';
  private wiggling: ToolId | null = null;
  /** The hand had to help with this step, because nothing went on for long; with the one before. Whoever has just needed it gets
   * it sooner, until a step goes well without it. A first lesson does not count, nor the quick hand of a level that teaches. */
  private led = false;
  private lean = false;
  private steps = 0;
  private readonly path: number[] = [];
  private pathAge = 9;

  constructor(room: Classroom) {
    this.room = room;
    this.taught = room.care.all.some((a) => a.steps.some(([stage, tool]) => !room.save.seen(lessonOf(a.type, tool, stage))));
  }

  /** A finger came down. */
  touched(): void {
    this.lastTouch = 0;
    this.showing = '';
    this.room.hand.hide();
  }

  /** A step is done: a job, or one piece of a puzzle. */
  stepped(): void {
    this.lean = this.led;
    this.led = false;
    this.best = 0;
    this.gained();
  }

  private gained(): void {
    this.idle = this.soft = 0;
    this.room.care.puzzle?.busy();
  }

  /** Has a job got on? Rubbing where nothing is to be done does not count, nor what falls back and comes up again. */
  private watch(): void {
    let sum = 0;
    for (const a of this.room.care.all) if (!a.done) sum += a.progress;
    if (sum < this.best + 0.002) return;
    this.best = sum;
    this.gained();
  }

  /** The bath stops at heavy dirt, and heavy dirt waits for soap: what can be done right now, as the tray reads from left to right. */
  private doable(): Lesson[] {
    const { care: c } = this.room, bath = c.bath, out: Lesson[] = [];
    for (const a of c.all) {
      if (!a.open || a.stage === 'covered') continue;
      let tool: ToolId | null = a.cure;
      if (a.type === 'bath') {
        if (bath?.stage === 'dirty' && bath.full) continue;
      } else if (a.type === 'grime' && bath && !bath.soaped(a)) tool = 'sponge';
      if (tool === 'ointment' && a !== c.puzzle?.a && emptyTube(c)) continue;
      if (tool) out.push({ key: lessonOf(a.type, tool, a.stage), tool, a });
    }
    const { tray } = this.room;
    return out.sort((a, b) => tray.indexOf(a.tool) - tray.indexOf(b.tool));
  }

  /** The job to do now: always the first one that can be done. What the player still has to learn only decides how it is
   * shown, never which one comes first. With foam all over, the heavy dirt that holds the bath up goes before all else, and what
   * stands in front of the pet goes before what is behind it. */
  private first(todo: readonly Lesson[]): Lesson | undefined {
    const run = this.room.care.puzzle, front = run?.board.front && todo.find((l) => l.a === run.a);
    if (front) return front;
    if (!this.held) return todo[0];
    return todo.find((l) => l.tool === 'scrubber' && !this.room.save.seen(l.key)) ?? this.nearest(todo);
  }

  /** The tool the player should pick up now, or null while there is nothing to do. */
  next(): ToolId | null {
    return this.room.treating ? 'treat' : this.first(this.doable())?.tool ?? null;
  }

  /** White with foam all over, and heavy dirt still sticks: it is easy to think the washing is over. */
  private get held(): boolean {
    const { bath } = this.room.care;
    return !this.room.treating && bath?.stage === 'dirty' && bath.full;
  }

  private wiggle(tool: ToolId | null): void {
    if (tool === this.wiggling) return;
    this.wiggling = tool;
    this.room.hud.wiggle(tool);
  }

  update(dt: number, touching: boolean): void {
    const { hand, save, care: c, treating } = this.room, held = this.held;
    this.lastTouch += dt;
    this.pathAge += dt;
    this.idle += dt;
    this.calm = touching ? 0 : this.calm + dt;
    this.watch();
    // The one hint that names the tool at once, on every level, whatever the finger does.
    if (held) this.wiggle(this.room.tool === 'scrubber' ? null : 'scrubber');
    else if (this.idle <= B.HINT_STRONG_SEC) this.wiggle(null);
    if (!treating && c.puzzle && this.puzzle(dt, touching)) return;
    if (touching) {
      if (hand.visible) hand.hide();
      return;
    }
    if (treating) {
      if (!save.seen('treat') || this.idle > B.HINT_TUTORIAL_SEC + 3) this.act({ key: 'treat', tool: 'treat', a: c.all[0] });
      return;
    }
    const job = this.first(this.doable());
    if (!job) {
      hand.hide();
      return;
    }
    if (!save.seen(job.key) && (this.showing === job.key || this.lastTouch > 0.9)) {
      this.showing = job.key;
      this.act(job);
      return;
    }
    if (this.idle > (this.taught || held ? B.HINT_TUTORIAL_SEC : this.lean ? B.HINT_LEAN_SEC : B.HINT_HAND_SEC)) {
      if (this.calm < B.HINT_CALM_SEC) return;
      this.act(job);
      if (!this.taught) this.led = true;
      return;
    }
    hand.hide();
    if (this.idle > B.HINT_SOFT_SEC) {
      this.soft -= dt;
      if (this.soft <= 0) {
        this.soft = 2.4;
        this.point(job);
      }
      this.wiggle(this.idle > B.HINT_STRONG_SEC ? job.tool : null);
    }
  }

  /** A puzzle has a pace of its own: time to think, a nudge, then the hand. True while it is the job to do. */
  private puzzle(dt: number, touching: boolean): boolean {
    const { hand, save, care: c } = this.room, run = c.puzzle!, job = this.first(this.doable());
    if (run.solved || job?.a !== run.a || job.key !== run.board.kind) return false;
    this.idle = 0;
    if (run.steps !== this.steps) {
      this.steps = run.steps;
      this.stepped();
    }
    const taught = save.seen(job.key), help = run.wait(dt, taught, this.lean), next = run.board.next();
    if (help === 'nudge' && next) {
      run.board.nudge(next);
      next.at(V);
      c.pet.glance(V, 1.4, 0.7);
      c.sprites.emit('ring', V, { size: 0.13, grow: 2, life: 0.8, color: [1, 0.93, 0.7] });
    } else if (help === 'nudge') this.point(job);
    this.wiggle(next && run.board.kind !== 'vines' ? null : run.stuck && this.room.tool !== job.tool ? job.tool : null);
    if (help !== 'hand' || touching || this.lastTouch < 0.9) hand.hide();
    else {
      this.act(job);
      if (taught || !run.fresh) this.led = true;
    }
    return true;
  }

  /** The heavy dirt closest to where the finger was. */
  private nearest(todo: readonly Lesson[]): Lesson | undefined {
    const { care: c } = this.room, heavy = todo.filter((l) => l.tool === 'scrubber');
    const far = (l: Lesson): number => l.a.world(c.pet, V).distanceTo(c.pet.holdAt);
    return heavy.reduce((a, b) => (far(b) < far(a) ? b : a), heavy[0] ?? todo[0]);
  }

  /** Later levels only say where, never with what. */
  private point({ a }: Lesson): void {
    const { care: c } = this.room, at = a.type === 'bath' ? c.bath!.todo(1)[0] : a.world(c.pet, V);
    if (a.type === 'bath') c.bath!.hint = 1.6;
    else if (a.fleece) a.fleece.hint = 1.6;
    else a.flash = 1.6;
    if (!at) return;
    c.pet.glance(at);
    c.sprites.emit('ring', at, { size: 0.15, grow: 2.2, life: 0.9, color: [1, 0.93, 0.7] });
    c.sprites.sparkle(at, 4);
  }

  /** The hand takes the tool from the tray and does the real thing. */
  private act({ key, tool, a }: Lesson): void {
    const { hud, hand, care: c } = this.room, k = c.k, from = hud.toolPx(tool);
    if (!from) return;
    let act: Act = ACTS.tap, to: [number, number];
    const px = (at: Vector3): [number, number] => {
      const p = c.px(at);
      return [p.x, p.y];
    };
    /** Held by its handle: the hand goes there, and only the ring stays on the spot itself. */
    const touch = (at: [number, number]) => fingerFor(tool, ...at, c.stage);
    const path = this.path;
    if (tool === 'treat' || tool === 'syrup') {
      act = tool === 'treat' ? ACTS.carry : ACTS.spoon;
      to = touch(this.room.mouthPx());
    } else if (a.type === 'bath') {
      act = ACTS.bath;
      // The way through what is still bare; it does not change under a hand that is on its way.
      if (this.pathAge > 5 || !path.length || this.still !== a.progress) {
        this.pathAge = 0;
        this.still = a.progress;
        path.length = 0;
        for (const p of c.bath!.todo(12)) path.push(...touch(px(p)));
      }
      if (path.length < 4) path.push(...touch(px(a.world(c.pet, V))), ...touch(px(V.setY(V.y - 0.12))));
      to = [path[0], path[1]];
    } else if (a.job) {
      path.length = 0;
      act = a.job.show(c, path);
      for (let i = 0; i < path.length; i += 2) [path[i], path[i + 1]] = touch([path[i], path[i + 1]]);
      to = [path[0], path[1]];
    } else if (a.knot) {
      // By its end and away from the pet, as far as the screen goes; the rest of the way is down.
      act = ACTS.line;
      to = px(a.world(c.pet, V));
      this.away(to, PULLS.vine * k, 0.65, to[1] > c.stage.height * 0.68);
    } else if (key === 'mix' || (key === 'germ' && c.puzzle?.board.next())) {
      // The bottle itself, with an empty hand.
      const step = c.puzzle?.board.next();
      if (!step) {
        hand.hide(); // the bowl is at work
        return;
      }
      to = px(step.at(V));
      hand.show({ act, tool: '', from: null, to, k });
      return;
    } else if (tool === 'glove' && c.puzzle?.a === a && c.puzzle.board.next()) {
      // The piece itself, with an empty hand, to its gap; one that lies askew is turned by a tap first.
      const step = c.puzzle.board.next()!;
      c.puzzle.board.act?.(step);
      if (!step.to) {
        hand.show({ act, tool: '', from: null, to: px(step.at(V)), k });
        return;
      }
      path.length = 0;
      path.push(...px(step.at(V)), ...px(step.to(V)));
      hand.show({ act: ACTS.line, tool: '', from: null, to: [path[0], path[1]], k, path });
      return;
    } else if (a.fleece) {
      // Along the lane that is next, or along what was left out of it, and a bit past both ends.
      act = ACTS.line;
      const f = a.fleece, lane = f.next();
      if (!lane) return; // the last of it is falling
      const [lo, hi] = f.rest(lane);
      path.length = 0;
      for (let i = 0; i <= 4; i++) path.push(...touch(px(f.spot(lane, lo + ((hi - lo) * i) / 4, V))));
      for (const [end, next] of [[0, 2], [8, 6]]) for (const axis of [0, 1]) path[end + axis] += (path[end + axis] - path[next + axis]) * 4 * PAST;
      to = [path[0], path[1]];
    } else if (a.limb) {
      act = tool === 'xray' ? ACTS.line : ACTS.wrap;
      path.length = 0;
      const down = tool === 'xray';
      path.push(...touch(px(a.limbAt(c.pet, down ? B.XRAY_FROM : 0.92, W))), ...touch(px(a.limbAt(c.pet, down ? B.XRAY_TO : 0.2, W))));
      to = [path[0], path[1]];
    } else if (a.type === 'tummy') {
      act = tool === 'magnifier' ? ACTS.lens : ACTS.stethoscope;
      to = touch(px(c.pet.toWorld('body', c.pet.belly, V)));
    } else {
      to = touch(px(a.world(c.pet, V)));
      if (tool === 'tweezers' && a.type !== 'flea') {
        act = ACTS.tug;
        this.away(to, PULLS[grabbed(a) as keyof typeof PULLS] * k, 0.98, true);
      } else act = MOVES[tool] ?? MOVES[a.type] ?? ACTS.tap;
    }
    const aim = (x: number, y: number): [number, number] => {
      const at = aimOf(tool, x, y, c.stage);
      return [at.x, at.y];
    };
    hand.show({ act, tool, from: this.room.tool === tool && tool !== 'treat' ? null : from, to, aim, unit: unitPx(c.stage), k, path, beat: a.job?.beat?.() });
  }

  /** A straight way of `far` pixels away from the middle of the pet, so much of it `across`. Where the edge of the screen is near, more of
   * it goes up or down. */
  private away([x, y]: readonly [number, number], far: number, across: number, up: boolean): void {
    const { path, room: { care: c } } = this, { width, height } = c.stage, side = x < width / 2 ? -1 : 1;
    const dx = Math.min(far * across, Math.max(0, (side > 0 ? width - x : x) - 16 * c.k)), dy = Math.sqrt(Math.max(0, far * far - dx * dx));
    path.length = 0;
    path.push(x, y, x + side * dx, y + (up && y - dy > height * 0.12 ? -dy : dy));
  }
}
