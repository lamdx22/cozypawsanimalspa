// The last page of a chapter: everyone in one picture, then a letter from L.
import type { GameAudio } from '../core/audio';
import { BALANCE as B } from '../data/balance';
import { button } from '../ui/hud';
import { el, Page, text } from './dom';
import { pictureEl, quackStill, type Picture } from './photo';
import { ribbon, scene } from './postcard';

export interface ReunionView {
  /** Counts from 0. */
  chapter: number;
  title: string;
  /** One happy sentence about everyone. */
  line: string;
  /** From L.; the last chapter has none, its friends get confetti. */
  letter?: string;
  /** The pets of the chapter, dressed up, on clear backgrounds, in level order. Each one lands when its picture is there. */
  pets: readonly Promise<Picture>[];
  /** Which of them is the guest of honour, big in the middle with Quack on top. */
  star?: number;
}

interface Seat { x: number; y: number; h: number; z: number }

/** Seats in the group picture, in level order: middle and floor in per cent of the picture, height too. Two rows, every face free. */
function seats(n: number, star: number | undefined): Seat[] {
  const row = (xs: number[], y: number, h: number, z: number): Seat[] => xs.map((x) => ({ x, y, h, z }));
  const spread = (k: number, step: number) => Array.from({ length: k }, (_, i) => 50 + (i - (k - 1) / 2) * step);
  if (star === undefined) {
    const back = n > 3 ? Math.floor(n / 2) : 0;
    return [...row(spread(back, 29), 40, 37, 1), ...row(spread(n - back, 32), 3, 46, 2)];
  }
  // The guest of honour fills the middle, friends stand on both sides.
  const out = [...row([20, 81], 5, 42, 2), ...row([31, 77, 11], 45, 33, 1)].slice(0, n - 1);
  out.splice(star, 0, { x: 50, y: 2, h: 57, z: 3 });
  return out;
}

const PAPERS = ['#ff7fa3', '#58cfc0', '#ffc93c', '#8fb8ff', '#ff9a7b', '#b79cf0'];

export class Reunion extends Page {
  private readonly audio: GameAudio;

  constructor(root: HTMLElement, audio: GameAudio) {
    super(root);
    this.audio = audio;
  }

  show(view: ReunionView, next: () => void): void {
    const group = scene(view.chapter);
    seats(view.pets.length, view.star).forEach((s, i) => {
      void view.pets[i].then((p) => {
        const who = el('rn-pet', pictureEl(p));
        if (i === view.star) who.append(el('rn-quack', quackStill()));
        who.style.cssText = `left:${s.x}%;bottom:${s.y}%;height:${s.h}%;z-index:${s.z};--d:${0.35 + i * 0.09}s;--w:${(i * 0.37) % 1}s`;
        group.append(who);
      });
    });
    const go = button('btn big', 'reunion-next', '<span>Next</span>', () => {
      this.audio.ui();
      next();
    });
    const book = el('rn-book', ribbon(view.chapter, view.title), el('rn-photo', group), el('rn-side', text('p', 'rn-line', view.line), el('rn-drop', view.letter ? letter(view.letter) : '', go)));
    const page = el('veil page-veil reunion', book);
    page.dataset.ui = 'reunion';
    page.dataset.chapter = String(view.chapter);
    if (!view.letter) page.append(confetti());
    this.put(page);

    this.audio.paper();
    this.after(0.5, () => this.audio.win());
    let open = false;
    const mail = () => {
      if (open) return;
      open = true;
      this.hurry();
      page.classList.add('mail');
      if (view.letter) {
        this.after(0.33, () => this.audio.thud());
        this.after(0.76, () => this.audio.envelope());
      }
    };
    this.after(B.LETTER_SEC, mail);
    page.addEventListener('pointerdown', mail); // no need to wait for the postman
  }
}

/** "Dear Quack, ... Love, L." is set like a letter; any other text is simply written on the paper. */
function letter(value: string): HTMLElement {
  const m = /^(Dear [^,]+,)\s+(.+?)\s+(Love, .+)$/.exec(value);
  const sheet = m ? el('sheet', text('span', 'dear', m[1]), text('span', '', m[2]), text('span', 'love', m[3])) : el('sheet', text('span', '', value));
  const box = el('envelope', el('env-back'), sheet, el('env-front'), el('env-flap'), el('env-seal'));
  box.dataset.ui = 'letter';
  box.lastElementChild!.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 41C10 31 5 24 5 16.500 5 10.500 9.500 7 14.500 7c4 0 7.500 2.200 9.500 6 2-3.800 5.500-6 9.500-6C38.500 7 43 10.500 43 16.500 43 24 38 31 24 41z"/></svg>';
  return box;
}

function confetti(): HTMLElement {
  const sky = el('confetti');
  for (let i = 0; i < 44; i++) {
    const p = document.createElement('i');
    const r = (k: number) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1;
    p.style.cssText = `left:${r(1) * 100}%;background:${PAPERS[i % PAPERS.length]};--t:${2.6 + r(2) * 2.6}s;--d:${-r(3) * 5}s;--x:${(r(4) - 0.5) * 90}px;--r:${360 + r(5) * 720}deg;${i % 3 ? '' : 'border-radius:50%'}`;
    sky.append(p);
  }
  return sky;
}
