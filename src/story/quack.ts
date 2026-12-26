// Quack, the spa's rubber duck: pops up in the corner, says one line and leaves. Nothing here takes a touch, and the
// words stay off the pet: one line between its paws and the tray in portrait, beside it in landscape.
import type { Box2 } from 'three';
import type { GameAudio } from '../core/audio';
import { BALANCE as B } from '../data/balance';
import { replay } from '../ui/hud';
import { el, text } from './dom';
import { FILM, quackFrame } from './photo';

export type QuackLine = 'hello' | 'twist';

export class Quack {
  private readonly audio: GameAudio;
  private readonly box = el('quack');
  private readonly bubble: HTMLElement;
  private readonly title = text('small', '', '');
  private readonly said = document.createElement('span');
  private readonly rest = document.createElement('i');
  private readonly words = document.createElement('p');
  /** The whole line, inline in its paragraph: its `offsetWidth` is the width of the words, whatever the bubble is doing. */
  private readonly text = document.createElement('b');
  private readonly pen: CanvasRenderingContext2D;
  private line = '';
  private typed = 0;
  private time = 0;
  private frame = -1;
  private on = false;
  private land = false;
  private free = 0;

  constructor(root: HTMLElement, audio: GameAudio) {
    this.audio = audio;
    const duck = document.createElement('canvas');
    duck.width = duck.height = FILM.size;
    this.pen = duck.getContext('2d')!;
    const words = this.words;
    this.text.append(this.said, this.rest); // the part still to come is laid out too, so nothing jumps while he talks
    words.append(this.text);
    this.bubble = el('q-bubble', this.title, words);
    this.box.append(el('q-duck', duck), this.bubble);
    this.box.dataset.ui = 'quack';
    this.box.hidden = true;
    this.box.addEventListener('animationend', (e) => { if (e.target === this.box && !this.on) this.box.hidden = true; });
    root.append(this.box);
    // A touch anywhere does its own work as always; here it only turns the page.
    window.addEventListener('pointerdown', () => this.nudge(), { capture: true, passive: true });
  }

  get talking(): boolean {
    return this.on;
  }

  /** He stands in this part of the screen, he and his bubble. */
  talks({ min, max }: Box2): boolean {
    const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = this.box;
    return this.on && x < max.x && x + w > min.x && y < max.y && y + h > min.y;
  }

  /** A new line replaces the old one. `title` is the small print above it: "Level 3 · Clover". */
  say(line: string, kind: QuackLine, title = ''): void {
    const was = this.on;
    this.line = line;
    this.typed = this.time = 0;
    this.frame = -1;
    this.on = true;
    this.title.textContent = title;
    this.title.hidden = !title;
    this.said.textContent = '';
    this.rest.textContent = line;
    this.box.dataset.line = kind;
    this.box.hidden = false;
    this.box.classList.remove('bye', 'in', 'again');
    this.fit();
    replay(this.box, was ? 'again' : 'in');
    this.audio.quack(line);
  }

  /** `free` is the width left of the pet. */
  resize(land: boolean, free: number): void {
    this.land = land;
    this.free = free;
    if (this.on) this.fit();
  }

  /** Portrait: the longest lines are set a little smaller, to stay one line. Landscape: as many lines as the room asks for. */
  private fit(): void {
    const s = this.words.style;
    s.width = s.fontSize = '';
    const u = parseFloat(getComputedStyle(this.words).fontSize) / 15;
    this.box.classList.toggle('row', !this.land);
    // Off the frame of the bubble: 12 inside and 6 outside, at each side.
    this.box.classList.remove('stack');
    let room = (this.land ? this.free : this.box.parentElement!.clientWidth) - this.box.offsetLeft - this.bubble.offsetLeft - 32 * u;
    // Too narrow beside him: the bubble goes over his head.
    if (this.land && room < 120 * u) {
      this.box.classList.add('stack');
      room = Math.max(96 * u, this.free - this.box.offsetLeft - 32 * u);
    }
    if (this.land) s.width = `${room}px`;
    const width = this.text.offsetWidth;
    // Balanced lines leave the box as wide as the room: close it around the words.
    if (this.land) s.width = `${width + 1}px`;
    else if (width > room) s.fontSize = `${(15 * u * room) / width}px`;
  }

  /** First touch shows the whole line, the next one sends him off. */
  private nudge(): void {
    if (!this.on) return;
    if (this.typed < this.line.length) this.type(this.line.length);
    else if (this.time >= B.SAY_MIN_SEC) this.bye();
  }

  private bye(): void {
    this.on = false;
    this.box.classList.remove('in', 'again');
    this.box.classList.add('bye');
    this.box.removeAttribute('data-line');
  }

  /** Gone at once: another level, the garden, an ending. */
  hush(): void {
    this.on = false;
    this.box.hidden = true;
    this.box.classList.remove('in', 'again', 'bye');
    this.box.removeAttribute('data-line');
  }

  private type(n: number): void {
    this.typed = n;
    this.said.textContent = this.line.slice(0, n);
    this.rest.textContent = this.line.slice(n);
  }

  /** Every frame with the game clock: a paused game keeps the line on screen. */
  update(dt: number): void {
    if (!this.on) return;
    this.time += dt;
    const n = Math.min(this.line.length, Math.floor(this.time * B.SAY_LETTERS_PER_SEC));
    if (n > this.typed) this.type(n);
    // He moves while the words come, then looks at the player.
    const talk = this.typed < this.line.length || this.time < 0.9;
    const f = talk ? Math.floor(this.time * 16) % FILM.frames : 0;
    if (f !== this.frame) quackFrame(this.pen, (this.frame = f));
    if (this.time >= B.SAY_SEC) this.bye();
  }
}
