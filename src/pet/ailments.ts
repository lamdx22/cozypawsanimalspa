// What is wrong with the pet: every ailment of a level, its stage, its place on the coat and which tool fits it.
// How it looks is in looks.ts; the rules around the touch are in level.ts and play/.
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { BALANCE as B } from '../data/balance';
import { EXAM, HARMLESS, SEEN, stepsOf, type RubberTool, type StageId, type Step, type Verdict } from '../data/care';
import type { AilmentDef, AilmentType, VisitDef } from '../data/levels';
import type { Stage } from '../core/stage';
import { makeJob } from '../play/jobs';
import type { Job } from '../play/jobs/job';
import { PLAIN } from './dye';
import { FleaRoute } from './flea';
import { Fleece } from './fleece';
import { halves, Hug } from './hug';
import { makeLook, spinAcross, type Look } from './looks';
import type { BoneId } from './model';
import type { Limb, Pet, SkinSpot } from './pet';
import { settle } from './seat';
import { Knot } from './vines';

/** How far the middle of the thing sits above the skin. */
const LIFT: Partial<Record<AilmentType, number>> = {
  bath: 0, mud: 0.03, grime: 0.02, goo: 0.05, tangle: 0.03, scratch: 0.04, leaf: 0.045, thorn: 0.07, burr: 0.055, flea: 0.05,
  cut: 0.04, sting: 0.07, bump: 0.05, rash: 0.03, fracture: 0, fever: 0.03, tummy: 0.03, red_eye: 0.01, splinter: 0.05,
  rinse: 0.03, stuck: 0, sand_ear: 0.03, quill: 0.1, shed: 0, ice: 0, cough: 0, dull_shell: 0, film: 0.01, gash: 0.02,
  vines: 0, fleece: 0, shell: 0.03, locket: 0.05,
};

/** Wounds that lie flat on the skin need room, as half widths: they move to where the player sees them whole. */
const ROOM: Partial<Record<AilmentType, number>> = { cut: 0.1, scratch: 0.09, rash: 0.11, bump: 0.1, sting: 0.09, tangle: 0.1, film: 0.13, gash: 0.14 };

/** A place a tool must reach inside one ailment: a dot of cream, a light on the X-ray. */
export interface Mark extends SkinSpot { done: boolean; t: number }

const N = new Vector3();

export class Ailment {
  readonly id: number;
  /** Which visit it belongs to. */
  readonly visit: number;
  readonly def: AilmentDef;
  readonly type: AilmentType;
  readonly steps: readonly Step[];
  stage: StageId;
  /** 0..1 inside the current stage. */
  progress = 0;
  /** Parts of the current step the pet's comfort has already gone up for (BALANCE.COMFORT_PARTS). */
  paid = 0;
  bone: BoneId;
  readonly point = new Vector3();
  readonly normal = new Vector3();
  readonly radius: number;
  /** Not there for the player until another ailment is done. */
  hidden: boolean;
  /** Under the dirt or the wool all along: while `hidden` keeps it from the player's hands, the work already brings it to light. */
  buried = false;
  /** Of a buried one: how much of it the coat right there lets through, 0..1. `shown` follows softly. */
  lit = 0;
  /** Belongs to a later visit: seen, but no tool reaches it. */
  asleep = false;
  marks: Mark[] = [];
  /** Turns, drops, scrubbed pixels: what the current stage counts. */
  count = 0;
  /** The broken leg of a fracture, and where on it the crack is (0 shoulder .. 1 paw). */
  readonly limb: Limb | null = null;
  readonly crackAt: number = 0.5;
  /** The part tweezers grab. */
  prop: Mesh | null = null;
  /** 0..1 how hard the tweezers pull it, and which way (world). */
  pull = 0;
  readonly pullDir = new Vector3();
  /** World point the pulled end of sticky candy follows. */
  readonly tug = new Vector3();
  /** Rest-pose point a tool is working at. */
  readonly workAt = new Vector3();
  /** Seconds left of the "look at me" flash. */
  flash = 0;
  /** 1 just nudged, falls to 0. */
  bump = 0;
  /** 0..1 how far a hidden ailment has popped up, or how clearly a buried one can be seen. */
  shown = 1;
  readonly spin: number;
  /** The cream for it was mixed first and has this colour. */
  cream: string | null = null;
  /** Main colour of the stuff: what flies off, drips or stretches has it too. */
  readonly color: string;
  /** How far the wound had to shrink to fit on a thin leg; its plaster shrinks with it. */
  fit = 1;
  readonly route: FleaRoute | null;
  /** A care job with a gesture of its own, see play/jobs. */
  readonly job: Job | null;
  /** The vines round the pet. */
  readonly knot: Knot | null;
  /** The wool on it. */
  readonly fleece: Fleece | null;
  private readonly look: Look;
  /** Lets the hair under the plaster stand up again, 1 flat .. 0 free. */
  private press: ((amount: number) => void) | null = null;

  /** `taken`: where the other ailments of the level are, `tub`: it is cared for in the spa. */
  constructor(id: number, visit: number, def: AilmentDef, pet: Pet, level: number, locked: boolean, fleaNo: number, taken: readonly Vector3[] = [], tub = false) {
    this.id = id;
    this.visit = visit;
    this.def = def;
    this.type = def.type;
    this.color = def.tint ?? PLAIN[def.type] ?? '#ffffff';
    this.hidden = def.appears !== undefined;
    this.shown = this.hidden ? 0 : 1;
    this.steps = stepsOf(def, pet.nature.hide === 'skin');
    this.stage = locked ? 'covered' : this.steps[0][0];
    this.spin = ((id * 2.4) % 6.28) - 3.14;
    const spot = def.type === 'shell' ? pet.spotAt('a_shell') : pet.place(def.part, def.dir), room = ROOM[def.type];
    if (spot.missed && def.type !== 'bath') console.warn(`[level ${level + 1}] ailment ${id} (${def.type} on ${def.part}) misses the skin, using the nearest point`);
    this.bone = pet.part(def.part);
    const seat = room ? settle(pet, this.bone, spot.point, spot.normal, room, taken, def.type === 'rash' ? 3 : 1, tub) : spot; // every dot of a rash has to be found
    this.point.copy(seat.point);
    this.normal.copy(seat.normal);
    this.workAt.copy(this.point);
    this.radius = def.type === 'mud' ? B.MUD_RADIUS : def.type === 'grime' ? B.GRIME_RADIUS : B.TANGLE_RADIUS;
    this.route = def.type === 'flea' ? new FleaRoute(pet, fleaNo) : null;
    this.knot = def.type === 'vines' ? new Knot(pet, def.puzzle?.hard ?? 1) : null;
    this.fleece = def.type === 'fleece' ? new Fleece(pet) : null;
    if (def.type === 'fracture') {
      this.limb = pet.limb(this.bone);
      this.crackAt = Math.max(0.3, Math.min(0.7, N.copy(this.point).sub(this.limb.from).dot(this.limb.axis) / this.limb.length));
    }
    this.job = makeJob(this, pet);
    this.look = this.job ?? makeLook(this, pet);
    this.look.redraw();
  }

  get done(): boolean {
    return this.stage === 'done';
  }

  /** The player can work on it now. */
  get open(): boolean {
    return !this.done && !this.hidden && !this.asleep;
  }

  /** Nothing of it can be seen yet. */
  get unseen(): boolean {
    return this.hidden && this.shown <= 0;
  }

  /** Steps still to do, the current one first. A covered ailment has all of them ahead. */
  get left(): readonly Step[] {
    if (this.stage === 'done') return [];
    const { steps } = this;
    return steps.slice(Math.max(0, steps.findIndex((s) => s[0] === this.stage)));
  }

  /** The current step is over, or the bath that covered it is. */
  advance(): void {
    const next = this.stage === 'covered' ? this.left[0] : this.left[1];
    this.stage = next ? next[0] : 'done';
    this.progress = 0;
    this.paid = 0;
    this.count = 0;
    this.look.redraw();
  }

  /** `debug.win()` and the end of the level: whatever is left is gone. */
  heal(): void {
    this.stage = 'done';
    this.hidden = false;
    this.progress = 0;
    this.pull = 0;
    this.knot?.clear();
    this.fleece?.clear();
    this.look.redraw();
  }

  verdict(tool: RubberTool): Verdict {
    if (this.stage === 'done') return '-';
    if (this.stage !== 'covered' && this.left[0][1] === tool) return 'V';
    const fine = HARMLESS[this.stage];
    return EXAM.includes(tool) || fine === 'all' || fine?.includes(tool) ? '-' : 'X';
  }

  /** The tool it needs now, or null while it waits for the bath. */
  get cure(): RubberTool | null {
    return this.stage === 'done' || this.stage === 'covered' ? null : this.left[0][1];
  }

  /** Middle of the thing in the world. */
  world(pet: Pet, out = new Vector3()): Vector3 {
    if (this.job) return this.job.at(out);
    if (this.route && this.route.hop >= 0) return out.copy(this.route.at);
    if (this.limb) return this.limbAt(pet, this.crackAt, out);
    const vine = this.knot?.next();
    if (vine) return vine.at(out);
    const lane = this.fleece?.next();
    if (lane) return this.fleece!.spot(lane, this.fleece!.rest(lane)[0], out);
    return this.seat(pet, out);
  }

  /** Its place on the coat, whatever it is doing there. */
  seat(pet: Pet, out: Vector3): Vector3 {
    pet.toWorld(this.bone, this.point, out);
    return out.addScaledVector(pet.normalToWorld(this.bone, this.normal, N), LIFT[this.type] ?? 0);
  }

  /** A point on the sore leg in the world, 0 at the joint, 1 at the end of the paw. */
  limbAt(pet: Pet, k: number, out: Vector3): Vector3 {
    const l = this.limb!;
    return pet.toWorld(l.bone, N.copy(l.from).addScaledVector(l.axis, l.length * k), out);
  }

  markAt(pet: Pet, m: Mark, out: Vector3): Vector3 {
    return pet.toWorld(m.bone, m.point, out);
  }

  /** A small bounce that says "me". */
  nudge(amount = 1): void {
    this.bump = amount;
  }

  /** Paint and props follow the stage and the progress. */
  redraw(): void {
    this.look.redraw();
  }

  update(dt: number, pet: Pet, all: readonly Ailment[], onHop: (a: Ailment, to: Vector3) => void): void {
    this.bump = Math.max(0, this.bump - dt * 2.2);
    this.flash = Math.max(0, this.flash - dt);
    const due = this.buried ? this.lit : this.hidden ? 0 : 1;
    if (this.shown < due) this.shown = Math.min(due, this.shown + dt / (this.buried ? B.LIGHT_SEC : 0.45));
    if (this.route && this.open && this.route.update(dt, this, pet, all)) onHop(this, this.seat(pet, N.clone()));
    this.look.update(dt);
  }

  /** Swap the wound for the plaster that covers it. */
  bandage(pet: Pet, plaster: Mesh, size: number): void {
    this.prop?.removeFromParent();
    this.prop = plaster;
    const turn = spinAcross(pet, this.bone, this.normal) + (this.type === 'scratch' ? this.spin * 0.1 : 0);
    const flat = plaster.geometry, hug = new Hug(pet, this.bone, this.point, this.normal, turn, ...halves(flat, size), this.fit);
    plaster.geometry = hug.bend(flat, size, 0.6);
    this.press = pet.nap.press(this.bone, hug.footprint(flat, size));
    this.press(1);
    pet.attach(this.bone, plaster, this.point, this.normal, turn);
  }

  /** The plaster comes off: `k` 0 still on .. 1 gone. */
  bare(k: number): void {
    this.press?.(1 - k);
  }
}

/** What other ailments can lie under. */
const COVERS: readonly AilmentType[] = ['bath', 'fleece'];

/** All ailments of all visits at once: later ones sleep on the coat, so a story twist was there from the start. */
export function buildAilments(visits: readonly VisitDef[], index: number, pet: Pet): Ailment[] {
  const out: Ailment[] = [];
  const spots = visits.flatMap((v) => v.ailments).map((a) => (a.type === 'bath' ? new Vector3(0, -9, 0) : pet.place(a.part, a.dir).point));
  visits.forEach((v, visit) => {
    const bath = v.ailments.some((a) => a.type === 'bath');
    let fleas = 0;
    for (const a of v.ailments) {
      const made = new Ailment(out.length, visit, a, pet, index, bath && (a.type === 'scratch' || a.type === 'tangle'), a.type === 'flea' ? fleas++ : 0, spots.filter((_, i) => i !== out.length), v.station === 'spa');
      spots[made.id].copy(made.point);
      made.asleep = visit > 0;
      const over = a.appears === undefined ? null : out[a.appears].type;
      made.buried = (over !== null && COVERS.includes(over) && SEEN.includes(a.type)) || over === 'stuck';
      // Under a bucket everything is there from the start, a bump pressed flat; only the clouds of a cough, which would hang outside, come with the first cough.
      if (over === 'stuck') made.lit = a.type === 'cough' ? 0 : a.type === 'bump' ? 0.5 : 1;
      out.push(made);
    }
  });
  return out;
}

export const screenPx = (stage: Stage, p: Vector3, out: Vector3): Vector3 => {
  stage.toScreen(p, out);
  out.x *= stage.width;
  out.y *= stage.height;
  return out;
};
