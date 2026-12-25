// The save: best stars, the garden, lessons already seen, sound settings. Lives in the SDK's user data.
import FalconSDK from '@falcongames/game-client-sdk';
import { BALANCE as B } from '../data/balance';
import { LEVELS } from '../data/levels';

/** Levels 7 to 30 have other pets and other jobs since M10 (docs/M10_DESIGN.md, the third question). On: a save from before loses its stars, its friends in the garden and
 * its reunion pages from level 7 on, once. Off until the user has decided. A save that never played the old levels carries `set` and is never touched. */
const CLEAR_OLD = false as boolean;
const SET = 10, KEPT = 6;

export class Save {
  stars: number[] = LEVELS.map(() => 0);
  /** Level index sitting in each garden slot, or null. */
  slots: (number | null)[] = Array.from({ length: B.GARDEN_SLOTS }, () => null);
  nextSlot = 0;
  sound = true;
  music = true;
  private lessons = new Set<string>();
  private loaded = false;
  /** Which set of levels the stars were won on, 0 for the one before M10. */
  private set = SET;
  private cleared = false;

  /** Safe to call again; the save may be older than the code, so every field is checked. */
  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    const d = FalconSDK.userData.get();
    const level = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < LEVELS.length;
    if (Array.isArray(d.stars)) d.stars.forEach((v: unknown, i: number) => { if (i < this.stars.length && typeof v === 'number') this.stars[i] = Math.max(0, Math.min(3, Math.floor(v))); });
    if (Array.isArray(d.slots)) d.slots.forEach((v: unknown, i: number) => { if (i < this.slots.length) this.slots[i] = level(v) ? v : null; });
    if (typeof d.nextSlot === 'number' && d.nextSlot >= 0) this.nextSlot = Math.floor(d.nextSlot) % B.GARDEN_SLOTS;
    if (Array.isArray(d.lessons)) for (const id of d.lessons) if (typeof id === 'string') this.lessons.add(id);
    if (d.sound !== undefined) this.sound = !!d.sound;
    if (d.music !== undefined) this.music = !!d.music;
    if (this.stars.some((s) => s > 0)) this.set = typeof d.set === 'number' ? d.set : 0;
    if (CLEAR_OLD && this.set < SET) this.clearOld();
  }

  private clearOld(): void {
    const d = FalconSDK.userData.get();
    this.stars = this.stars.map((s, i) => (i < KEPT ? s : 0));
    // The first friends may have left the garden for the later ones: they come back.
    const kept = this.stars.flatMap((s, i) => (s ? [i] : []));
    this.slots = this.slots.map((_, i) => kept[i] ?? null);
    this.nextSlot = kept.length % B.GARDEN_SLOTS;
    this.set = SET;
    this.cleared = true;
    this.write();
    if (Array.isArray(d.letters)) FalconSDK.userData.set({ letters: d.letters.filter((c: unknown) => c === 0) });
  }

  /** Once, right after old progress was cleared: the level to go on from, since the shell still opens the one played last. */
  restart(): number | null {
    const from = this.cleared ? this.nextToPlay() : null;
    this.cleared = false;
    return from;
  }

  private write(): void {
    FalconSDK.userData.set({
      stars: [...this.stars], slots: [...this.slots], nextSlot: this.nextSlot, lessons: [...this.lessons],
      sound: this.sound ? 1 : 0, music: this.music ? 1 : 0, set: this.set,
    });
  }

  seen(lesson: string): boolean {
    return this.lessons.has(lesson);
  }

  learn(lesson: string): void {
    if (this.lessons.has(lesson)) return;
    this.lessons.add(lesson);
    this.write();
  }

  setAudio(sound: boolean, music: boolean): void {
    this.sound = sound;
    this.music = music;
    this.write();
  }

  /** A pet is saved. Returns true the first time. */
  rescue(index: number, stars: number): boolean {
    const first = this.stars[index] === 0;
    this.stars[index] = Math.max(this.stars[index], stars);
    if (!this.slots.includes(index)) {
      this.slots[this.nextSlot] = index;
      this.nextSlot = (this.nextSlot + 1) % B.GARDEN_SLOTS;
    }
    this.write();
    return first;
  }

  private weakest(): number {
    let best = 0;
    for (let i = 1; i < this.stars.length; i++) if (this.stars[i] < this.stars[best]) best = i;
    return best;
  }

  /** Where the garden's Play goes: the first pet still waiting, else the one with the fewest stars. */
  nextToPlay(): number {
    const i = this.stars.indexOf(0);
    return i >= 0 ? i : this.weakest();
  }

  /** Where `Next` goes after winning `index` (GDD section 11). */
  after(index: number): number {
    return index + 1 < this.stars.length && this.stars[index + 1] === 0 ? index + 1 : this.nextToPlay();
  }
}
