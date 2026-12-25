// Everything the player sees over the 3D scene while playing: comfort bar, tray, treat, thought bubble.
// The quest lines (ui/quests.ts) live in the same layer.
import type { StationId, ToolId } from '../data/levels';
import type { Insets } from '../core/stage';
import { GLYPH, iconSrc, starSvg } from './icons';

export interface HudEvents {
  tool(id: ToolId, e: PointerEvent): void;
  pause(): void;
}

const div = (cls: string, html = ''): HTMLDivElement => {
  const d = document.createElement('div');
  d.className = cls;
  d.innerHTML = html;
  return d;
};

/** Small children press long, and so does the guiding hand. Android takes that for the wish for a menu and sends no click. */
const LONG_MS = 350;

export const button = (cls: string, ui: string, html: string, press: () => void): HTMLButtonElement => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.dataset.ui = ui;
  b.innerHTML = html;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    press();
  });
  let since = 0;
  b.addEventListener('pointerdown', () => { since = performance.now(); });
  b.addEventListener('pointerleave', () => { since = 0; });
  b.addEventListener('pointerup', (e) => {
    const { left, right, top, bottom } = b.getBoundingClientRect();
    if (!since || performance.now() - since < LONG_MS || e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) return;
    // Where the click comes all the same it is not a second press, neither here nor on what lies here by then.
    const hush = (c: Event): void => c.stopPropagation();
    window.addEventListener('click', hush, { capture: true, once: true });
    press();
    setTimeout(() => window.removeEventListener('click', hush, true), 200);
  });
  return b;
};

/** Restart a CSS animation class. */
export const replay = (el: HTMLElement, cls: string): void => {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
};

export class Hud {
  readonly root: HTMLElement;
  readonly layer = div('hud');
  private readonly bar = div('bar');
  private readonly fill = div('fill');
  private readonly heart = div('bar-heart');
  private readonly tray = div('tray');
  private readonly treat: HTMLButtonElement;
  private readonly cloud = div('cloud');
  private wished: string | null = null;
  private readonly buttons = new Map<ToolId, HTMLButtonElement>();
  private shown = -1;
  private band = '';
  private unit = 1;
  private led: ToolId | null = null;
  private mode: 'care' | 'treat' | 'end' | 'off' = 'off';

  constructor(root: HTMLElement, on: HudEvents) {
    this.root = root;
    const top = div('top');
    const side = div('top-side');
    side.append(button('round pause', 'pause', GLYPH.pause, () => on.pause()));
    const middle = div('top-mid');
    this.heart.innerHTML = `<img alt="" draggable="false">`;
    const track = div('track');
    track.append(this.fill, div('mark m2', starSvg), div('mark m3', starSvg));
    this.bar.append(track, this.heart);
    middle.append(this.bar);
    top.append(side, middle);
    this.tray.addEventListener('pointerdown', (e) => {
      const id = this.nearest(e.clientX, e.clientY);
      if (id) on.tool(id, e);
    });
    this.treat = document.createElement('button');
    this.treat.type = 'button';
    this.treat.className = 'treat';
    this.treat.dataset.ui = 'treat';
    this.treat.innerHTML = '<img alt="" draggable="false">';
    this.treat.addEventListener('pointerdown', (e) => on.tool('treat', e));
    this.cloud.dataset.ui = 'thought';
    this.cloud.hidden = true;
    this.cloud.innerHTML = '<img alt="" draggable="false"><span></span><i></i><i></i>';
    this.layer.append(top, this.tray, this.treat);
    this.root.append(this.layer, this.cloud);
    this.layer.hidden = true;
  }

  /** Sizes follow the shorter side of the screen; call on every resize. */
  resize(w: number, h: number): Insets {
    const k = Math.min(w, h) / 360;
    this.unit = Math.min(1.5, k);
    const land = w > h;
    const s = this.root.style;
    s.setProperty('--u', `${this.unit}px`);
    this.root.classList.toggle('land', land);
    const n = Math.max(1, this.buttons.size);
    const safe = this.safe();
    let cell: number, cols = n;
    // 20 is the frame of the tray, 6 the air at each side of it.
    if (!land) cell = Math.min(64 * this.unit, (w - safe.left - safe.right - (20 + 2 * 6) * this.unit - 6 * this.unit * (n - 1)) / n);
    else {
      const room = h - safe.top - safe.bottom - 20 * this.unit;
      const one = Math.min(64 * this.unit, (room - 18 * this.unit - 6 * this.unit * (n - 1)) / n);
      cols = one >= 52 ? 1 : 2;
      cell = cols === 1 ? one : Math.min(64 * this.unit, (room - 18 * this.unit) / Math.ceil(n / 2) - 6 * this.unit);
    }
    s.setProperty('--cell', `${Math.max(44, cell)}px`);
    s.setProperty('--cols', String(cols));
    return this.insets();
  }

  private safe(): Insets {
    const c = getComputedStyle(this.layer);
    const n = (v: string) => parseFloat(c.getPropertyValue(v)) || 0;
    return { top: n('padding-top'), right: n('padding-right'), bottom: n('padding-bottom'), left: n('padding-left') };
  }

  /** What the HUD covers, for the camera. */
  insets(): Insets {
    if (this.mode === 'off') return { top: 0, right: 0, bottom: 0, left: 0 };
    const u = this.unit, safe = this.safe(), cell = parseFloat(this.root.style.getPropertyValue('--cell')) || 60;
    if (this.root.classList.contains('land')) {
      const cols = Number(this.root.style.getPropertyValue('--cols')) || 1;
      // The same strip on both sides keeps the pet in the middle of the screen.
      const side = Math.max(safe.left, safe.right) + (cell + 6 * u) * cols + 26 * u;
      return { top: safe.top + 56 * u, right: side, bottom: safe.bottom + 6 * u, left: side };
    }
    // Under the bar comes the row of quests, over the tray the one line of Quack.
    return { top: safe.top + 90 * u, right: 0, bottom: safe.bottom + cell + 42 * u, left: 0 };
  }

  setupLevel(): void {
    this.mode = 'care';
    this.layer.hidden = false;
    this.layer.classList.remove('ended', 'feeding', 'resting');
    this.heart.querySelector('img')!.src = iconSrc('heart');
    this.treat.querySelector('img')!.src = iconSrc('treat');
    this.treat.classList.remove('held');
    this.shown = -1;
    this.thought(null);
  }

  /** A fresh tray in the colours of the room. */
  setTray(tray: readonly ToolId[], station: StationId): void {
    this.root.classList.toggle('clinic', station === 'clinic');
    this.lead(null);
    this.buttons.clear();
    this.tray.replaceChildren();
    for (const id of tray) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tool';
      b.dataset.tool = id;
      b.innerHTML = `<img src="${iconSrc(id)}" alt="" draggable="false"><b>${GLYPH.check}</b>`;
      this.tray.append(b);
      this.buttons.set(id, b);
    }
    replay(this.tray, 'enter');
    // Another number of tools: the buttons and the room left for the pet change size.
    this.resize(this.root.clientWidth, this.root.clientHeight);
  }

  hide(): void {
    this.mode = 'off';
    this.layer.hidden = true;
    this.thought(null);
  }

  // ---- comfort -------------------------------------------------------------------------------------------------

  setComfort(c: number): void {
    const v = Math.round(c * 1000);
    if (v === this.shown) return;
    this.shown = v;
    this.fill.style.transform = `translateX(${(c - 1) * 100}%)`;
    const band = c >= 0.55 ? 'good' : c >= 0.25 ? 'low' : 'bad';
    if (band !== this.band) {
      this.band = band;
      this.bar.dataset.band = band;
    }
  }

  /** A heart flies from the pet to the bar, then the bar jumps. */
  gain(c: number, x: number, y: number): void {
    const to = this.heart.getBoundingClientRect();
    const h = div('fly');
    h.innerHTML = `<img src="${iconSrc('heart')}" alt="">`;
    this.root.append(h);
    const ex = to.x + to.width / 2, ey = to.y + to.height / 2;
    const a = h.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0 },
        { transform: `translate(${x}px,${y - 26 * this.unit}px) scale(1.15)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${ex}px,${ey}px) scale(.8)`, opacity: 1 },
      ],
      { duration: 620, easing: 'cubic-bezier(.5,.05,.6,1)' },
    );
    a.onfinish = () => {
      h.remove();
      if (this.mode === 'off') return;
      this.setComfort(c);
      replay(this.bar, 'jump');
    };
  }

  lose(c: number): void {
    this.setComfort(c);
    replay(this.bar, 'shake');
  }

  // ---- tray ----------------------------------------------------------------------------------------------------

  setTool(id: ToolId | null): void {
    for (const [key, b] of this.buttons) b.classList.toggle('sel', key === id);
  }

  /** The green tick of a tool that has nothing left to do; it goes again should work come back. */
  check(id: ToolId, on: boolean): void {
    this.buttons.get(id)?.classList.toggle('ok', on);
  }

  /** No tool chosen yet: the buttons take a bow. */
  nudgeTray(): void {
    replay(this.tray, 'bow');
  }

  /** For the very first rescue: the tool whose turn it is shines, those still to come step back but work as ever. */
  lead(id: ToolId | null): void {
    if (id === this.led) return;
    this.led = id;
    this.tray.classList.toggle('led', id !== null);
    for (const [key, b] of this.buttons) b.classList.toggle('next', key === id);
  }

  wiggle(id: ToolId | null): void {
    for (const [key, b] of this.buttons) b.classList.toggle('wig', key === id);
  }

  toTreat(): void {
    this.mode = 'treat';
    this.layer.classList.add('feeding');
  }

  treatHeld(on: boolean): void {
    this.treat.classList.toggle('held', on);
  }

  treatBack(): void {
    this.treatHeld(false);
    replay(this.treat, 'back');
  }

  /** The work is over: only the tray goes yet. */
  rest(): void {
    this.mode = 'end';
    this.layer.classList.add('resting');
  }

  leaveCare(): void {
    this.mode = 'end';
    this.layer.classList.add('ended');
  }

  toolPx(id: ToolId): [number, number] | null {
    const el = id === 'treat' ? this.treat : this.buttons.get(id);
    if (!el || this.layer.hidden) return null;
    const r = el.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  }

  /** Tools on the tray now, with their centres in pixels. */
  tools(): { id: ToolId; at: [number, number] }[] {
    if (this.mode === 'treat') return [{ id: 'treat', at: this.toolPx('treat')! }];
    if (this.mode !== 'care') return [];
    return [...this.buttons.keys()].map((id) => ({ id, at: this.toolPx(id)! }));
  }

  /** The tool closest to a finger on the tray: its frame and the gaps belong to the buttons. */
  private nearest(x: number, y: number): ToolId | null {
    let best: ToolId | null = null, least = Infinity;
    for (const [id, b] of this.buttons) {
      const r = b.getBoundingClientRect(), d = Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2);
      if (d < least) [best, least] = [id, d];
    }
    return best;
  }

  /** The finger is still over the tray: do not put the 3D tool on top of the button. */
  overTray(x: number, y: number): boolean {
    const r = (this.mode === 'treat' ? this.treat : this.tray).getBoundingClientRect();
    return x > r.left && x < r.right && y > r.top && y < r.bottom;
  }

  // ---- thought bubble --------------------------------------------------------------------------------------------

  get thinking(): boolean {
    return !this.cloud.hidden;
  }

  /** What it keeps thinking of whenever it does not think of a tool. */
  wish(svg: string | null): void {
    this.wished = svg;
    this.cloud.querySelector('span')!.innerHTML = svg ?? '';
    if (!this.cloud.dataset.tool) this.thought(null);
  }

  thought(tool: ToolId | null): void {
    this.cloud.hidden = tool === null && this.wished === null;
    this.cloud.classList.toggle('wish', tool === null);
    this.cloud.querySelector('img')!.hidden = tool === null;
    this.cloud.querySelector('span')!.hidden = tool !== null;
    for (const [key, b] of this.buttons) b.classList.toggle('asked', key === tool); // never faint while the pet thinks of it
    if (!tool) {
      delete this.cloud.dataset.tool;
      if (this.wished) replay(this.cloud, 'pop');
      return;
    }
    this.cloud.dataset.tool = tool;
    this.cloud.querySelector('img')!.src = iconSrc(tool);
    replay(this.cloud, 'pop');
  }

  placeThought(x: number, y: number): void {
    if (!this.cloud.dataset.tool) {
      // It stays, so it leaves the bar and the quests alone: beside the head.
      const r = 40 * this.unit, land = this.root.classList.contains('land');
      this.cloud.style.left = `${Math.min(x + r * 1.1, this.root.clientWidth - r * 1.2)}px`;
      this.cloud.style.top = `${Math.max(y + r * 0.6, r * 2 + (land ? 72 : 108) * this.unit)}px`;
      return;
    }
    const r = 34 * this.unit;
    const cx = Math.min(x + r * 0.5, this.root.clientWidth - r * 1.15), cy = Math.max(y - r * 0.4, r * 1.6 + 60 * this.unit);
    this.cloud.style.left = `${cx}px`;
    this.cloud.style.top = `${cy}px`;
  }
}
