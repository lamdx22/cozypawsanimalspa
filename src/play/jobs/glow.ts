// What is still to be done lights up along its outline, in the amber the bath uses for a spot that was missed.
import type { MeshStandardMaterial } from 'three';
import { damp } from '../../core/tween';
import { makePropMaterial } from '../../core/props';

export class Glow {
  readonly material: MeshStandardMaterial;
  private readonly amount = { value: 0 };
  private t = 0;
  private on = 0;

  /** `clear`: for things that can be seen through. */
  constructor(clear = false) {
    const m = (this.material = makePropMaterial()), plain = m.onBeforeCompile;
    if (clear) m.transparent = true;
    m.onBeforeCompile = (s, r) => {
      plain.call(m, s, r);
      s.uniforms.uGlow = this.amount;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGlow;')
        .replace('#include <emissivemap_fragment>', 'float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));\ntotalEmissiveRadiance += vec3(1.0, 0.5, 0.09) * uGlow * (0.1 + 1.5 * edge * edge);');
    };
    m.customProgramCacheKey = () => (clear ? 'glow-clear' : 'glow');
  }

  /** 0 plain .. 1 pulsing. */
  update(dt: number, want: number): void {
    this.t += dt;
    this.on += (want - this.on) * damp(7, dt);
    this.amount.value = this.on < 0.01 ? 0 : this.on * (0.62 + 0.38 * Math.sin(this.t * 5));
  }

  dispose(): void {
    this.material.dispose();
  }
}
