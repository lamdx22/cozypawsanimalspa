// The rescue call: a postcard with the place, the pet as it was found, and one button that starts the level.
import type { GameAudio } from '../core/audio';
import { button } from '../ui/hud';
import { GLYPH, iconSrc } from '../ui/icons';
import { sceneSrc } from './art';
import { el, Page, text } from './dom';
import { pictureEl, quackStill, type Picture } from './photo';

export interface PostcardView {
  /** Counts from 0, as `startLevel` does. */
  level: number;
  name: string;
  call: string;
  /** Counts from 0. */
  chapter: number;
  /** The chapter's name, only on its first level. */
  title?: string;
  /** The pet, sad and messy, on a clear background. It may come later: the card opens at once either way. */
  pet: Promise<Picture>;
}

export interface PostcardActions {
  /** `Help!`: this is where the level starts. */
  help(): void;
  home(): void;
}

/** A satin band with a chapter's number and name. */
export function ribbon(chapter: number, title: string): HTMLElement {
  return el('ribbon', el('ribbon-band', text('small', '', `Chapter ${chapter + 1}`), text('strong', '', title)));
}

export function scene(chapter: number, ...over: HTMLElement[]): HTMLElement {
  const img = pictureEl(sceneSrc(chapter));
  img.className = 'scene-pic';
  return el('scene', img, ...over);
}

const WAVES = '<svg viewBox="0 0 120 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M58 14c8-6 14 6 22 0s14 6 22 0 10 3 14 0"/><path d="M62 25c8-6 14 6 22 0s14 6 22 0 7 2 10 0"/><path d="M62 36c8-6 14 6 22 0s14 6 22 0 7 2 10 0"/><path d="M58 47c8-6 14 6 22 0s14 6 22 0 10 3 14 0"/><circle cx="31" cy="30" r="27"/><circle cx="31" cy="30" r="22.500" stroke-width="1.600"/></g></svg>';

export class Postcard extends Page {
  private readonly audio: GameAudio;

  constructor(root: HTMLElement, audio: GameAudio) {
    super(root);
    this.audio = audio;
  }

  show(view: PostcardView, on: PostcardActions): void {
    const mark = el('postmark');
    mark.innerHTML = WAVES;
    mark.append(el('pm-text', text('small', '', 'Level '), text('b', '', String(view.level + 1))));
    const stand = el('pc-pet');
    const card = el(
      'postcard',
      el('pc-photo', scene(view.chapter), stand),
      el('stamp', quackStill()),
      mark,
      el('pc-note', text('h2', '', view.name), text('p', '', view.call), this.act('btn big help', 'help', 'Help!', on.help)),
    );
    if (view.title) {
      card.append(ribbon(view.chapter, view.title));
      card.classList.add('opens');
    }
    const veil = el('veil page-veil', button('round pc-home', 'home', iconSrc('home') ? `<img src="${iconSrc('home')}" alt="" draggable="false">` : GLYPH.home, () => {
      this.audio.ui();
      on.home();
    }), card);
    veil.dataset.ui = 'postcard';
    veil.dataset.chapter = String(view.chapter);
    this.put(veil);
    this.audio.paper();
    this.after(0.52, () => this.audio.thud());

    void view.pet.then((p) => {
      stand.append(pictureEl(p));
      stand.classList.add('here');
    });
  }

  private act(cls: string, ui: string, label: string, fn: () => void): HTMLButtonElement {
    return button(cls, ui, `<span>${label}</span>`, () => {
      this.audio.ui();
      fn();
    });
  }
}
