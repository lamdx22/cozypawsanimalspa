// Small DOM helpers shared by the story pages, and the one rule they all follow: a page owns its timers.
export const el = (cls: string, ...kids: (Node | string)[]): HTMLDivElement => {
  const d = document.createElement('div');
  d.className = cls;
  d.append(...kids);
  return d;
};

export const text = (tag: string, cls: string, value: string): HTMLElement => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.textContent = value;
  return n;
};

/** One thing over the scene at a time. Closing it cancels everything it still wanted to do. */
export class Page {
  private readonly root: HTMLElement;
  private timers: { left: number; fn: () => void }[] = [];
  private top: HTMLElement | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  get open(): boolean {
    return this.top !== null;
  }

  protected put(node: HTMLElement): void {
    this.close();
    this.top = node;
    this.root.append(node);
  }

  /** On the game's clock: a paused game holds the page too. */
  protected after(seconds: number, fn: () => void): void {
    this.timers.push({ left: seconds, fn });
  }

  update(dt: number): void {
    if (!this.timers.length) return;
    for (const t of this.timers) t.left -= dt;
    const due = this.timers.filter((t) => t.left <= 0);
    if (!due.length) return;
    this.timers = this.timers.filter((t) => t.left > 0);
    for (const t of due) t.fn();
  }

  protected hurry(): void {
    this.timers = [];
  }

  close(): void {
    this.hurry();
    this.top?.remove();
    this.top = null;
  }

  /** Same as `close`, but the page fades. It stops taking touches at once. */
  leave(): void {
    const gone = this.top;
    if (!gone) return;
    this.hurry();
    this.top = null;
    gone.removeAttribute('data-ui');
    gone.classList.add('leaving');
    window.setTimeout(() => gone.remove(), 320);
  }
}
