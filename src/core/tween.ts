// Small tween list driven by the game clock, so pausing the game pauses every tween.
export type Ease = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  inOut: (t: number) => t * t * (3 - 2 * t),
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t ** 3,
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  elastic: (t: number) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};

export interface TweenOptions {
  dur: number;
  delay?: number;
  ease?: Ease;
  update?: (k: number) => void;
  done?: () => void;
}

interface Tween extends TweenOptions {
  t: number;
  dead: boolean;
}

export class Tweens {
  private list: Tween[] = [];

  add(o: TweenOptions): () => void {
    const tw: Tween = { ...o, t: -(o.delay ?? 0), dead: false };
    this.list.push(tw);
    return () => { tw.dead = true; };
  }

  after(delay: number, done: () => void): () => void {
    return this.add({ dur: 0, delay, done });
  }

  update(dt: number): void {
    const n = this.list.length; // tweens added while updating start on the next frame
    for (let i = 0; i < n; i++) {
      const tw = this.list[i];
      if (tw.dead) continue;
      tw.t += dt;
      if (tw.t < 0) continue;
      const k = tw.dur > 0 ? Math.min(1, tw.t / tw.dur) : 1;
      tw.update?.((tw.ease ?? ease.inOut)(k));
      if (k >= 1) {
        tw.dead = true;
        tw.done?.();
      }
    }
    let w = 0;
    for (const tw of this.list) if (!tw.dead) this.list[w++] = tw;
    this.list.length = w;
  }

  clear(): void {
    for (const tw of this.list) tw.dead = true;
    this.list.length = 0;
  }
}

/** A damped spring on one number. */
export class Spring {
  x: number;
  v = 0;
  k: number;
  c: number;
  constructor(x = 0, k = 120, c = 14) {
    this.x = x;
    this.k = k;
    this.c = c;
  }
  to(target: number, dt: number): number {
    // Two half steps keep stiff springs stable at the 1/20 s clamp.
    const h = dt / 2;
    for (let i = 0; i < 2; i++) {
      this.v += ((target - this.x) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Frame-rate independent approach factor. */
export const damp = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);
export const rand = (a = 0, b = 1): number => a + Math.random() * (b - a);
