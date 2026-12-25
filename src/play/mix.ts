// Mixing: the pet longs for cream of one colour, and two of the bottles on the table make it. Each bottle has a shape of its own on its
// label and its stopper, so nobody has to tell them apart by colour.
import { Box2, BufferAttribute, type BufferGeometry, Color, Group, Mesh, type MeshStandardMaterial, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MIXES, mixed, PAINT, type Hard, type Paint } from '../data/puzzles';
import { makeProp, makePropMaterial, propGeometry, propPart } from '../core/props';
import { clamp, ease, lerp } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { Care } from '../tools/types';
import { wishSvg } from '../ui/wish';
import type { Board, Choice } from './puzzle';
import { Shelf } from './shelf';

/** A bottle and the bowl as they are modelled. */
const TALL = 0.21, WIDE = 0.132, NECK = 0.12, CUP = 0.306, CUP_TALL = 0.127;
/** The liquid in the bowl: at the bottom and at the brim, how high and how wide. */
const LOW = { y: 0.05, wide: 0.6 }, FULL = { y: 0.106, wide: 1 };
/** Portrait: the bowl stands on a step behind the bottles. Landscape, where the screen is low: between them. How big bottles and bowl
 * are, from one bottle to the next, and how high the board is. */
const UPRIGHT = { size: 1.5, cup: 1.4, step: 0.3, top: -0.44 }, LYING = { size: 1.5, cup: 1.35, step: 0.27, top: -0.1 };
/** From the board of the bottles to that of the bowl: higher, and further back. */
const STEP = 0.33, DEEP = 0.17;
/** Seconds: a bottle comes over the bowl, pours, goes back; the bowl swirls, burps. */
const RISE = 0.3, POUR = 0.5, SWIRL = 0.34, BURP = 0.6;
/** With the right colour: the tube comes, drinks, and all goes away. */
const COME = 0.5, DRINK = 0.75, AWAY = 0.4;
/** Over the bowl a bottle is turned so far. Its mouth is so high over the brim. */
const TILT = 1.95, OVER = 0.1;
/** A wrong colour waits so long for the second one, then the bowl gives it back by itself. */
const SOUR = 5;
/** First a look at the pet, then the bottles come. */
const HELLO = 1.8;

const V = new Vector3();
const W = new Vector3();
const X = new Vector3();
const AREA = new Box2();
const TINT = new Color();

const made = new Map<string, BufferGeometry>();

/** A bottle, or the stopper alone: what is over the neck. */
function half(paint: Paint, stopper: boolean): BufferGeometry {
  const key = `${paint}${stopper}`;
  let g = made.get(key);
  if (g) return g;
  const whole = propGeometry(`bottle_${paint}`), pos = whole.getAttribute('position'), idx = whole.index!, keep: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    const [a, b, c] = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)], over = Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) > NECK;
    if (over === stopper) keep.push(a, b, c);
  }
  g = whole.clone();
  g.setIndex(new BufferAttribute(new Uint16Array(keep), 1));
  made.set(key, g);
  return g;
}

function drip(): BufferGeometry {
  let g = made.get('drip');
  if (!g) made.set('drip', (g = new RoundedBoxGeometry(0.034, 1, 0.034, 3, 0.017).translate(0, -0.5, 0)));
  return g;
}

interface Jar {
  readonly paint: Paint;
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  /** It pops off and waits over the place of its bottle. */
  readonly stopper: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly choice: Choice;
  /** On the board, on its way to the bowl, or pouring. */
  state: 'home' | 'up' | 'pour';
  /** 0 on the board .. 1 over the bowl; how far it is tipped; seconds it has been pouring. */
  out: number;
  tip: number;
  pour: number;
  readonly at: Vector3;
  age: number;
  /** 1 .. 0 while it hops, shakes its head, lights up. */
  hop: number;
  shake: number;
  flash: number;
  /** 0 on the board .. 1 out of the picture. */
  away: number;
  leaving: boolean;
}

export class MixUp implements Board {
  readonly kind = 'mix';
  readonly hard: Hard;
  private readonly c: Care;
  private readonly a: Ailment;
  private readonly wanted: readonly Paint[];
  private readonly color: string;
  private readonly jars: Jar[];
  private readonly low: Shelf;
  /** Only when held upright. */
  private readonly step: Shelf;
  private readonly group = new Group();
  private readonly bowl: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly liquid: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly stream: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly tube: Mesh;
  /** What the bowl holds. */
  private readonly inside: Jar[] = [];
  /** 0 empty .. 1 full. */
  private fill = 0;
  private t = 0;
  /** Seconds until the bowl knows what came of it, below 0 when nobody asks. */
  private swirl = -1;
  /** 1 .. 0 while it burps, and while it wobbles. */
  private burp = 0;
  private wobble = 0;
  private sour = 0;
  /** Seconds since the colour was right, below 0 before. */
  private won = -1;
  private wave = 1.2;
  private told = '';
  private hint = false;
  private readonly wish: (svg: string | null) => void;
  private readonly full: () => void;

  /** `wish` shows what the pet thinks of; `full` is called when the medicine is in the tube. */
  constructor(c: Care, a: Ailment, wish: (svg: string | null) => void, full: () => void) {
    this.c = c;
    this.a = a;
    this.wish = wish;
    this.full = full;
    this.hard = a.def.puzzle!.hard;
    const def = MIXES[this.hard] ?? MIXES[1]!;
    this.wanted = def.wanted;
    this.color = mixed(def.wanted);
    this.low = new Shelf(c.stage.scene, def.jars.length * UPRIGHT.step + 0.06);
    this.step = new Shelf(c.stage.scene, CUP * UPRIGHT.cup + 0.1);
    this.jars = def.jars.map((paint, i) => {
      const material = makePropMaterial(), mesh = new Mesh(half(paint, false), material), stopper = new Mesh(half(paint, true), material);
      const jar: Jar = {
        paint, mesh, stopper, state: 'home', out: 0, tip: 0, pour: 0, at: new Vector3(), age: -0.2 - i * 0.1, hop: 0, shake: 0, flash: 0, away: 0, leaving: false,
        choice: { id: paint, ok: def.wanted.includes(paint), at: (out) => this.middle(jar, out), area: (out) => this.area(jar, out) },
      };
      return jar;
    });
    this.bowl = new Mesh(propGeometry('bowl'), makePropMaterial());
    this.liquid = new Mesh(propPart('bowl', 'liquid')!.geo, makePropMaterial());
    this.bowl.add(this.liquid);
    this.stream = new Mesh(drip(), makePropMaterial());
    this.stream.material.vertexColors = false;
    this.tube = makeProp('tool_ointment');
    this.group.add(this.bowl, this.stream, this.tube, ...this.jars.flatMap((j) => [j.mesh, j.stopper]));
    this.group.visible = this.stream.visible = this.tube.visible = this.liquid.visible = false;
    c.stage.scene.add(this.group);
  }

  private get lay(): typeof UPRIGHT {
    return this.c.stage.landscape ? LYING : UPRIGHT;
  }

  /** It is time for it: the spots are bare, and nothing has been mixed yet. */
  private get asked(): boolean {
    return this.a.open && this.a.stage === 'unmixed';
  }

  /** The bottles are in the picture, or still putting themselves away. */
  get here(): boolean {
    return (this.asked && this.t > HELLO && this.low.free(this.c, this.lay.top, this.stretch)) || (this.won >= 0 && this.won < COME + DRINK + AWAY);
  }

  /** Held sideways the bowl stands on the board as well. */
  private get stretch(): number {
    const { lay, jars } = this;
    return this.c.stage.landscape ? (jars.length * lay.step + CUP * lay.cup + 0.1) / (jars.length * UPRIGHT.step + 0.06) : 1;
  }

  /** How high the lowest board is. */
  get foot(): number {
    return this.lay.top;
  }

  /** The highest point of a bottle that pours. */
  get top(): number {
    return this.c.stage.landscape ? LYING.top + CUP_TALL * LYING.cup + OVER + TALL * LYING.size * 0.6 : 0;
  }

  // ---- the question --------------------------------------------------------------------------------------------

  /** Bottles on their way count as poured. */
  private get spent(): number {
    let n = this.inside.length;
    for (const j of this.jars) if (j.state !== 'home') n++;
    return n;
  }

  private free(j: Jar): boolean {
    return j.state === 'home' && !j.leaving && !this.inside.includes(j);
  }

  choices(): readonly Choice[] {
    return this.here && this.spent < this.wanted.length ? this.jars.filter((j) => this.free(j)).map((j) => j.choice) : [];
  }

  next(): Choice | null {
    if (!this.asked || !this.here || this.jars.some((j) => !j.choice.ok && (j.state !== 'home' || this.inside.includes(j)))) return null;
    for (const p of this.wanted) {
      const j = this.jars.find((o) => o.paint === p)!;
      if (this.free(j)) return j.choice;
    }
    return null;
  }

  nudge(c: Choice): void {
    const j = this.of(c);
    j.hop = 2;
    j.flash = 1.4;
    this.hint = true;
  }

  drop(c: Choice): void {
    this.of(c).leaving = true;
  }

  private of(c: Choice): Jar {
    return this.jars.find((j) => j.choice === c)!;
  }

  // ---- what the player does ------------------------------------------------------------------------------------

  /** A finger comes down. True when it is on a bottle or on the bowl. */
  tap(x: number, y: number): boolean {
    if (!this.asked || !this.here) return false;
    const { c } = this;
    let best: Jar | null = null, near = Infinity;
    for (const j of this.jars) {
      if (j.state !== 'home' || j.leaving || j.age < 0.1) continue;
      const { min, max } = this.area(j, AREA), dx = Math.abs((min.x + max.x) / 2 - x);
      if (x < min.x || x > max.x || y < min.y || y > max.y || dx >= near) continue;
      near = dx;
      best = j;
    }
    if (best) {
      c.puzzle?.touched();
      if (this.inside.includes(best) || this.spent >= this.wanted.length) { // it has given what it has, or the bowl is full
        best.shake = 0.6;
        c.audio.tick(0.5);
        return true;
      }
      best.state = 'up';
      best.flash = 0.3;
      best.pour = 0;
      this.sour = 0;
      c.audio.lift();
      return true;
    }
    const b = this.bowl, u = c.stage.pxPerUnit(b.position) * b.scale.x, p = c.px(b.position);
    if (Math.abs(p.x - x) > (u * CUP) / 2 || y > p.y || y < p.y - u * CUP_TALL) return false;
    this.wobble = 1;
    c.audio.tick(0.3);
    return true;
  }

  /** The tube came with nothing in it: first a colour has to be made. */
  ask(): void {
    this.jars.forEach((j, i) => { if (this.free(j)) j.hop = 1 + i * 0.16; });
    this.c.audio.tick(0.5);
  }

  // ---- every frame ---------------------------------------------------------------------------------------------

  update(dt: number): void {
    if (this.asked) this.t += dt;
    this.think();
    const { lay, here } = this, { landscape } = this.c.stage;
    const stand = this.won < COME + DRINK, on = this.low.update(dt, here && stand, lay.top, this.stretch);
    this.step.update(dt, here && stand && !landscape, lay.top + STEP, 1, DEEP);
    if (!(this.group.visible = on)) return;
    if (this.asked && !this.c.puzzle?.started && (this.wave -= dt) <= 0) {
      this.wave = 3;
      this.jars.forEach((j, i) => { j.hop = 1 + i * 0.22; });
    }
    this.placeBowl(dt);
    this.stream.visible = false;
    this.jars.forEach((j, i) => this.place(j, i, dt));
    if (this.swirl >= 0 && (this.swirl += dt) >= SWIRL) this.judge();
    // Alone in the bowl a wrong colour can lead nowhere.
    if (this.inside.length && this.spent < this.wanted.length && this.inside.some((j) => !j.choice.ok) && (this.sour += dt) > SOUR) this.empty();
    if (this.won >= 0) this.drinking(dt);
  }

  /** What the pet thinks of: the bowl with the colour in it, and with a hint the shapes of the bottles as well. */
  private think(): void {
    const now = this.asked ? `${this.hint}` : '';
    if (now === this.told) return;
    this.told = now;
    this.wish(now ? wishSvg(this.color, this.hint ? this.wanted : []) : null);
  }

  /** The middle of a bottle's foot. */
  private home(i: number, out: Vector3): Vector3 {
    const { jars, lay } = this, n = jars.length, left = Math.ceil(n / 2), g = this.low.group.position;
    if (!this.c.stage.landscape) return out.set((i - (n - 1) / 2) * lay.step, g.y, g.z);
    const cup = CUP * lay.cup + 0.04, start = -(n * lay.step + cup) / 2;
    return out.set(start + (i + 0.5) * lay.step + (i >= left ? cup : 0), g.y, g.z);
  }

  private placeBowl(dt: number): void {
    const { bowl, liquid, lay } = this, n = this.jars.length, { landscape } = this.c.stage, g = (landscape ? this.low : this.step).group.position;
    this.burp = Math.max(0, this.burp - dt / BURP);
    this.wobble = Math.max(0, this.wobble - dt * 1.8);
    if (landscape) this.home(Math.ceil(n / 2) - 1, bowl.position).x += lay.step / 2 + (CUP * lay.cup + 0.04) / 2;
    else bowl.position.copy(g);
    // Before a burp it swells, after it it is flat for a moment.
    const puff = Math.sin(this.burp * Math.PI * 2) * 0.16 * (this.burp > 0 ? 1 : 0) + Math.sin(this.wobble * 18) * 0.07 * this.wobble + (this.swirl >= 0 ? Math.sin(this.swirl * 40) * 0.02 : 0);
    bowl.scale.set(lay.cup * (1 - puff * 0.5), lay.cup * (1 + puff), lay.cup * (1 - puff * 0.5));
    bowl.rotation.z = Math.sin(this.wobble * 14) * 0.08 * this.wobble;
    const over = this.won > COME + DRINK * 0.7 ? 0 : (this.inside.length + this.jars.reduce((k, j) => k + clamp((j.pour - 0.1) / (POUR - 0.1)) * (j.state === 'pour' ? 1 : 0), 0)) / this.wanted.length;
    const want = this.won >= COME ? over * (1 - clamp((this.won - COME) / DRINK)) : over;
    this.fill += (want - this.fill) * (1 - Math.exp(-dt * (this.inside.length ? 14 : 9)));
    liquid.visible = this.fill > 0.03;
    const k = Math.sqrt(clamp(this.fill)), r = lerp(LOW.wide, FULL.wide, k) * (1 + Math.sin(this.t * 7) * 0.01);
    liquid.position.y = lerp(LOW.y, FULL.y, k);
    liquid.scale.set(r, 1, r);
  }

  private place(j: Jar, i: number, dt: number): void {
    const { mesh, stopper } = j, { lay } = this, { size } = lay;
    j.age += dt;
    j.hop = Math.max(0, j.hop - dt * 1.9);
    j.shake = Math.max(0, j.shake - dt * 1.6);
    j.flash = Math.max(0, j.flash - dt);
    if (j.leaving && j.state === 'home' && !this.inside.includes(j) && j.out <= 0) j.away = Math.min(1, j.away + dt * 2.2);
    // Its own bit of a wave starts when the count falls below 1.
    const beat = j.hop > 1 ? (this.c.puzzle?.started || j.flash > 0 ? j.hop - 1 : 0) : j.hop, high = Math.abs(Math.sin(beat * Math.PI)) * 0.06, left = 1 - j.away * j.away;
    const come = Math.max(0.01, ease.back(clamp(j.age / 0.36)) * left);
    mesh.visible = stopper.visible = j.age > 0 && j.away < 1;

    // Over the bowl it stands on its own side of it, head down.
    const home = this.home(i, W), bowl = this.bowl.position, side = home.x > bowl.x + 0.01 ? 1 : -1, busy = this.jars.some((o) => o !== j && o.state === 'pour');
    j.out = clamp(j.out + (j.state === 'home' ? -dt : dt) / RISE);
    if (j.state === 'up' && j.out >= 1 && !busy && this.burp <= 0.3) {
      j.state = 'pour';
      this.c.audio.gulp();
    }
    j.tip += ((j.state === 'pour' ? 1 : 0) - j.tip) * (1 - Math.exp(-dt * 16));
    const mouth = NECK * size, lean = side * TILT * j.tip, brim = bowl.y + CUP_TALL * lay.cup;
    X.set(bowl.x + side * Math.sin(TILT) * mouth, brim + OVER - Math.cos(TILT) * mouth, bowl.z + 0.02);
    if (j.state === 'up' && busy) X.add(V.set(side * 0.1, 0.14, 0)); // its turn comes
    const k = ease.inOut(j.out);
    mesh.position.lerpVectors(home, X, k);
    mesh.position.y += Math.sin(k * Math.PI) * 0.08 + high;
    mesh.rotation.set(0, j.away * 5, lean + Math.sin(j.shake * 22) * 0.2 * j.shake);
    mesh.scale.set(size * left, size * come * (1 + high * 0.6), size * left);
    j.at.copy(mesh.position);

    // The stopper hovers where its bottle has been.
    const off = ease.out(j.out);
    stopper.position.copy(home);
    stopper.position.y += high + Math.sin(j.away * Math.PI) * 0.12 + off * (0.02 + Math.sin(this.t * 5) * 0.008);
    stopper.rotation.set(0, j.away * 5, Math.sin(j.shake * 22) * 0.2 * j.shake + off * 0.2);
    stopper.scale.copy(mesh.scale);
    mesh.position.y += Math.sin(j.away * Math.PI) * 0.12;
    const lit = j.flash > 0 ? 0.5 - 0.5 * Math.cos(j.flash * 13) : 0, dull = this.inside.includes(j) && j.out <= 0 ? 0.72 : 1;
    mesh.material.emissive.setRGB(lit * 0.45, lit * 0.36, lit * 0.15);
    mesh.material.color.setScalar(dull); // it is spent
    if (j.state !== 'pour') return;

    j.pour += dt;
    const run = clamp((j.pour - 0.1) / (POUR - 0.1));
    if (run > 0) this.dye(j, run);
    this.stream.visible = run > 0 && run < 1;
    this.stream.position.set(bowl.x + side * 0.02, brim + OVER, bowl.z + 0.02);
    const drop = OVER + (CUP_TALL - this.liquid.position.y) * lay.cup;
    this.stream.scale.set(1.1 - run * 0.5, drop * clamp(run * 5), 1.1 - run * 0.5);
    this.stream.material.color.set(PAINT[j.paint]);
    if (j.pour >= POUR) this.landed(j);
  }

  /** While a bottle pours, the bowl takes on its colour. */
  private dye(j: Jar, run: number): void {
    const { color } = this.liquid.material;
    TINT.set(mixed([...this.names, j.paint]));
    if (this.inside.length) color.set(mixed(this.names)).lerp(TINT, ease.inOut(run));
    else color.copy(TINT);
  }

  private get names(): Paint[] {
    return this.inside.map((j) => j.paint);
  }

  private landed(j: Jar): void {
    const { c, inside } = this;
    j.state = 'home';
    inside.push(j);
    this.wobble = 0.5;
    c.audio.hum(10);
    c.sprites.sparkle(this.brim(V), 3, 0.08);
    this.a.progress = inside.every((o) => o.choice.ok) ? (0.9 * inside.length) / this.wanted.length : 0;
    if (inside.length >= this.wanted.length) this.swirl = 0;
    else if (j.choice.ok) c.puzzle?.right();
    c.pet.glance(this.brim(V), 0.8, 0.8);
  }

  /** What came of it? */
  private judge(): void {
    const { a, c, inside } = this, bad = inside.find((j) => !j.choice.ok);
    this.swirl = -1;
    if (bad) {
      this.hint = true;
      this.empty();
      c.audio.wrong(true);
      c.pet.do('flinch', this.brim(V));
      c.puzzle?.wrong(bad.choice);
      return;
    }
    this.won = 0;
    this.wobble = 1;
    c.puzzle?.solve();
    for (const o of c.all) if (o.type === 'rash' && o.visit === a.visit) o.cream = this.color;
    c.audio.ding();
    c.audio.hum(16);
    TINT.set(this.color);
    c.sprites.emit('ring', this.brim(V), { size: 0.2, grow: 2.4, life: 0.5, color: [TINT.r, TINT.g, TINT.b] });
    c.sprites.sparkle(this.brim(V), 12, 0.16);
    c.pet.do('giggle', V);
    a.progress = 1;
    c.finish(a);
  }

  /** Burp! A bubble of that colour, and the bowl is empty. */
  private empty(): void {
    const { c } = this, { color } = this.liquid.material;
    this.burp = 1;
    this.sour = 0;
    this.inside.length = 0;
    this.a.progress = 0;
    c.audio.burp();
    for (let i = 0; i < 4; i++) c.sprites.emit('bubble', this.brim(V), { size: i ? 0.05 + i * 0.02 : 0.2, vel: [(i - 1.5) * 0.08, 0.34 + i * 0.05, 0.05], life: 1.1 + i * 0.1, wobble: 0.12, drag: 0.3, color: [lerp(color.r, 1, 0.35), lerp(color.g, 1, 0.35), lerp(color.b, 1, 0.35)] });
  }

  /** The tube dips its nose in and drinks the bowl empty. */
  private drinking(dt: number): void {
    const { tube } = this, was = this.won, t = (this.won += dt), size = 1.05, down = ease.back(clamp((t - 0.12) / (COME - 0.12))), gone = ease.in(clamp((t - COME - DRINK) / AWAY)), sip = clamp((t - COME) / DRINK);
    tube.visible = t > 0.12 && t < COME + DRINK + AWAY;
    this.brim(tube.position);
    tube.position.y += 0.5 * (1 - down) + gone * 0.7 - 0.02;
    const fat = Math.sin(sip * Math.PI * 4) * 0.07 * (sip < 1 ? 1 : 0) + ease.out(sip) * 0.08;
    tube.scale.set(size * (1 + fat), size * (1 - fat * 0.5), size * (1 + fat));
    tube.rotation.z = Math.sin(t * 9) * 0.05 * (1 - gone);
    const { audio, sprites } = this.c;
    if (was < COME && t >= COME) audio.gulp();
    if (was < COME + DRINK && t >= COME + DRINK) {
      audio.pop('stinger');
      sprites.sparkle(V.copy(tube.position).setY(tube.position.y + 0.18), 10, 0.14);
      this.full();
    }
  }

  private brim(out: Vector3): Vector3 {
    const b = this.bowl;
    return out.copy(b.position).setY(b.position.y + CUP_TALL * b.scale.y).setZ(b.position.z + 0.04);
  }

  /** Where a finger touches it, CSS pixels: room for it beside and below. */
  private area(j: Jar, out: Box2): Box2 {
    const { c } = this, at = this.middle(j, V), u = c.stage.pxPerUnit(at) * this.lay.size, p = c.px(at);
    out.min.set(p.x - (u * WIDE) / 2 - 10 * c.k, p.y - (u * TALL) / 2);
    out.max.set(p.x + (u * WIDE) / 2 + 10 * c.k, p.y + (u * TALL) / 2 + 10 * c.k);
    return out;
  }

  private middle(j: Jar, out: Vector3): Vector3 {
    return this.home(this.jars.indexOf(j), out).setY(out.y + (TALL * this.lay.size) / 2);
  }

  dispose(): void {
    this.wish(null);
    this.low.dispose();
    this.step.dispose();
    this.group.removeFromParent();
    for (const m of [this.bowl, this.liquid, this.stream, ...this.jars.map((j) => j.mesh)]) m.material.dispose();
  }
}
