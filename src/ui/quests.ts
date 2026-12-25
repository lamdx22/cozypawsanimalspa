// The quest lines on the HUD: what is wrong, never which tool to use. Portrait keeps one row of round icons, and only
// the line being told opens its words; landscape has room for all of them.
import { BALANCE as B } from '../data/balance';
import { STEPS } from '../data/care';
import type { AilmentType, QuestDef } from '../data/levels';
import type { Ailment } from '../pet/ailments';
import { iconFilter, questIcon } from '../story/art';
import { el, text } from '../story/dom';
import { replay } from './hud';
import { GLYPH } from './icons';

export interface QuestRow {
  /** Place in the level's own list: the key of the row. */
  index: number;
  text: string;
  /** Kind of trouble, `mud`, `cut`... */
  icon: AilmentType;
  /** Main colour of what it is about, when it is not the plain one. */
  tint?: string;
  /** Share of its work that is done, 0..1. */
  share: number;
  /** Belongs to a visit still to come. */
  later: boolean;
}

/** How much of a quest is done, 0..1: steps count, and the one under way by its own progress. `all` is in the order of the ids. */
export function questShare(q: QuestDef, all: readonly Ailment[]): number {
  let done = 0, steps = 0;
  for (const id of q.ids) {
    const a = all[id], n = STEPS[a.type].length;
    steps += n;
    done += a.done ? n : n - a.left.length + a.progress;
  }
  return done / steps;
}

/** The rows the player may know about now; one about nothing but secrets is not there yet. */
export function questRows(quests: readonly QuestDef[], all: readonly Ailment[], visit: number): QuestRow[] {
  return quests.flatMap((q, index) => {
    const mine = q.ids.map((id) => all[id]);
    if (mine.every((a) => a.hidden)) return [];
    const done = mine.every((a) => a.done);
    return [{ index, text: q.text, icon: q.icon, tint: mine.find((a) => a.type === q.icon)?.def.tint, share: done ? 1 : Math.min(0.99, questShare(q, all)), later: !done && mine.every((a) => a.done || a.visit > visit) }];
  });
}

interface Line { row: QuestRow; box: HTMLElement; ring: HTMLElement; label: HTMLElement; shown: number }

export class Quests {
  private readonly box = el('quests');
  private readonly lines = new Map<number, Line>();
  /** Lines waiting to show their words, one at a time: the first has them now. */
  private turns: { line: Line; left: number }[] = [];
  private wide = false;
  onDone?: () => void;

  constructor(parent: HTMLElement) {
    this.box.dataset.ui = 'quests';
    parent.append(this.box);
  }

  /** A new level: an empty list. */
  reset(): void {
    this.lines.clear();
    this.box.replaceChildren();
    this.turns = [];
    this.turn();
  }

  /** Bring the list up to date; call it whenever a trouble is healed, comes to light, or the visit changes. */
  sync(rows: readonly QuestRow[]): void {
    const first = this.lines.size === 0;
    // News goes before whatever was still to be told.
    if (!first && rows.some((r) => !this.lines.has(r.index))) this.turns.length = Math.min(1, this.turns.length);
    for (const row of rows) {
      const old = this.lines.get(row.index), line = old ?? this.add(row, first);
      const was = line.row.share >= 1;
      line.row = row;
      line.box.classList.toggle('later', row.later);
      this.ring(row.index, row.share);
      if (!old) this.turns.push({ line, left: first ? B.QUEST_READ_SEC : B.QUEST_NEWS_SEC });
      if (was || row.share < 1) continue;
      line.box.classList.add('done');
      line.box.dataset.done = 'true';
      // The line just healed speaks at once; the others wait for their turn.
      this.turns = [{ line, left: B.QUEST_DONE_SEC }, ...this.turns.filter((t) => t.line !== line)];
      this.onDone?.();
    }
    this.turn();
  }

  /** Give the words to the line whose turn it is. */
  private turn(): void {
    const line = this.turns[0]?.line;
    for (const l of this.lines.values()) {
      if (l === line && !l.box.classList.contains('peek')) this.measure(l);
      l.box.classList.toggle('peek', l === line);
    }
    this.box.classList.toggle('open', !!line);
  }

  /** The words open to their real width, so the row glides instead of jumping. */
  private measure(l: Line): void {
    l.label.style.setProperty('--w', `${l.label.scrollWidth + 1}px`);
  }

  /** Only the ring of one row, cheap enough for every frame. */
  ring(index: number, share: number): void {
    const line = this.lines.get(index), p = Math.round(share * 50) / 50;
    if (!line || line.shown === p) return;
    line.shown = p;
    line.ring.style.setProperty('--p', String(p));
  }

  private add(row: QuestRow, first: boolean): Line {
    const img = new Image();
    img.src = questIcon(row.icon);
    img.style.filter = iconFilter(row.icon, row.tint);
    img.alt = '';
    img.draggable = false;
    const tick = document.createElement('b');
    tick.innerHTML = GLYPH.check;
    const ring = el('q-ring', el('q-face', img), tick);
    const label = el('q-text', text('span', '', row.text));
    const box = el('quest', ring, label);
    box.dataset.ui = 'quest';
    box.dataset.index = String(row.index);
    box.dataset.done = 'false';
    box.style.setProperty('--i', String(this.lines.size));
    const line: Line = { row: { ...row, share: 0 }, box, ring, label, shown: 0 };
    this.lines.set(row.index, line);
    this.box.append(box);
    replay(box, first ? 'deal' : 'fresh');
    return line;
  }

  /**
   * The line under a finger, by its real frame. The row is no button: a touch browser moves a finger that lands
   * near a button onto it, and the ears of the pet are right below. Only the room above and between is generous.
   */
  private at(x: number, y: number): Line | null {
    if (this.wide) return null;
    for (const l of this.lines.values()) {
      const r = l.box.getBoundingClientRect(), u = r.height / 32;
      if (x >= r.left - 3 * u && x <= r.right + 3 * u && y >= r.top - 8 * u && y <= r.bottom + 2 * u) return l;
    }
    return null;
  }

  over(x: number, y: number): boolean {
    return this.at(x, y) !== null;
  }

  /** A touch: true when it was meant for a line, which then opens or closes. */
  press(x: number, y: number): boolean {
    const line = this.at(x, y);
    if (!line) return false;
    this.turns = this.turns[0]?.line === line ? [] : [{ line, left: B.QUEST_TOUCH_SEC }];
    this.turn();
    return true;
  }

  /** `free` is the width left of the pet; in landscape the words show when there is room for them. */
  resize(land: boolean, free: number): void {
    this.box.classList.toggle('side', land);
    const room = free - this.box.offsetLeft;
    this.wide = land && room >= 125;
    this.box.classList.toggle('wide', this.wide);
    this.box.style.setProperty('--room', `${Math.round(room)}px`);
    if (this.turns[0]) this.measure(this.turns[0].line);
  }

  /** With the game clock, so a paused game keeps the row as it was. */
  update(dt: number): void {
    const now = this.turns[0];
    if (!now || (now.left -= dt) > 0) return;
    this.turns.shift();
    this.turn();
  }

  /** The same lines, standing still, for the pause card. */
  list(): HTMLElement {
    const list = el('quest-list');
    for (const l of this.lines.values()) {
      const copy = l.box.cloneNode(true) as HTMLElement;
      copy.classList.remove('peek', 'fresh', 'deal');
      copy.removeAttribute('data-ui');
      copy.querySelector('.q-text')!.removeAttribute('style');
      list.append(copy);
    }
    return list;
  }
}
