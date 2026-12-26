// All sound is synthesised with WebAudio: no files. The context opens on the first touch.
import type { PetId, ToolId } from '../data/levels';
import { rand } from './tween';

export type LoopId = 'sponge' | 'shower' | 'dryer' | 'scrub' | 'cotton' | 'xray' | 'sand' | 'clipper' | 'shear';
export type MusicId = 'spa' | 'clinic' | 'garden' | 'off';
export type Mood = 'sad' | 'happy' | 'yawn' | 'purr' | 'giggle' | 'ouch' | 'gasp';
export type PopId = 'leaf' | 'thorn' | 'burr' | 'goo' | 'stinger' | 'splinter';

/** How loud each loop gets. */
const LOOPS: Record<LoopId, number> = { sponge: 0.55, shower: 0.2, dryer: 0.24, scrub: 0.42, cotton: 0.16, xray: 0.1, sand: 0.3, clipper: 0.17, shear: 0.3 };

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
const TOOL_NOTE: Record<ToolId, number> = {
  tweezers: 84, sponge: 79, shower: 76, dryer: 72, bandage: 81, brush: 74, treat: 88, scrubber: 71,
  cotton: 86, ointment: 83, icepack: 91, xray: 69, wrap: 77, thermometer: 89, syrup: 80, stethoscope: 70, eyedrops: 93, magnifier: 82, glove: 75, polish: 87, mist: 90, ribbon: 85, clipper: 73,
};

// The tune: one bar per entry, eighth notes, 0 rests. Chords move the left hand.
const MELODY = [
  [76, 0, 79, 0, 84, 0, 83, 79], [74, 0, 79, 0, 83, 0, 79, 0], [72, 0, 76, 0, 81, 0, 79, 76], [74, 76, 79, 0, 76, 0, 0, 0],
  [77, 0, 81, 0, 84, 0, 81, 77], [76, 0, 79, 0, 84, 0, 79, 0], [74, 0, 77, 0, 81, 0, 79, 77], [79, 0, 76, 74, 72, 0, 0, 0],
];
const CHORDS = [[48, 55, 64], [47, 55, 62], [45, 52, 60], [40, 52, 59], [41, 53, 60], [48, 55, 64], [38, 50, 57], [43, 50, 59]];
const EIGHTH = 60 / 76 / 2;

/** Pitch, brightness and tone of a voice; `glad`: how many cries of what length when happy; `bleat`: it trembles so many times a second. */
const VOICE: Record<PetId, { f: number; q: number; type: OscillatorType; glad: readonly [cries: number, sec: number]; bleat?: number }> = {
  puppy: { f: 300, q: 900, type: 'sawtooth', glad: [2, 0.13] },
  pug: { f: 235, q: 620, type: 'sawtooth', glad: [2, 0.13] },
  fox: { f: 520, q: 1500, type: 'sawtooth', glad: [2, 0.13] },
  kitten: { f: 640, q: 1700, type: 'sawtooth', glad: [1, 0.34] },
  bunny: { f: 1050, q: 2600, type: 'triangle', glad: [2, 0.13] },
  panda: { f: 210, q: 650, type: 'sawtooth', glad: [1, 0.36] },
  golden: { f: 275, q: 840, type: 'sawtooth', glad: [2, 0.15] },
  tabby: { f: 700, q: 1850, type: 'sawtooth', glad: [1, 0.3] },
  lamb: { f: 430, q: 1150, type: 'sawtooth', glad: [1, 0.48], bleat: 9 },
  hedgehog: { f: 960, q: 2300, type: 'triangle', glad: [3, 0.08] },
  turtle: { f: 330, q: 760, type: 'triangle', glad: [1, 0.42] },
  penguin: { f: 580, q: 1350, type: 'sawtooth', glad: [2, 0.17] },
  shihtzu: { f: 410, q: 1200, type: 'sawtooth', glad: [3, 0.1] },
};

interface Loop { gain: GainNode; want: number; last: number }

export class GameAudio {
  sound = true;
  music = true;
  /** The pet speaks from under something. */
  muffled = false;
  private ctx: AudioContext | null = null;
  private sfx!: GainNode;
  private tune!: GainNode;
  private room!: ConvolverNode;
  private noise!: AudioBuffer;
  private loops = {} as Record<LoopId, Loop>;
  private playing = 0;
  private song: MusicId = 'off';
  private bar = 0;
  private step = 0;
  private nextAt = 0;
  private slow = 1;
  private halted = false;

  /** Call from a real touch; safe to call every time. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.build(new AC());
      } catch {
        return; // no audio device: the game stays silent
      }
    }
    if (this.ctx!.state === 'suspended' && !this.halted) void this.ctx!.resume();
  }

  /** Pause, popup or hidden tab: everything stops. */
  halt(on: boolean): void {
    this.halted = on;
    if (!this.ctx) return;
    if (on) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  setSound(on: boolean): void {
    this.sound = on;
    if (this.ctx) this.sfx.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.02);
  }

  setMusic(on: boolean): void {
    this.music = on;
    if (this.ctx) this.tune.gain.setTargetAtTime(on ? 0.3 : 0, this.ctx.currentTime, 0.1);
  }

  setSong(id: MusicId, slow = 1): void {
    this.slow = slow;
    if (id === this.song) return;
    this.song = id;
    this.bar = this.step = 0;
    this.nextAt = 0;
  }

  private build(ctx: AudioContext): void {
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 5;
    comp.connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.gain.value = this.sound ? 0.9 : 0;
    this.sfx.connect(comp);
    this.tune = ctx.createGain();
    this.tune.gain.value = this.music ? 0.3 : 0;
    this.tune.connect(comp);

    // A small tiled room.
    const len = Math.floor(ctx.sampleRate * 1.5);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
    }
    this.room = ctx.createConvolver();
    this.room.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.16;
    this.room.connect(wet);
    wet.connect(comp);
    this.tune.connect(this.room);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    this.buildLoops(ctx);
  }

  private source(): AudioBufferSourceNode {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    return s;
  }

  private filter(type: BiquadFilterType, f: number, q = 1): BiquadFilterNode {
    const x = this.ctx!.createBiquadFilter();
    x.type = type;
    x.frequency.value = f;
    x.Q.value = q;
    return x;
  }

  private buildLoops(ctx: AudioContext): void {
    const make = (id: LoopId): GainNode => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.sfx);
      this.loops[id] = { gain: g, want: 0, last: -1 };
      return g;
    };
    const lfo = (f: number, depth: number, to: AudioParam) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f;
      g.gain.value = depth;
      o.connect(g).connect(to);
      o.start();
    };
    {
      // Squishy: a wandering narrow band over soft noise.
      const out = make('sponge');
      const s = this.source(), band = this.filter('bandpass', 950, 3.2), low = this.filter('lowpass', 2600);
      lfo(7.3, 420, band.frequency);
      lfo(11.7, 260, band.frequency);
      s.connect(band).connect(low).connect(out);
      s.start();
    }
    {
      const out = make('shower');
      const s = this.source(), hi = this.filter('highpass', 900), lo = this.filter('lowpass', 5200);
      s.connect(hi).connect(lo).connect(out);
      const s2 = this.source(), low = this.filter('bandpass', 420, 0.8), g = ctx.createGain();
      s2.playbackRate.value = 0.7;
      g.gain.value = 0.5;
      s2.connect(low).connect(g).connect(out);
      s.start();
      s2.start();
    }
    {
      const out = make('dryer');
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = this.filter('lowpass', 420), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.value = 112;
      o2.type = 'sawtooth';
      o2.frequency.value = 169;
      g.gain.value = 0.22;
      o.connect(lp);
      o2.connect(lp);
      lp.connect(g).connect(out);
      const s = this.source(), air = this.filter('bandpass', 800, 0.5);
      s.connect(air).connect(out);
      o.start();
      o2.start();
      s.start();
    }
    {
      // Hard bristles: rasping noise that pulses with the strokes.
      const out = make('scrub');
      const s = this.source(), band = this.filter('bandpass', 2100, 1.1), g = ctx.createGain();
      g.gain.value = 0.6;
      lfo(9.5, 0.4, g.gain);
      s.connect(band).connect(g).connect(out);
      s.start();
    }
    {
      const out = make('cotton');
      const s = this.source(), band = this.filter('bandpass', 5200, 0.7), g = ctx.createGain();
      g.gain.value = 0.5;
      lfo(6, 0.35, g.gain);
      s.connect(band).connect(g).connect(out);
      s.start();
    }
    {
      // Grains: high and dry, never quite even.
      const out = make('sand');
      const s = this.source(), band = this.filter('bandpass', 6200, 0.9), g = ctx.createGain();
      g.gain.value = 0.6;
      lfo(17, 0.3, g.gain);
      lfo(5.3, 1400, band.frequency);
      s.connect(band).connect(g).connect(out);
      s.start();
    }
    {
      const out = make('xray');
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = this.filter('lowpass', 700);
      o.frequency.value = 196;
      o2.frequency.value = 293.7;
      o2.type = 'triangle';
      lfo(5, 5, o.frequency);
      o.connect(lp);
      o2.connect(lp);
      lp.connect(out);
      o.start();
      o2.start();
    }
    {
      // A small friendly motor: two buzzing notes that beat against each other, and nothing sharp on top.
      const out = make('clipper');
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = this.filter('lowpass', 900, 1.4), g = ctx.createGain();
      o.type = o2.type = 'sawtooth';
      o.frequency.value = 118;
      o2.frequency.value = 121.5;
      g.gain.value = 0.42;
      o.connect(lp);
      o2.connect(lp);
      lp.connect(g).connect(out);
      o.start();
      o2.start();
    }
    {
      // The blade in the wool: crisp little bites, softened by all the fluff.
      const out = make('shear');
      const s = this.source(), band = this.filter('bandpass', 3100, 0.9), g = ctx.createGain();
      g.gain.value = 0.5;
      lfo(27, 0.42, g.gain);
      lfo(3.1, 500, band.frequency);
      s.connect(band).connect(g).connect(out);
      s.start();
    }
  }

  /** A tool asks for its looping sound, for this frame only: whoever stops asking falls silent at the next `mixLoops`. */
  loop(id: LoopId, level: number): void {
    const l = this.loops[id];
    if (l) l.want = level;
  }

  /** The end of a frame: the loops asked for sound, all others stop. */
  mixLoops(): void {
    for (const id in this.loops) {
      const l = this.loops[id as LoopId], level = l.want;
      l.want = 0;
      if (!this.ctx || (level === 0 ? l.last === 0 : Math.abs(l.last - level) < 0.02)) continue;
      l.last = level;
      l.gain.gain.setTargetAtTime(level * LOOPS[id as LoopId], this.ctx.currentTime, 0.03);
    }
  }

  stopLoops(): void {
    for (const id in this.loops) this.loops[id as LoopId].want = 0;
    this.mixLoops();
  }

  // ---- building blocks -----------------------------------------------------------------------------------------

  private get ready(): boolean {
    return !!this.ctx && this.sound && !this.halted && this.playing < 8;
  }

  private count(node: AudioScheduledSourceNode): void {
    this.playing++;
    node.onended = () => { this.playing--; };
  }

  /** One pitched blip. `to` glides the pitch. */
  private tone(f: number, dur: number, vol: number, o: { type?: OscillatorType; to?: number; at?: number; attack?: number; out?: AudioNode } = {}): void {
    const ctx = this.ctx!, t = ctx.currentTime + (o.at ?? 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.8);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + (o.attack ?? 0.006));
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    osc.connect(g).connect(o.out ?? this.sfx);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    if (!o.out) this.count(osc); // music does not use up the eight effect voices
  }

  private hiss(f: number, q: number, dur: number, vol: number, o: { to?: number; at?: number; type?: BiquadFilterType } = {}): void {
    const ctx = this.ctx!, t = ctx.currentTime + (o.at ?? 0);
    const s = this.source(), b = this.filter(o.type ?? 'bandpass', f, q), g = ctx.createGain();
    if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    s.connect(b).connect(g).connect(this.sfx);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
    this.count(s);
  }

  private bell(n: number, dur: number, vol: number, at = 0, out?: AudioNode): void {
    this.tone(midi(n), dur, vol, { at, out });
    this.tone(midi(n) * 2.76, dur * 0.35, vol * 0.22, { at, out });
  }

  // ---- the sounds ----------------------------------------------------------------------------------------------

  pickTool(id: ToolId): void {
    if (!this.ready) return;
    this.tone(midi(TOOL_NOTE[id]), 0.11, 0.3, { type: 'triangle', to: midi(TOOL_NOTE[id]) * 0.98 });
    this.hiss(2600, 2, 0.03, 0.16);
  }

  ui(): void {
    if (this.ready) this.tone(1050, 0.06, 0.16, { type: 'triangle', to: 820 });
  }

  brush(): void {
    if (this.ready) this.hiss(rand(2300, 3000), 1.1, 0.13, 0.13, { to: 4600 });
  }

  pop(kind: PopId): void {
    if (!this.ready) return;
    const f = { leaf: 760, thorn: 500, burr: 330, goo: 210, stinger: 980, splinter: 860 }[kind];
    this.tone(f, 0.13, 0.55, { to: f * 2.4 });
    this.hiss(1800, 1, 0.04, 0.3);
    if (kind === 'burr') this.tone(f * 1.5, 0.12, 0.45, { to: f * 3, at: 0.075 });
    if (kind === 'goo') this.tone(f * 0.8, 0.2, 0.4, { to: f * 0.45, at: 0.05 });
  }

  /** A vine whips out from under everything: the more are gone, the higher. */
  slip(n: number): void {
    if (!this.ready) return;
    this.hiss(700 + n * 60, 0.9, 0.34, 0.4, { to: 3400 });
    this.tone(300 + n * 40, 0.24, 0.3, { type: 'triangle', to: 900 + n * 90 });
    this.bell(PENTA[Math.min(n, PENTA.length - 1)] + 12, 0.5, 0.12, 0.2);
  }

  /** One lane of wool is off: every one a step higher. */
  lane(n: number): void {
    if (!this.ready) return;
    this.hiss(1500, 0.8, 0.22, 0.22, { to: 4200 });
    this.bell(PENTA[Math.min(n * 2, PENTA.length - 1)], 0.5, 0.26, 0.04);
  }

  /** A roll of wool lands on the heap: hardly a sound. */
  tuft(size: number): void {
    if (!this.ready) return;
    this.hiss(420, 0.6, 0.16, 0.3 * size, { type: 'lowpass' });
    this.tone(170, 0.12, 0.16 * size, { to: 95 });
  }

  /** A piece is picked up. */
  lift(): void {
    if (this.ready) this.tone(300, 0.09, 0.3, { to: 520 });
  }

  /** The n-th piece clicks into its gap. */
  click(n: number): void {
    if (!this.ready) return;
    this.hiss(3200, 2, 0.025, 0.42);
    this.tone(620, 0.05, 0.4, { type: 'triangle', to: 380 });
    this.tone(930, 0.045, 0.3, { type: 'triangle', to: 700, at: 0.045 });
    this.bell(PENTA[Math.min(n * 2 - 1, PENTA.length - 1)], 0.6, 0.24, 0.06);
  }

  /** The phone itself hums for a moment, where it can and as long as sound is wanted. */
  hum(ms: number): void {
    if (this.sound && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms);
  }

  /** The skin gives a little while something is pulled: rises with the pull. */
  stretch(k: number): void {
    if (this.ready) this.tone(190 + k * 170, 0.07, 0.07, { type: 'triangle' });
  }

  // ---- bath ----------------------------------------------------------------------------------------------------

  /** In she goes. `power` 0..1. */
  splash(power = 1): void {
    if (!this.ready) return;
    this.hiss(1100, 0.6, 0.5, 0.75 * power, { to: 380, type: 'lowpass' });
    this.hiss(3200, 0.7, 0.35, 0.3 * power, { to: 1500, at: 0.03 });
    this.tone(150, 0.2, 0.4 * power, { to: 62 });
    for (let i = 0; i < 3; i++) this.tone(rand(500, 900), 0.07, 0.1 * power, { to: 1500, at: 0.18 + i * 0.09 });
  }

  /** The plug is out: slower and slower gurgles. */
  drain(): void {
    if (!this.ready) return;
    this.hiss(600, 0.8, 1.6, 0.16, { to: 200 });
    for (let i = 0; i < 5; i++) this.tone(rand(190, 260) - i * 16, 0.11, 0.22, { to: 110, at: 0.25 + i * 0.24 + i * i * 0.02 });
  }

  /** The whole coat is soaped, rinsed or dry: bells run up. */
  bathStep(): void {
    if (this.ready) [72, 76, 79, 84, 88, 91].forEach((n, i) => this.bell(n, 0.7, 0.15, i * 0.055));
  }

  chip(): void {
    if (!this.ready) return;
    this.hiss(2600, 1.4, 0.05, 0.6);
    this.tone(330, 0.06, 0.32, { type: 'triangle', to: 190 });
    this.hiss(1500, 2, 0.05, 0.3, { at: 0.05 });
  }

  /** Dry bristles on dry dirt. */
  squeak(): void {
    if (this.ready) this.tone(1250, 0.16, 0.07, { type: 'triangle', to: 1720 });
  }

  goo(k: number): void {
    if (this.ready) this.tone(rand(170, 230) + k * 120, 0.09, 0.2, { to: 320 + k * 200 });
  }

  /** Candy drawn out: the longer, the higher. */
  creak(k: number): void {
    if (this.ready) this.tone(240 + k * k * 560, 0.09, 0.1, { type: 'triangle', to: 280 + k * k * 660 });
  }

  // ---- clinic --------------------------------------------------------------------------------------------------

  cream(n: number): void {
    if (!this.ready) return;
    this.tone(250 + n * 38, 0.1, 0.3, { to: 150 + n * 30 });
    this.hiss(900, 1.2, 0.05, 0.16);
  }

  ice(): void {
    if (this.ready) this.bell(rand(0, 1) < 0.5 ? 96 : 100, 0.7, 0.1);
  }

  /** One light of the X-ray. */
  dot(n: number): void {
    if (this.ready) this.tone(620 + n * 90, 0.07, 0.24, { type: 'triangle' });
  }

  /** Something was found out: two bright notes. */
  seen(): void {
    if (!this.ready) return;
    this.bell(84, 0.6, 0.24);
    this.bell(91, 0.9, 0.24, 0.13);
  }

  found(): void {
    if (!this.ready) return;
    this.tone(480, 0.16, 0.26, { type: 'triangle', to: 540 });
    this.tone(680, 0.26, 0.28, { type: 'triangle', to: 830, at: 0.17 });
  }

  wrap(n: number): void {
    if (this.ready) this.hiss(1500 + n * 130, 0.8, 0.17, 0.34, { to: 3000 + n * 160 });
  }

  tick(k: number): void {
    if (this.ready) this.hiss(2400 + k * 900, 6, 0.03, 0.3);
  }

  ding(): void {
    if (this.ready) this.bell(96, 1.1, 0.3);
  }

  gulp(): void {
    if (!this.ready) return;
    this.tone(300, 0.11, 0.42, { to: 130 });
    this.tone(200, 0.1, 0.3, { to: 330, at: 0.12 });
    this.bell(88, 0.6, 0.18, 0.36);
  }

  /** Lub-dub. */
  heartbeat(loud: number): void {
    if (!this.ready) return;
    this.tone(72, 0.13, 0.95 * loud, { to: 44 });
    this.tone(58, 0.15, 0.75 * loud, { to: 38, at: 0.15 });
    this.hiss(170, 1, 0.05, 0.3 * loud);
  }

  drop(good: boolean): void {
    if (!this.ready) return;
    if (good) this.tone(700, 0.13, 0.34, { to: 1500 });
    else this.hiss(1400, 1.5, 0.05, 0.22);
  }

  /** Something nobody had seen turns up. */
  twist(): void {
    if (!this.ready) return;
    this.tone(415, 0.2, 0.24, { type: 'triangle', to: 440 });
    this.tone(560, 0.34, 0.24, { type: 'triangle', to: 500, at: 0.2 });
  }

  /** Bubbles sweep the screen from one room to the other. */
  move(): void {
    if (!this.ready) return;
    this.hiss(500, 0.7, 0.8, 0.42, { to: 2600 });
    for (let i = 0; i < 5; i++) this.tone(rand(400, 800), 0.09, 0.1, { to: rand(1200, 2200), at: 0.12 + i * 0.13 });
  }

  bandage(): void {
    if (!this.ready) return;
    this.hiss(700, 0.8, 0.09, 0.42);
    this.tone(190, 0.12, 0.35, { to: 120 });
  }

  boing(): void {
    if (this.ready) this.tone(360, 0.2, 0.14, { type: 'triangle', to: 860 });
  }

  caught(): void {
    if (!this.ready) return;
    this.tone(520, 0.22, 0.28, { to: 1300 });
    this.bell(88, 0.5, 0.14, 0.12);
  }

  wrong(soft = false): void {
    if (!this.ready) return;
    this.tone(soft ? 220 : 180, soft ? 0.12 : 0.24, soft ? 0.24 : 0.5, { to: soft ? 160 : 92 });
  }

  /** One job finished: a note further up the scale. */
  job(n: number): void {
    if (!this.ready) return;
    const note = PENTA[Math.min(n, PENTA.length - 1)] + (n >= PENTA.length ? 2 * (n % 3) : 0);
    this.bell(note, 0.7, 0.24);
    this.bell(note + 7, 0.6, 0.11, 0.07);
  }

  munch(): void {
    if (!this.ready) return;
    this.hiss(1500, 0.9, 0.08, 0.5, { to: 700 });
    this.hiss(900, 1.2, 0.07, 0.34, { at: 0.07 });
  }

  bubble(): void {
    if (this.ready) this.tone(rand(900, 1500), 0.05, 0.05, { to: 2100 });
  }

  /** A small, round one, with a bubble at the end. */
  burp(): void {
    if (!this.ready) return;
    for (let i = 0; i < 5; i++) this.tone(150 - i * 9, 0.06, 0.34 - i * 0.03, { type: 'triangle', to: 96 - i * 6, at: i * 0.05 });
    this.tone(700, 0.08, 0.16, { to: 1700, at: 0.27 });
  }

  shake(): void {
    if (!this.ready) return;
    for (let i = 0; i < 4; i++) this.hiss(1300 + i * 120, 0.8, 0.09, 0.2, { at: i * 0.1 });
  }

  win(): void {
    if (!this.ready) return;
    [72, 76, 79, 84, 88].forEach((n, i) => this.bell(n, 1.1, 0.2, i * 0.09));
    this.bell(91, 1.6, 0.18, 0.5);
  }

  star(i: number): void {
    if (this.ready) this.bell([79, 83, 88][i] ?? 88, 0.9, 0.3);
  }

  accessory(): void {
    if (!this.ready) return;
    this.tone(500, 0.12, 0.3, { to: 900 });
    [84, 88, 91].forEach((n, i) => this.bell(n, 0.8, 0.13, 0.08 + i * 0.06));
  }

  rest(): void {
    if (this.ready) [76, 72, 67].forEach((n, i) => this.bell(n - 12, 1.5, 0.24, i * 0.42));
  }

  // ---- small jobs (src/play/jobs) ------------------------------------------------------------------------------

  /** Tin on a head: `n` the swing it is on, 0 when it is grabbed, -1 when it falls back, -2 when it walks into something. */
  bucket(n: number): void {
    if (!this.ready) return;
    if (n < 0) {
      this.tone(n === -1 ? 150 : 215, 0.2, n === -1 ? 0.5 : 0.2, { to: n === -1 ? 95 : 180 });
      this.tone(n === -1 ? 610 : 790, 0.1, n === -1 ? 0.13 : 0.06, { type: 'triangle' });
      return;
    }
    const f = 190 + n * 24;
    this.tone(f, 0.13, n ? 0.42 : 0.2, { to: f * 0.82 });
    this.tone(f * 3.3, 0.12, n ? 0.12 : 0.05, { type: 'triangle' });
    if (n) this.hiss(1500 + n * 160, 1.6, 0.09, 0.22, { to: 900 });
  }

  /** It comes off with a pop. */
  cork(): void {
    if (!this.ready) return;
    this.tone(210, 0.12, 0.6, { to: 640 });
    this.hiss(1200, 0.9, 0.06, 0.34);
  }

  /** A pinch of sand trickles. */
  grains(n: number): void {
    if (!this.ready) return;
    for (let i = 0; i < Math.min(n, 4); i++) this.hiss(rand(5200, 7600), 2.4, 0.07, 0.14, { at: i * rand(0.05, 0.08) });
  }

  /** Meltwater: higher the less ice there is. */
  drip(k: number): void {
    if (!this.ready) return;
    const f = 900 + k * 700 + rand(-90, 90);
    this.tone(f, 0.06, 0.16, { to: f * 1.5 });
  }

  /** The n-th lump of ice is gone. */
  thaw(n: number): void {
    if (!this.ready) return;
    this.hiss(3000, 2.5, 0.06, 0.25);
    [84, 88, 91].slice(0, n).forEach((m, i) => this.bell(m + n * 2, 0.8, 0.15, 0.03 + i * 0.07));
  }

  /** Teeth in the cold. */
  chatter(): void {
    if (!this.ready) return;
    for (let i = 0; i < 6; i++) this.tone(1500 + (i % 2) * 260, 0.022, 0.07, { type: 'square', at: i * 0.062 });
  }

  /** Spines on end: a dry rattle and a small huff. */
  bristle(): void {
    if (!this.ready) return;
    for (let i = 0; i < 5; i++) this.hiss(2600 + i * 420, 3, 0.03, 0.2, { at: i * 0.03 });
    this.hiss(900, 0.8, 0.14, 0.2, { at: 0.12, to: 1500 });
  }

  /** A tuft lets go: soft, a little higher each time. */
  fluff(n: number): void {
    if (!this.ready) return;
    this.hiss(1500 + n * 260, 1.4, 0.06, 0.16);
    this.tone(420 + n * 60, 0.05, 0.1, { to: 560 + n * 80 });
  }

  /** A dry layer lets go bit by bit: a small crackle, higher the less is left. */
  peel(k: number): void {
    if (!this.ready) return;
    this.hiss(2100 + k * 1500 + rand(-200, 200), 1.6, 0.045, 0.2);
    if (rand(0, 1) < 0.5) this.hiss(5200, 3, 0.02, 0.12, { at: 0.03 });
  }

  /** The ribbon slips through the n-th hole: one step up the scale each time. */
  lace(n: number): void {
    if (!this.ready) return;
    this.hiss(2300 + n * 220, 1.8, 0.07, 0.2, { to: 3600 + n * 260 });
    this.bell(PENTA[Math.min(n, PENTA.length - 1)] + 7, 0.55, 0.2, 0.03);
  }

  /** Both loops of a bow, drawn tight. */
  bow(): void {
    if (!this.ready) return;
    this.hiss(1900, 1.2, 0.09, 0.26, { to: 4200 });
    this.hiss(2300, 1.2, 0.1, 0.28, { to: 5200, at: 0.12 });
    [79, 84, 88, 91].forEach((m, i) => this.bell(m, 0.8, 0.17, 0.16 + i * 0.06));
  }

  /** It comes off, or tears across. */
  rip(): void {
    if (!this.ready) return;
    this.hiss(1700, 0.9, 0.17, 0.32, { to: 5600 });
    this.hiss(4800, 2, 0.05, 0.14, { at: 0.05 });
  }

  /** Squeaky clean: a finger over wet, clean hair, twice. */
  squeaky(): void {
    if (!this.ready) return;
    this.tone(980, 0.11, 0.1, { type: 'triangle', to: 1500 });
    this.tone(1180, 0.14, 0.12, { type: 'triangle', to: 1900, at: 0.15 });
    this.bell(91, 0.9, 0.12, 0.3);
  }

  /** Something soft lands and springs. */
  bounce(n: number): void {
    if (!this.ready) return;
    const f = 230 + n * 34;
    this.tone(f, 0.16, 0.34, { to: f * 1.7 });
  }

  /** Ah... choo. */
  sneeze(): void {
    if (!this.ready) return;
    this.hiss(3200, 0.8, 0.16, 0.42, { to: 900 });
    this.tone(720, 0.12, 0.2, { to: 300 });
  }

  /** One stroke of the pad: it runs lighter the smoother the plate (`k` 0..1). */
  buff(k: number): void {
    if (!this.ready) return;
    this.hiss(900 + k * 700, 1.2, 0.17, 0.2, { to: 1500 + k * 900 });
    if (k > 0.5) this.tone(620 + k * 260 + rand(-20, 20), 0.07, 0.045 * k, { to: 900 + k * 260 });
  }

  /** The n-th plate gleams. */
  gleam(n: number): void {
    if (!this.ready) return;
    const m = [76, 79, 81, 84, 88][Math.min(n, 5) - 1];
    this.bell(m, 1, 0.2);
    this.bell(m + 12, 0.7, 0.1, 0.06);
    this.tone(2100, 0.16, 0.06, { to: 3300, at: 0.02 });
  }

  /** Two barks out of a sore chest. Small and dry: it should make one want to help, no more. */
  cough(): void {
    if (!this.ready) return;
    for (const at of [0.17, 0.52]) {
      this.hiss(1250, 1.1, 0.1, 0.42, { at, to: 620 });
      this.tone(290, 0.1, 0.24, { at, to: 170, type: 'triangle' });
    }
  }

  /** Air in or out; `loud` 0..1. */
  breathe(inward: boolean, loud: number): void {
    if (!this.ready) return;
    this.hiss(inward ? 620 : 1300, 1.3, 1.05, 0.17 * loud, { to: inward ? 1500 : 480 });
  }

  /** Soft rubber on a snout. */
  mask(): void {
    if (!this.ready) return;
    this.tone(260, 0.07, 0.22, { to: 190 });
    this.hiss(2100, 1, 0.05, 0.14);
  }

  /** The n-th good breath. */
  breath(n: number): void {
    if (!this.ready) return;
    [76, 80, 83].slice(0, n).forEach((m, i) => this.bell(m + n * 2, 0.8, 0.16, i * 0.08));
    this.hiss(2400, 0.8, 0.12, 0.2);
  }

  /** Aah: in, and all the way out. */
  sigh(): void {
    if (!this.ready) return;
    this.hiss(560, 1.2, 0.5, 0.2, { to: 1500 });
    this.hiss(1500, 1, 1.1, 0.24, { at: 0.6, to: 380 });
    this.tone(430, 0.7, 0.07, { at: 0.62, to: 250, type: 'triangle' });
  }

  /** A heavy ear drops back. */
  flop(): void {
    if (!this.ready) return;
    this.tone(180, 0.11, 0.34, { to: 95 });
    this.hiss(3800, 1.2, 0.12, 0.14, { at: 0.02 });
  }

  // ---- story ---------------------------------------------------------------------------------------------------

  /** Quack starts to talk: one or two short quacks, a little different for every line. */
  quack(line: string): void {
    if (!this.ready) return;
    const ctx = this.ctx!, pitch = 0.94 + ((line.length * 7) % 13) / 100;
    for (let i = 0; i < (line.length > 24 ? 2 : 1); i++) {
      const t = ctx.currentTime + 0.02 + i * 0.17, dur = i ? 0.17 : 0.13, f = 330 * pitch * (i ? 0.9 : 1), loud = i ? 0.5 : 0.62;
      // A reed through a moving nose: the vowel opens "kw-", then "-ack".
      const reed = ctx.createOscillator(), buzz = ctx.createOscillator(), depth = ctx.createGain();
      const nose = this.filter('bandpass', 700, 3.4), beak = this.filter('bandpass', 1500, 2.6), mix = ctx.createGain(), g = ctx.createGain();
      reed.type = 'sawtooth';
      reed.frequency.setValueAtTime(f * 0.86, t);
      reed.frequency.linearRampToValueAtTime(f * 1.12, t + dur * 0.3);
      reed.frequency.linearRampToValueAtTime(f * 0.78, t + dur);
      buzz.type = 'square';
      buzz.frequency.value = 58;
      depth.gain.value = 0.28;
      mix.gain.value = 0.72;
      buzz.connect(depth).connect(mix.gain);
      nose.frequency.setValueAtTime(620, t);
      nose.frequency.linearRampToValueAtTime(1250, t + dur * 0.35);
      nose.frequency.linearRampToValueAtTime(880, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(loud, t + 0.018);
      g.gain.setValueAtTime(loud, t + dur * 0.5);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      reed.connect(nose).connect(mix);
      reed.connect(beak).connect(mix);
      mix.connect(g).connect(this.sfx);
      reed.start(t);
      buzz.start(t);
      reed.stop(t + dur + 0.02);
      buzz.stop(t + dur + 0.02);
      this.count(reed);
    }
  }

  /** A quest is done: two bells. */
  questDone(): void {
    if (!this.ready) return;
    this.bell(83, 0.55, 0.2);
    this.bell(88, 0.8, 0.2, 0.1);
  }

  /** Paper slides over paper. */
  paper(): void {
    if (!this.ready) return;
    this.hiss(2400, 0.7, 0.2, 0.2, { to: 5200 });
    this.hiss(3600, 0.9, 0.11, 0.1, { at: 0.14, to: 1900 });
  }

  /** A rubber stamp, or a letter landing on the table. */
  thud(): void {
    if (!this.ready) return;
    this.tone(150, 0.13, 0.5, { to: 78 });
    this.hiss(900, 0.8, 0.05, 0.24);
  }

  /** The camera takes a picture. */
  shutter(): void {
    if (!this.ready) return;
    this.hiss(4200, 1.4, 0.03, 0.34);
    this.hiss(2600, 1.2, 0.05, 0.3, { at: 0.07 });
    this.tone(1900, 0.03, 0.08, { type: 'square', at: 0.07 });
  }

  /** An envelope opens, with a small promise in it. */
  envelope(): void {
    if (!this.ready) return;
    this.hiss(1700, 0.8, 0.22, 0.24, { to: 4600 });
    [76, 79, 84].forEach((n, i) => this.bell(n, 0.9, 0.13, 0.2 + i * 0.11));
  }

  /** The pet's own voice. */
  voice(pet: PetId, mood: Mood): void {
    if (!this.ready) return;
    const ctx = this.ctx!, v = VOICE[pet], t = ctx.currentTime, shut = this.muffled ? 0.42 : 1;
    const cry = (at: number, dur: number, f0: number, f1: number, f2: number, vol: number) => {
      const o = ctx.createOscillator(), band = this.filter('bandpass', v.q, 2.2), low = this.filter('lowpass', v.q * 2.2 * shut), g = ctx.createGain();
      o.type = v.type;
      const s = t + at, j = rand(0.96, 1.05);
      o.frequency.setValueAtTime(f0 * j, s);
      o.frequency.exponentialRampToValueAtTime(f1 * j, s + dur * 0.4);
      o.frequency.exponentialRampToValueAtTime(f2 * j, s + dur);
      band.frequency.setValueAtTime(v.q * 0.7, s);
      band.frequency.linearRampToValueAtTime(v.q * 1.35, s + dur * 0.4);
      band.frequency.linearRampToValueAtTime(v.q * 0.65, s + dur);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(vol, s + dur * 0.18);
      g.gain.exponentialRampToValueAtTime(0.0008, s + dur);
      o.connect(band).connect(low).connect(g).connect(this.sfx);
      if (v.bleat) {
        const shake = ctx.createOscillator(), depth = ctx.createGain();
        shake.frequency.value = v.bleat;
        depth.gain.value = f0 * 0.09;
        shake.connect(depth).connect(o.frequency);
        shake.start(s);
        shake.stop(s + dur + 0.03);
      }
      o.start(s);
      o.stop(s + dur + 0.03);
      this.count(o);
    };
    const f = v.f, loud = v.type === 'triangle' ? 0.42 : 0.5;
    if (mood === 'happy') {
      const [n, sec] = v.glad;
      for (let i = 0; i < n; i++) cry(i * (sec + 0.02), sec, f, f * 1.55, f * 1.25, loud);
    } else if (mood === 'sad') cry(0, f > 900 ? 0.24 : 0.5, f * 1.15, f * 1.3, f * 0.72, loud * 0.55);
    else if (mood === 'yawn') cry(0, 1, f * 0.8, f * 1.35, f * 0.55, loud * 0.6);
    else if (mood === 'giggle') for (let i = 0; i < 3; i++) cry(i * 0.11, 0.085, f * (1.35 + i * 0.12), f * (1.7 + i * 0.12), f * 1.3, loud * 0.6);
    else if (mood === 'ouch') cry(0, 0.16, f * 1.5, f * 1.7, f * 1.1, loud * 0.4);
    else if (mood === 'gasp') cry(0, 0.2, f * 1.1, f * 1.75, f * 1.6, loud * 0.45);
    else cry(0, 0.2, f * 0.85, f * 1.05, f * 0.9, loud * 0.3);
  }

  // ---- music ---------------------------------------------------------------------------------------------------

  /** Schedules a little ahead; call every frame. */
  update(): void {
    const ctx = this.ctx;
    if (!ctx || this.song === 'off' || ctx.state !== 'running') return;
    if (this.nextAt < ctx.currentTime) this.nextAt = ctx.currentTime + 0.08;
    while (this.nextAt < ctx.currentTime + 0.25) {
      const at = this.nextAt - ctx.currentTime;
      if (this.music) {
        const bar = this.bar % MELODY.length, second = this.bar % 16 >= 8;
        const n = MELODY[bar][this.step];
        const thin = this.bar % 32 >= 24 && this.step % 4 !== 0; // every fourth pass breathes
        if (n && !thin && this.song === 'clinic') {
          this.tone(midi(n - 12), 0.42, 0.42, { at: at + rand(0, 0.012), attack: 0.003, out: this.tune });
          this.tone(midi(n - 12) * 3.93, 0.09, 0.09, { at, attack: 0.002, out: this.tune });
        } else if (n && !thin) this.bell(n, 1.5, 0.34, at + rand(0, 0.012), this.tune);
        if (this.song !== 'clinic' && second && this.step % 4 === 2 && n) this.bell(n + 12, 0.8, 0.09, at, this.tune);
        const chord = CHORDS[bar], wood = this.song === 'clinic';
        // The clinic plays the same tune on a marimba, with more air between the notes.
        if (wood && this.step % 4 === 0) this.tone(midi(chord[(this.step / 4) % 3]), 0.5, 0.34, { at, attack: 0.004, out: this.tune });
        if (!wood && this.step % 2 === 0) this.tone(midi(chord[(this.step / 2) % 3] + (this.step === 6 ? 12 : 0)), 1.1, 0.2, { type: 'triangle', at, attack: 0.02, out: this.tune });
        if (this.song === 'garden' && Math.random() < 0.05) this.bird(at);
      }
      this.nextAt += EIGHTH / this.slow;
      if (++this.step === 8) {
        this.step = 0;
        this.bar++;
      }
    }
  }

  private bird(at: number): void {
    const f = rand(2300, 3300), n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) this.tone(f * rand(0.95, 1.1), 0.09, 0.1, { at: at + i * 0.12, to: f * 1.35, out: this.tune });
  }
}
