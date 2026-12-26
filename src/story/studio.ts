// Portraits for the story pages: the pet as it was found, and dressed up on the day it went home.
import { BALANCE as B } from '../data/balance';
import { LEVELS } from '../data/levels';
import { FITS } from '../data/puzzles';
import { SPECIES } from '../data/species';
import { QUALITY, type Stage } from '../core/stage';
import { coatOf } from '../level';
import { buildAilments } from '../pet/ailments';
import { dress } from '../pet/dress';
import { loadPet } from '../pet/model';
import { Pet } from '../pet/pet';
import { Shards } from '../pet/shards';
import { portraitSoon, type Picture } from './photo';

type Mood = 'sad' | 'happy';

/** Longest side, in real pixels: one fills a postcard, six share a group picture. */
const SIZE: Record<Mood, number> = { sad: 420, happy: 300 };
/** Long enough for a pose to settle, short of the first blink, which never comes before 1 s. */
const STEPS = 28, STEP = 1 / 30;
const frame = (): Promise<unknown> => new Promise((next) => requestAnimationFrame(next));

export class Studio {
  private readonly stage: Stage;
  private readonly album = new Map<string, Promise<Picture>>();
  /** One picture at a time, with a frame between two of them, so a page that is moving does not stop. */
  private queue: Promise<unknown> = Promise.resolve();
  /** The last pet to sit here. While it lives the shaders of a coat stay compiled, and the next picture is quick. */
  private sitter: Pet | null = null;
  /** The hole in its shell, if it came with one. */
  private hole: Shards | null = null;

  constructor(stage: Stage) {
    this.stage = stage;
  }

  /**
   * The same picture is taken once; ask early to have it ready. When it is not, `later` ms may pass first: taking it
   * still costs a few long frames on a slow phone, which nobody should feel while a page slides in.
   */
  picture(level: number, mood: Mood, later = 0): Promise<Picture> {
    const key = mood + level, had = this.album.get(key);
    if (had) return had;
    const made = this.queue.then(() => new Promise((go) => setTimeout(go, later))).then(() => this.take(level, mood));
    this.queue = made.then(frame);
    this.album.set(key, made);
    return made;
  }

  /** The pages are over: forget the pictures, send the sitter home. */
  close(): void {
    this.album.clear();
    this.seat(null, null);
  }

  private seat(pet: Pet | null, hole: Shards | null): void {
    this.hole?.dispose();
    this.sitter?.dispose();
    this.sitter = pet;
    this.hole = hole;
  }

  private async take(level: number, mood: Mood): Promise<Picture> {
    const def = LEVELS[level], { renderer, scene, quality } = this.stage;
    const pet = new Pet(def.pet, await loadPet(def.pet), coatOf(def), SPECIES[def.pet], QUALITY[quality].shells);
    let move = (): void => {}, hole: Shards | null = null;
    if (mood === 'happy') {
      pet.setComfort(1);
      dress(pet, def.accessory);
    } else {
      const all = buildAilments(def.visits, level, pet), dirty = all.some((a) => a.type === 'bath'), nobody = () => {};
      pet.setComfort(B.COMFORT_START);
      const fit = all.find((a) => a.type === 'shell')?.def.puzzle, pieces = fit && FITS.shell?.[fit.hard]?.pieces;
      if (pieces) hole = new Shards(pet, pet.group, pieces); // its pieces keep out of sight until somebody asks for them
      pet.soreEyes = all.some((a) => a.type === 'red_eye' && !a.hidden);
      if (dirty) {
        pet.bath.soil();
        for (const a of all) if (a.type === 'mud' || a.type === 'grime') pet.bath.stain(a.point, 0.2);
      }
      move = () => {
        for (const a of all) a.update(STEP, pet, all, nobody);
        if (dirty) pet.bath.update(STEP);
      };
    }
    await frame(); // building a pet and its hurts is enough for one frame
    for (let i = 0; i < STEPS; i++) {
      move();
      pet.update(STEP);
    }
    const cv = await portraitSoon(renderer, pet.group, { size: SIZE[mood], environment: scene.environment });
    this.seat(pet, hole);
    return cv;
  }
}
