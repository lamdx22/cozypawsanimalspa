// The game: owns the stage, moves between levels, cards and the garden, and keeps the FalconGame contract.
import FalconSDK from '@falcongames/game-client-sdk';
import { Vector3 } from 'three';
import type { Group, Object3D } from 'three';
import './ui/style.css';
import './ui/story.css';
import { createFalconEvents, type FalconGame } from './falcon-game';
import { BALANCE as B } from './data/balance';
import { LEVELS, type StationId, type ToolId } from './data/levels';
import { GameAudio } from './core/audio';
import { loadProps, makeProp } from './core/props';
import { Save } from './core/save';
import { buildRoom, Water } from './core/scenery';
import { QUALITY, Stage } from './core/stage';
import { rand, Tweens } from './core/tween';
import { Chips } from './fx/chips';
import { Drops } from './fx/drops';
import { Foam } from './fx/foam';
import { Glass } from './fx/glass';
import { Sprites } from './fx/sprites';
import { Strands } from './fx/strands';
import { XRay } from './fx/xray';
import { Garden } from './garden/garden';
import { Level, type World } from './level';
import { loadPet } from './pet/model';
import { loadShards } from './pet/shards';
import { prepareQuack } from './story/photo';
import { FRONT } from './play/shelf';
import { Story } from './story/story';
import { Toolbox } from './tools/toolbox';
import { Cards } from './ui/cards';
import { ACTS } from './data/gestures';
import { Hand } from './ui/hand';
import { Hud } from './ui/hud';
import { prepareIcons } from './ui/icons';
import { Meter } from './ui/meter';
import { Wipe } from './ui/wipe';

const events = createFalconEvents();
const root = document.getElementById('ui')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;

const stage = new Stage(canvas);
const audio = new GameAudio();
const save = new Save();
const tweens = new Tweens();
const foam = new Foam(QUALITY[stage.quality].foam);
const drops = new Drops(QUALITY[stage.quality].drops);
const sprites = new Sprites(260);
const box = new Toolbox(stage.scene);
const water = new Water();
const strands = new Strands();
const xray = new XRay();
const glass = new Glass();
const garden = new Garden(stage, tweens, sprites, audio);

const layer = (cls: string): HTMLDivElement => {
  const d = document.createElement('div');
  d.className = cls;
  return d;
};
const dim = layer('dim');
const curtain = layer('curtain');
root.append(dim);
const cards = new Cards(root, () => audio.ui());
const meter = Meter.wanted() ? new Meter(document.body, stage, () => ({ level: level && level.index + 1, layers: level && level.pet.furU.uShells.value })) : null;

let hud: Hud;
let hand: Hand;
let world: World;
let story: Story;
let level: Level | null = null;
let inGarden = false;
const held = { menu: false, shell: false }; // who stops the game: the pause card, the shell, or both
let paused = false;
let place = 0; // every change of place cancels loads still on the way
let stale = false; // the tray or the room changed: frame the pet again
const framed: Pick<Level['view'], 'lo' | 'hi' | 'board' | 'ends'> = { lo: 0, hi: 0, board: null, ends: null }; // what the camera shows, as the level asked last time
/** From the middle to the tips of the vines round a pet, or to the last bottle, world units. */
const PUZZLE_HALF = 0.68;
let firstTime = false; // the pet just won was never saved before
let leading = false; // the first level of a new player: the tray shows whose turn it is
let fresh: number | null = null; // the pet just won, until the garden has shown it arriving
const fixtures = new Set<Object3D>(); // what stays in the scene from one place to the next

// ---- loading -----------------------------------------------------------------------------------------------------

const TOOL_IDS = [...new Set<ToolId>(LEVELS.flatMap((l) => l.visits.flatMap((v) => v.tray)))];

const ready: Promise<Record<StationId, Group>> = (async () => {
  const [spa, clinic] = await Promise.all([buildRoom('spa'), buildRoom('clinic'), loadProps(), loadShards(), document.fonts?.load('700 20px Fredoka').catch(() => undefined)]);
  const rooms: Record<StationId, Group> = { spa, clinic };
  const chips = new Chips();
  spa.add(water.mesh);
  clinic.visible = false;
  stage.scene.add(spa, clinic, foam.mesh, drops.mesh, sprites.mesh, chips.mesh, strands.mesh);
  box.build(stage, xray, glass);
  prepareIcons(stage.renderer, [...TOOL_IDS, 'treat', 'heart', 'star']);
  prepareQuack(stage.renderer, makeProp('duck'), stage.scene.environment);
  hud = new Hud(root, {
    tool: (id, e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      if (!level || paused || covered() || pointer !== null) return;
      level.selectTool(id);
      grab(e);
    },
    pause: () => {
      audio.ui();
      openPause();
    },
  });
  hand = new Hand(root);
  const wipe = new Wipe(root);
  story = new Story({ root, hud, stage, audio, save, box, level: () => level });
  world = {
    stage, foam, drops, sprites, chips, strands, xray, glass, water, audio, tweens, box, hud, hand, wipe, save,
    talks: (over) => story.talks(over),
    showRoom: (station) => {
      spa.visible = station === 'spa';
      clinic.visible = station === 'clinic';
      stale = true;
    },
  };
  root.append(curtain);
  for (const o of stage.scene.children) fixtures.add(o);
  return rooms;
})();

// ---- places ------------------------------------------------------------------------------------------------------

/** Something lies over the pet: a card, or a page of the story. */
const covered = (): boolean => cards.open || story.open;

/** Clears whatever is on: cards, pages, garden, level, everything in flight. */
function leave(): void {
  place++;
  cards.close();
  story.clear();
  cards.hidePlay();
  hand?.hide();
  dim.classList.remove('on');
  release();
  tweens.clear();
  level?.dispose();
  level = null;
  foam.clear();
  drops.clear();
  sprites.clear();
  // Things caught in mid-air (a pulled leaf, half a biscuit) lost the tween that would have removed them.
  for (const o of [...stage.scene.children]) if (!fixtures.has(o)) o.removeFromParent();
  water.reset();
  if (inGarden) garden.hide();
  inGarden = false;
  hold('menu', false);
  hold('shell', false);
}

async function enterLevel(index: number): Promise<void> {
  const i = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(index)));
  const mine = ++place;
  const [, model] = await Promise.all([ready, loadPet(LEVELS[i].pet)]);
  if (mine !== place) return;
  leave();
  save.load();
  story.load();
  const back = save.restart();
  if (back !== null && back !== i) return enterLevel(back);
  audio.setSound(save.sound);
  audio.setMusic(save.music);
  leading = i === 0 && !save.stars[0];
  level = new Level(i, model, world, {
    ready: () => events.emit('levelStart', { index: i, difficulty: i < 6 ? 'easy' : i < 18 ? 'normal' : 'hard', levelId: LEVELS[i].name.toLowerCase() }),
    won: (stars) => {
      firstTime = save.rescue(i, stars);
      fresh = i;
      events.emit('win');
    },
    lost: () => {
      dim.classList.add('on');
      // The contract's own `lose` listener carries no progress, so the turn is closed here first.
      const turn = FalconSDK.analytics.turn;
      if (turn.isActive()) turn.end('Fail', { levelProgress: level?.progress ?? 0 });
      events.emit('lose', { canRevive: false });
    },
    card: endCard,
  });
  level.open();
  relayout(true);
  stage.resetProbe();
  curtain.classList.add('off');
}

function endCard(): void {
  if (!level) return;
  const { index: i, def, phase } = level, garden = () => void openGarden();
  if (phase === 'won') story.finish(level, firstTime, { next: () => goOn(i), garden });
  else cards.rest(i, def, () => void enterLevel(i), garden);
  relayout(false);
}

/** `Next` after a rescue: the page of a finished chapter, then the next call. Both lie over an empty room. */
function goOn(won: number): void {
  leave();
  hud.hide();
  audio.setSong('garden');
  const on = () => call(save.after(won), () => void openGarden());
  if (!story.meet(won, firstTime, on)) on();
}

/** A postcard: the level starts when the player answers it. */
function call(index: number, home: () => void): void {
  story.call(index, { help: () => void enterLevel(index), home });
}

function openPause(): void {
  if (!level || covered() || level.phase === 'won' || level.phase === 'lost') return;
  const i = level.index;
  hold('menu', true);
  cards.pause(i, story.quests.list(), save.sound, save.music, {
    resume: () => {
      cards.close();
      hold('menu', false);
    },
    restart: () => void enterLevel(i),
    garden: () => void openGarden(),
    sound: (on) => {
      save.setAudio(on, save.music);
      audio.setSound(on);
    },
    music: (on) => {
      save.setAudio(save.sound, on);
      audio.setMusic(on);
    },
  });
}

let frozen: Animation[] = [];

/** Stops or frees time, sound and touch, for one of the two reasons to. The shell also holds what the page animates by itself. */
function hold(who: keyof typeof held, on: boolean): void {
  if (held[who] === on) return;
  held[who] = on;
  if (on) release();
  if (who === 'shell') {
    root.classList.toggle('frozen', on);
    if (on) frozen = root.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
    for (const a of frozen) if (on) a.pause(); else if (a.playState === 'paused') a.play();
  }
  paused = held.menu || held.shell;
  level?.stir();
  audio.halt(paused || document.hidden);
  FalconSDK.pause.setOverlay(paused);
}

async function openGarden(): Promise<void> {
  const newest = fresh;
  curtain.classList.remove('off');
  const rooms = await ready;
  leave();
  const mine = place;
  hud.hide();
  rooms.spa.visible = rooms.clinic.visible = false;
  inGarden = true;
  audio.setSong('garden');
  await garden.show(save, newest);
  if (mine !== place) return;
  fresh = null;
  const next = save.nextToPlay();
  cards.showPlay(next, () => {
    cards.close();
    hand.hide();
    call(next, () => story.dismiss());
  });
  story.expect(next);
  relayout(true);
  stage.resetProbe();
  curtain.classList.add('off');
  // Nobody home yet: the hand shows where friends come from.
  if (!garden.count) tweens.after(0.8, () => {
    const at = cards.playPx();
    if (at) hand.show({ act: ACTS.tap, tool: '', from: null, to: at, k: Math.min(stage.width, stage.height) / 360 });
  });
}

// ---- layout ------------------------------------------------------------------------------------------------------

/** From here a level is seen. */
const EYE = new Vector3(0, 1.22, 4.6);

/** How low the picture has to begin for the foot of a board `y` high, in front of the pet, to be on its lower edge. */
function under(y: number, hi: number): number {
  let lo = y;
  for (let i = 0; i < 6; i++) {
    const m = (lo + hi) / 2, dy = EYE.y - m, vy = y - EYE.y, vz = FRONT - EYE.z;
    lo = m - (Math.hypot(dy, EYE.z) * (vy * EYE.z - vz * dy)) / (vy * dy + vz * EYE.z);
  }
  return lo;
}

function relayout(snap: boolean): void {
  if (!hud) return;
  stale = false;
  const { width, height, landscape } = stage;
  hud.resize(width, height);
  const u = Math.min(1.5, Math.min(width, height) / 360);
  if (inGarden) {
    stage.setInsets({ top: 24 * u, right: 0, bottom: landscape ? 60 * u : 96 * u, left: 0 }, snap);
    stage.frame(garden.shot(), snap ? 0 : 3);
  } else if (level?.phase === 'won' || level?.phase === 'lost') {
    // The card sits below in portrait and on the right in landscape; the pet takes what is left.
    const card = root.querySelector<HTMLElement>('.card');
    const w = card?.offsetWidth ?? 0, h = card?.offsetHeight ?? 0;
    stage.setInsets(
      landscape ? { top: 8 * u, right: w ? w + 24 * u : 0, bottom: 8 * u, left: 0 } : { top: 20 * u, right: 0, bottom: h ? h + 8 * u : 30 * u, left: 0 },
      snap,
    );
  } else if (level) {
    const clear = hud.insets(), { half } = level.pet.model;
    level.look();
    Object.assign(framed, level.view);
    const { hi, close, board, ends } = level.view, across = width - clear.left - clear.right;
    let { lo } = level.view, boxW = Math.max(1.34, half * 2 + 0.2);
    // Nobody should have to begin a pull where a swipe leaves the game.
    for (const p of ends ?? []) boxW = Math.max(boxW, (2 * Math.abs(p.x) * EYE.z * across) / ((EYE.z - p.z) * (across - 2 * B.VINE_EDGE_PX)));
    if (board !== null) {
      // Nothing to touch where the phone takes the finger for itself. The tray leaves that room anyway.
      if (landscape) clear.bottom += B.BOARD_EDGE_PX + 7 * u;
      lo = Math.min(lo, under(board, hi));
    }
    stage.setInsets(clear, snap);
    stage.frame({ look: new Vector3(0, (lo + hi) / 2, 0), from: EYE.clone(), boxW, boxH: hi - lo }, snap ? 0 : 3);
    const px = Math.min(across / boxW, (height - clear.top - clear.bottom) / (hi - lo));
    story.resize(landscape, width / 2 - half * px, width / 2 - (close ? Math.max(half, PUZZLE_HALF) : half) * px);
  }
}

stage.onResize(() => relayout(true));
stage.onQuality((next) => level?.pet.setShells(QUALITY[next].shells));

// ---- input: one finger, the first one -----------------------------------------------------------------------------

let pointer: number | null = null;
let onQuest: number | null = null; // a finger that landed on a quest line and is still there

// Touch browsers move a finger that lands within some 10 px of something clickable onto it. As soon as the scene is
// clickable too, a finger on the pet stays on the pet, however close the button.
canvas.addEventListener('click', () => {});

function grab(e: PointerEvent): void {
  pointer = e.pointerId;
  level?.down(e.clientX, e.clientY);
}

/** `lifted`: by the player. A pause or a phone call takes the finger away as well. */
function release(lifted = false): void {
  if (pointer === null) return;
  pointer = null;
  level?.up(lifted);
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  if (paused) return;
  if (inGarden) {
    if (e.isPrimary && !story.open) tapGarden(e.clientX, e.clientY);
  } else if (level && !covered() && pointer === null) {
    if (e.isPrimary && story.quests.press(e.clientX, e.clientY)) {
      onQuest = e.pointerId;
      level.stir();
    } else grab(e);
  }
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerId === pointer) level?.move(e.clientX, e.clientY, e.getCoalescedEvents?.().slice(0, -1)); // the last one is `e` itself
  // A stroke that begins on a quest line belongs to the pet from where it leaves the line.
  else if (e.pointerId === onQuest && !story.quests.over(e.clientX, e.clientY)) {
    onQuest = null;
    if (level && !paused && !covered() && pointer === null) grab(e);
  }
});
for (const type of ['pointerup', 'pointercancel'] as const) window.addEventListener(type, (e) => {
  if (e.pointerId === onQuest) onQuest = null;
  if (e.pointerId === pointer) release(type === 'pointerup');
});
window.addEventListener('blur', () => release());
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) release();
  audio.halt(document.hidden || paused);
  stage.resetProbe();
});

function tapGarden(x: number, y: number): void {
  const hit = garden.tap(x, y);
  if (hit === null) cards.close();
  else cards.friend(LEVELS[hit], save.stars[hit], () => void enterLevel(hit));
}

// ---- loop --------------------------------------------------------------------------------------------------------

let last = 0;
let leadIn = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const real = (now - last) / 1000, began = meter ? performance.now() : 0;
  last = now;
  const dt = Math.min(Math.max(real, 0), 1 / 20);
  stage.measure(real);
  if (!paused && !document.hidden) {
    if (level && (level.phase === 'care' || level.phase === 'treat') && FalconSDK.bridge.env.appActive) FalconSDK.analytics.turn.tick(dt);
    tweens.update(dt);
    level?.update(dt);
    if (leading && level && (leadIn -= dt) <= 0) {
      leadIn = 0.12;
      hud.lead(level.nextTool());
    }
    world.wipe.update(dt);
    if (stale) relayout(true);
    else if (level && (level.view.lo !== framed.lo || level.view.hi !== framed.hi || level.view.board !== framed.board || level.view.ends !== framed.ends)) relayout(false);
    if (inGarden) garden.update(dt);
    ambience(dt);
    foam.update(dt, level?.pet ?? null);
    drops.update(dt);
    sprites.update(dt);
    water.update(dt);
    hand.update(dt);
    stage.update(dt);
    story.update(dt);
    audio.update();
  }
  stage.render();
  meter?.frame(real, performance.now() - began);
}

let drift = 0;
/** The place breathes on its own: a slow bubble in the spa, a petal in the garden. */
function ambience(dt: number): void {
  drift -= dt;
  if (drift > 0) return;
  drift = rand(0.7, 1.7);
  if (level?.station === 'spa') sprites.bubble(new Vector3(rand(-0.95, 0.95), rand(0.1, 0.35), rand(-0.45, 0.3)), rand(0.04, 0.12), rand(4, 7));
  else if (inGarden) {
    sprites.emit('petal', new Vector3(rand(-4, 4), rand(2.4, 3.6), rand(-1, 3)), {
      size: rand(0.06, 0.11), vel: [rand(-0.5, -0.1), rand(-0.35, -0.2), 0.05], life: rand(5, 8), spin: rand(-1.5, 1.5), wobble: 1.4,
      color: Math.random() < 0.5 ? [1, 0.76, 0.84] : [1, 0.93, 0.8], alpha: 0.9,
    });
  }
}

foam.onPop = (at) => { if (Math.random() < 0.3) sprites.emit('ring', at, { size: 0.05, grow: 1.8, life: 0.2, alpha: 0.7 }); };
drops.onSplash = () => {
  if (level && water.surface !== null && Math.random() < 0.08) water.ripple(rand(-0.6, 0.6), rand(-0.1, 0.4), 0.25);
};

void ready.then(() => {
  stage.resize();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
    document.body.classList.add('ready');
    FalconSDK.game.loadingFinished();
  });
});

// ---- test port (read only) -----------------------------------------------------------------------------------------

const share = (p: [number, number]): [number, number] => [+(p[0] / stage.width).toFixed(4), +(p[1] / stage.height).toFixed(4)];

declare global {
  interface Window { __COZY__?: { state(): unknown; finger(at: [number, number][]): [number, number][] } }
}

const puzzle = () => {
  const p = level?.puzzle();
  return p ? { ...p, options: p.options.map(({ at, to, area, ...o }) => ({ ...o, screen: share(at), ...(to && { to: share(to) }), ...(area && { area: area.map(share) }) })) } : null;
};

window.__COZY__ = {
  /** Where to touch so that the tool in hand works at these places, both in shares of the screen. */
  finger: (at) => at.map(([x, y]) => (level ? share(level.fingerAt(x * stage.width, y * stage.height)) : [x, y])),
  state: () => ({
    /** As the player counts: Level 1 is `startLevel(0)`. */
    level: (level?.index ?? story?.calling ?? save.nextToPlay()) + 1,
    phase: level?.phase ?? (inGarden || story?.open ? 'garden' : 'intro'),
    paused,
    comfort: level?.comfort ?? 0,
    tool: level?.tool ?? null,
    visit: level?.visit ?? 0,
    station: level?.station ?? null,
    ailments: (level?.inspect() ?? []).map(({ at, todo, limb, finger, job, ...a }) => ({ ...a, screen: at && share(at), ...(todo && { todo: todo.map(share) }), ...(limb && { limb: limb.map(share) }), ...(finger && { finger: finger.map(share) }), ...(job && { job: { ...job, path: job.path.map(share) } }) })),
    peek: level?.peek() ?? [],
    puzzle: puzzle(),
    quests: story?.lines() ?? [],
    tools: level ? hud.tools().map((t) => ({ id: t.id, screen: share(t.at) })) : [],
    petMouth: level ? share(level.mouthPx()) : [0, 0],
    mouthFinger: level ? share(level.fingerAt(...level.mouthPx())) : [0, 0],
    stars: level?.stars ?? 0,
    guests: garden.count,
    fps: Math.round(stage.fps),
    quality: stage.quality,
    drawCalls: stage.renderer.info.render.calls,
    triangles: stage.renderer.info.render.triangles,
  }),
};

/** What the SDK and Falcon IDE drive. See falcon-game.ts for every member. */
export const game: FalconGame = {
  getLevelCount: () => LEVELS.length,
  startLevel: (index) => void enterLevel(index),
  on: events.on,
  pause: () => hold('shell', true),
  resume: () => hold('shell', false),
  getProgress: () => level?.progress ?? 0,
  debug: {
    win: () => level?.win(),
    lose: () => level?.lose(),
  },
};
