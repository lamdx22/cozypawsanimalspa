// One run of one level: the touch, the rules of GDD sections 3 to 7, and the way from one visit to the next.
// Reach, bath, hints and the end scenes are in play/; every tool is in tools/.
import { Box2, Raycaster, Vector2, Vector3 } from 'three';
import { BALANCE as B } from './data/balance';
import { HURTS, WASH, type RubberTool } from './data/care';
import { COATS, type Coat } from './data/coats';
import { FITS } from './data/puzzles';
import { levelBus, type LevelPhase } from './data/events';
import { LEVELS, type LevelDef, type StationId, type ToolId, type VisitDef } from './data/levels';
import { SPECIES } from './data/species';
import type { GameAudio } from './core/audio';
import type { Water } from './core/scenery';
import type { Save } from './core/save';
import { QUALITY, type Stage } from './core/stage';
import { clamp, damp, ease, rand, type Tweens } from './core/tween';
import type { Chips } from './fx/chips';
import type { Drops } from './fx/drops';
import type { Foam } from './fx/foam';
import type { Glass } from './fx/glass';
import type { Sprite, Sprites } from './fx/sprites';
import type { Strands } from './fx/strands';
import type { XRay } from './fx/xray';
import { buildAilments, screenPx, type Ailment } from './pet/ailments';
import type { PetModel } from './pet/model';
import { Shards } from './pet/shards';
import { Pet, type Hold, type SkinHit } from './pet/pet';
import { BathRun } from './play/bath';
import { Ending } from './play/ending';
import { Hints, lessonOf } from './play/hints';
import { JobTool, type Job } from './play/jobs/job';
import { GermHunt } from './play/germ';
import { Film } from './play/film';
import { Jigsaw } from './play/jigsaw';
import { Locket } from './play/locket';
import { MixUp } from './play/mix';
import { PuzzleRun } from './play/puzzle';
import { reach } from './play/reach';
import { aimOf, fingerFor, isHeld } from './tools/aim';
import { Bandage } from './tools/bandage';
import { Brush } from './tools/brush';
import { emptySpoon, EyeDrops, Syrup } from './tools/drip';
import { Tweezers } from './tools/pick';
import { Magnifier, Stethoscope, XRayScan } from './tools/scan';
import { Clipper } from './tools/shear';
import { IcePack, Thermometer } from './tools/still';
import { Cotton, Ointment } from './tools/swab';
import type { Toolbox } from './tools/toolbox';
import type { Care, ToolAction, Touch } from './tools/types';
import { Dryer, Scrubber, Shower, Sponge } from './tools/wash';
import { Wrap } from './tools/wrap';
import type { Hand } from './ui/hand';
import type { Hud } from './ui/hud';
import type { Wipe } from './ui/wipe';

export type Phase = LevelPhase;

export interface World {
  stage: Stage;
  foam: Foam;
  drops: Drops;
  sprites: Sprites;
  chips: Chips;
  strands: Strands;
  xray: XRay;
  glass: Glass;
  water: Water;
  audio: GameAudio;
  tweens: Tweens;
  box: Toolbox;
  hud: Hud;
  hand: Hand;
  wipe: Wipe;
  save: Save;
  /** Puts one of the two rooms on the stage. */
  showRoom(station: StationId): void;
  /** Quack is talking in this part of the screen, CSS pixels. */
  talks(over: Box2): boolean;
}

export interface LevelEvents {
  ready(): void;
  won(stars: number): void;
  lost(): void;
  /** The end scene is over (or skipped): show the card. */
  card(): void;
}

const V = new Vector3();
const W = new Vector3();
const AREA = new Box2();
const NDC = new Vector2();
const RIM = new Raycaster();
/** How high the pet is when it is out of the picture. */
const AWAY = 2.1;

export function coatOf(def: LevelDef): Coat {
  return (COATS[def.pet] as Record<string, Coat>)[def.coat];
}

export class Level {
  readonly index: number;
  readonly def: LevelDef;
  readonly pet: Pet;
  /** Every ailment of every visit, in the order of their ids. */
  readonly ailments: Ailment[];
  phase: Phase = 'intro';
  /** Which visit is on, and where it is. */
  visit = 0;
  comfort: number = B.COMFORT_START;
  tool: ToolId | null = null;
  stars = 0;
  /** The biscuit is on offer: a stroke still going when the last wound closes must not feed the pet by accident. */
  private hungry = false;
  private readonly w: World;
  private readonly on: LevelEvents;
  private readonly care: Care;
  private readonly jobs: number;
  private jobsDone = 0;
  private touch: Touch | null = null;
  private sx = 0;
  private sy = 0;
  private rx = 0; // the finger itself
  private ry = 0;
  /** Where the finger has been since the last frame, oldest first. */
  private trail: [number, number][] = [];
  private readonly ray = new Raycaster();
  private readonly actions: Record<RubberTool, ToolAction>;
  private readonly pick = new Tweezers();
  private readonly syrup = new Syrup();
  private readonly thermo = new Thermometer();
  private readonly lens = new Magnifier();
  private readonly clip = new Clipper();
  private readonly hints: Hints;
  /** Which heights the camera has to show, world units: from the front edge of the tub to the tips of the ears, or what a puzzle
   * asks to be seen well. `board`: how high the lowest board stands whose things have to keep clear of the edge of the screen, `ends`: those
   * of the vines round the pet, for the same reason. */
  readonly view: { lo: number; hi: number; close: boolean; board: number | null; ends: readonly Vector3[] | null } = { lo: 0, hi: 0, close: false, board: null, ends: null };
  /** The bottles of this visit, if it asks which one helps or what to mix. */
  private jars: GermHunt | MixUp | null = null;
  /** The pieces of this visit, if something is broken. */
  private fit: Jigsaw | null = null;
  private readonly ending: Ending;
  private time = 0;
  /** Seconds since the last finger left the screen. */
  private away = 0;
  /** Extra seconds before the bubbles come: something new has just turned up. */
  private linger = 0;
  private tearAt = 1.2;
  private cardShown = false;
  private readonly finger = new Vector3();
  private thoughtLeft = 0;
  /** Foam all over, but heavy dirt still holds the bath up. */
  private soaped = false;
  private stroke = 0;
  private auraAt = 0;
  /** The tool did its job this frame. */
  private busy = false;
  /** All is done, but the last thing still has something to show. */
  private leaving = false;

  constructor(index: number, model: PetModel, world: World, on: LevelEvents) {
    this.index = index;
    this.def = LEVELS[index];
    this.w = world;
    this.on = on;
    const pet = (this.pet = new Pet(this.def.pet, model, coatOf(this.def), SPECIES[this.def.pet], QUALITY[world.stage.quality].shells, this.def.visits.some((v) => v.ailments.some((a) => a.type === 'fleece'))));
    world.stage.scene.add(pet.group);
    this.ailments = buildAilments(this.def.visits, index, pet);
    this.jobs = this.ailments.reduce((n, a) => n + a.steps.length, 0);
    this.actions = {
      tweezers: this.pick, sponge: new Sponge(), scrubber: new Scrubber(), shower: new Shower(), dryer: new Dryer(), bandage: new Bandage(), brush: new Brush(),
      cotton: new Cotton(), ointment: new Ointment(), icepack: new IcePack(), xray: new XRayScan(), wrap: new Wrap(), thermometer: this.thermo, syrup: this.syrup,
      stethoscope: new Stethoscope(), eyedrops: new EyeDrops(), magnifier: this.lens,
      glove: new JobTool((c) => { c.pet.hold = 'pet'; }), polish: new JobTool((c) => { c.pet.hold = 'pet'; }), mist: new JobTool((c) => { c.pet.hold = 'watch'; }),
      clipper: this.clip, ribbon: new JobTool((c) => { c.pet.hold = 'watch'; }),
    };
    const { stage } = world;
    this.care = {
      ...world, pet, all: this.ailments, bath: null, puzzle: null, k: this.k,
      finish: (a) => this.finish(a),
      remind: (tool) => this.think(tool),
      px: (at) => screenPx(stage, at, PX),
    };
    this.clip.start(this.care, this.ailments.find((a) => a.type === 'fleece'));
    pet.setComfort(this.comfort);
    pet.onFeel = (zone, how) => {
      if (this.time - this.lastVoice < 2.5) return;
      this.lastVoice = this.time;
      world.audio.voice(this.def.pet, how === 'scrub' && (zone === 'belly' || zone === 'leg') ? 'giggle' : how === 'rinse' && zone === 'head' ? 'sad' : 'purr');
    };
    // A dirty pet is dirty from the first frame, even when its bath comes second.
    if (this.ailments.some((a) => a.type === 'bath')) {
      pet.bath.soil();
      world.foam.soap = (v) => pet.bath.soapAt(v);
    } else world.foam.soap = null;
    world.xray.fit(pet, this.ailments.find((a) => a.type === 'fracture') ?? null);
    world.hud.setupLevel();
    world.hud.setComfort(this.comfort);
    const level = this;
    this.hints = new Hints({
      care: this.care, hand: world.hand, hud: world.hud, save: world.save,
      get treating() { return level.phase === 'treat'; },
      get tool() { return level.tool; },
      get tray() { return level.table.tray; },
      mouthPx: () => this.mouthPx(),
    });
    this.ending = new Ending({ ...world, pet, accessory: this.def.accessory, bubbly: true, finished: () => this.showCard() });
    this.enter(0);
    world.tweens.after(0.6, () => world.audio.voice(this.def.pet, 'sad'));
  }

  private lastVoice = -9;
  /** This touch has finished its step: its tool may still play on the coat, but without a sound. */
  private spent = false;

  /** The level is the one on the stage now. */
  open(): void {
    levelBus.emit('open', { index: this.index });
    levelBus.emit('phase', { phase: 'intro', from: null });
    this.jumpIn(this.care.bath ? 0.3 : 0);
  }

  dispose(): void {
    const { audio, box, hand, hud, wipe, xray, strands, chips } = this.w;
    levelBus.emit('close', { index: this.index });
    audio.stopLoops();
    box.hide();
    hand.hide();
    wipe.clear();
    xray.clear();
    strands.hide();
    chips.clear();
    hud.thought(null);
    this.ending.dispose();
    this.care.bath?.stop();
    for (const a of this.ailments) a.job?.dispose?.();
    audio.muffled = false;
    for (const a of this.ailments) a.knot?.dispose();
    this.jars?.dispose();
    this.fit?.dispose();
    this.clip.dispose();
    this.pet.dispose();
  }

  get progress(): number {
    return Math.round((100 * this.jobsDone) / this.jobs);
  }

  get k(): number {
    return Math.min(this.w.stage.width, this.w.stage.height) / 360;
  }

  get station(): StationId {
    return this.table.station;
  }

  /** Brings `view` up to date. */
  look(): void {
    const { view, pet, jars } = this, run = this.care.puzzle, land = this.w.stage.landscape;
    view.lo = -0.12;
    view.hi = pet.model.top + 0.06;
    view.close = false;
    view.board = view.ends = null;
    if (this.phase === 'won' || this.phase === 'lost' || !run) return;
    const bottles = jars?.here || this.fit?.here, tied = run.board.kind === 'vines' && !run.solved && run.a.open;
    if (tied) view.ends = run.a.knot!.grips;
    if (!bottles && !(tied && land)) return; // held upright a tied up pet fills the screen from side to side as it is
    view.close = true;
    if (bottles) view.board = this.fit?.here ? this.fit.foot : jars!.foot;
    view.lo = !bottles ? -0.06 : this.fit?.here ? this.fit.low : land ? -0.36 : -0.5; // room for the bottles in front of the table
    if (!land) return;
    let top = Math.max(pet.eyes + 0.24, this.fit?.here ? this.fit.top : bottles ? jars!.top : 0);
    // What can be cared for in the meantime has to be seen as well; of a tied up pet not what the tweezers do, they have the vines first.
    for (const a of this.ailments) if (a !== run.a && a.open && (bottles || a.cure !== 'tweezers')) top = Math.max(top, a.point.y + 0.16);
    view.hi = Math.min(pet.model.top + (bottles ? 0.06 : 0), top);
  }

  private get table(): VisitDef {
    return this.def.visits[this.visit];
  }

  private go(phase: Phase): void {
    const from = this.phase;
    this.phase = phase;
    this.time = this.away = 0;
    this.lastVoice = -9;
    levelBus.emit('phase', { phase, from });
  }

  // ---- visits --------------------------------------------------------------------------------------------------

  /** Lay out the room, the tray and the ailments of one visit. */
  private enter(visit: number): void {
    const { hud, audio, water, foam, showRoom } = this.w, c = this.care, pet = this.pet;
    this.visit = visit;
    const { station, tray } = this.table;
    showRoom(station);
    audio.setSong(station === 'spa' ? 'spa' : 'clinic');
    for (const a of this.ailments) a.asleep = a.visit > visit;
    foam.clear();
    this.clip.clear();
    water.reset();
    const bath = this.ailments.find((a) => a.type === 'bath' && a.visit === visit);
    c.bath = bath ? new BathRun(c, bath) : null;
    const asks = this.ailments.find((a) => a.def.puzzle && a.visit === visit);
    this.jars?.dispose();
    this.fit?.dispose();
    this.jars = asks ? this.bottles(asks) : null;
    this.fit = asks ? this.pieces(asks) : null;
    c.puzzle = asks ? new PuzzleRun(asks, (asks.knot ?? this.jars ?? this.fit)!, (cost) => this.slipUp(cost)) : null;
    if (bath) {
      this.keepClear();
      water.fill(1, true);
      water.cloud(0.12, '#b89f93');
    }
    pet.soreEyes = this.ailments.some((a) => a.type === 'red_eye' && a.open);
    pet.openEyes();
    this.drop(null);
    hud.setTray(tray, station);
  }

  /** Bottles to choose from, if that is what this ailment asks. */
  private bottles(a: Ailment): GermHunt | MixUp | null {
    const c = this.care, { kind } = a.def.puzzle!;
    if (kind === 'mix') return new MixUp(c, a, (svg) => this.w.hud.wish(svg), () => this.think('ointment'));
    if (kind !== 'germ') return null;
    const hunt: GermHunt = new GermHunt(c, a, () => this.think(hunt.medicine));
    return hunt;
  }

  /** What came apart, if that is what this ailment asks. */
  private pieces(a: Ailment): Jigsaw | null {
    const c = this.care, { kind, hard } = a.def.puzzle!, def = FITS[kind]?.[hard];
    if (!def) return null;
    const broken = kind === 'shell' ? new Shards(this.pet, this.w.stage.scene, def.pieces) : kind === 'bones' ? new Film(c, a, def.pieces) : new Locket(c, a, def.pieces, def.spare);
    // In front of the chest a big heart hides wounds: it comes when nothing else is left to do, or with the glove.
    return new Jigsaw(c, a, broken, def.turned, () => kind !== 'locket' || this.tool === 'glove' || !this.mine().some((o) => o !== a && o.open));
  }

  /** From above the picture down onto the cushion, or into the water. */
  private jumpIn(delay: number): void {
    const { tweens, audio, stage, sprites } = this.w, pet = this.pet, bath = this.care.bath;
    if (!bath && delay === 0 && this.phase === 'intro') {
      pet.do('hop');
      return;
    }
    pet.air = AWAY;
    tweens.add({
      dur: 0.34, delay, ease: ease.in,
      update: (k) => { pet.air = AWAY * (1 - k); },
      done: () => {
        pet.air = 0;
        pet.land();
        if (bath) this.splash();
        else {
          audio.bandage();
          for (let i = 0; i < 8; i++) sprites.puff(V.set(rand(-0.5, 0.5), 0.04, rand(0.2, 0.45)), 1, [1, 0.97, 0.95], 0.35);
        }
        stage.nudge(bath ? 0.03 : 0.016);
      },
    });
  }

  private splash(): void {
    const { audio, water, drops, sprites } = this.w;
    audio.splash();
    this.pet.bath.soak();
    water.ripple(0, 0.05, 1);
    water.ripple(-0.3, 0.1, 0.6);
    water.ripple(0.34, 0.05, 0.6);
    for (let i = 0; i < 70; i++) {
      const a = rand(0, 6.283), r = rand(0.3, 0.6), up = rand(1.1, 2.6);
      drops.emit(V.set(Math.cos(a) * r, 0.12, Math.sin(a) * r * 0.65), W.set(Math.cos(a) * rand(0.2, 0.9), up, Math.sin(a) * 0.5 + 0.25), rand(0.012, 0.03), up * 0.5, 4.6);
    }
    for (let i = 0; i < 9; i++) sprites.puff(V.set(rand(-0.6, 0.6), 0.15, rand(0.1, 0.4)), 1, [0.92, 0.98, 1], 0.5);
  }

  /** Only a film of foam around what sticks out of it and can be worked on now. What waits for the bath to end goes under with the rest. */
  private keepClear(): void {
    this.pet.bath.keepClear(this.ailments.filter((a) => a.open && a.stage !== 'covered' && a.type !== 'bath' && a.type !== 'mud' && a.type !== 'grime' && a.type !== 'goo' && a.type !== 'flea').map((a) => a.point));
  }

  private mine(): Ailment[] {
    return this.ailments.filter((a) => a.visit === this.visit);
  }

  /** The last job of a visit is done. */
  private leaveVisit(): void {
    const last = this.visit === this.def.visits.length - 1;
    levelBus.emit('visitEnd', { visit: this.visit, last });
    if (!last) this.toMove();
    else if (B.TREAT_STEP) this.toTreat();
    else this.win();
  }

  private toMove(): void {
    const { hud, audio } = this.w;
    this.go('move');
    // Time to see what has just come out of the hair before the bubbles hide it.
    this.linger = this.ailments.some((a) => a.hidden && a.def.appears !== undefined && this.ailments[a.def.appears].done) ? B.MOVE_REVEAL_ADD_SEC : 0;
    this.letGo();
    audio.stopLoops();
    this.tool = null;
    hud.setTool(null);
    hud.thought(null);
    hud.wiggle(null);
    this.w.hand.hide();
  }

  /** The bubble curtain: up, swap, down. Everything hangs on `time`, so a pause stands still in the middle of it. */
  private moving(before: number): void {
    const { wipe, tweens, audio } = this.w, pet = this.pet, t0 = this.linger;
    const at = (s: number) => before < t0 + s && this.time >= t0 + s;
    if (at(0.5)) {
      const from = this.station, to = this.def.visits[this.visit + 1].station;
      levelBus.emit('moveStart', { from, to, seconds: B.MOVE_SEC - 0.5 });
      audio.move();
      wipe.start(B.MOVE_SEC - 0.5);
      pet.do('hop');
      tweens.add({ dur: 0.4, delay: 0.06, ease: ease.in, update: (k) => { pet.air = AWAY * k; } });
    }
    if (at(B.MOVE_COVERED_AT_SEC)) {
      if (this.station === 'spa') {
        this.care.bath?.stop();
        if (this.care.bath) pet.bath.reset();
      }
      this.enter(this.visit + 1);
      this.w.drops.clear();
      levelBus.emit('moveCovered', { station: this.station });
      this.jumpIn(0.36);
    }
    if (this.time >= t0 + B.MOVE_SEC) {
      this.go('care');
      levelBus.emit('visitStart', { visit: this.visit, station: this.station });
    }
  }

  // ---- input ---------------------------------------------------------------------------------------------------

  /** The tray: choose a tool; the same press may go on to the pet. */
  selectTool(id: ToolId): void {
    this.stir();
    if (id === 'treat') this.hungry = true;
    if (this.phase === 'intro') this.begin();
    if (this.phase !== 'care' && this.phase !== 'treat') return;
    this.w.audio.pickTool(id);
    if (id !== this.tool) this.drop(id);
  }

  /** Take another tool in hand, or none; it starts clean. */
  private drop(id: ToolId | null): void {
    const { box, hud } = this.w;
    this.tool = id;
    box.level = box.stain = 0;
    box.syrup = emptySpoon(this.care) ? 0 : 1;
    hud.setTool(id);
  }

  /** The player is there: comfort runs out as before. */
  stir(): void {
    this.away = 0;
  }

  down(x: number, y: number): void {
    this.stir();
    this.hints.touched();
    if (this.phase === 'intro') {
      this.begin(); // this touch only skips the entrance
      return;
    }
    if (this.phase === 'won') {
      // Without a biscuit the winning starts in the middle of the last stroke: the hand may still be at work.
      if (B.TREAT_STEP || this.time >= B.WIN_SKIP_SEC) this.showCard();
      return;
    }
    if (this.phase !== 'care' && (this.phase !== 'treat' || !this.hungry)) return;
    if (this.phase === 'care' && this.jars?.tap(x, y)) return;
    if (this.phase === 'care' && !this.fixable(x, y) && this.fit?.grab(x, y) && this.tool !== 'glove') this.drop('glove'); // whatever was in the hand
    this.spent = false;
    const at = this.aim(x, y);
    this.touch = { ...at, x0: at.x, y0: at.y, hit: null, rest: new Vector3(), prev: new Vector3(), speed: 0, dx: 0, dy: 0, path: 0, worked: false, punished: false, dwell: 0, age: 0 };
    this.sx = at.x;
    this.sy = at.y;
    this.rx = x;
    this.ry = y;
    this.trail = [];
    if (this.tool === null) this.w.hud.nudgeTray();
  }

  /** `way`: the places the finger passed on its way here, as far as the browser knows them. */
  move(x: number, y: number, way: readonly { clientX: number; clientY: number }[] = []): void {
    if (!this.touch) return;
    for (const p of way) this.trail.push([p.clientX, p.clientY]);
    this.trail.push([x, y]);
    Object.assign(this.touch, this.aim(x, y));
  }

  /** The point the tool in hand works on, for a finger at x, y. */
  private aim(x: number, y: number): Pick<Touch, 'x' | 'y' | 'fx' | 'fy'> {
    const at = aimOf(this.tool, x, y, this.w.stage);
    this.w.box.swing = at.swing;
    return { x: at.x, y: at.y, fx: x, fy: y };
  }

  /** `lifted`: the player means it; otherwise something else has taken the finger away. */
  up(lifted = true): void {
    const t = this.touch;
    if (!t) return;
    // A quick tap can start and end between two frames: it still counts.
    if (t.age === 0) this.follow(t, 1 / 60);
    this.letGo(lifted);
    // A short wrong touch is forgiven: a puzzled tilt and a soft bump.
    if (t.dwell > 0.04 && !t.worked && !t.punished) {
      this.pet.do('flinch', this.finger);
      this.w.audio.wrong(true);
    }
    this.w.audio.stopLoops();
    this.pet.hold = 'none';
    this.pet.blow(null);
    if (this.phase === 'treat') this.w.hud.treatBack();
  }

  /** The touch is over, whoever ends it. */
  private letGo(lifted = false): void {
    const t = this.touch;
    if (!t) return;
    this.touch = null;
    this.fit?.release(t, lifted);
    if (this.tool && this.tool !== 'treat') this.actions[this.tool].release?.(this.care);
  }

  // ---- rules ---------------------------------------------------------------------------------------------------

  private begin(): void {
    if (this.phase !== 'intro') return;
    this.go('care');
    this.on.ready();
    levelBus.emit('visitStart', { visit: this.visit, station: this.station });
  }

  /** One step of one ailment is done: called by the tools. */
  private finish(a: Ailment): void {
    if (this.phase !== 'care' || a.done) return;
    const { hud, audio, sprites, save } = this.w, pet = this.pet, c = this.care;
    const at = a.world(pet, new Vector3()), was = a.stage, tool = a.cure!;
    const lesson = lessonOf(a.type, tool, was), rest = 1 - a.paid / (B.COMFORT_PARTS[a.type] ?? 1);
    a.advance();
    this.spent = true;
    audio.stopLoops();
    if (this.touch) this.touch.worked = true;
    if (a.type === 'bath') this.bathStep(was);
    else if (a.done) {
      sprites.sparkle(at, 8);
      if (a.type === 'mud' || a.type === 'grime' || a.type === 'goo') pet.glance(at, 0.6);
    }
    if (a.type === 'red_eye') pet.soreEyes = this.ailments.some((o) => o.type === 'red_eye' && o.open);

    this.jobsDone++;
    if (a.type !== 'bath') audio.job(this.jobsDone - 1);
    this.gain(rest, at);
    this.hints.stepped();
    if ((a.type !== 'goo' && !a.job) || a.done) save.learn(lesson);
    this.tickTools();
    levelBus.emit('step', { id: a.id, type: a.type, stage: a.stage });
    if (a.done) {
      levelBus.emit('done', { id: a.id, type: a.type });
      this.reveal(a);
      if (c.bath && a.type !== 'bath') this.keepClear();
    }
    if (a.type === 'mud' || a.type === 'grime') c.bath?.settle(); // the soap may have waited only for this
    if (this.phase !== 'care' || !this.mine().every((o) => o.done)) return;
    if (this.fit?.showing) this.leaving = true;
    else this.leaveVisit();
  }

  /** The pet feels better by `share` of what one step is worth. The heart rises where it was done. */
  private gain(share: number, at: Vector3): void {
    this.comfort = clamp(this.comfort + (share * B.COMFORT_GAIN_TOTAL) / this.jobs);
    this.pet.setComfort(this.comfort);
    screenPx(this.w.stage, at, V);
    this.w.hud.gain(this.comfort, V.x, V.y);
  }

  /** A long step pays part by part as it goes, `finish` pays the last one: nobody loses in the middle of good work. */
  private payParts(): void {
    for (const a of this.ailments) {
      const parts = B.COMFORT_PARTS[a.type];
      if (!parts || !a.open) continue;
      const due = Math.min(parts - 1, Math.floor(a.progress * parts + 1e-6));
      if (due <= a.paid) continue;
      this.gain((due - a.paid) / parts, this.finger);
      a.paid = due;
    }
  }

  /** What had to wait for ailment `a` comes to light. */
  private reveal(a: Ailment): void {
    const all = this.ailments.filter((o) => o.hidden && o.def.appears === a.id), found = all.filter((o) => o.type !== 'locket' || !o.asleep);
    // Nobody jumps at a locket that is only taken out in a later visit.
    for (const o of all) if (!found.includes(o)) o.hidden = false;
    if (!found.length) return;
    // What the bath has brought to light is clear to see before Quack speaks of it, also where the hair still dries by itself.
    for (const o of found) o.lit = 1;
    this.w.tweens.after(B.REVEAL_DELAY_SEC, () => {
      if (this.phase === 'won' || this.phase === 'lost') return;
      for (const o of found) {
        o.hidden = false;
        if (o.buried) this.ring(o, 0.17, 2, 0.8, 0.6);
        else this.show(o);
      }
      if (this.care.bath) this.keepClear();
      this.pet.soreEyes = this.ailments.some((o) => o.type === 'red_eye' && o.open);
      const sprung = found.some((o) => !o.buried);
      if (sprung) this.pet.do('startle');
      this.pet.glance(found[0].world(this.pet, new Vector3()), sprung ? 0.6 : 1.2, sprung ? 0 : 1);
      this.w.audio.twist();
      this.w.tweens.after(0.12, () => this.w.audio.voice(this.def.pet, 'gasp'));
      levelBus.emit('appear', { ids: found.map((o) => o.id), after: a.id });
    });
  }

  /** "Look here": a bounce, a flash and two rings. */
  private show(o: Ailment): void {
    o.nudge();
    o.flash = 0.9;
    o.redraw();
    for (let i = 0; i < 2; i++) this.w.tweens.after(0.1 + i * 0.22, () => this.ring(o, 0.12, 3, 0.5));
  }

  private ring(o: Ailment, size: number, grow: number, life: number, alpha = 1): void {
    this.rings.push({ o, s: this.w.sprites.emit('ring', V, { size, grow, life, alpha, color: [1, 0.92, 0.7] }), left: life });
    this.carryRings(0);
  }

  /** A ring stays around its wound while the pet moves. What is painted on the coat has its middle on the skin, not above it. */
  private carryRings(dt: number): void {
    const eye = this.w.stage.camera.position;
    this.rings = this.rings.filter((r) => (r.left -= dt) > 0);
    for (const { o, s } of this.rings) {
      if (o.buried) this.pet.toWorld(o.bone, o.point, s.pos);
      else o.world(this.pet, s.pos);
      s.pos.addScaledVector(W.copy(eye).sub(s.pos).normalize(), 0.06);
    }
  }

  /** A whole step of the bath is over: each one ends with a scene of its own. */
  private bathStep(was: string): void {
    const { audio, sprites, tweens, foam, water, stage } = this.w, pet = this.pet, bath = this.care.bath!;
    bath.next();
    if (was === 'dirty') {
      pet.do('sneeze');
      tweens.after(0.42, () => {
        const nose = pet.skel.mouth.getWorldPosition(new Vector3()).add(V.set(0, 0.05, 0.1));
        sprites.emit('bubble', nose, { size: 0.26, vel: [0.12, 0.3, 0.1], life: 3, wobble: 0.3 });
        audio.voice(this.def.pet, 'giggle');
      });
      water.cloud(0.85, '#cfc3cf');
    } else if (was === 'soapy') {
      foam.dropAll(bath.a.id, pet);
      this.shakeDry();
      water.cloud(0.05);
    } else {
      // Pom! The coat puffs up all at once and the plug is pulled.
      bath.stop();
      this.care.bath = null;
      pet.do('hop');
      const len = pet.furU.uMaxLen;
      tweens.add({ dur: 0.8, ease: ease.elastic, update: (k) => { len.value = 0.05 + 0.022 * Math.sin(Math.min(1, k) * Math.PI * 0.5) * (1 - k * 0.999) + 0.004 * k; } });
      for (let i = 0; i < 16; i++) tweens.after(i * 0.03, () => sprites.sparkle(V.set(rand(-0.4, 0.4), rand(0.1, pet.model.top), 0.42), 1, 0.05));
      audio.voice(this.def.pet, 'happy');
      water.fill(0);
      tweens.after(0.35, () => audio.drain());
      stage.nudge(0.01);
      for (const o of this.mine()) {
        if (o.stage !== 'covered') continue;
        o.advance();
        if (!o.hidden) this.show(o);
      }
    }
  }

  /** Three beats of a wet animal. */
  private shakeDry(): void {
    const { audio, drops, tweens } = this.w, pet = this.pet;
    pet.do('shake');
    audio.shake();
    for (let i = 0; i < 26; i++) {
      tweens.after(i * 0.025, () => {
        const a = rand(0, 6.283), y = rand(0.15, pet.model.top * 0.95);
        for (let n = 0; n < 3; n++) drops.emit(V.set(Math.cos(a) * 0.3, y, Math.abs(Math.sin(a)) * 0.3), W.set(Math.cos(a) * rand(1, 2.4), rand(0.2, 1.3), rand(0.2, 1)), rand(0.008, 0.02), rand(0.4, 0.8), 3.6);
      });
    }
  }

  /** Every job a tool has in this visit is done. Tools without a job never finish. */
  private toolFinished(id: RubberTool): boolean {
    const mine = this.mine();
    if (!mine.some((a) => a.steps.some((s) => s[1] === id))) return false;
    // Soaped all over: the step only waits for the scrubbing brush, the sponge has done its share.
    return !mine.some((a) => a.left.some((s) => s[1] === id && !(s[0] === 'dirty' && this.soaped)));
  }

  private tickTools(): void {
    for (const id of this.table.tray) this.w.hud.check(id, this.toolFinished(id as RubberTool));
  }

  private think(tool: RubberTool): void {
    this.w.hud.thought(tool);
    this.thoughtLeft = B.WRONG_BUBBLE_SEC;
  }

  private wrong(near: Ailment, cure: RubberTool | null): void {
    const { hud, audio, box, stage } = this.w;
    this.touch!.punished = true;
    this.comfort = clamp(this.comfort - B.COMFORT_WRONG);
    this.pet.setComfort(this.comfort);
    this.pet.do('wrong');
    box.recoil();
    stage.nudge(0.012);
    audio.wrong();
    audio.voice(this.def.pet, 'sad');
    hud.lose(this.comfort);
    if (cure) this.think(cure);
    levelBus.emit('wrong', { id: near.id, tool: this.tool! });
    this.checkLost();
  }

  /** A wrong guess in a puzzle: a small thing, and never the one that ends the round. */
  private slipUp(cost: number): void {
    const { hud, audio } = this.w;
    this.comfort = Math.max(Math.min(this.comfort, cost), this.comfort - cost);
    this.pet.setComfort(this.comfort);
    hud.lose(this.comfort);
    audio.voice(this.def.pet, 'sad');
  }

  private checkLost(): void {
    if (this.phase === 'care' && this.comfort <= B.COMFORT_LOSE_AT) this.lose();
  }

  /** GDD section 5, "Dung hay sai". */
  private useTool(t: Touch, tool: RubberTool, dt: number): void {
    const c = this.care, act = this.actions[tool], bath = c.bath;
    if (this.pick.holding) {
      this.pick.drag(c, t, dt);
      return;
    }
    if (act instanceof JobTool && act.holding) {
      this.used(act.drag(c, t, dt));
      return;
    }
    if (this.fit?.holding) {
      t.dwell = 0;
      if (!this.fit.drag(t)) return;
      if (this.touch) t.worked = true;
      return;
    }
    if (tool === 'syrup' && this.atMouth(t, dt)) return;
    const near = reach(c, t, tool), good = near.filter((a) => a.verdict(tool) === 'V');
    const washing = bath !== null && t.hit !== null && bath.a.verdict(tool) === 'V';
    if (good.length || washing) {
      t.dwell = 0;
      this.spent = false;
      this.used(act.work(c, t, good, dt)); // may finish the step, and so set `spent` again
      if (washing && !this.busy) this.spent = true; // soaped all over: the sponge only plays
      return;
    }
    // The tools of the bath are judged by the bath alone while it lasts, all others by what is close.
    const wash = bath !== null && WASH.includes(tool);
    const wrong = wash ? t.hit !== null && bath.a.verdict(tool) === 'X' : near.length > 0 && near.every((a) => a.verdict(tool) === 'X');
    if (wrong) {
      t.dwell = this.passing(t, tool) ? 0 : t.dwell + dt;
      this.w.audio.stopLoops();
      if (t.dwell < B.WRONG_DWELL_SEC || t.worked || t.punished) return;
      const heavy = near.find((a) => a.type === 'mud' || a.type === 'grime');
      if (!wash) this.wrong(near[0], near[0].cure ?? bath?.needs(t.hit?.point ?? null) ?? null);
      else this.wrong(bath.a, heavy ? (bath.soaped(heavy) ? heavy.cure : 'sponge') : bath.needs(t.hit!.point));
      return;
    }
    t.dwell = 0;
    if (t.hit) act.idle(c, t, dt);
    else {
      this.pet.blow(null);
      if (act.beside && !(wash && bath.a.verdict(tool) === 'X') && !this.w.hud.overTray(t.x, t.y)) act.beside(c, this.finger, dt);
      else this.w.audio.stopLoops();
    }
  }

  /** The tool was put to use this frame; `good`: it helped. */
  private used(good: boolean): void {
    this.busy = good;
    if (!good) return;
    if (this.touch) this.touch.worked = true;
  }

  /** A spoon on its way to the mouth crosses other places; only where it stops can it be wrong. */
  private passing(t: Touch, tool: RubberTool): boolean {
    return tool === 'syrup' && t.speed > B.SYRUP_STILL_PX_PER_SEC * this.k;
  }

  /** Syrup is judged at the mouth, nowhere else. True while the spoon is there. */
  private atMouth(t: Touch, dt: number): boolean {
    const [mx, my] = this.mouthPx(), d = Math.hypot(t.x - mx, t.y - my), k = this.k;
    const left = this.ailments.filter((a) => a.open && (a.type === 'fever' || a.type === 'tummy'));
    if (d < 100 * k) this.pet.gape = Math.max(this.pet.gape, clamp((100 * k - d) / (56 * k)));
    if (d > B.SYRUP_PX * k) return false;
    const ready = left.find((a) => a.stage === 'checked' || a.stage === 'heard') ?? null;
    if (ready || !left.length) {
      t.dwell = 0;
      if (this.syrup.feed(this.care, t, ready, dt)) this.used(true);
      return true;
    }
    // Nothing in the spoon yet: first find out which medicine.
    if (emptySpoon(this.care)) {
      this.w.box.syrup = 0;
      t.dwell = 0;
      if (!t.worked) this.jars?.ask();
      t.worked = true;
      return true;
    }
    // On a short pet the tummy reaches up into the circle of the mouth: a spoon that is nearer to it only looks for the place.
    const belly = left.some((a) => a.type === 'tummy' && (screenPx(this.w.stage, a.world(this.pet, V), W), Math.hypot(t.x - W.x, t.y - W.y) < d));
    t.dwell = belly || this.passing(t, 'syrup') ? 0 : t.dwell + dt;
    if (t.dwell >= B.WRONG_DWELL_SEC && !t.worked && !t.punished) this.wrong(left[0], left[0].cure);
    return true;
  }

  // ---- frame ---------------------------------------------------------------------------------------------------

  /** Something close to this point of the screen that the tool in hand can fix. */
  private fixable(x: number, y: number): Ailment | null {
    const tool = this.tool;
    if (this.phase !== 'care' || !tool || tool === 'treat') return null;
    for (const a of this.ailments) {
      if (!a.open || a.type === 'bath' || a.fleece || a.verdict(tool) !== 'V') continue;
      screenPx(this.w.stage, a.world(this.pet, V), W);
      if (Math.hypot(W.x - x, W.y - y) <= B.REACH_MIN_PX * this.k) return a;
    }
    return null;
  }

  /** Just past the outline, but close to something this tool can fix: the pet leaned away, not the player. */
  private graze(t: Touch): SkinHit | null {
    const { tool } = this, a = this.fixable(t.x, t.y);
    if (a) return { bone: a.bone, point: this.pet.toWorld(a.bone, a.point), normal: this.pet.normalToWorld(a.bone, a.normal) };
    return this.care.bath && (tool === 'sponge' || tool === 'shower' || tool === 'dryer') ? this.rim(t) : null;
  }

  /** The outermost hair of a pet in the tub, an ear tip above all, has no skin behind it: looks again a little further in,
   * towards the line from the head down to the belly. */
  private rim(t: Touch): SkinHit | null {
    const { stage } = this.w, { head, body } = this.pet.skel.bones;
    screenPx(stage, head.getWorldPosition(V), W);
    const x = W.x - t.x, top = W.y;
    screenPx(stage, body.getWorldPosition(V), W);
    const y = clamp(t.y, top, Math.max(top, W.y)) - t.y, far = Math.hypot(x, y), step = (B.RIM_PX * this.k) / Math.max(1, far);
    NDC.set(((t.x + x * step) / stage.width) * 2 - 1, 1 - ((t.y + y * step) / stage.height) * 2);
    RIM.setFromCamera(NDC, stage.camera);
    return this.pet.raycast(RIM);
  }

  /** RIM is the finger's own ray by the time this is asked. */
  private readonly skin = (): SkinHit | null => this.pet.raycast(RIM);

  /** The water, or the air, falls beside the finger: a finger that never leaves the pet gets done as well (`help` in play/bath.ts). */
  private help(t: Touch, tool: RubberTool, dt: number): boolean {
    const c = this.care;
    if (this.actions[tool].help?.(c, t, dt)) return true;
    if (c.bath?.a.verdict(tool) === 'V') return c.bath.help(t, this.skin, dt);
    for (const a of this.ailments) if (a.open && a.job?.help && a.verdict(tool) === 'V') return a.job.help(c, t, this.skin, dt);
    return false;
  }

  /**
   * A quick hand is all over the pet between two frames of a slow phone, and may have turned round in between. Such a frame is
   * played as the frames of 1/60 s it stands for, along the way the finger really went: strokes come out as on a fast phone, no
   * stronger and without holes. At 60 fps it is one step, as ever.
   */
  private trace(t: Touch, dt: number): boolean {
    const way: [number, number][] = [[this.rx, this.ry], ...this.trail], last = way.length - 1, pet = this.pet;
    this.trail = [];
    let far = 0;
    for (let i = 1; i <= last; i++) far += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
    const steps = far > B.TRACE_FROM_PX * this.k ? Math.max(1, Math.round(dt * 60)) : 1;
    let held = false, busy = false;
    for (let i = 1; i <= steps && this.touch === t; i++) {
      if (steps > 1) {
        const at = (i / steps) * last, n = Math.min(last - 1, Math.floor(at)), [ax, ay] = way[n], [bx, by] = way[n + 1];
        Object.assign(t, this.aim(ax + (bx - ax) * (at - n), ay + (by - ay) * (at - n)));
        pet.hold = 'none';
        pet.zone = null;
        pet.blow(null);
        this.busy = false;
      }
      held = this.follow(t, dt / steps);
      busy ||= this.busy;
    }
    this.busy = busy;
    return held;
  }

  /** What the finger does this frame. True while a tool is out in the hand. */
  private follow(t: Touch, dt: number): boolean {
    const { stage, hud } = this.w, pet = this.pet;
    const first = t.age === 0, was = t.hit;
    t.age += dt;
    t.dx = t.x - this.sx;
    t.dy = t.y - this.sy;
    t.path = Math.hypot(t.fx - this.rx, t.fy - this.ry); // the hand's own way: a handle that swings round is no haste
    this.sx = t.x;
    this.sy = t.y;
    this.rx = t.fx;
    this.ry = t.fy;
    t.speed += (t.path / Math.max(dt, 1e-3) - t.speed) * damp(12, dt);
    NDC.set((t.x / stage.width) * 2 - 1, 1 - (t.y / stage.height) * 2);
    this.ray.setFromCamera(NDC, stage.camera);
    t.hit = pet.raycast(this.ray) ?? this.graze(t);
    if (t.hit) {
      t.prev.copy(t.rest);
      pet.toRest(t.hit.bone, t.hit.point, t.rest);
      if (first || !was) t.prev.copy(t.rest); // a finger that comes in from outside has made no way on the coat yet
      this.finger.copy(t.hit.point);
      pet.holdAt.copy(t.hit.point);
      pet.zone = t.hit.bone;
    } else this.ray.ray.at(4.1, this.finger);
    NDC.set((t.fx / stage.width) * 2 - 1, 1 - (t.fy / stage.height) * 2);
    RIM.setFromCamera(NDC, stage.camera);
    this.w.box.hand.copy(RIM.ray);
    if (this.phase === 'treat') this.feed(t);
    else if (this.phase === 'care') {
      if (this.tool === null) this.stroking(t, dt);
      else if (this.tool !== 'treat') {
        this.useTool(t, this.tool, dt);
        if (this.touch === t && isHeld(this.tool) && this.help(t, this.tool, dt)) {
          this.busy = t.worked = true;
          t.dwell = 0;
        }
      }
    }
    return this.tool !== null && !hud.overTray(t.x, t.y);
  }

  update(dt: number): void {
    const before = this.time;
    this.time += dt;
    const { stage, box, hud, foam, water, xray, chips, strands } = this.w, pet = this.pet, c = this.care, t = this.touch;
    c.k = this.k;

    if (this.phase === 'intro' && this.time >= B.INTRO_SEC) this.begin();
    if (this.phase === 'move') this.moving(before);
    if (this.phase === 'care' && this.def.drain > 0 && !c.puzzle?.thinking && !this.leaving) {
      this.away = t ? 0 : this.away + dt;
      // Whoever watches how it is done does not leave the pet alone.
      if (this.away < B.DRAIN_IDLE_SEC && !this.w.hand.visible) this.comfort = clamp(this.comfort - this.def.drain * B.DRAIN_SCALE * dt);
      pet.setComfort(this.comfort);
      hud.setComfort(this.comfort);
      this.checkLost();
    }

    pet.hurting = this.ailments.some((a) => !a.done && (!a.hidden || (a.buried && a.shown >= B.LIGHT_HURTS)) && HURTS.includes(a.type));
    pet.hold = 'none';
    pet.zone = null;
    pet.gape = Math.max(0, pet.gape - dt * 5);
    pet.blow(null);
    this.busy = false;
    const held = t !== null && this.trace(t, dt);
    if (held && this.phase === 'care') this.payParts();
    if (this.touch === null && this.phase === 'treat') pet.hunger += (0 - pet.hunger) * damp(5, dt);
    pet.calm += ((t && t.hit ? 0.3 : 1) - pet.calm) * damp(8, dt);

    const now = this.touch, doing = pet.hold as Hold, out = this.phase === 'care' || this.phase === 'treat';
    box.update(dt, out ? this.tool : null, held && now !== null, this.ray.ray, this.fit?.grip ?? now?.hit ?? null, stage.camera.position, doing === 'scrub' || doing === 'dry' || (this.tool === 'clipper' && this.busy) ? 1 : 0);
    this.clip.rest(c, dt);
    this.thermo.rest(c, dt, this.tool === 'thermometer' && this.busy);
    this.lens.rest(c, dt, this.tool === 'magnifier' && now?.hit != null);

    foam.surface = water.surface;
    c.bath?.update(dt);
    const soaped = c.bath !== null && c.bath.full && c.bath.stage === 'dirty';
    if (soaped !== this.soaped) {
      this.soaped = soaped;
      this.tickTools();
    }
    if (this.ailments.some((a) => a.type === 'bath')) pet.bath.update(dt);
    for (const a of this.ailments) {
      a.job?.tick?.(c, dt, this.phase === 'care' && !a.asleep && a.cure === this.tool);
      a.update(dt, pet, this.ailments, this.onHop);
    }
    this.w.audio.muffled = pet.blind;
    this.jars?.update(dt);
    this.look();
    xray.update(dt);
    chips.update(dt);
    strands.update(dt);
    pet.gaze = now && out ? this.gazePoint.copy(this.finger) : null;
    if (this.phase === 'care' || this.phase === 'treat') this.hints.update(dt, now !== null);
    this.aura(dt);
    this.tears(dt);
    if (this.thoughtLeft > 0 && (this.thoughtLeft -= dt) <= 0) hud.thought(null);
    this.ending.update(dt);
    pet.update(dt);
    this.carryRings(dt);
    this.fit?.update(dt);
    if (this.leaving && this.phase === 'care' && !this.fit?.showing) {
      this.leaving = false;
      this.leaveVisit();
    }
    if (hud.thinking) hud.placeThought(...this.headPx());
    // Tools ask for their sound every frame; a step that is over, or no finger at all, ends it at once.
    if (this.spent || !this.touch) this.w.audio.stopLoops();
    else this.w.audio.mixLoops();
  }

  private readonly gazePoint = new Vector3();
  private rings: { o: Ailment; s: Sprite; left: number }[] = [];

  private headPx(): [number, number] {
    const b = this.pet.skel.hat.getWorldPosition(V);
    b.x += 0.3;
    b.y += 0.06;
    screenPx(this.w.stage, b, W);
    return [W.x, W.y];
  }

  private readonly onHop = (_a: Ailment, to: Vector3): void => {
    this.w.audio.boing();
    if (this.pet.hold === 'none') this.pet.glance(to);
  };

  private stroking(t: Touch, dt: number): void {
    if (!t.hit) return;
    this.pet.hold = 'pet';
    this.stroke += dt * Math.min(1, t.speed / 120);
    if (this.stroke > 0.7) {
      this.stroke = 0;
      this.w.sprites.hearts(V.copy(t.hit.point).add(W.set(0, 0.06, 0.1)), 1, 0.05);
      this.w.audio.voice(this.def.pet, 'purr');
    }
  }

  /** What an illness gives off while nobody looks: heat from the head, grumbles from the tummy. */
  private aura(dt: number): void {
    this.auraAt -= dt;
    if (this.auraAt > 0 || (this.phase !== 'care' && this.phase !== 'intro')) return;
    this.auraAt = 0.42;
    const { sprites } = this.w, pet = this.pet;
    for (const a of this.ailments) {
      if (!a.open) continue;
      if (a.type === 'fever') {
        const head = pet.skel.hat.getWorldPosition(V);
        sprites.emit('puff', head.add(W.set(rand(-0.16, 0.16), -0.02, 0.05)), { size: rand(0.05, 0.09), grow: 2.3, vel: [rand(-0.05, 0.05), rand(0.2, 0.34), 0], life: rand(0.9, 1.4), color: [1, 0.86, 0.82], alpha: 0.5 });
      } else if (a.type === 'tummy' && Math.random() < 0.55) {
        const at = pet.toWorld('body', pet.belly, V).add(W.set(rand(-0.12, 0.12), rand(-0.08, 0.08), 0.1));
        sprites.emit('swirl', at, { size: rand(0.08, 0.12), grow: 1.3, vel: [rand(-0.05, 0.05), 0.09, 0.03], life: 1.2, spin: rand(2, 4), color: [0.62, 0.72, 0.5], alpha: 0.75 });
      }
    }
  }

  private tears(dt: number): void {
    if (this.pet.moodLevel > this.pet.nature.tears || this.phase !== 'care') return;
    this.tearAt -= dt;
    if (this.tearAt > 0) return;
    this.tearAt = this.pet.moodLevel ? 5 : 2.5;
    const eye = this.pet.skel.bones[Math.random() < 0.5 ? 'eye_L' : 'eye_R'].getWorldPosition(V);
    eye.z += this.pet.model.eye * 1.05;
    eye.y -= this.pet.model.eye * 0.4;
    this.w.drops.emit(eye, W.set(0, -0.12, 0.05), 0.02, 1.2, 0.5);
  }

  // ---- test port -----------------------------------------------------------------------------------------------

  /** Ailments the player knows about; `at` is null while another part of the pet hides one, `limb` runs from shoulder to hand, or
   * along the lane of wool that is next.
   * `finger`: where to touch when that is somewhere else, because the next tool is held by its handle; for a bath one for each `todo`. */
  inspect(): { id: number; visit: number; type: string; stage: string; done: boolean; part: string; progress: number; at: [number, number] | null; todo?: [number, number][]; limb?: [number, number][]; finger?: [number, number][]; job?: { missing: string[]; do: string; path: [number, number][] } }[] {
    const eye = this.w.stage.camera.position, bath = this.care.bath;
    return this.ailments.filter((a) => !a.hidden).map((a) => {
      const p = a.world(this.pet, new Vector3());
      screenPx(this.w.stage, p, W);
      const row = { id: a.id, visit: a.visit, type: a.type, stage: a.stage, done: a.done, part: a.bone, progress: Math.floor(a.progress * 1000) / 1000, at: [W.x, W.y] as [number, number] | null };
      const hold = (at: [number, number][]) => (isHeld(a.cure) ? { finger: at.map(([x, y]) => fingerFor(a.cure, x, y, this.w.stage)) } : {});
      if (a.type === 'bath') {
        const todo = bath?.a === a ? bath.todo(12).map((q): [number, number] => (screenPx(this.w.stage, q, W), [W.x, W.y])) : [];
        return { ...row, todo, ...hold(todo) };
      }
      if (a.limb) {
        const limb = [B.XRAY_FROM, B.XRAY_TO].map((k): [number, number] => (screenPx(this.w.stage, a.limbAt(this.pet, k, V), W), [W.x, W.y]));
        return { ...row, limb, ...hold(limb) };
      }
      const lane = a.fleece?.next();
      if (lane) {
        const [lo, hi] = a.fleece!.rest(lane), limb = [0, 0.25, 0.5, 0.75, 1].map((s): [number, number] => (screenPx(this.w.stage, a.fleece!.spot(lane, lo + (hi - lo) * s, V), W), [W.x, W.y]));
        return { ...row, limb, ...hold(limb) };
      }
      Object.assign(row, hold([[W.x, W.y]]), a.job && !a.done && { job: this.chore(a, a.job) });
      this.ray.set(eye, V.copy(p).sub(eye).normalize());
      const hit = this.pet.raycast(this.ray);
      if (hit && hit.point.distanceTo(eye) < p.distanceTo(eye) - 0.09) row.at = null;
      return row;
    });
  }

  /** What a small job still needs, and the way of the finger that does the next bit of it. */
  private chore(a: Ailment, job: Job): { missing: string[]; do: string; path: [number, number][] } {
    const way: number[] = [], { kind } = job.show(this.care, way), path: [number, number][] = [];
    for (let i = 0; i < way.length; i += 2) path.push(fingerFor(a.cure, way[i], way[i + 1], this.w.stage));
    return { missing: job.missing(), do: kind, path };
  }

  /** How clearly every wound can be seen that the bath brings to light, 0..1, also while the player cannot work on it yet. */
  peek(): { id: number; type: string; shown: number }[] {
    return this.ailments.filter((a) => a.buried).map((a) => ({ id: a.id, type: a.type, shown: Math.floor(a.shown * 1000) / 1000 }));
  }

  /** The puzzle of this visit for the test port: what can be touched, which is right, and where to take it. In CSS pixels. */
  puzzle(): { kind: string; hard: number; started: boolean; solved: boolean; wrongs: number; options: { id: string; ok: boolean; at: [number, number]; to?: [number, number]; area?: [[number, number], [number, number]] }[]; next: string | null } | null {
    const run = this.care.puzzle;
    if (!run || !run.a.open) return null;
    const { board: b } = run;
    const options = b.choices().map((o) => (screenPx(this.w.stage, o.at(V), W), { id: o.id, ok: o.ok, at: [W.x, W.y] as [number, number], ...(o.to && (screenPx(this.w.stage, o.to(V), W), { to: [W.x, W.y] as [number, number] })), ...(o.area && (o.area(AREA), { area: [[AREA.min.x, AREA.min.y], [AREA.max.x, AREA.max.y]] as [[number, number], [number, number]] })) }));
    return { kind: b.kind, hard: b.hard, started: run.started, solved: run.solved, wrongs: run.wrongs, options, next: b.next()?.id ?? null };
  }

  /** The tool the player should use now, `treat` when the snack is due, null while nothing can be done. */
  nextTool(): ToolId | null {
    return this.phase === 'intro' || this.phase === 'care' || this.phase === 'treat' ? this.hints.next() : null;
  }

  /** Where the finger has to be for what is in hand to work on x, y. */
  fingerAt(x: number, y: number): [number, number] {
    return fingerFor(this.tool, x, y, this.w.stage);
  }

  mouthPx(): [number, number] {
    screenPx(this.w.stage, this.pet.skel.mouth.getWorldPosition(V), W);
    return [W.x, W.y];
  }

  // ---- treat and the end ---------------------------------------------------------------------------------------

  private rate(): number {
    return this.comfort >= B.STAR3 ? 3 : this.comfort >= B.STAR2 ? 2 : 1;
  }

  private toTreat(): void {
    const { hud, audio, sprites } = this.w;
    this.go('treat');
    this.stars = this.rate();
    this.letGo();
    audio.stopLoops();
    this.pet.blow(null);
    this.tool = 'treat';
    hud.thought(null);
    hud.toTreat();
    this.w.tweens.after(B.TREAT_CALM_SEC, () => { this.hungry = true; });
    this.w.tweens.after(0.5, () => {
      if (this.phase !== 'treat') return;
      this.pet.setStage('treat');
      audio.voice(this.def.pet, 'happy');
      sprites.hearts(this.pet.skel.hat.getWorldPosition(new Vector3()), 4, 0.25);
    });
  }

  private feed(t: Touch): void {
    const [mx, my] = this.mouthPx(), d = Math.hypot(t.x - mx, t.y - my), k = this.k;
    this.w.hud.treatHeld(true);
    this.pet.hunger = clamp(1 - (d - B.TREAT_PX * k) / (B.TREAT_PX * k));
    if (d < B.TREAT_PX * k) this.win();
  }

  /** Leave whatever was going on, from any phase and any visit. */
  private wrapUp(phase: 'won' | 'lost'): void {
    const { hud, hand, audio, wipe } = this.w;
    if (this.phase === 'intro') this.begin();
    this.letGo();
    this.go(phase);
    if (this.pet.air > 0) this.pet.air = 0;
    wipe.clear();
    hand.hide();
    hud.wish(null);
    hud.thought(null);
    hud.wiggle(null);
    if (phase === 'won' && !B.TREAT_STEP) {
      hud.rest(); // the last tick can still be read
      this.w.tweens.after(B.WIN_PRESENT_SEC, () => hud.leaveCare());
    } else hud.leaveCare();
    audio.stopLoops();
    this.pet.blow(null);
  }

  /** The biscuit is eaten, or there is none and the last job is done. Also the way in for `debug.win()`: from any phase, through
   * the player's own path. */
  win(): void {
    if (this.phase === 'won' || this.phase === 'lost') return;
    if (this.phase !== 'treat') this.stars = this.rate();
    const { tweens, water, foam, save } = this.w, pet = this.pet, bath = this.care.bath;
    this.wrapUp('won');
    this.tool = B.TREAT_STEP ? 'treat' : null;
    if (B.TREAT_STEP) save.learn('treat');
    // Whatever was left (only debug.win() gets here early) is healed, and the plasters have done their work.
    if (bath) {
      foam.dropAll(bath.a.id, pet);
      bath.stop();
      this.care.bath = null;
      water.fill(0);
    }
    if (this.ailments.some((a) => a.type === 'bath' && !a.done)) pet.bath.reset();
    for (const a of this.ailments) {
      const plaster = a.prop;
      if (plaster) tweens.add({ dur: 0.35, delay: B.TREAT_STEP ? 0.5 : B.WIN_PRESENT_SEC, update: (k) => { plaster.scale.setScalar(Math.max(0.001, 1 - k)); a.bare(k); }, done: () => plaster.removeFromParent() });
      if (!a.done) a.heal();
    }
    pet.soreEyes = false;
    this.ending.win();
    this.on.won(this.stars);
  }

  /** Also the way in for `debug.lose()`. */
  lose(): void {
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.wrapUp('lost');
    this.w.audio.setSong(this.station === 'spa' ? 'spa' : 'clinic', 0.72);
    this.ending.lose();
    this.on.lost();
  }

  showCard(): void {
    if (this.cardShown || (this.phase !== 'won' && this.phase !== 'lost')) return;
    if (this.phase === 'won') this.ending.dressUp();
    this.cardShown = true;
    levelBus.emit('card', { phase: this.phase, stars: this.stars });
    this.on.card();
  }
}

const PX = new Vector3();
