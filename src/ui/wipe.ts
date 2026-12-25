// The curtain of bubbles between two rooms. The game clock drives it, so a paused game holds it still.
const COUNT = 46;
/** Share of the way: the screen is hidden from COVERED on, and starts to open at OPENS. */
const COVERED = 0.36;
const OPENS = 0.52;

export class Wipe {
  private readonly el = document.createElement('div');
  private t = -1;
  private dur = 1;

  constructor(root: HTMLElement) {
    this.el.className = 'wipe';
    this.el.hidden = true;
    // Two ragged edges of bubbles around a solid middle; the same picture every time, so it is built once.
    let seed = 7;
    const rnd = (a: number, b: number) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);
    for (let i = 0; i < COUNT; i++) {
      const b = document.createElement('i'), edge = i % 2, size = rnd(9, 26);
      b.style.width = b.style.height = `${size}vmax`;
      b.style.top = `calc(${((i / COUNT) * 118 - 9).toFixed(1)}% - ${size / 2}vmax)`;
      b.style.left = `calc(${edge ? 100 : 0}% + ${rnd(-9, 9).toFixed(1)}vmax - ${size / 2}vmax)`;
      this.el.append(b);
    }
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('i'), size = rnd(6, 22);
      b.className = 'in';
      b.style.width = b.style.height = `${size}vmax`;
      b.style.top = `${rnd(-6, 92).toFixed(1)}%`;
      b.style.left = `${rnd(4, 86).toFixed(1)}%`;
      this.el.append(b);
    }
    root.append(this.el);
  }

  start(seconds: number): void {
    this.t = 0;
    this.dur = seconds;
    this.el.hidden = false;
    this.place(0);
  }

  clear(): void {
    this.t = -1;
    this.el.hidden = true;
  }

  update(dt: number): void {
    if (this.t < 0) return;
    this.t += dt / this.dur;
    if (this.t >= 1) this.clear();
    else this.place(this.t);
  }

  /** The panel is 150vw wide with 25vmax of bubbles on both sides: -50vw to 0 hides everything. */
  private place(t: number): void {
    const inAt = Math.min(1, t / COVERED), out = Math.max(0, (t - OPENS) / (1 - OPENS)), mid = Math.max(0, Math.min(1, (t - COVERED) / (OPENS - COVERED)));
    const left = (1 - inAt) ** 1.6, gone = out ** 1.5;
    const vw = -50 * (1 - mid) - left * 100 + gone * 100, vmax = (gone - left) * 26;
    this.el.style.transform = `translate3d(calc(${vw.toFixed(2)}vw + ${vmax.toFixed(2)}vmax),0,0)`;
  }
}
