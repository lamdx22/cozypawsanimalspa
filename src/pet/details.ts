// Eyes, nose, mouths, brows, lids and paw pads of a pet: one geometry, one draw call. Colours come from the
// materials in the GLB; the iris, lids and brows take theirs from the coat.
import { Color, Matrix4, ShaderMaterial, Vector2, Vector4 } from 'three';
import { LIGHT_GLSL, petLight } from './fur';

export const MAX_BONES = 21;
/** Index of `eye_L` in BONES; `eye_R` follows it. */
const EYE_L = 10;

/** What `aKind.y` says about a vertex. */
export const Tint = { none: 0, iris: 1, lid: 2, brow: 3, glint: 4, lid2: 5, white: 6 } as const;

const vertex = /* glsl */ `
#define BONES ${MAX_BONES}
attribute float aBone;
attribute vec3 aColor;
attribute vec2 aKind;   // gloss, tint
uniform mat4 uBones[BONES];
uniform vec3 uIris, uLid, uLid2, uBrow;
uniform vec2 uSoreEye;  // left, right
uniform vec4 uLidCoat;  // dust and water in the hair around the left eye, around the right one
uniform float uEyeL;    // bone of the left eye
varying vec3 vN, vV, vC;
varying vec2 vKind;
void main() {
  mat4 bone = uBones[int(aBone + 0.5)];
  vec4 w = bone * vec4(position, 1.0);
  vN = mat3(bone) * normal;
  vV = cameraPosition - w.xyz;
  vC = aColor;
  if (aKind.y > 0.5 && aKind.y < 1.5) vC = uIris * aColor;
  else if (aKind.y > 1.5 && aKind.y < 2.5) vC = uLid;
  else if (aKind.y > 2.5 && aKind.y < 3.5) vC = uBrow;
  else if (aKind.y > 5.5) vC = mix(aColor, vec3(0.95, 0.30, 0.31), 0.85 * (aBone < uEyeL + 0.5 ? uSoreEye.x : uSoreEye.y));
  else if (aKind.y > 4.5) vC = uLid2;
  if ((aKind.y > 1.5 && aKind.y < 2.5) || (aKind.y > 4.5 && aKind.y < 5.5)) {
    // A lid has no hair, but it goes with the coat around it: the same dust and the same dark water as in fur.ts.
    vec2 c = aBone < uEyeL + 2.5 ? uLidCoat.xy : uLidCoat.zw;
    vC = mix(vC, vec3(0.215, 0.135, 0.075), c.x * 0.42);
    vC = mix(vC, vC * mix(vC, vec3(1.0), 0.36) * vec3(0.66, 0.72, 0.82) * 0.86, c.y);
  }
  vKind = aKind;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragment = /* glsl */ `
varying vec3 vN, vV, vC;
varying vec2 vKind;
${LIGHT_GLSL}
void main() {
  if (vKind.y > 3.5 && vKind.y < 4.5) { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); return; }
  vec3 n = normalize(vN), v = normalize(vV);
  if (!gl_FrontFacing) n = -n;
  float gloss = vKind.x;
  vec3 lit = vC * petLight(n, 1.0, 0.45);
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
  uSoreEye: { value: Vector2 };
  uLidCoat: { value: Vector4 };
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
      uSoreEye: { value: new Vector2() },
      uLidCoat: { value: new Vector4(0, 0, 0, 0) },
      uEyeL: { value: EYE_L },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
  }) as unknown as ShaderMaterial & { uniforms: DetailUniforms };
}
