// The tutorial hand: acts out the real gesture with a ghost of the tool. Never blocks a touch.
import { ease } from '../core/tween';
import { iconSrc } from './icons';

export type HandKind =
  | 'rub' | 'slow' | 'scrub' | 'pull' | 'tap' | 'taps' | 'carry' | 'spoon' | 'hold' | 'spiral' | 'search' | 'circle'
  | 'sweep' | 'line' | 'zigzag' | 'wiggle' | 'tug' | 'tip' | 'breathe';

export interface HandPlan {
  kind: HandKind;
  tool: string;
  /** Tray button to press first; null when the tool is already in hand. */
  from: [number, number] | null;
  to: [number, number];
  /** Where the tool works while the hand is at x, y: it may hold a handle beside that. The ring lies there. */
  aim?(x: number, y: number): [number, number];
  /** Pixels of one world unit: a tool that is held by its handle is drawn as big as the real one. */
  unit?: number;
  /** Which way to pull, -1 or 1. */
  out: number;
  k: number;
  /** Pixels x, y, x, y... the hand goes along: `sweep`, `line` and everything in play/jobs. */
  path?: readonly number[];
  /** 0..1: the gesture keeps time with the pet. */
  beat?: number;
}

/** Seconds one gesture takes. */
const ACT: Record<HandKind, number> = {
  rub: 2, slow: 3, scrub: 1.8, pull: 1.3, tap: 0.9, taps: 2.6, carry: 0.6, spoon: 1.3, hold: 2.4, spiral: 2.8, search: 3, circle: 3, sweep: 4.2, line: 2.6, zigzag: 2.8,
  wiggle: 2.2, tug: 1.1, tip: 3, breathe: 8.4,
};
/** These go along `path`. */
const WAYS: readonly HandKind[] = ['sweep', 'line', 'zigzag', 'wiggle', 'tug', 'tip'];
/** These stay on one spot: a ring lies on it and fills. The number is where in the gesture it starts. */
const RING: Partial<Record<HandKind, number>> = { hold: 0, search: 0.6, circle: 0.6, spoon: 0.1, tip: 0.4, breathe: 0 };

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
  private x = 0;
  private y = 0;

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
    if (!this.plan || this.plan.tool !== plan.tool || this.plan.kind !== plan.kind) {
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
    const lead = p.from ? 1.15 : 0.25, act = ACT[p.kind], len = lead + act + 0.75, t = this.t % len;
    let press = 0, alpha = 1, tool = 1, ring = 0;
    if (p.from && t < lead) {
      this.at(p, 0);
      const go = ease.inOut(Math.max(0, Math.min(1, (t - 0.45) / 0.6))), x = this.x, y = this.y;
      this.x = p.from[0] + (x - p.from[0]) * go;
      this.y = p.from[1] + (y - p.from[1]) * go - Math.sin(go * Math.PI) * 26 * p.k;
      press = t < 0.45 ? Math.sin(Math.min(1, t / 0.4) * Math.PI) : p.kind === 'carry' || p.kind === 'spoon' ? 1 : 0;
      alpha = Math.min(1, t * 5);
      tool = Math.min(1, Math.max(0, (t - 0.3) * 5));
    } else {
      const a = Math.min(1, (t - lead) / act);
      this.at(p, a);
      press = p.kind === 'tap' ? Math.sin(a * Math.PI) : p.kind === 'taps' ? Math.max(0, Math.sin(a * Math.PI * 3)) : 1;
      const start = RING[p.kind];
      if (start !== undefined) ring = Math.max(0, (a - start) / (1 - start));
      if (p.kind === 'breathe') { // down with the breath in, off with the breath out
        const b = p.beat ?? 0;
        press = b < 0.5 ? 1 : 0;
        ring = b < 0.5 ? b * 2 : 0;
      }
      if (t > lead + act) {
        alpha = Math.max(0, 1 - (t - lead - act) / 0.4);
        press = 0;
      }
    }
    // A hand on a long way turns the handle as the real one does; in small strokes it stays as it is.
    this.lay(p, WAYS.includes(p.kind) && t >= lead ? [this.x, this.y] : p.to);
    this.el.style.transform = `translate3d(${this.x}px,${this.y}px,0) scale(${p.k})`;
    this.el.style.opacity = String(alpha);
    this.glove.style.transform = `translate(-14px,-4px) scale(${1 - press * 0.12})`;
    this.ghost.style.opacity = String(tool * 0.8);
    this.ring.style.opacity = ring > 0 ? '1' : '0';
    if (ring > 0) {
      // On the spot itself: the hand moves inside it.
      const spot = p.aim?.(...p.to) ?? p.to;
      this.ring.style.transform = `translate(${(spot[0] - this.x) / p.k}px,${(spot[1] - this.y) / p.k}px)`;
      this.ring.style.setProperty('--fill', `${(ring * 360).toFixed(0)}deg`);
    }
  }

  /** Where the gesture is at `a`, 0..1. */
  private at(p: HandPlan, a: number): void {
    const k = p.k;
    let x = p.to[0], y = p.to[1];
    switch (p.kind) {
      case 'rub':
        x += Math.sin(a * Math.PI * 4) * 27 * k;
        y += Math.sin(a * Math.PI * 8) * 5 * k;
        break;
      case 'slow':
        x += Math.sin(a * Math.PI * 3) * 17 * k;
        break;
      case 'scrub':
        x += Math.sin(a * Math.PI * 12) * 24 * k;
        y += Math.sin(a * Math.PI * 5) * 7 * k;
        break;
      case 'pull': {
        const pull = ease.inOut(Math.max(0, (a - 0.3) / 0.7));
        x += p.out * pull * 78 * k;
        y -= pull * 14 * k;
        break;
      }
      case 'spiral': {
        const r = a * 24 * k;
        x += Math.cos(a * Math.PI * 5) * r;
        y += Math.sin(a * Math.PI * 5) * r;
        break;
      }
      case 'search': {
        const go = Math.max(0, 1 - a / 0.6);
        x += Math.sin(go * 5) * go * 44 * k;
        y += Math.cos(go * 4) * go * 30 * k;
        break;
      }
      case 'circle': {
        const go = Math.max(0, 1 - a / 0.6), r = Math.min(1, go * 3) * 26 * k;
        x += Math.cos(go * Math.PI * 2) * r;
        y += Math.sin(go * Math.PI * 2) * r;
        break;
      }
      case 'breathe': {
        const b = p.beat ?? 0, up = b < 0.5 ? Math.max(0, 1 - b * 14) : Math.min(1, (b - 0.5) * 9);
        y += up * 30 * k;
        x += up * 14 * k;
        break;
      }
      case 'wiggle': // from side to side, wide
        this.along(p.path!, 0.5 + 0.5 * Math.sin(a * Math.PI * 6));
        x = this.x;
        y = this.y;
        break;
      case 'tug': // takes hold, then moves away with it
        this.along(p.path!, ease.inOut(Math.max(0, (a - 0.2) / 0.8)));
        x = this.x;
        y = this.y;
        break;
      case 'tip': // brings it there and stays
        this.along(p.path!, ease.inOut(Math.min(1, a / 0.4)));
        x = this.x;
        y = this.y;
        break;
      case 'sweep':
      case 'line':
      case 'zigzag':
        this.along(p.path!, a);
        x = this.x;
        y = this.y;
        if (p.kind === 'zigzag') {
          const dx = p.path![2] - p.path![0], dy = p.path![3] - p.path![1], l = Math.hypot(dx, dy) || 1, s = Math.sin(a * Math.PI * 7) * 30 * k;
          x += (-dy / l) * s;
          y += (dx / l) * s;
        }
        break;
    }
    this.x = x;
    this.y = y;
  }

  /** A soft curve through the points, at an even pace from one to the next. */
  private along(pts: readonly number[], a: number): void {
    const n = pts.length / 2, at = Math.min(0.9999, a) * (n - 1), i = Math.floor(at), f = at - i;
    const g = (j: number, axis: number) => pts[Math.max(0, Math.min(n - 1, j)) * 2 + axis];
    const curve = (axis: number) => {
      const p0 = g(i - 1, axis), p1 = g(i, axis), p2 = g(i + 1, axis), p3 = g(i + 2, axis);
      return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
    };
    this.x = curve(0);
    this.y = curve(1);
  }
}
