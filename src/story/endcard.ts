// The end of a rescue: two prints, before and after, one closing line, the stars.
import type { GameAudio } from '../core/audio';
import { button, replay } from '../ui/hud';
import { starSvg } from '../ui/icons';
import { el, Page, text } from './dom';
import { pictureEl, type Picture } from './photo';

export interface EndView {
  name: string;
  ending: string;
  stars: number;
  /** First time this pet is rescued. */
  first: boolean;
  /** Prints of the game canvas. One that is still on its way is filled in when it comes. */
  before: Promise<Picture>;
  after: Promise<Picture>;
}

function print(kind: 'before' | 'after', picture: Promise<Picture>): HTMLElement {
  const frame = el('print');
  void picture.then((p) => frame.append(pictureEl(p)));
  return el(`polaroid ${kind}`, frame, text('span', '', kind === 'before' ? 'Before' : 'After'));
}

export class EndCard extends Page {
  private readonly audio: GameAudio;

  constructor(root: HTMLElement, audio: GameAudio) {
    super(root);
    this.audio = audio;
  }

  show(view: EndView, on: { next(): void; garden(): void }): void {
    const row = el('stars');
    row.dataset.ui = 'stars';
    row.dataset.value = String(view.stars);
    for (let i = 0; i < 3; i++) row.append(el('star'));
    for (const s of row.children) s.innerHTML = starSvg;

    const press = (fn: () => void) => () => {
      this.audio.ui();
      fn();
    };
    const pair = el(
      'pair wide',
      button('btn soft', 'garden', '<span>Garden</span>', press(on.garden)),
      button('btn big', 'next', '<span>Next</span>', press(on.next)),
    );
    const card = el(
      'card ending',
      el('e-prints', print('before', view.before), print('after', view.after)),
      el('e-words', text('h2', '', 'All better!'), text('p', 'name', view.name), row),
      text('p', 'e-line', view.ending),
      pair,
    );
    card.dataset.ui = 'ending';
    if (view.first) card.append(text('em', 'new', 'New friend!'));
    this.put(el('veil low', card));

    this.audio.paper();
    this.after(0.62, () => this.audio.shutter());
    for (let i = 0; i < view.stars; i++) {
      this.after(0.9 + i * 0.25, () => {
        replay(row.children[i] as HTMLElement, 'on');
        this.audio.star(i);
      });
    }
  }
}
