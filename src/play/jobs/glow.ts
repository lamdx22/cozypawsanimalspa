// What is still to be done lights up along its outline, in the amber the bath uses for a spot that was missed.
import type { MeshStandardMaterial } from 'three';
import { damp } from '../../core/tween';
import { makePropMaterial } from '../../core/props';

export class Glow {
  readonly material: MeshStandardMaterial;
  private readonly amount = { value: 0 };
  private t = 0;
  private on = 0;

  /** `clear`: for things that can be seen through. `sand`: it is made of grains. `hair`: of single hairs
   * that run along `aHair`: x around the lock, y from root to tip, where they end one after the other. */
  constructor(kind: '' | 'clear' | 'sand' | 'hair' = '') {
    const m = (this.material = makePropMaterial()), plain = m.onBeforeCompile;
    if (kind === 'clear') m.transparent = true;
    m.onBeforeCompile = (s, r) => {
      plain.call(m, s, r);
      s.uniforms.uGlow = this.amount;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGlow;')
        .replace('#include <emissivemap_fragment>', 'float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));\ntotalEmissiveRadiance += vec3(1.0, 0.5, 0.09) * uGlow * (0.1 + 1.5 * edge * edge);' + (kind === 'clear' ? '\ndiffuseColor.a = min(1.0, diffuseColor.a + 1.1 * uGlow * edge * edge);' : ''));
      if (kind === 'hair') {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aHair;\nvarying vec2 vHair;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHair = aHair;');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vHair;\nfloat strand(float n) { return fract(sin(n * 12.9898) * 43758.5453); }')
          .replace('#include <color_fragment>', '#include <color_fragment>\nfloat hair = floor(vHair.x + vHair.y * 1.5);\nif (vHair.y > 0.38 + 0.62 * strand(hair)) discard;\ndiffuseColor.rgb *= 0.66 + 0.5 * strand(hair + 3.0) + 0.1 * vHair.y;');
      }
      if (kind !== 'sand') return;
      // Every grain has its own tone and its own tilt; they stay where they are when the heap is scaled or carried about.
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGrain;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)) * 160.0;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGrain;\nvec3 grit(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 grain = grit(floor(vGrain));\nnormal = normalize(normal + (grain - 0.5) * 0.9);')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.72 + 0.24 * grit(floor(vGrain) + 7.0).x + 0.18 * grit(floor(vGrain * 0.41) + 3.0).y;');
    };
    m.customProgramCacheKey = () => 'glow' + kind;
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
