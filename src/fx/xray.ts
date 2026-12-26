// The X-ray: a blue screen on the tool, and friendly bones that are only drawn where the screen covers the pet.
import { CapsuleGeometry, Color, DoubleSide, Group, Mesh, MeshStandardMaterial, ShaderMaterial, TorusGeometry, Vector3, Vector4 } from 'three';
import type { BufferGeometry } from 'three';
import { BALANCE as B } from '../data/balance';
import { flatten, propGeometry } from '../core/props';
import type { Stage } from '../core/stage';
import { clamp, damp } from '../core/tween';
import type { Ailment } from '../pet/ailments';
import type { BoneId } from '../pet/model';
import type { Pet } from '../pet/pet';

/** The bone props are this long. */
const BONE = 0.34;
const LIMBS: BoneId[] = ['arm_L', 'arm_R', 'leg_L', 'leg_R'];
const V = new Vector3();
const W = new Vector3();

const boneMaterial = () => new ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  uniforms: { uClip: { value: new Vector4(0, 0, 0, 0) }, uAlpha: { value: 0 }, uTint: { value: new Color('#bfe6ff') }, uGlow: { value: 0 }, uCrack: { value: 0 }, uShade: { value: new Vector3() } },
  vertexShader: /* glsl */ `
    attribute vec3 color;
    varying vec3 vN, vC;
    void main() {
      vN = normalize(normalMatrix * normal);
      vC = color;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec4 uClip;    // centre and radius on the screen in device pixels, 1 when clipped
    uniform float uAlpha, uGlow, uCrack;
    uniform vec3 uTint, uShade; // uShade: no shadow is darker than this
    varying vec3 vN, vC;
    void main() {
      float a = uAlpha;
      if (uClip.w > 0.5) a *= smoothstep(uClip.z, uClip.z - 3.0, distance(gl_FragCoord.xy, uClip.xy));
      if (a < 0.01) discard;
      vec3 n = normalize(vN);
      float edge = pow(1.0 - abs(n.z), 1.5);
      // What is not white on the prop is the crack: keep its colour, it is the thing to look for.
      float odd = smoothstep(0.12, 0.35, max(vC.r, max(vC.g, vC.b)) - min(vC.r, min(vC.g, vC.b)));
      vec3 col = mix(uTint * max(uShade, vec3(0.72 + 0.35 * n.y + 0.5 * edge)), pow(vC, vec3(0.4545)) * 1.15, odd);
      gl_FragColor = vec4(mix(col, vec3(1.0, 0.86, 0.35), uGlow), min(1.0, mix(a * (0.82 + 0.18 * edge), 1.0, odd * uCrack)));
    }`,
});

export class XRay {
  /** The glass of the tool. */
  readonly screen = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLit: { value: new Float32Array(B.XRAY_DOTS) }, uFlash: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uFlash, uLit[${B.XRAY_DOTS}];
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        vec3 col = mix(vec3(0.10, 0.36, 0.66), vec3(0.03, 0.12, 0.34), smoothstep(0.0, 1.0, r));
        vec2 g = abs(fract(p * 4.0) - 0.5);
        col += vec3(0.10, 0.22, 0.34) * smoothstep(0.46, 0.5, max(g.x, g.y)) * 0.5;
        float scan = fract(p.y * 0.5 + uTime * 0.35);
        col += vec3(0.12, 0.30, 0.42) * smoothstep(0.9, 1.0, scan);
        // Five lights along the rim. The tool hangs upside down, so its lower rim is the top one on screen.
        float a = atan(-p.x, -p.y);
        for (int i = 0; i < ${B.XRAY_DOTS}; i++) {
          float at = (float(i) - ${((B.XRAY_DOTS - 1) / 2).toFixed(1)}) * 0.42;
          float d = max(abs(a - at) - 0.14, abs(r - 0.89) * 2.4 - 0.12);
          float on = smoothstep(0.03, 0.0, d);
          col = mix(col, mix(vec3(0.16, 0.34, 0.55), vec3(1.0, 0.86, 0.32), uLit[i]), on);
          col += vec3(0.7, 0.5, 0.1) * uLit[i] * smoothstep(0.22, 0.0, d) * 0.35;
        }
        col = mix(col, vec3(1.0, 0.95, 0.7), uFlash * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  private readonly inside = boneMaterial();
  private readonly ghost = boneMaterial();
  private readonly bones: Mesh[] = [];
  private readonly ghostBone = new Mesh(undefined, this.ghost);
  private ribs: BufferGeometry | null = null;
  private broken: Ailment | null = null;
  private on = 0;
  private want = 0;
  private t = 0;
  private healed = 0;
  /** The puzzle has the picture (play/film.ts). */
  private lent = false;

  constructor() {
    this.ghostBone.renderOrder = 3;
    this.ghostBone.visible = this.ghostBone.frustumCulled = false;
    this.ghost.uniforms.uTint.value.setRGB(1.06, 0.99, 0.86);
    this.ghost.uniforms.uShade.value.set(0.9, 0.8, 0.66);
  }

  /** Lays the bones into a pet, once per level. */
  fit(pet: Pet, broken: Ailment | null): void {
    this.clear();
    this.broken = broken;
    const add = (bone: BoneId, geo: BufferGeometry, at: Vector3, dir: Vector3, size: number) => {
      const m = new Mesh(geo, this.inside);
      m.renderOrder = 4;
      m.visible = m.frustumCulled = false;
      this.lay(m, pet, bone, at, dir, size);
      this.bones.push(m);
    };
    for (const id of LIMBS) {
      const l = pet.limb(id), mine = broken?.limb?.bone === id;
      const k = mine ? broken!.crackAt : 0.52;
      add(id, propGeometry(mine ? 'bone_crack' : 'bone_ok'), V.copy(l.from).addScaledVector(l.axis, l.length * k), l.axis, (l.length * 0.76) / BONE);
    }
    const box = pet.bounds('body');
    add('body', (this.ribs ??= ribs()), box.getCenter(new Vector3()).setY(box.min.y + (box.max.y - box.min.y) * 0.56), new Vector3(0, -1, 0), (box.max.x - box.min.x) * 0.92);
    if (broken?.limb) {
      const l = broken.limb;
      this.ghostBone.geometry = propGeometry('bone_crack');
      this.lay(this.ghostBone, pet, l.bone, V.copy(l.from).addScaledVector(l.axis, l.length * broken.crackAt), l.axis, (l.length * 0.76) / BONE);
    }
  }

  private lay(m: Mesh, pet: Pet, bone: BoneId, at: Vector3, dir: Vector3, size: number): void {
    const inv = pet.boneInverse(bone);
    pet.skel.bones[bone].add(m);
    m.position.copy(at).applyMatrix4(inv);
    m.quaternion.setFromUnitVectors(W.set(0, -1, 0), dir.clone().transformDirection(inv));
    m.scale.setScalar(size);
  }

  clear(): void {
    for (const m of this.bones) m.removeFromParent();
    this.bones.length = 0;
    this.ghostBone.removeFromParent();
    this.ghostBone.visible = false;
    this.broken = null;
    this.lent = false;
    this.on = this.want = this.healed = 0;
  }

  /** The screen is over the pet this frame: centre in the world, radius in world units. */
  look(stage: Stage, at: Vector3, radius: number, marks: readonly { done: boolean; t: number }[] | null): void {
    this.want = 1;
    stage.toScreen(at, V);
    const dpr = stage.renderer.getPixelRatio();
    this.inside.uniforms.uClip.value.set(V.x * stage.width * dpr, (1 - V.y) * stage.height * dpr, radius * stage.pxPerUnit(at) * dpr, 1);
    const lit = this.screen.uniforms.uLit.value as Float32Array;
    for (let i = 0; i < lit.length; i++) lit[i] = marks?.[i] ? (marks[i].done ? 1 : marks[i].t * 0.4) : 0;
  }

  /** The crack is found: the screen and the bone flash twice. */
  found(): void {
    this.screen.uniforms.uFlash.value = 1;
  }

  /** The bone is put together on a picture of its own: until it comes back nothing shows through the coat. */
  lend(): void {
    this.lent = true;
  }

  /** It is whole again, and only needs the cast. */
  takeBack(): void {
    this.lent = false;
    const cracked = propGeometry('bone_crack'), whole = propGeometry('bone_ok');
    for (const m of [...this.bones, this.ghostBone]) if (m.geometry === cracked) m.geometry = whole;
    this.healed = 1.4;
  }

  /** The cast is on: the bone shows itself whole for a moment. */
  mend(): void {
    this.healed = 1.4;
    this.ghostBone.geometry = propGeometry('bone_ok');
  }

  update(dt: number): void {
    this.t += dt;
    this.on += (this.want - this.on) * damp(this.want ? 18 : 12, dt);
    this.want = 0;
    const u = this.screen.uniforms;
    u.uTime.value = this.t;
    u.uFlash.value = Math.max(0, u.uFlash.value - dt * 1.6);
    this.inside.uniforms.uAlpha.value = this.on;
    this.inside.uniforms.uGlow.value = u.uFlash.value > 0 ? Math.max(0, Math.sin(u.uFlash.value * Math.PI * 4)) * 0.7 : 0;
    for (const m of this.bones) m.visible = this.on > 0.03;
    // A hint of the crack stays visible through the coat until the cast is on.
    this.healed = Math.max(0, this.healed - dt);
    const g = this.ghost.uniforms, pulse = 0.5 + 0.5 * Math.sin(this.t * 3.4);
    const alpha = this.lent ? 0 : this.broken?.stage === 'cracked' ? (this.on < 0.1 ? 1.06 + 0.12 * pulse : 0) // any thinner and the dark fur behind turns it to stone
      : this.healed > 0 ? clamp(Math.sin((this.healed / 1.4) * Math.PI) * 1.3) * 0.9 : 0;
    g.uAlpha.value = alpha;
    g.uCrack.value = this.healed > 0 ? 0 : 0.55 + 0.45 * pulse;
    g.uGlow.value = this.healed > 0 ? 0.35 : 0.1 * pulse;
    this.ghostBone.visible = alpha > 0.01;
  }
}

/** A little rib cage, one unit wide. */
function ribs(): BufferGeometry {
  const g = new Group(), white = new MeshStandardMaterial({ color: '#ffffff', side: DoubleSide });
  const add = (geo: BufferGeometry, x: number, y: number, rz: number) => {
    const m = new Mesh(geo, white);
    m.position.set(x, y, 0);
    m.rotation.z = rz;
    g.add(m);
  };
  add(new CapsuleGeometry(0.035, 0.62, 6, 10), 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const r = 0.2 + Math.sin(0.7 + i * 0.6) * 0.13;
    for (const s of [-1, 1]) add(new TorusGeometry(r, 0.026, 7, 18, 2.2), 0, 0.2 - i * 0.14 - r * 0.42, s > 0 ? -0.75 : 1.69);
  }
  return flatten(g);
}
