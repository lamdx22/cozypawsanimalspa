// Renderer, camera framing for portrait and landscape, quality steps and the frame loop.
import {
  Color, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer, NoToneMapping, PMREMGenerator,
  Mesh, BoxGeometry, SphereGeometry, MeshBasicMaterial, BackSide, DirectionalLight, HemisphereLight,
} from 'three';
import { clamp, damp } from './tween';

export type Quality = 'high' | 'mid' | 'low';

export const QUALITY: Record<Quality, { shells: number; dpr: number; foam: number; drops: number }> = {
  high: { shells: 14, dpr: 2, foam: 420, drops: 320 },
  mid: { shells: 8, dpr: 1.5, foam: 300, drops: 240 },
  low: { shells: 0, dpr: 1.2, foam: 220, drops: 160 },
};

/** What the camera frames: a point it looks at, where it stands, and the box (world units) that must stay visible. */
export interface Shot {
  look: Vector3;
  from: Vector3;
  boxW: number;
  boxH: number;
}

export interface Insets { top: number; right: number; bottom: number; left: number }

export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.4, 60);
  readonly canvas: HTMLCanvasElement;
  readonly key: DirectionalLight;
  width = 1;
  height = 1;
  landscape = false;
  quality: Quality;
  fps = 60;
  private forced: boolean;
  private shot: Shot = { look: new Vector3(0, 0.55, 0), from: new Vector3(0, 1.05, 4.6), boxW: 1.5, boxH: 1.95 };
  private cur: Shot = { look: new Vector3(0, 0.55, 0), from: new Vector3(0, 1.05, 4.6), boxW: 1.5, boxH: 1.95 };
  private rate = 0;
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private curInsets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private resizeFns: (() => void)[] = [];
  private qualityFns: ((q: Quality) => void)[] = [];
  private probe = { time: -1.2, frames: 0 };
  private dropped: { from: Quality; fps: number } | null = null;
  private sway = 0;
  private shakeAmt = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const q = new URLSearchParams(location.search).get('q');
    this.forced = q === 'high' || q === 'mid' || q === 'low';
    this.quality = this.forced ? (q as Quality) : guessQuality();
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.info.autoReset = true;
    this.scene.background = new Color('#f6c3b8');

    // Tools and props use standard materials: a warm window key, a pink bounce and a soft studio reflection.
    this.key = new DirectionalLight('#fff0d8', 2.1);
    this.key.position.set(2.6, 3.2, 2.6);
    this.scene.add(this.key, new HemisphereLight('#fff4f0', '#f0a9a0', 1.0));
    this.scene.environment = makeEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.75;

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => this.resize());
    this.resize();
  }

  onResize(fn: () => void): void {
    this.resizeFns.push(fn);
  }

  onQuality(fn: (q: Quality) => void): void {
    this.qualityFns.push(fn);
  }

  setQuality(q: Quality): void {
    if (q === this.quality) return;
    this.quality = q;
    this.resize();
    for (const fn of this.qualityFns) fn(q);
  }

  resize(): void {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.landscape = this.width > this.height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].dpr));
    this.renderer.setSize(this.width, this.height, false);
    for (const fn of this.resizeFns) fn();
  }

  /** The part of the screen the UI covers, in CSS pixels; the shot is centred in what is left. */
  setInsets(i: Insets, snap = false): void {
    this.insets = { ...i };
    if (snap) this.curInsets = { ...i };
  }

  /** Move to a shot; `rate` 0 snaps. */
  frame(shot: Shot, rate = 0): void {
    this.shot = shot;
    this.rate = rate;
    if (rate === 0) {
      this.cur.look.copy(shot.look);
      this.cur.from.copy(shot.from);
      this.cur.boxW = shot.boxW;
      this.cur.boxH = shot.boxH;
      this.curInsets = { ...this.insets };
    }
  }

  /** A small soft camera nudge. */
  nudge(amount: number): void {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  }

  update(dt: number): void {
    const c = this.cur, s = this.shot, k = this.rate > 0 ? damp(this.rate, dt) : 1;
    c.look.lerp(s.look, k);
    c.from.lerp(s.from, k);
    c.boxW += (s.boxW - c.boxW) * k;
    c.boxH += (s.boxH - c.boxH) * k;
    const ki = damp(6, dt);
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      this.curInsets[side] += (this.insets[side] - this.curInsets[side]) * ki;
    }

    const i = this.curInsets, w = this.width, h = this.height;
    const freeW = Math.max(80, w - i.left - i.right), freeH = Math.max(80, h - i.top - i.bottom);
    const pxPerUnit = Math.min(freeW / c.boxW, freeH / c.boxH);
    const dist = c.from.distanceTo(c.look);
    const cam = this.camera;
    cam.aspect = w / h;
    cam.fov = clamp((2 * Math.atan(h / pxPerUnit / 2 / dist) * 180) / Math.PI, 8, 75);

    this.sway += dt;
    this.shakeAmt *= Math.exp(-7 * dt);
    cam.position.copy(c.from);
    cam.position.x += Math.sin(this.sway * 0.35) * 0.035 + Math.sin(this.sway * 47) * this.shakeAmt;
    cam.position.y += Math.sin(this.sway * 0.27) * 0.02 + Math.cos(this.sway * 41) * this.shakeAmt;
    cam.lookAt(c.look);
    cam.setViewOffset(w, h, (i.right - i.left) / 2, (i.bottom - i.top) / 2, w, h);
    cam.updateMatrixWorld();
  }

  /**
   * Frame-rate probe: 2 s of real frames under 40 fps drops one quality step. When the drop buys nothing, the screen
   * (or a battery saver) is what holds the rate back, so the good look returns and stays.
   */
  measure(realDt: number): void {
    if (realDt <= 0) return;
    this.fps += (1 / realDt - this.fps) * 0.05;
    if (this.forced || (this.quality === 'low' && !this.dropped) || document.hidden) return;
    const p = this.probe;
    p.time += Math.min(realDt, 0.25);
    if (p.time <= 0) return; // skip the first moments: shaders still compile
    p.frames++;
    if (p.time < 2) return;
    const fps = p.frames / p.time, before = this.dropped;
    this.dropped = null;
    if (before && before.fps > 24 && fps < before.fps * 1.12) {
      this.forced = true;
      this.setQuality(before.from);
    } else if (fps < 40) {
      this.dropped = { from: before && before.fps > 24 ? before.from : this.quality, fps };
      this.setQuality(this.quality === 'high' ? 'mid' : 'low');
    }
    p.time = -0.6;
    p.frames = 0;
  }

  resetProbe(): void {
    this.probe.time = -1.2;
    this.probe.frames = 0;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  /** CSS pixels that one world unit covers at a point. */
  pxPerUnit(at: Vector3): number {
    const cam = this.camera;
    return this.height / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.max(0.1, -DEPTH.copy(at).applyMatrix4(cam.matrixWorldInverse).z));
  }

  /** World point to 0..1 screen coordinates (the unit playtest scripts use). */
  toScreen(p: Vector3, out = new Vector3()): Vector3 {
    out.copy(p).project(this.camera);
    out.x = out.x * 0.5 + 0.5;
    out.y = 0.5 - out.y * 0.5;
    return out;
  }
}

const DEPTH = new Vector3();

function guessQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = /Android|iPhone|iPad|Mobile/i.test(nav.userAgent);
  const mem = nav.deviceMemory ?? (mobile ? 4 : 8);
  const cores = nav.hardwareConcurrency ?? 4;
  if (mem <= 2 || cores <= 2) return 'low';
  if (mobile && (mem <= 4 || cores <= 6)) return 'mid';
  return 'high';
}

/** A tiny pink room with a bright window: gives glossy tools something soft and warm to reflect. */
function makeEnvironment(renderer: WebGLRenderer) {
  const env = new Scene();
  const flat = (c: string, k: number) => {
    const m = new MeshBasicMaterial({ color: c, side: BackSide });
    m.color.multiplyScalar(k);
    return m;
  };
  env.add(new Mesh(new SphereGeometry(10, 24, 12), flat('#f6cfc6', 0.8)));
  const light = (c: string, k: number, x: number, y: number, z: number, w: number, h: number) => {
    const mat = new MeshBasicMaterial({ color: c });
    mat.color.multiplyScalar(k);
    const m = new Mesh(new BoxGeometry(w, h, 0.1), mat);
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  light('#fff6e2', 7, 6, 4, 3, 4, 5);
  light('#ffffff', 3, -5, 6, 4, 5, 2);
  light('#ffd9e0', 1.6, -6, 0, 2, 3, 6);
  const gen = new PMREMGenerator(renderer);
  const tex = gen.fromScene(env, 0.03).texture;
  gen.dispose();
  return tex;
}
