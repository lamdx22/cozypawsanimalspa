// The spines of a hedgehog: hard cones that stand in the coat, drawn once and not as shells. They have no state of their
// own. Every corner copies dust, soap and water from the skin next to it, so whatever washes the coat washes them as well.
import { BufferAttribute, type BufferGeometry, DynamicDrawUsage, Mesh, ShaderMaterial, Vector3, Vector4 } from 'three';
import { LIGHT_GLSL, FUR_BONES, MAX_SPOTS, type FurUniforms } from './fur';

export interface SpineModel {
  /** COLOR_0 darkens the second colour of the coat, the way it is on the face; its fourth is 0 at the root and 1 at the tip. */
  shape: BufferGeometry;
  /** For every corner the corner of the coat it stands next to. */
  beside: Uint32Array;
}

/** What is known about spines once their meshes are one. */
export function spinesOf(shape: BufferGeometry, fur: BufferGeometry): SpineModel {
  const p = shape.getAttribute('position').array, tag = shape.getAttribute('aBone').array, q = fur.getAttribute('position').array, bone = fur.getAttribute('aBone').array;
  const beside = new Uint32Array(p.length / 3);
  for (let i = 0; i < beside.length; i++) {
    let best = Infinity;
    // Every second corner of the coat is near enough: what is painted on it is soft.
    for (let k = 0, o = 0; o < q.length; k += 2, o += 6) {
      if (bone[k] !== tag[i]) continue;
      const d = (q[o] - p[i * 3]) ** 2 + (q[o + 1] - p[i * 3 + 1]) ** 2 + (q[o + 2] - p[i * 3 + 2]) ** 2;
      if (d < best) {
        best = d;
        beside[i] = k;
      }
    }
  }
  return { shape, beside };
}

/** The spine whose point comes closest to a place, on one bone: both ends in the rest pose. */
export function spineNear({ shape }: SpineModel, bone: number, at: Vector3): { root: Vector3; tip: Vector3 } | null {
  const pos = shape.getAttribute('position'), mask = shape.getAttribute('aMask'), tag = shape.getAttribute('aBone'), index = shape.index!, p = new Vector3();
  let tip = -1, best = Infinity;
  for (let i = 0; i < pos.count; i++) {
    if (tag.getX(i) !== bone || mask.getW(i) < 0.95) continue;
    const d = p.fromBufferAttribute(pos, i).distanceToSquared(at);
    if (d < best) {
      best = d;
      tip = i;
    }
  }
  if (tip < 0) return null;
  // All corners that hang together with that point are its cone; those at the bottom are its root.
  const mine = new Set([tip]);
  for (let grown = true; grown;) {
    grown = false;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2), n = (mine.has(a) ? 1 : 0) + (mine.has(b) ? 1 : 0) + (mine.has(c) ? 1 : 0);
      if (n === 0 || n === 3) continue;
      mine.add(a).add(b).add(c);
      grown = true;
    }
  }
  const root = new Vector3();
  let n = 0;
  for (const i of mine) if (mask.getW(i) < 0.05) {
    root.add(p.fromBufferAttribute(pos, i));
    n++;
  }
  return n ? { root: root.divideScalar(n), tip: new Vector3().fromBufferAttribute(pos, tip) } : null;
}

const vertex = /* glsl */ `
#define SPOTS ${MAX_SPOTS}
attribute float aBone;
attribute vec4 aMask;
attribute vec4 aBath;
uniform mat4 uBones[${FUR_BONES}];
uniform vec4 uSpot[SPOTS], uSpotAmt[SPOTS], uSpotCol[SPOTS];
uniform int uSpotCount;
uniform vec3 uSecond;
uniform float uBristle, uTime;
uniform vec4 uHat;             // rest place of a closed hat, its radius, 0 without one
uniform vec3 uHatIs;           // how high it is inside: in the middle, at the rim; how far it has come down
varying vec3 vRest, vN, vToEye, vCoat, vMudCol;
varying vec4 vBath;
varying vec2 vIs;              // root to tip, mud
void main() {
  mat4 bone = uBones[int(aBone + 0.5)];
  vec3 p = position;
  float mud = -1.0;
  vMudCol = vec3(0.0);
  for (int i = 0; i < SPOTS; i++) {
    if (i >= uSpotCount) break;
    vec4 a = uSpotAmt[i];
    float f = 1.0 - distance(p, uSpot[i].xyz) / uSpot[i].w - (1.0 - max(a.x, a.y)) * 1.35;
    if (max(a.x, a.y) > 0.0 && f > mud) {
      mud = f;
      vMudCol = uSpotCol[i].rgb;
    }
  }
  float foam = smoothstep(0.2, 0.75, aBath.y);
  // Foam sticks to them in a thick sleeve and leaves the points free.
  p += normal * (foam * 0.011 * smoothstep(1.0, 0.55, aMask.a) + smoothstep(-0.1, 0.2, mud) * 0.007);
  // On end: every point stands out further from the middle of the animal, and trembles.
  p += normalize(p - vec3(0.0, 0.52, 0.0)) * (uBristle * aMask.a * (0.055 + 0.012 * sin(uTime * 55.0 + p.x * 40.0 + p.y * 31.0)));
  // Under a hat they are pressed flat, or they would come out through it.
  if (uHatIs.z > 0.0) {
    float r = length(p.xz - uHat.xz) / uHat.w;
    p.y = mix(p.y, min(p.y, uHat.y + mix(uHatIs.x, uHatIs.y, min(r, 1.2)) + 0.4 * smoothstep(1.1, 1.6, r)), uHatIs.z);
  }
  vec4 w = bone * vec4(p, 1.0);
  vRest = position;
  vN = mat3(bone) * normal;
  vToEye = cameraPosition - w.xyz;
  vCoat = uSecond * aMask.rgb;
  vBath = aBath;
  vIs = vec2(aMask.a, mud);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragment = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uNoise;
uniform vec4 uMiss, uStain;
uniform float uTime;
varying vec3 vRest, vN, vToEye, vCoat, vMudCol;
varying vec4 vBath;
varying vec2 vIs;
${LIGHT_GLSL}
void main() {
  vec3 n = normalize(vN), v = normalize(vToEye), hv = normalize(uKeyDir + v);
  vec4 cloud = texture(uNoise, vRest * 2.1);
  float tip = vIs.x, wet = smoothstep(0.3, 0.55, vBath.z);
  // Dark between the roots.
  float ao = mix(0.5, 1.0, smoothstep(0.0, 0.45, tip));
  vec3 col = vCoat;
  col = mix(col, (uStain.a > 0.0 ? uStain.rgb : vec3(0.215, 0.135, 0.075)) * (0.75 + 0.5 * cloud.a), vBath.x * clamp(0.42 + (cloud.b - 0.42) * 1.9, uStain.a > 0.0 ? 0.7 : 0.2, 0.85));
  col = mix(col, col * mix(col, vec3(1.0), 0.36) * vec3(0.62, 0.68, 0.78), wet);
  float mud = smoothstep(0.0, 0.14, vIs.y + (cloud.b - 0.5) * 0.5);
  col = mix(col, vMudCol * (0.7 + 0.6 * cloud.a), mud);
  vec3 lit = col * petLight(n, ao, 0.4);
  float shine = clamp(dot(n, hv), 0.0, 1.0);
  lit += vec3(1.0, 0.95, 0.87) * (pow(shine, 26.0) * 0.16 * (1.0 - vBath.x) + pow(shine, 60.0) * 0.8 * wet) * ao * (1.0 - mud);
  lit += uRim * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0) * 0.14 * ao;
  // Soap in lumps, higher on one spine than on the next.
  float foam = smoothstep(0.2, 0.6, vBath.y) * (1.0 - mud) * smoothstep(1.02, 0.72, tip + (cloud.r - 0.5) * 0.5);
  vec3 suds = mix(vec3(0.68, 0.66, 0.90), vec3(1.0, 0.985, 1.0), 0.4 + 0.6 * cloud.r) * (petLight(normalize(n + (cloud.gba - 0.5) * 0.8), mix(0.7, 1.0, ao), 0.8) * 0.74 + 0.28);
  lit = mix(lit, suds, foam);
  if (uStain.a > 1.0) {
    float beat = 0.5 + 0.5 * sin(dot(vRest, vec3(3.0, -9.0, 0.0)) + uTime * 6.2832);
    lit = mix(lit, vec3(1.0, 0.6, 0.16), (uStain.a - 1.0) * vBath.x * (1.0 - mud) * 0.5 * beat * beat);
  }
  if (uMiss.w > 0.0) {
    float miss = max(max(uMiss.x * (1.0 - smoothstep(0.4, 0.52, vBath.y)), uMiss.y * smoothstep(0.2, 0.3, vBath.y)), uMiss.z * smoothstep(0.25, 0.5, wet)) * uMiss.w * (1.0 - mud);
    float band = 0.5 + 0.5 * sin(dot(vRest, vec3(3.0, -9.0, 0.0)) + uTime * 6.2832);
    lit = mix(lit, vec3(1.0, 0.6, 0.16), miss * (0.2 + 0.42 * band * band));
  }
  gl_FragColor = vec4(lit, 1.0);
  #include <colorspace_fragment>
}
`;

/** The spines of one pet. They share light, colours, bones and spots with its coat. */
export class Spines {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly bath: BufferAttribute;
  private readonly own: BufferAttribute;
  private readonly beside: Uint32Array;
  private readonly hat = { uHat: { value: new Vector4() }, uHatIs: { value: new Vector3() } };
  private seen = 0;
  /** 0..1 how far they stand on end. */
  readonly bristle = { value: 0 };

  constructor(model: SpineModel, uniforms: FurUniforms, bath: BufferAttribute) {
    this.bath = bath;
    this.beside = model.beside;
    this.own = new BufferAttribute(new Uint8Array(model.beside.length * 4), 4, true).setUsage(DynamicDrawUsage) as BufferAttribute;
    const g = model.shape.clone();
    g.userData.own = true;
    g.setAttribute('aBath', this.own);
    this.mesh = new Mesh(g, new ShaderMaterial({ uniforms: { ...(uniforms as unknown as ShaderMaterial['uniforms']), ...this.hat, uBristle: this.bristle }, vertexShader: vertex, fragmentShader: fragment }));
    this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = false;
  }

  /** Every frame: takes over what has been painted on the coat since the last one. */
  update(): void {
    if (this.bath.version === this.seen) return;
    this.seen = this.bath.version;
    const from = new Uint32Array(this.bath.array.buffer), to = new Uint32Array(this.own.array.buffer), { beside } = this;
    for (let i = 0; i < beside.length; i++) to[i] = from[beside[i]];
    this.own.needsUpdate = true;
  }

  /** A hat of this shape stands at a place of the rest pose; `down` is how much of the way to it is behind it. */
  cover(at: Vector3, [radius, middle, rim]: readonly [number, number, number], down: number): void {
    this.hat.uHat.value.set(at.x, at.y, at.z, radius);
    this.hat.uHatIs.value.set(middle, rim, down);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
