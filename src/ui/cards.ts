// Popups: pause, a little rest, a friend in the garden, and the garden's Play button. The pages of the story are in story/.
import type { LevelDef } from '../data/levels';
import { GLYPH, starSvg } from './icons';
import { button } from './hud';

const el = (cls: string, html = ''): HTMLDivElement => {
  const d = document.createElement('div');
  d.className = cls;
  d.innerHTML = html;
  return d;
};
const text = (tag: string, cls: string, value: string): HTMLElement => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = value;
  return n;
};

export interface PauseActions { resume(): void; restart(): void; garden(): void; sound(on: boolean): void; music(on: boolean): void }

export class Cards {
  private readonly root: HTMLElement;
  private readonly tick: () => void;
  private veil: HTMLDivElement | null = null;
  private play: HTMLDivElement | null = null;

  constructor(root: HTMLElement, tick: () => void) {
    this.root = root;
    this.tick = tick;
  }

  get open(): boolean {
    return this.veil !== null;
  }

  close(): void {
    this.veil?.remove();
    this.veil = null;
  }

  /** `kind` places the card: centre over a dimmed scene, or low / to the side with the pet in view. */
  private put(kind: 'mid' | 'low' | 'friend', card: HTMLElement): void {
    this.veil?.remove();
    this.veil = el(`veil ${kind}`);
    this.veil.append(card);
    this.root.append(this.veil);
  }

  private stars(n: number): HTMLDivElement {
    const row = el('stars');
    row.dataset.ui = 'stars';
    row.dataset.value = String(n);
    for (let i = 0; i < 3; i++) row.append(el(i < n ? 'star on' : 'star', starSvg));
    return row;
  }

  private act(cls: string, ui: string, label: string, fn: () => void): HTMLButtonElement {
    return button(cls, ui, `<span>${label}</span>`, () => {
      this.tick();
      fn();
    });
  }

  /** `quests` are the lines of the HUD, standing still. */
  pause(level: number, quests: HTMLElement, sound: boolean, music: boolean, a: PauseActions): void {
    this.close();
    const card = el('card paused');
    const head = el('p-head');
    head.append(text('small', '', `Level ${level + 1}`), text('h2', '', 'Paused'));
    const row = el('switches');
    const toggle = (ui: string, glyph: string, label: string, on: boolean, set: (on: boolean) => void) => {
      const b = button('switch', ui, `${glyph}<span>${label}</span><i></i>`, () => {
        on = !on;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
        set(on);
        this.tick();
      });
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      row.append(b);
    };
    toggle('sound', GLYPH.sound, 'Sound', sound, a.sound);
    toggle('music', GLYPH.music, 'Music', music, a.music);
    const small = el('pair');
    small.append(this.act('btn soft', 'restart', 'Restart', a.restart), this.act('btn soft', 'garden', 'Garden', a.garden));
    card.append(head, quests, row, this.act('btn big', 'resume', 'Resume', a.resume), small);
    this.put('mid', card);
  }

  rest(level: number, def: LevelDef, retry: () => void, garden: () => void): void {
    this.close();
    const card = el('card');
    card.append(text('small', '', `Level ${level + 1}`), text('h2', '', def.name), text('p', 'name', 'needs a little rest'));
    const row = el('pair wide');
    row.append(this.act('btn soft', 'garden', 'Garden', garden), this.act('btn big', 'retry', 'Try again', retry));
    card.append(row);
    this.put('low', card);
  }

  friend(def: LevelDef, stars: number, again: () => void): void {
    this.close();
    const card = el('card friend');
    card.append(text('h2', '', def.name), text('p', '', def.story.ending), this.stars(stars), this.act('btn soft', 'care-again', 'Care again', again));
    this.put('friend', card);
  }

  showPlay(level: number, fn: () => void): void {
    this.hidePlay();
    this.play = el('play-bar');
    this.play.append(button('btn big play', 'play', `${GLYPH.play}<span>Play</span><small>Level ${level + 1}</small>`, () => {
      this.tick();
      fn();
    }));
    this.root.append(this.play);
  }

  hidePlay(): void {
    this.play?.remove();
    this.play = null;
  }

  playPx(): [number, number] | null {
    const r = this.play?.firstElementChild?.getBoundingClientRect();
    return r ? [r.x + r.width / 2, r.y + r.height / 2] : null;
  }
}
