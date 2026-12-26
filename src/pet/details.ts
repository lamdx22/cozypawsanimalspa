// Eyes, nose, mouths, brows, lids and paw pads of a pet: one geometry, one draw call. Colours come from the
// materials in the GLB; the iris, lids and brows take theirs from the coat.
import { Color, Matrix4, ShaderMaterial, Vector2, Vector4 } from 'three';
import { LIGHT_GLSL, petLight } from './fur';
import { furNoise } from './noise';

export const MAX_BONES = 21;
/** Index of `eye_L` in BONES; `eye_R` follows it. */
const EYE_L = 14;

/** What `aKind.y` says about a vertex. */
export const Tint = { none: 0, iris: 1, lid: 2, brow: 3, glint: 4, lid2: 5, white: 6, coat: 7, skin: 8, tuft: 9, lash: 10 } as const;

const vertex = /* glsl */ `
#define BONES ${MAX_BONES}
attribute float aBone;
attribute vec3 aColor;
attribute vec2 aKind;   // gloss, tint
uniform mat4 uBones[BONES];
uniform vec3 uIris, uLid, uLid2, uBrow;
uniform vec3 uBase, uSecond, uAccent;
uniform vec2 uSoreEye;  // left, right
uniform vec4 uLidCoat;  // dust and water in the hair around the left eye, around the right one
uniform vec4 uLidDust;  // what the dust is, and how much of it a lid takes on
uniform vec2 uEyeL;     // bone of the left eye; the middle between both
uniform vec4 uLash;     // what a pale lash turns to, and how much of it
uniform float uShut;    // the lines of the smiling eyes are drawn this much nearer: turned over they do not follow the lid
varying vec3 vN, vV, vC;
varying vec2 vKind;
varying vec4 vLid;      // rest position on a lid with hair, how wet it is: 0 .. 1, none on all other parts: below 0
void main() {
  mat4 bone = uBones[int(aBone + 0.5)];
  vec4 w = bone * vec4(position, 1.0);
  if (uShut > 0.0 && aBone > uEyeL.x - 3.5 && aBone < uEyeL.x - 1.5) w.xyz += normalize(cameraPosition - w.xyz) * uShut;
  vN = mat3(bone) * normal;
  vV = cameraPosition - w.xyz;
  vC = aColor;
  if (aKind.y > 0.5 && aKind.y < 1.5) vC = uIris * aColor;
  else if (aKind.y > 1.5 && aKind.y < 2.5) vC = uLid * aColor;
  else if (aKind.y > 2.5 && aKind.y < 3.5) vC = uBrow;
  else if (aKind.y > 9.5) vC = mix(aColor, uLash.rgb, uLash.a);
  else if (aKind.y > 8.5) vC = uBrow;
  else if (aKind.y > 6.5) vC = mix(mix(uBase, uSecond, aColor.r), uAccent, aColor.g) * aColor.b; // a chin or a lower lid: the coat next to it
  else if (aKind.y > 5.5) vC = mix(aColor, vec3(0.95, 0.30, 0.31), 0.85 * (aBone < uEyeL.x + 0.5 ? uSoreEye.x : uSoreEye.y));
  else if (aKind.y > 4.5) vC = uLid2 * aColor;
  if ((aKind.y > 1.5 && aKind.y < 2.5) || (aKind.y > 4.5 && aKind.y < 5.5) || (aKind.y > 7.5 && aKind.y < 9.5)) {
    // A lid has no hair, but it goes with the coat around it: the same dust and the same dark water as in fur.ts.
    vec2 c = position.x > uEyeL.y ? uLidCoat.xy : uLidCoat.zw;
    vC = mix(vC, uLidDust.rgb, c.x * uLidDust.a);
    vC = mix(vC, vC * mix(vC, vec3(1.0), 0.36) * vec3(0.66, 0.72, 0.82) * 0.86, c.y);
  }
  vKind = aKind;
  bool lid = (aKind.y > 1.5 && aKind.y < 2.5) || (aKind.y > 4.5 && aKind.y < 5.5);
  vLid = vec4(position, lid ? (position.x > uEyeL.y ? uLidCoat.y : uLidCoat.w) : -9.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragment = /* glsl */ `
varying vec3 vN, vV, vC;
varying vec2 vKind;
varying vec4 vLid;
precision highp sampler3D;
uniform sampler3D uNoise;
uniform float uLidHair;
${LIGHT_GLSL}
void main() {
  vec3 dx = dFdx(vLid.xyz), dy = dFdy(vLid.xyz);
  if (vKind.y > 3.5 && vKind.y < 4.5) { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); return; }
  vec3 n = normalize(vN), v = normalize(vV);
  if (!gl_FrontFacing) n = -n;
  float gloss = vKind.x;
  vec3 col = vC;
  if (vLid.w > -0.5 && uLidHair > 0.0) {
    // The short hair of a lid, combed from the brow down to the lashes: next to a coat a smooth lid is a flat disc, most of all
    // a wet one. Water draws it into locks, each with a bright tip over the next one, and fine strands in them.
    vec3 s = mix(vec3(9.0, 3.6, 3.6), vec3(6.0, 2.2, 2.2), vLid.w), f = vec3(21.0, 5.0, 5.0), q = vLid.xyz + vec3(0.0, 0.014, 0.0);
    vec4 lock = textureGrad(uNoise, vLid.xyz * s, dx * s, dy * s);
    float tip = lock.r - textureGrad(uNoise, q * s, dx * s, dy * s).r, fine = textureGrad(uNoise, vLid.xyz * f, dx * f, dy * f).r;
    n = normalize(n + (vec3(lock.b, lock.a, 1.0 - 0.5 * (lock.b + lock.a)) - 0.5) * 0.35);
    col *= mix(0.9 + 0.12 * lock.r, 0.74 + 0.34 * lock.r, vLid.w) + mix(0.07, 0.15, vLid.w) * fine + clamp(tip, -0.3, 0.4) * mix(0.14, 0.34, vLid.w);
  }
  vec3 lit = col * petLight(n, 1.0, 0.45);
  vec3 h = normalize(uKeyDir + v);
  float spec = pow(clamp(dot(n, h), 0.0, 1.0), mix(14.0, 160.0, gloss));
  float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
  vec3 r = reflect(-v, n);
  float sky = smoothstep(0.1, 0.8, r.y) * 0.10 + fres * 0.35;
  lit += vec3(1.0, 0.96, 0.9) * (spec * gloss * 0.8 + sky * gloss);
  gl_FragColor = vec4(lit, 1.0);
  #include <colorspace_fragment>
}
`;

export interface DetailUniforms {
  uBones: { value: Matrix4[] };
  uIris: { value: Color };
  uLid: { value: Color };
  uLid2: { value: Color };
  uBrow: { value: Color };
  uBase: { value: Color };
  uSecond: { value: Color };
  uAccent: { value: Color };
  uSoreEye: { value: Vector2 };
  uLidCoat: { value: Vector4 };
  uLidDust: { value: Vector4 };
  uEyeL: { value: Vector2 };
  uLash: { value: Vector4 };
  uShut: { value: number };
  /** 0 for a pet with bare skin. */
  uLidHair: { value: number };
}

export function makeDetailMaterial(): ShaderMaterial & { uniforms: DetailUniforms } {
  return new ShaderMaterial({
    uniforms: {
      ...petLight,
      uBones: { value: Array.from({ length: MAX_BONES }, () => new Matrix4()) },
      uIris: { value: new Color('#3aa0e8') },
      uLid: { value: new Color('#ffffff') },
      uLid2: { value: new Color('#ffffff') },
      uBrow: { value: new Color('#6b4632') },
      uBase: { value: new Color('#ffffff') },
      uSecond: { value: new Color('#ffffff') },
      uAccent: { value: new Color('#ffffff') },
      uSoreEye: { value: new Vector2() },
      uLidCoat: { value: new Vector4(0, 0, 0, 0) },
      uLidDust: { value: new Vector4(0.215, 0.135, 0.075, 0.42) },
      uEyeL: { value: new Vector2(EYE_L, 0) },
      uLash: { value: new Vector4(0.037, 0.019, 0.017, 0) },
      uShut: { value: 0 },
      uLidHair: { value: 1 },
      uNoise: { value: furNoise() },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
  }) as unknown as ShaderMaterial & { uniforms: DetailUniforms };
}
