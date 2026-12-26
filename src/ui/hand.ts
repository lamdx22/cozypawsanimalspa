// The tutorial hand: acts out the real gesture with a ghost of the tool. Never blocks a touch.
import { ease } from '../core/tween';
import { trace, type Act, type HandKind } from '../data/gestures';
import { iconSrc } from './icons';

export interface HandPlan {
  act: Act;
  tool: string;
  /** Tray button to press first; null when the tool is already in hand. */
  from: [number, number] | null;
  to: [number, number];
  /** Where the tool works while the hand is at x, y: it may hold a handle beside that. The ring lies there. */
  aim?(x: number, y: number): [number, number];
  /** Pixels of one world unit: a tool that is held by its handle is drawn as big as the real one. */
  unit?: number;
  k: number;
  /** Pixels x, y, x, y... the hand goes along. */
  path?: readonly number[];
  /** 0..1: the gesture keeps time with the pet. */
  beat?: number;
}

/** These go along `path`. */
const WAYS: readonly HandKind[] = ['sweep', 'line', 'zigzag', 'wiggle', 'tug', 'tip'];
/** These stay on one spot, all the time or in the end: a ring lies on it and fills. */
const RING: readonly HandKind[] = ['hold', 'search', 'circle', 'spoon', 'tip', 'breathe'];

/** The icons of the tools in tools/aim.ts: the working end in parts of the picture (outside of it for water and air, which come
 * down away from the tool), the width of the picture in world units, and where the handle points, clockwise from up, for those
 * that turn it towards the finger. `grip`: always upright in the hand, and x, y is the place on the handle that lies in it. */
const HELD_ICON: Record<string, { x: number; y: number; size: number; handle?: number; grip?: boolean }> = {
  magnifier: { x: 0.417, y: 0.625, size: 0.47, handle: 39 },
  xray: { x: 0.5, y: 0.578, size: 0.54, handle: 0 },
  cotton: { x: 0.21, y: 0.77, size: 0.29, handle: 45 },
  syrup: { x: 0.07, y: 0.84, size: 0.31, handle: 48 },
  stethoscope: { x: 0.196, y: 0.7, size: 0.36 },
  thermometer: { x: 0.34, y: 0.75, size: 0.32 },
  ointment: { x: 0.34, y: 0.93, size: 0.29 },
  eyedrops: { x: 0.3, y: 0.88, size: 0.3 },
  treat: { x: 0.47, y: 0.5, size: 0.24 },
  mist: { x: 0.34, y: 0.37, size: 0.4 },
  shower: { x: 0.15, y: -0.17, size: 0.435, handle: 149 },
  dryer: { x: 0.6, y: 0.76, size: 0.38, grip: true },
  ribbon: { x: 0.49, y: 0.93, size: 0.27, handle: 10 },
  clipper: { x: 0.735, y: 0.18, size: 0.42, handle: 216 },
};

const HAND = `<svg viewBox="0 0 64 72"><path d="M23 6c4 0 6.500 3 6.500 7v15c1-2.300 3-3.300 5.300-3.300 2.600 0 4.700 1.600 5.200 4 1-1.300 2.500-2 4.300-2 2.800 0 5 2 5.200 4.800 1-.800 2.200-1.200 3.600-1.200 3.200 0 5.400 2.400 5.400 5.800V47c0 12.500-8 20-20 20-9.500 0-15-3.700-20-12L8.300 40.500c-1.700-3-.8-6.300 1.800-7.700 2.400-1.300 5.200-.5 7 1.900V13c0-4 2.200-7 5.900-7z" fill="#fff" stroke="#7a5244" stroke-width="3.200" stroke-linejoin="round"/><path d="M29.500 28v9M40 29.500v8M49.500 31.500v7" stroke="#e9cfc4" stroke-width="2.600" stroke-linecap="round" fill="none"/></svg>`;

export class Hand {
  private readonly el: HTMLDivElement;
  private readonly ghost: HTMLImageElement;
  private readonly glove: HTMLDivElement;
  private readonly ring: HTMLDivElement;
  private plan: HandPlan | null = null;
  private t = 0;
  private readonly at = { x: 0, y: 0 };

  constructor(root: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'hand';
    this.el.dataset.ui = 'hand';
    this.el.hidden = true;
    this.ghost = new Image();
    this.ghost.className = 'hand-tool';
    this.ghost.draggable = false;
    this.glove = document.createElement('div');
    this.glove.className = 'hand-glove';
    this.glove.innerHTML = HAND;
    this.ring = document.createElement('div');
    this.ring.className = 'hand-ring';
    this.el.append(this.ring, this.ghost, this.glove);
    root.append(this.el);
  }

  get visible(): boolean {
    return this.plan !== null;
  }

  /** Call every frame while it should show: the target may move. */
  show(plan: HandPlan): void {
    if (!this.plan || this.plan.tool !== plan.tool || this.plan.act !== plan.act) {
      this.t = 0;
      this.ghost.hidden = !plan.tool;
      if (plan.tool) this.ghost.src = iconSrc(plan.tool);
      this.el.dataset.tool = plan.tool;
      this.el.hidden = false;
    }
    this.plan = plan;
  }

  /** Most tools lie beside the fingertip; one that is held by its handle lies on its spot, with the handle under the finger. */
  private lay({ tool, aim, unit, k }: HandPlan, to: readonly [number, number]): void {
    const icon = HELD_ICON[tool], s = this.ghost.style;
    if (!icon || !aim || !unit) {
      s.width = s.height = s.left = s.top = s.transform = s.transformOrigin = '';
      return;
    }
    const spot = icon.grip ? to : aim(...to), x = spot[0] - to[0], y = spot[1] - to[1], size = (icon.size * unit) / k;
    s.width = s.height = `${size}px`;
    s.left = `${x / k - icon.x * size}px`;
    s.top = `${y / k - icon.y * size}px`;
    s.transformOrigin = `${icon.x * 100}% ${icon.y * 100}%`;
    s.transform = icon.handle === undefined ? '' : `rotate(${90 + (Math.atan2(-y, -x) * 180) / Math.PI - icon.handle}deg)`;
  }

  hide(): void {
    if (!this.plan) return;
    this.plan = null;
    this.el.hidden = true;
  }

  update(dt: number): void {
    const p = this.plan;
    if (!p) return;
    this.t += dt;
    const { act, k } = p, { kind, sec } = act, { at } = this, beat = p.beat ?? 0;
    const lead = p.from ? 1.15 : 0.25, len = lead + sec + 0.75, t = this.t % len;
    let press = 0, alpha = 1, tool = 1, ring = 0;
    if (p.from && t < lead) {
      trace(act, 0, k, p.to, p.path, beat, at);
      const go = ease.inOut(Math.max(0, Math.min(1, (t - 0.45) / 0.6)));
      at.x = p.from[0] + (at.x - p.from[0]) * go;
      at.y = p.from[1] + (at.y - p.from[1]) * go - Math.sin(go * Math.PI) * 26 * k;
      press = t < 0.45 ? Math.sin(Math.min(1, t / 0.4) * Math.PI) : kind === 'carry' || kind === 'spoon' ? 1 : 0;
      alpha = Math.min(1, t * 5);
      tool = Math.min(1, Math.max(0, (t - 0.3) * 5));
    } else {
      const a = Math.min(1, (t - lead) / sec);
      trace(act, a, k, p.to, p.path, beat, at);
      press = kind === 'tap' ? Math.sin(a * Math.PI) : kind === 'taps' ? Math.max(0, Math.sin(a * act.times * Math.PI * 2)) : 1;
      if (RING.includes(kind)) {
        const start = act.rest ? 1 - act.rest / sec : 0;
        ring = Math.max(0, (a - start) / (1 - start));
      }
      if (kind === 'breathe') { // down with the breath in, off with the breath out
        press = beat < 0.5 ? 1 : 0;
        ring = beat < 0.5 ? beat * 2 : 0;
      }
      if (t > lead + sec) {
        alpha = Math.max(0, 1 - (t - lead - sec) / 0.4);
        press = 0;
      }
    }
    // A hand on a long way turns the handle as the real one does; in small strokes it stays as it is.
    this.lay(p, WAYS.includes(kind) && t >= lead ? [at.x, at.y] : p.to);
    this.el.style.transform = `translate3d(${at.x}px,${at.y}px,0) scale(${k})`;
    this.el.style.opacity = String(alpha);
    this.glove.style.transform = `translate(-14px,-4px) scale(${1 - press * 0.12})`;
    this.ghost.style.opacity = String(tool * 0.8);
    this.ring.style.opacity = ring > 0 ? '1' : '0';
    if (ring > 0) {
      // On the spot itself: the hand moves inside it.
      const spot = p.aim?.(...p.to) ?? p.to;
      this.ring.style.transform = `translate(${(spot[0] - at.x) / k}px,${(spot[1] - at.y) / k}px)`;
      this.ring.style.setProperty('--fill', `${(ring * 360).toFixed(0)}deg`);
    }
  }
}
