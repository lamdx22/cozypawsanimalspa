// The panel of `?fps=1`: what a real phone makes of the game, large enough to be read off a screenshot. Without the parameter
// nothing of it exists.
import type { Stage } from '../core/stage';

/** Seconds in one count of frames, and how many counts are looked back on: 10 s. */
const SPAN = 0.5;
const KEPT = 20;

interface Count { fps: number; frame: number; code: number }

export class Meter {
  private readonly stage: Stage;
  private readonly now: () => { level: number | null; layers: number | null };
  private readonly box = document.createElement('div');
  private readonly began: string;
  private readonly gpu: string;
  private readonly counts: Count[] = [];
  private time = 0;
  private frames = 0;
  private slowest = 0;
  private code = 0;
  private mostCode = 0;
  private place: number | null | undefined;

  static wanted(): boolean {
    return new URLSearchParams(location.search).get('fps') === '1';
  }

  constructor(parent: HTMLElement, stage: Stage, now: () => { level: number | null; layers: number | null }) {
    this.stage = stage;
    this.now = now;
    this.began = stage.quality;
    const gl = stage.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    // "ANGLE (Qualcomm, Adreno (TM) 619, OpenGL ES 3.2)": the part in the middle is the name.
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), inner = /^ANGLE \((.*)\)$/.exec(name)?.[1] ?? name;
    this.gpu = (inner.split(', ')[1] ?? inner).replace(/ ?\((TM|0x\w+)\)| Direct3D.*/g, '').slice(0, 44);
    // It lies over everything and lets every touch through. A narrow column, so that the pet can still be cared for; upright it stays above the tray.
    this.box.style.cssText = 'position:fixed;z-index:20;pointer-events:none;box-sizing:border-box;max-width:176px;white-space:pre-wrap;padding:5px 7px;border-radius:8px;'
      + 'background:rgba(24,16,32,.62);color:#fff;font:600 13px/1.28 ui-monospace,Menlo,Consolas,"Droid Sans Mono",monospace;text-align:left;left:calc(env(safe-area-inset-left, 0px) + 6px)';
    parent.append(this.box);
  }

  /** One frame of the game: seconds since the one before, and the milliseconds its code took. */
  frame(real: number, code: number): void {
    if (real > 1 || real <= 0) return; // back from another app
    this.time += real;
    this.frames++;
    this.slowest = Math.max(this.slowest, real * 1000);
    this.code += code;
    this.mostCode = Math.max(this.mostCode, code);
    if (this.time < SPAN) return;
    this.counts.push({ fps: this.frames / this.time, frame: this.slowest, code: this.mostCode });
    if (this.counts.length > KEPT) this.counts.shift();
    const { level, layers } = this.now();
    if (level !== this.place) this.counts.length = 0; // what loading takes is not what playing takes
    this.place = level;
    if (this.counts.length) this.show(this.code / this.frames, level, layers);
    this.time = this.frames = this.slowest = this.code = this.mostCode = 0;
  }

  private show(code: number, level: number | null, layers: number | null): void {
    const { stage, counts, box } = this;
    const nav = navigator as Navigator & { deviceMemory?: number }, heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    const most = (of: (c: Count) => number) => Math.max(...counts.map(of)), dpr = window.devicePixelRatio || 1;
    const memory = [nav.deviceMemory && `RAM ${nav.deviceMemory}G`, heap && `JS ${Math.round(heap.usedJSHeapSize / 1048576)}M`, `${nav.hardwareConcurrency ?? '?'} cpu`];
    box.style.bottom = `calc(env(safe-area-inset-bottom, 0px) + ${stage.landscape ? 6 : Math.round(118 * Math.min(1.5, stage.width / 360))}px)`;
    box.textContent = [
      `FPS ${counts[counts.length - 1].fps.toFixed(0)}  min ${Math.min(...counts.map((c) => c.fps)).toFixed(0)}`,
      `frame max ${most((c) => c.frame).toFixed(0)} ms`,
      `code ${code.toFixed(1)} max ${most((c) => c.code).toFixed(0)} ms`,
      `${stage.quality === this.began ? '' : `${this.began}>`}${stage.quality}  fur ${layers ?? '-'}`,
      `x${+stage.renderer.getPixelRatio().toFixed(2)} of x${+dpr.toFixed(2)}`,
      `${stage.canvas.width}x${stage.canvas.height}`,
      this.gpu,
      memory.filter(Boolean).join(' '),
      level === null ? 'garden' : `level ${level}`,
    ].join('\n');
  }
}
