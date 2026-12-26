// Where the player is in the story: chapters, and which letters from L. were already read.
// Which level comes next is a matter of stars and lives in core/save.ts (`after`, `nextToPlay`).
import FalconSDK from '@falcongames/game-client-sdk';
import { LEVELS } from '../data/levels';

export class Journey {
  /** The chapter of every level, in level order. */
  private readonly chapters = LEVELS.map((l): number => l.story.chapter);
  private readonly told = new Set<number>();
  private loaded = false;

  /** Safe to call again. The save may be older than the code, so every entry is checked. */
  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    const d = FalconSDK.userData.get();
    if (Array.isArray(d.letters)) for (const c of d.letters) if (this.chapters.includes(c)) this.told.add(c);
  }

  /** First level of its chapter: the postcard carries the chapter's name. */
  opens(level: number): boolean {
    return level === 0 || this.chapters[level - 1] !== this.chapters[level];
  }

  /** The chapter whose reunion page is due after winning `level`, or null when there is none or it was already seen. With a new pet in that level (`first`)
   * it comes again: whoever saw it before M10 saw other friends on it. */
  reunionAfter(level: number, first: boolean): number | null {
    const c = this.chapters[level];
    return this.chapters[level + 1] !== c && (first || !this.told.has(c)) ? c : null;
  }

  /** The page (and its letter) is on screen: it will not come again. */
  tell(chapter: number): void {
    if (this.told.has(chapter)) return;
    this.told.add(chapter);
    FalconSDK.userData.set({ letters: [...this.told] });
  }

  /** The levels of a chapter: everyone in its group picture. */
  friends(chapter: number): number[] {
    return this.chapters.flatMap((c, i) => (c === chapter ? [i] : []));
  }
}
