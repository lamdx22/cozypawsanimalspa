// The storyteller: listens to the level and runs everything the story shows, from Quack's first line to the letter.
// The level knows nothing of it; game.ts only asks for a page and says where its buttons lead.
import type { Box2 } from 'three';
import { levelBus } from '../data/events';
import { CHAPTERS, LEVELS } from '../data/levels';
import type { GameAudio } from '../core/audio';
import type { Save } from '../core/save';
import type { Stage } from '../core/stage';
import type { Level } from '../level';
import type { Toolbox } from '../tools/toolbox';
import type { Hud } from '../ui/hud';
import { Quests, questRows, questShare } from '../ui/quests';
import { EndCard } from './endcard';
import { Journey } from './journey';
import { Postcard, type PostcardActions } from './postcard';
import { Prints } from './prints';
import { Quack } from './quack';
import { Reunion } from './reunion';
import { Studio } from './studio';

export interface StoryWorld {
  root: HTMLElement;
  hud: Hud;
  stage: Stage;
  audio: GameAudio;
  save: Save;
  box: Toolbox;
  /** The level on the stage, if there is one. */
  level(): Level | null;
}

export class Story {
  readonly quests: Quests;
  /** The level of the postcard on screen. */
  calling: number | null = null;
  private readonly w: StoryWorld;
  private readonly journey = new Journey();
  private readonly quack: Quack;
  private readonly card: EndCard;
  private readonly postcard: Postcard;
  private readonly reunion: Reunion;
  private readonly studio: Studio;
  private readonly prints: Prints;
  private ringIn = 0;
  /** Pictures for the next page, taken once the screen has come to rest. */
  private soon: { left: number; take(): void } | null = null;

  constructor(w: StoryWorld) {
    this.w = w;
    const { root, audio, stage } = w;
    this.quests = new Quests(w.hud.layer);
    this.quests.onDone = () => audio.questDone();
    this.quack = new Quack(root, audio);
    this.card = new EndCard(root, audio);
    this.postcard = new Postcard(root, audio);
    this.reunion = new Reunion(root, audio);
    this.studio = new Studio(stage);
    this.prints = new Prints(stage, w.box, w.level);

    levelBus.on('open', ({ index }) => {
      const { name, story } = LEVELS[index];
      this.quests.reset();
      this.sync();
      this.quack.say(story.hello, 'hello', `Level ${index + 1} · ${name}`);
    });
    levelBus.on('step', () => this.sync());
    levelBus.on('moveCovered', () => this.sync());
    levelBus.on('appear', ({ ids }) => {
      this.sync();
      const twist = this.w.level()?.def.story.twist;
      if (twist && ids.includes(twist.at)) this.quack.say(twist.say, 'twist');
    });
    levelBus.on('phase', ({ phase }) => {
      if (phase === 'care') this.studio.close();
      if (phase === 'won' || phase === 'lost') this.quack.hush();
    });
    levelBus.on('close', () => this.quack.hush());
  }

  load(): void {
    this.journey.load();
  }

  /** A page or the end card is up: the pet cannot be touched. */
  get open(): boolean {
    return this.card.open || this.postcard.open || this.reunion.open;
  }

  /** Close everything; the full pages fade out over whatever comes next. */
  clear(): void {
    this.soon = null;
    this.calling = null;
    this.quack.hush();
    this.card.close();
    this.postcard.leave();
    this.reunion.leave();
  }

  talks(over: Box2): boolean {
    return this.quack.talks(over);
  }

  /** `free` is the width left of the pet, `low` of what lies at its sides down where Quack speaks. */
  resize(land: boolean, free: number, low = free): void {
    this.quests.resize(land, free);
    this.quack.resize(land, low);
  }

  update(dt: number): void {
    this.quack.update(dt);
    this.quests.update(dt);
    this.card.update(dt);
    this.postcard.update(dt);
    this.reunion.update(dt);
    const level = this.w.level();
    if (level) this.prints.update(level, dt);
    if (level && (this.ringIn -= dt) <= 0) {
      this.ringIn = 0.12;
      level.def.quests.forEach((q, i) => this.quests.ring(i, questShare(q, level.ailments)));
    }
    if (this.soon && (this.soon.left -= dt) <= 0) {
      const { take } = this.soon;
      this.soon = null;
      take();
    }
  }

  private sync(): void {
    const level = this.w.level();
    if (level) this.quests.sync(questRows(level.def.quests, level.ailments, level.visit));
  }

  /** What the quest list says, for the test port. */
  lines(): { text: string; done: boolean }[] {
    const level = this.w.level();
    return level ? questRows(level.def.quests, level.ailments, level.visit).map(({ text, share }) => ({ text, done: share >= 1 })) : [];
  }

  /** The end of a rescue: two prints, the last line, the stars. */
  finish(level: Level, first: boolean, on: { next(): void; garden(): void }): void {
    const { index, stars, def: { name, story } } = level;
    this.card.show({ name, ending: story.ending, stars, first, before: this.prints.before.picture, after: this.prints.after.picture }, on);
    this.soon = {
      left: 1.8,
      take: () => {
        const chapter = this.journey.reunionAfter(index, first);
        if (chapter !== null) for (const i of this.journey.friends(chapter)) void this.studio.picture(i, 'happy');
        void this.studio.picture(this.w.save.after(index), 'sad');
      },
    };
  }

  /** Someone needs help: a postcard. */
  call(index: number, on: PostcardActions): void {
    const { name, story: { call, chapter } } = LEVELS[index];
    this.soon = null;
    this.reunion.leave();
    this.calling = index;
    this.postcard.show({ level: index, name, call, chapter, title: this.journey.opens(index) ? CHAPTERS[chapter].title : undefined, pet: this.studio.picture(index, 'sad', 550) }, on);
  }

  /** The postcard goes away and nothing else happens. */
  dismiss(): void {
    this.calling = null;
    this.postcard.leave();
  }

  /** The garden is open and its Play button leads to level `index`. */
  expect(index: number): void {
    this.soon = { left: 1.2, take: () => void this.studio.picture(index, 'sad') };
  }

  /** The chapter that ends with level `won` gets its page, once ever. `first`: that pet was saved for the first time. True when there is one to show. */
  meet(won: number, first: boolean, next: () => void): boolean {
    const chapter = this.journey.reunionAfter(won, first);
    if (chapter === null) return false;
    const { title, reunion: line, letter } = CHAPTERS[chapter], ids = this.journey.friends(chapter);
    this.reunion.show({ chapter, title, line, letter, pets: ids.map((i) => this.studio.picture(i, 'happy')), star: letter ? undefined : ids.length - 1 }, next);
    void this.studio.picture(this.w.save.after(won), 'sad'); // for the postcard that follows
    this.journey.tell(chapter);
    return true;
  }
}
