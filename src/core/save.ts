// The save: best stars, the garden, lessons already seen, sound settings. Lives in the SDK's user data.
import FalconSDK from '@falcongames/game-client-sdk';
import { BALANCE as B } from '../data/balance';
import { LEVELS } from '../data/levels';

export class Save {
  stars: number[] = LEVELS.map(() => 0);
  /** Level index sitting in each garden slot, or null. */
  slots: (number | null)[] = Array.from({ length: B.GARDEN_SLOTS }, () => null);
  nextSlot = 0;
  sound = true;
  music = true;
  private lessons = new Set<string>();
  private loaded = false;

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
  }

  private write(): void {
    FalconSDK.userData.set({
      stars: [...this.stars], slots: [...this.slots], nextSlot: this.nextSlot, lessons: [...this.lessons],
      sound: this.sound ? 1 : 0, music: this.music ? 1 : 0,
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
