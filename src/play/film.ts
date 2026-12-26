// The broken bone: on the leg its pieces would be smaller than a fingertip, so the X-ray picture itself comes out of the leg, big,
// and the bone is put together on it. Whole, it goes back in.
import { Color, ExtrudeGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, ShaderMaterial, Shape, ShapeGeometry, Vector3 } from 'three';
import { propGeometry, propPlace } from '../core/props';
import type { Ailment } from '../pet/ailments';
import type { Care } from '../tools/types';
import { Chip, Grown } from './grown';
import type { Lay } from './jigsaw';

/** The picture round the bone, in the space of the bone: half its width and height, the frame, and how round the corners are. */
const HALF_W = 0.3, HALF_H = 0.152, FRAME = 0.02, ROUND = 0.05;
/** The bone lies so high over the picture; how long it is, and how much of the leg it takes (fx/xray.ts draws it so). */
const HIGH = 0.034, LONG = 0.48, SHARE = 0.76;
/** In front of the pet: held upright, held sideways. */
const UPRIGHT = { y: 0.3, size: 1.5 }, LYING = { y: 0.32, size: 1.7 }, FAR = 0.62;
const TILT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.12);

const X = new Vector3();
const Y = new Vector3();
const Z = new Vector3();
const M = new Matrix4();

function card(w: number, h: number, r: number): Shape {
  const s = new Shape();
  s.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  return s;
}

/** The prop stands upright; on the picture it lies, its foot to the left. */
const lying = (name: string): Chip => {
  const at = propPlace(name);
  return new Chip(name, propGeometry(name).clone().rotateZ(-Math.PI / 2), new Vector3(at.y, -at.x, HIGH), 0.004);
};

export class Film extends Grown {
  readonly board = '#79c4e8';
  readonly lay: readonly [Lay, Lay] = [{ size: 1.5, top: -0.3, low: -0.6 }, { size: 1.4, top: -0.2, low: -0.44 }];
  readonly heals = { sec: 1.7, joy: 0.3, free: 0 };
  protected readonly back = 0.5;
  private readonly c: Care;
  private readonly a: Ailment;
  private readonly glass: ShaderMaterial;
  private readonly made: { dispose(): void }[];
  private given = false;

  constructor(c: Care, a: Ailment, names: readonly string[]) {
    super(c.stage.scene, names.map(lying), new Color('#7fc3ee'), new Color('#ffc53d'));
    this.c = c;
    this.a = a;
    this.glass = new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime, uFlash;
        varying vec2 vAt;
        void main() {
          vec2 p = vAt / vec2(${HALF_W}, ${HALF_H});
          vec3 col = mix(vec3(0.09, 0.31, 0.58), vec3(0.03, 0.12, 0.34), smoothstep(0.2, 1.3, length(p)));
          vec2 g = abs(fract(vAt * 13.0) - 0.5);
          col += vec3(0.05, 0.12, 0.2) * smoothstep(0.45, 0.5, max(g.x, g.y)) * 0.6;
          // The leg around the bone, soft as flesh is on such a picture
          vec2 q = vec2(max(abs(vAt.x) - 0.2, 0.0), vAt.y);
          col += vec3(0.07, 0.16, 0.24) * smoothstep(0.142, 0.118, length(q));
          col += vec3(0.10, 0.24, 0.34) * smoothstep(0.93, 1.0, fract(p.x * 0.4 - uTime * 0.22));
          col = mix(col, vec3(0.62, 0.88, 1.0), uFlash * 0.7);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const plate = new ExtrudeGeometry(card(HALF_W + FRAME, HALF_H + FRAME, ROUND + FRAME), { depth: 0.02, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -0.0275);
    const frame = new MeshStandardMaterial({ color: '#f4fbff', roughness: 0.45 }), pane = new ShapeGeometry(card(HALF_W, HALF_H, ROUND), 8);
    this.made = [plate, frame, pane, this.glass];
    this.group.add(new Mesh(plate, frame), new Mesh(pane, this.glass));
    c.xray.lend();
  }

  protected get shown(): boolean {
    return this.out > 0;
  }

  protected home(at: Vector3, turn: Quaternion): number {
    const { a, c } = this, l = a.limb!;
    X.subVectors(a.limbAt(c.pet, 1, X), a.limbAt(c.pet, 0, Y)).normalize();
    Z.set(0, 0, 1).addScaledVector(X, -X.z).normalize();
    turn.setFromRotationMatrix(M.makeBasis(X, Y.crossVectors(Z, X), Z));
    a.limbAt(c.pet, a.crackAt, at).z += 0.12;
    return (l.length * SHARE) / LONG;
  }

  protected front(at: Vector3, turn: Quaternion): number {
    const lay = this.c.stage.landscape ? LYING : UPRIGHT;
    at.set(0, lay.y, FAR);
    turn.copy(TILT);
    return lay.size;
  }

  top(lying: boolean): number {
    const { y, size } = lying ? LYING : UPRIGHT;
    return y + (HALF_H + FRAME) * size + 0.05;
  }

  move(dt: number, out: boolean, whole: number): void {
    super.move(dt, out, whole);
    this.glass.uniforms.uTime.value += dt;
  }

  mend(k: number): void {
    const on = Math.sin(Math.min(1, k / 0.5) * Math.PI);
    this.glass.uniforms.uFlash.value = on;
    for (const b of this.bodies) {
      b.lit(on * 0.7);
      if (this.out <= 0) b.show(false);
    }
    if (this.given || k < this.back || this.out > 0) return;
    this.given = true;
    this.c.xray.takeBack();
  }

  dispose(): void {
    super.dispose();
    for (const m of this.made) m.dispose();
    for (const b of this.bodies) b.mesh.geometry.dispose();
  }
}
