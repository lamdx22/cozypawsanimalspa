// The magnifying glass: what is behind it on the screen, a little bigger.
import { FramebufferTexture, LinearFilter, ShaderMaterial, Vector2, Vector3 } from 'three';
import type { Mesh, WebGLRenderer } from 'three';
import type { Stage } from '../core/stage';

const SIZE = 512;
const ZOOM = 1.4;

export class Glass {
  readonly material: ShaderMaterial;
  private readonly shot = new FramebufferTexture(SIZE, SIZE);
  private readonly corner = new Vector2();
  private readonly v = new Vector3();

  constructor() {
    this.shot.minFilter = this.shot.magFilter = LinearFilter;
    this.shot.generateMipmaps = false;
    this.material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uShot: { value: this.shot }, uAt: { value: new Vector2() }, uCorner: { value: this.corner }, uFound: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uShot;
        uniform vec2 uAt, uCorner;
        uniform float uFound;
        varying vec2 vUv;
        void main() {
          vec2 q = vUv * 2.0 - 1.0;
          float r = length(q);
          vec2 d = (gl_FragCoord.xy - uAt) / (${ZOOM.toFixed(2)} * (1.0 - 0.18 * r * r * r));
          vec3 col = texture2D(uShot, (uAt + d - uCorner) / ${SIZE}.0).rgb;
          col = mix(col, vec3(0.82, 0.95, 1.0), 0.05 + 0.28 * smoothstep(0.82, 1.0, r));
          // A soft window reflected in the upper left.
          vec2 w = q - vec2(-0.42, 0.46);
          col += vec3(0.5) * smoothstep(0.24, 0.12, length(vec2(w.x + w.y * 0.5, w.y * 1.7))) * 0.45;
          col = mix(col, vec3(1.0, 0.93, 0.6), uFound * smoothstep(0.7, 1.0, r));
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
  }

  /** Puts the glass on the tool's lens. */
  mount(lens: Mesh, stage: Stage): void {
    lens.material = this.material;
    lens.renderOrder = 4;
    lens.onBeforeRender = (renderer: WebGLRenderer) => {
      const dpr = renderer.getPixelRatio();
      stage.toScreen(lens.getWorldPosition(this.v), this.v);
      const at = this.material.uniforms.uAt.value.set(this.v.x * stage.width * dpr, (1 - this.v.y) * stage.height * dpr);
      const w = stage.width * dpr, h = stage.height * dpr;
      // Stay inside the picture: outside it there is nothing to copy.
      this.corner.set(Math.max(0, Math.min(w - SIZE, Math.round(at.x - SIZE / 2))), Math.max(0, Math.min(h - SIZE, Math.round(at.y - SIZE / 2))));
      renderer.copyFramebufferToTexture(this.shot, this.corner);
    };
  }
}
