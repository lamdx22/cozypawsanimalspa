import type { Box2, Vector3 } from 'three';
import type { Stage } from '../core/stage';
import type { GameAudio } from '../core/audio';
import type { Water } from '../core/scenery';
import type { Tweens } from '../core/tween';
import type { RubberTool } from '../data/care';
import type { Chips } from '../fx/chips';
import type { Foam } from '../fx/foam';
import type { Drops } from '../fx/drops';
import type { Glass } from '../fx/glass';
import type { Sprites } from '../fx/sprites';
import type { Strands } from '../fx/strands';
import type { XRay } from '../fx/xray';
import type { Ailment } from '../pet/ailments';
import type { Pet, SkinHit } from '../pet/pet';
import type { BathRun } from '../play/bath';
import type { PuzzleRun } from '../play/puzzle';
import type { Toolbox } from './toolbox';

/** One finger on the screen, from down to up. */
export interface Touch {
  /** Where the tool works, CSS pixels: under the finger, or beside it for a tool that is held by its handle. */
  x: number;
  y: number;
  /** The finger itself. */
  fx: number;
  fy: number;
  /** Where the tool was when the finger came down. */
  x0: number;
  y0: number;
  /** Skin under the finger this frame. */
  hit: SkinHit | null;
  /** The finger's skin point in the rest pose, valid while `hit` is set, and where it was a frame ago. */
  rest: Vector3;
  prev: Vector3;
  /** Smoothed speed, px/s. */
  speed: number;
  dx: number;
  dy: number;
  /** Way made this frame, px. */
  path: number;
  /** It did something right: no penalty until it lifts. */
  worked: boolean;
  /** It was already punished once. */
  punished: boolean;
  /** Seconds spent on nothing but wrong things. */
  dwell: number;
  age: number;
}

/** What a tool may use and tell. */
export interface Care {
  stage: Stage;
  pet: Pet;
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
  /** Every ailment of the level, later visits included. */
  all: readonly Ailment[];
  /** The bath of this visit until it is done. */
  bath: BathRun | null;
  /** The puzzle of this visit until it is solved. */
  puzzle: PuzzleRun | null;
  /** min(width, height) / 360. */
  k: number;
  /** One step of one ailment is finished. */
  finish(a: Ailment): void;
  /** A friendly reminder in the thought bubble: costs nothing. */
  remind(tool: RubberTool): void;
  /** Quack is talking in this part of the screen, CSS pixels. */
  talks(over: Box2): boolean;
  /** World point in CSS pixels; the same object is reused. */
  px(at: Vector3): Vector3;
}

/** One tool in use. `reach` holds the ailments under the finger that this tool can work on now. */
export interface ToolAction {
  /** True when the finger was put to good use this frame. */
  work(care: Care, touch: Touch, reach: readonly Ailment[], dt: number): boolean;
  /** Harmless fun where there is nothing to fix. */
  idle(care: Care, touch: Touch, dt: number): void;
  /** Aimed at the air beside the pet: what comes out of the tool goes on, or it would look broken with the finger on the pet. */
  beside?(care: Care, at: Vector3, dt: number): void;
  /** For a tool held by its handle: the finger itself is on what it should work on. As `Job.help`. */
  help?(care: Care, touch: Touch, dt: number): boolean;
  release?(care: Care): void;
}
