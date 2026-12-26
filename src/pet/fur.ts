// Shell fur. All fur parts of a pet are one geometry drawn with one instanced call: instance i is shell i, and each
// vertex follows the matrix of its bone. Shells go from skin to tip, so alpha blending is already in the right order
// and the tips stay soft without any sorting.
import { Color, Matrix4, NormalBlending, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import type { BufferGeometry, Data3DTexture, DataArrayTexture } from 'three';
import { SHEAR_LANES } from '../data/fleece';
import { curls, definesOf, HIDE_FRAGMENT, HIDE_VERTEX } from './hide';
import { furNoise } from './noise';
import { MAX_WOUNDS, type WoundUniforms } from './wound';

export const FUR_BONES = 13;
/** Index of `head` in BONES. */
const HEAD = 6;
export const MAX_SPOTS = 16;

/** Light shared by the fur and the face details, so both sit in the same room. */
export const petLight = {
  uKeyDir: { value: new Vector3(0.58, 0.62, 0.53).normalize() },
  uKeyCol: { value: new Color(0.66, 0.56, 0.44) },
  uSky: { value: new Color(0.44, 0.40, 0.42) },
  uGround: { value: new Color(0.42, 0.25, 0.23) },
  uRim: { value: new Color(1.0, 0.72, 0.6) },
};

export const LIGHT_GLSL = /* glsl */ `
uniform vec3 uKeyDir, uKeyCol, uSky, uGround, uRim;
vec3 petLight(vec3 n, float ao, float wrap) {
  float k = clamp((dot(n, uKeyDir) + wrap) / (1.0 + wrap), 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5);
  float fill = clamp(n.z, 0.0, 1.0) * 0.12; // the open side of the room, behind the camera
  return amb * (ao * ao * 0.6 + ao * 0.4) + uKeyCol * k * mix(ao, 1.0, 0.35) + fill * ao;
}
`;

/** Numbers of a plush coat. The other kinds bring their own: see pet/hide.ts. */
const PLUSH = /* glsl */ `
#ifndef HIDE
#define TUFTS 2.1
#define HAIRS uDensity
#define TUFTY 0.35
#define FOAM_TO 0.52
#define FOAM_UP 2.0
#define SOAKED vec3(0.66, 0.72, 0.82)
#else
#define SOAKED vec3(0.69, 0.72, 0.77)
#endif
#ifndef WET_LOCKS
#define WET_LOCKS vec3(0.62, 0.17, 0.62)
#endif
#ifndef EDGE
#define EDGE 0.22
#endif
#ifndef LOCKED
#define LOCKED 0.85
#endif
#ifndef SOAKS
#define SOAKS 1.0
#endif
#ifndef STRANDS
#define STRANDS uNoise
#endif
#ifndef STRAND
#define STRAND vRest
#define STRAND_X dx
#define STRAND_Y dy
#endif
`;

/** What a coat can have on it besides hair. A pet's shader is built from the parts it needs (pet.use): all of them at once
 * cost every pixel of every shell, also where there is nothing to see of them.
 * WOUND  scrapes, claw marks, rashes      DIRT  dust, mud, baked-on dirt, soap, water      KNOT  matted hair
 * CAST   a plaster bandage                 TRIM  hair that has been cut, or calls for it */
export type Part = 'WOUND' | 'DIRT' | 'KNOT' | 'CAST' | 'TRIM';

const vertex = /* glsl */ `
#define BONES ${FUR_BONES}
#define HEAD ${HEAD}
#define SHUT ${FUR_BONES - 2.5}
#define SPOTS ${MAX_SPOTS}
#define WOUNDS ${MAX_WOUNDS}
${PLUSH}
attribute float aBone;
attribute vec4 aMask;
attribute vec4 aBath;          // dust, soap, wet, fluff: see pet/bath.ts
attribute float aWound;        // the wound nearest on this part, -1 none: see pet/wound.ts
attribute vec4 aNap;           // pressed flat, combed, may be soaped, foam height: see pet/nap.ts
uniform mat4 uBones[BONES];
uniform vec4 uSpot[SPOTS];     // rest position, radius
uniform vec4 uSpotAmt[SPOTS];  // mud, crust, tangle, sore
uniform vec4 uSpotCol[SPOTS];  // what mud and crust are made of, 1 where that matters
uniform int uSpotCount;
uniform vec4 uWoundAt[WOUNDS]; // rest position
uniform vec4 uWoundX[WOUNDS];
uniform vec4 uWoundN[WOUNDS];
uniform vec4 uWoundIs[WOUNDS];
uniform float uShells, uMaxLen, uTime;
#if defined(TRIM) && defined(SHORN)
uniform vec4 uTuft[${SHEAR_LANES.length}];     // where the clippers may start: rest position, how far it is up
#endif
uniform vec4 uWind;            // world direction, strength
uniform vec4 uWindAt;          // world point, radius
uniform vec4 uLens;            // magnifier: rest point, radius
uniform vec4 uCastA;           // cast: rest point of the shoulder, bone (-1 none)
uniform vec4 uCastB;           // axis, length of the limb
uniform vec3 uCast;            // from, to (0 shoulder .. 1 paw), how much is wrapped
uniform vec4 uBelly;           // rest point, swell
#ifdef DIRT
uniform float uAsk[BONES];     // how much each part calls for a wash it did not get: 0 not at all, 1 like all bare hair, 2 most, 3 its bare skin too, 4 what is done already as well
uniform vec2 uAskChin;         // the same for the head below this height
#endif
varying vec3 vRest, vNormalW, vToEye;
varying vec4 vMask;
varying vec4 vState;           // mud field, wet, tangle, shell
#ifdef DIRT
varying vec4 vBath;            // dust, soap, crust field, crust amount
#endif
varying vec4 vMore;            // sore, way to the gauze of a cast, calls for a wash, lens
#ifdef DIRT
varying vec3 vStain;
#endif
varying float vLen;
#ifdef DIRT
flat varying ivec2 vPatch;     // which spot is the mud here, which one the crust, -1 none
flat varying vec3 vMudCol, vCrustCol; // looked up here: an array read for every pixel is dear
#endif
#ifdef WOUND
flat varying int vWound;
#endif
#ifdef TRIM
varying vec2 vCall;            // left out by the clippers; the tuft where they may start
#ifdef SHORN
varying vec4 vBody;            // the body under the wool, where its wounds are, and how much of it has come to light
#endif
#endif
${HIDE_VERTEX}
void main() {
  float t = uShells > 0.0 ? float(gl_InstanceID) / uShells : 0.0;
  int id = int(aBone + 0.5);
  mat4 bone = uBones[id];
  vec3 p = position;
  vec3 n = normal;
  vec3 body = p;
  float open = 1.0;
#if defined(TRIM) && defined(SHORN)
  float sunk = length(aShorn);
  body += aShorn;
  open = mix(1.0, smoothstep(0.3, 0.8, aTrim.x), smoothstep(0.0, 0.01, sunk));
  vBody = vec4(body, open);
#endif

  float mud = -1.0, tangle = 0.0, sore = 0.0, crust = -1.0, crustAmt = 0.0, stain = 0.0;
  float nextMud = -9.0, nextCrust = -9.0;
  ivec2 patchNo = ivec2(-1);
  vec3 tint = vec3(0.66, 0.47, 0.31); // plain dust in the soap
  for (int i = 0; i < SPOTS; i++) {
    if (i >= uSpotCount) break;
    float f = 1.0 - distance(body, uSpot[i].xyz) / uSpot[i].w;
    vec4 a = uSpotAmt[i], c = uSpotCol[i];
    float m = f - (1.0 - a.x) * 1.35;
    if (a.x > 0.0 && m > nextMud) { nextMud = m; patchNo.x = i; }
    if (a.y > 0.0 && f > nextCrust) { nextCrust = f; crustAmt = a.y; patchNo.y = i; }
    if (f < -0.6) continue;
    if (c.a > 0.0 && f + 0.6 > stain) {
      // The soap around it takes on its colour, also after it is gone.
      stain = f + 0.6;
      vec3 pure = c.rgb / max(0.02, max(c.r, max(c.g, c.b)));
      tint = mix(tint, mix(vec3(1.0), pure, 0.62) * (0.42 + 0.5 * sqrt(max(c.r, max(c.g, c.b)))), min(1.0, stain * 2.5));
    }
    tangle = max(tangle, a.z * smoothstep(-0.12, 0.22, f));
    sore = max(sore, a.w * open * smoothstep(-0.3, 0.75, f));
  }
#ifdef WOUND
  vWound = int(floor(aWound + 0.5));
#endif
  mud = max(mud, nextMud);
  crust = max(crust, nextCrust);
  tangle *= 1.0 - aNap.y;
  float muddy = smoothstep(-0.1, 0.25, mud);
  float caked = smoothstep(-0.05, 0.2, crust) * smoothstep(0.0, 0.35, crustAmt);

  // Eyes, nose, mouth and the inside of the ears stay bare. Thick dirt shows through the soap.
  // Half dry is no state of its own: a lock is dark and clumped until the dryer has really been there (REST in pet/bath.ts).
  float wet = smoothstep(0.3, 0.55, aBath.z);
  float soap = aBath.y * aNap.z * (1.0 - muddy) * (1.0 - caked);
  float foam = smoothstep(0.15, 0.8, soap);
  // Foam slopes down towards heavy dirt, or it would hide its lower edge.
  float high = aNap.w * (1.0 - max(smoothstep(-0.8, -0.1, nextMud), smoothstep(-0.8, -0.1, nextCrust)));

  float plaster = 0.0, outside = 9.0;
  if (uCast.z > 0.0 && uCastA.w >= 0.0 && abs(aBone - uCastA.w) < 0.5) {
    float along = dot(p - uCastA.xyz, uCastB.xyz) / uCastB.w;
    float low = max(uCast.x, uCast.y - (uCast.y - uCast.x) * uCast.z);
    outside = max(low - along, along - uCast.y) * uCastB.w; // how far this hair is from the gauze, negative under it
    plaster = smoothstep(0.014, -0.012, outside);
  }
  float lens = uLens.w > 0.0 ? smoothstep(uLens.w, uLens.w * 0.72, distance(p, uLens.xyz)) : 0.0;

  float len = aMask.a;
  vec3 root = p; // where the hair stands; everything painted on the coat keeps to the rest pose
#ifdef TRIM
  len = mix(len, min(len, 0.25), aTrim.x);
  vTrim = aTrim.x;
  vCall = vec2(aTrim.y, 0.0);
#ifdef SHORN
  // Wool is most of the body: cut, the skin goes in to where the animal really is.
  root += aShorn * aTrim.x;
  // Where the clippers may start, a tuft swells, stands up and nods.
  for (int i = 0; i < ${SHEAR_LANES.length}; i++) {
    vec3 out_ = p - uTuft[i].xyz;
    float f = max(0.0, 1.0 - dot(out_, out_) / 0.0225), up = f * f * uTuft[i].w * (1.0 - aTrim.x), nod = uTime * 4.4 + float(i) * 1.7;
    root += (out_ * 0.6 + vec3(0.04 * sin(nod), 0.06 + 0.03 * sin(nod * 2.0), 0.03)) * up;
    vCall.y = max(vCall.y, up);
  }
#ifdef CURLY
  n = normalize(mix(n, -aShorn / max(sunk, 1e-4), smoothstep(0.0, 0.01, sunk) * smoothstep(0.2, 0.9, aTrim.x)));
#endif
#endif
#endif
  float grow = len * (1.0 - muddy) * (1.0 - 0.56 * wet) * (1.0 - 0.45 * tangle) * (1.0 + 0.6 * aBath.w) * (1.0 - 0.1 * aBath.x);
  grow *= (1.0 - foam) * (1.0 - caked * 0.68) * (1.0 - plaster) * (1.0 - 0.86 * lens) * (1.0 - 0.95 * aNap.x);
  vLen = grow;

  // Hair is not a hedgehog: cowlicks swirl it, gravity bends it, tangles throw it about.
  vec3 swirl = sin(p.yzx * 9.0 + sin(p.zxy * 6.0 + 1.7) * 2.0);
  vec3 knot = sin(p.zxy * 47.0 + sin(p.yzx * 31.0) * 2.4);
  vec3 bend = swirl * 0.34 + vec3(0.0, -0.42, 0.0) * (1.0 + wet * 1.6);
#ifdef HIDE
  vec3 lean, flow;
  float rise;
  grow_(p, n, swirl, wet, bend, lean, rise, flow);
  lean *= 1.0 - tangle;
#endif
  bend = mix(bend, knot * 0.85, tangle);
#ifdef WOUND
  if (vWound >= 0 && uWoundIs[vWound].z > 0.0) {
    // Around a graze the hair is parted, most of all above it, or it would hang down over the sore skin.
    vec3 off = body - uWoundAt[vWound].xyz;
    off -= n * dot(off, n);
    float r = length(off) * uWoundX[vWound].w, part = uWoundN[vWound].w * open * smoothstep(1.3, 0.75, r);
    vec3 away = off / max(1e-4, length(off));
    float above = smoothstep(-0.2, 0.7, away.y) * smoothstep(0.1, 0.4, r);
    bend = mix(bend, away * 0.62, part * mix(0.5, 1.0, above));
    grow *= 1.0 - part * (0.12 + 0.3 * above);
#ifdef HIDE
    lean *= 1.0 - part;
#endif
  }
#ifdef LONG
  // Long hair would hang right across dots and marks.
  else if (vWound >= 0) grow *= 1.0 - 0.62 * uWoundN[vWound].w * smoothstep(1.35, 0.85, distance(p, uWoundAt[vWound].xyz) * uWoundX[vWound].w);
#endif
#endif
#ifdef HIDE
  vec3 q = root + (n * mix(rise, 1.0, tangle) * t + lean * t + (bend - n * dot(bend, n) * mix(0.6, 1.0, tangle)) * t * t) * grow * uMaxLen * LONGER;
#else
  vec3 q = root + (n * t + (bend - n * dot(bend, n) * mix(0.6, 1.0, tangle)) * t * t) * grow * uMaxLen;
#endif

  // Whipped soap rises off the skin in soft heaps; crust, plaster and a sore tummy push out a little too.
  float heap = 0.5 + 0.5 * sin(p.x * 31.0 + sin(p.y * 23.0) * 1.7) * sin(p.y * 27.0 + sin(p.z * 25.0 + p.x * 9.0) * 1.9);
  q += n * (foam * (0.004 + high * (0.016 + 0.034 * heap)) + caked * 0.014 + plaster * 0.02);
  // Matted hair stands up in a lumpy heap.
  q += n * tangle * (1.0 - foam) * high * (0.006 + 0.018 * heap);
  // Mud is a thick lump that slumps a little, not a stain.
  q += (n * (0.5 + 0.5 * heap) + vec3(0.0, -0.25, 0.0)) * muddy * 0.036;
  // Shells with no hair left sink below the skin, where the depth test drops them. (Throwing single corners off the
  // screen instead would tear their neighbours into spikes.) Under soap the lower half of them carries the bubbles.
  if (t > 0.0 && grow < 0.03) q = foam > 0.4 && t < FOAM_TO ? q + n * t * FOAM_UP * 0.03 * (0.08 + 0.92 * high) : root - n * 0.02;
  if (uBelly.w != 0.0) {
    vec3 d = p - uBelly.xyz;
    q += n * uBelly.w * exp(-dot(d, d) * 26.0);
  }

  vec4 w = bone * vec4(q, 1.0);
  vec3 wn = normalize(mat3(bone) * n);
  if (uWind.w > 0.0) {
    vec3 d = w.xyz - uWindAt.xyz;
    float near = exp(-dot(d, d) / (uWindAt.w * uWindAt.w));
    float flutter = 0.75 + 0.45 * sin(uTime * 31.0 + dot(p, vec3(39.0, 27.0, 33.0))) + 0.2 * sin(uTime * 53.0 + p.y * 60.0);
    vec3 push = uWind.xyz - wn * dot(uWind.xyz, wn) * 0.75;
    w.xyz += push * uWind.w * near * flutter * t * t * len * (1.0 - foam) * uMaxLen * 1.7;
  }
  vRest = p;
  vNormalW = wn;
  vMask = aMask;
#ifdef TRIM
  vMask.b = mix(vMask.b, 1.0, 0.6 * aTrim.x); // no locks left to throw shade
#endif
#ifdef HIDE
#ifdef SKIN
  vFlow = vec4(aBath.w, 0.0, 0.0, aNap.z); // a shell has no hair to fluff up: there it says how dull it is
#else
  vFlow = vec4(mat3(bone) * flow, aBone > SHUT ? 1.0 : smoothstep(0.0, 0.1, aMask.a)); // no hair grows under the line of a shut eye, but dust lies there
#endif
#endif
  vState = vec4(mud, wet, tangle, t);
#ifdef DIRT
  vBath = vec4(aBath.x, soap, crust, crustAmt);
  vPatch = patchNo;
  vMudCol = uSpotCol[max(0, patchNo.x)].rgb;
  vCrustCol = uSpotCol[max(0, patchNo.y)].rgb;
  vStain = tint;
#endif
  vMore = vec4(sore, outside, 0.0, lens);
#ifdef DIRT
  vMore.z = id == HEAD && p.y < uAskChin.y ? uAskChin.x : uAsk[id];
#endif
  vToEye = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragment = /* glsl */ `
#define SPOTS ${MAX_SPOTS}
#define WOUNDS ${MAX_WOUNDS}
${PLUSH}
precision highp sampler3D;
precision highp sampler2DArray;
uniform sampler3D uNoise;
uniform vec3 uBase, uSecond, uAccent;
uniform float uDensity, uShells, uTime;
uniform vec4 uMiss;            // how much bare, soapy and wet hair calls for attention; the beat
uniform vec4 uDust;            // what a dirty coat is dusty with; w 1: a stain that is grains lying on the hair, 0: it has soaked in
uniform vec4 uStain;           // what the dust is on a pet with one dirty part (pet/stain.ts); 0 there is none, 1..2 how much it calls to be washed off
varying vec3 vRest, vNormalW, vToEye;
varying vec4 vMask;
varying vec4 vState;
varying vec4 vMore;
varying float vLen;
#ifdef DIRT
varying vec4 vBath;
varying vec3 vStain;
flat varying ivec2 vPatch;
flat varying vec3 vMudCol, vCrustCol;
uniform vec4 uSpot[SPOTS], uSpotAmt[SPOTS];
#endif
#ifdef TRIM
varying vec2 vCall;
#ifdef SHORN
varying vec4 vBody;
#endif
#endif
#ifdef WOUND
flat varying int vWound;
uniform sampler2DArray uWoundMap;  // see pet/wound.ts: red marks, sore skin, thin hair, grit
uniform sampler2DArray uWoundLeft; // how much of the grit, or of the itch, is left
uniform vec4 uWoundAt[WOUNDS];     // rest position, how far up the map is painted
uniform vec4 uWoundX[WOUNDS];      // along the wound, 1 / its reach
uniform vec4 uWoundN[WOUNDS];      // out of the skin, how much of it shows
uniform vec4 uWoundW[WOUNDS];      // the way it lies, in the world
uniform vec4 uWoundIs[WOUNDS];     // a rash, cleaned, a graze, how far across the map is painted
#endif
${LIGHT_GLSL}

float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
${HIDE_FRAGMENT}
#ifdef DIRT
// Whipped soap: big soft bubbles with small ones between them, pearly in the shade.
vec3 suds(vec3 n, vec3 v, vec3 hv, float ao, float cloud, vec3 dx, vec3 dy) {
  const float D1 = 2.5, D2 = 6.3;
  vec3 e1 = normalize(cross(n, vec3(0.12, 1.0, 0.07))) * 0.006, e2 = cross(n, e1);
  vec4 big = textureGrad(uNoise, vRest * D1, dx * D1, dy * D1);
  float g1 = textureGrad(uNoise, (vRest + e1) * D1, dx * D1, dy * D1).r - big.r, g2 = textureGrad(uNoise, (vRest + e2) * D1, dx * D1, dy * D1).r - big.r;
  vec4 fine = textureGrad(uNoise, vRest * D2 + 0.4, dx * D2, dy * D2);
  vec3 nf = normalize(n - (e1 * g1 + e2 * g2) * 62.0 + (vec3(fine.g, fine.b, fine.a) - 0.5) * 0.3 * (1.0 - big.r));
  float dome = smoothstep(0.0, 0.75, big.r * 0.7 + fine.r * 0.3);
  vec3 soapCol = mix(vec3(0.68, 0.66, 0.90), vec3(1.0, 0.985, 1.0), dome * 0.7 + 0.3);
  soapCol *= mix(vec3(1.0), mix(vec3(1.0, 0.91, 0.96), vec3(0.89, 0.97, 1.0), big.g), 0.75);
  // What the soap lifted out of the coat colours it.
  soapCol *= mix(vec3(1.0), vStain, clamp(vBath.x * (0.35 + 0.9 * cloud), 0.0, 0.9));
  vec3 lf = soapCol * (petLight(nf, ao, 0.8) * 0.74 + 0.28);
  lf += pow(1.0 - clamp(dot(nf, v), 0.0, 1.0), 3.0) * vec3(0.22, 0.19, 0.30);
  return lf + pow(clamp(dot(nf, hv), 0.0, 1.0), 70.0) * 0.55 * (0.4 + big.g);
}

// MISS: what was left out glows until someone gets to it, all of it alike, however little is still to do there. The steps
// lie where REST in pet/bath.ts calls a point finished. "miss" 0..1 is what else has a say in it: mud and wounds have work of
// their own and stay as they are.
vec3 lightUp(vec3 lit, float miss, float wet, float rim) {
  float left = max(max(uMiss.x * (1.0 - smoothstep(0.4, 0.52, vBath.y)), uMiss.y * smoothstep(0.2, 0.3, vBath.y)), uMiss.z * smoothstep(0.25, 0.5, wet));
  miss *= max(left, 0.6 * clamp(vMore.z - 3.0, 0.0, 1.0)) * uMiss.w;
#ifdef HIDE
  float hairy = vFlow.w;
#else
  float hairy = smoothstep(0.2, 0.5, vMask.a);
#endif
  miss *= min(1.0, vMore.z) * max(hairy, clamp(vMore.z - 2.0, 0.0, 1.0));
  // A band of light runs up over it once a second: a still tint would only look like another coat. Wet hair stays dark in
  // between, or it would pass for dry.
  float call = clamp(vMore.z - 1.0, 0.0, 1.0), band = 0.5 + 0.5 * sin(dot(vRest, vec3(3.0, -9.0, 0.0)) * (1.0 + 1.5 * call) + uTime * 6.2832);
  band *= band;
  // The one part a step still waits for never goes dark: on black hair a tint that comes and goes is only a brown shade. And its
  // band is narrow and nearly white, but for foam: plain gold on a golden puppy would pass for dry hair.
  vec3 crest = mix(vec3(1.25, 1.12, 0.62), vec3(1.0, 0.74, 0.24), uMiss.y);
  return mix(lit, mix(vec3(1.0, 0.6, 0.16), crest, call * band), miss * mix((0.2 + 0.4 * rim) * (1.0 - uMiss.z) + (0.42 + 0.14 * uMiss.z) * band, 0.56 + 0.38 * band, call));
}
#endif

void main() {
  float t = vState.w;
  vec3 dx = dFdx(vRest), dy = dFdy(vRest), sx = STRAND_X, sy = STRAND_Y; // taken here: inside a branch they are undefined, and the noise would lose its mip level
#ifdef DIRT
  // Measured here and not at the corners of the mesh, whose straight edges would show.
  float mudAt = vState.x, crustAt = vBath.z;
  if (vPatch.x >= 0) mudAt = 1.0 - distance(vRest, uSpot[vPatch.x].xyz) / uSpot[vPatch.x].w - (1.0 - uSpotAmt[vPatch.x].x) * 1.35;
  if (vPatch.y >= 0) crustAt = 1.0 - distance(vRest, uSpot[vPatch.y].xyz) / uSpot[vPatch.y].w;
  if (t > 0.0 && vLen < 0.04) {
    // Where the hair is under soap the lower shells carry the bubbles: each one is cut off at its own height, so the
    // foam is really round and has a soft, bumpy outline instead of the corners of the model.
    if (vBath.y < 0.5 || mudAt > 0.1) discard; // no bubbles over the mud
    float top = textureGrad(uNoise, vRest * 2.5, dx * 2.5, dy * 2.5).r * 0.75 + textureGrad(uNoise, vRest * 6.3 + 0.4, dx * 6.3, dy * 6.3).r * 0.35, level = t * FOAM_UP;
    vec3 n = normalize(vNormalW), v = normalize(vToEye);
    float a = smoothstep(level - 0.09, level + 0.09, top) * smoothstep(0.5, 0.7, vBath.y) * smoothstep(0.0, 0.2, dot(n, v) + (1.0 - level) * 0.1);
    if (a < 0.05) discard;
    vec3 ball = suds(n, v, normalize(uKeyDir + v), mix(1.0, vMask.b, 0.9), textureGrad(uNoise, vRest * 2.1, dx * 2.1, dy * 2.1).b, dx, dy);
    if (uMiss.w > 0.0) ball = lightUp(ball, 1.0, 0.0, 0.0);
    gl_FragColor = vec4(ball, a);
    #include <colorspace_fragment>
  } else { // no early return: next to pixels that go on it leaves stray ones in wild colours
#else
  if (t > 0.0 && vLen < 0.04) discard;
#endif

  vec4 tuft = textureGrad(uNoise, STRAND * TUFTS, sx * TUFTS, sy * TUFTS);
  vec4 hair = textureGrad(STRANDS, STRAND * HAIRS, sx * HAIRS, sy * HAIRS);
#ifdef HIDE
  weave(hair, tuft, dx, dy);
#endif

  // Most of a shell is the gap between its hairs. What is sure to be one goes now, before anything else is looked up: dry,
  // combed hair away from the mud, by the sum that decides about it below.
  float own = clamp(hair.r + (tuft.a - 0.5) * TUFTY, 0.0, 1.0), ownSoft = clamp(fwidth(own) * 0.8, 0.05, 0.3), dither = (grain(gl_FragCoord.xy) - 0.5) * 0.3 / uShells;
#ifdef SOFT
  ownSoft = max(ownSoft, SOFT);
#endif
  bool plain = max(vState.y, vState.z) < 0.01;
#ifdef DIRT
  plain = plain && mudAt < -0.52;
#endif
  if (t > 0.0 && plain && own < 0.04 + 0.9 * pow(t, 1.15) + dither - ownSoft * 0.77) discard;

  // WOUND: a map laid on the skin from outside. Hair is thin there, not gone, and some of it hangs across.
  vec4 hurt = vec4(0.0);
  float left = 0.0, bare = 0.0, lone = 0.0, graze = 0.0;
  vec2 welt = vec2(0.0), spot = vec2(0.0);
#ifdef WOUND
  if (vWound >= 0) {
    vec4 ax = uWoundX[vWound], up = uWoundN[vWound];
#if defined(TRIM) && defined(SHORN)
    vec3 d = vBody.xyz - uWoundAt[vWound].xyz;
    up.w *= vBody.w; // it comes to light as the wool over it goes
#else
    vec3 d = vRest - uWoundAt[vWound].xyz;
#endif
    vec3 az = cross(ax.xyz, up.xyz);
    vec2 q = vec2(dot(d, ax.xyz), dot(d, az)) * ax.w;
    if (up.w > 0.0 && abs(q.x) < uWoundIs[vWound].w && abs(q.y) < uWoundAt[vWound].w) {
      vec3 cell = vec3(q * 0.5 + 0.5, float(vWound));
      spot = cell.xy;
      hurt = textureLod(uWoundMap, cell, 0.0);
      if (t == 0.0) {
        const float E = 0.009;
        welt = (vec2(textureLod(uWoundMap, cell + vec3(E, 0.0, 0.0), 0.0).r, textureLod(uWoundMap, cell + vec3(0.0, E, 0.0), 0.0).r) - hurt.r) * ax.w / (2.0 * E);
      }
      left = textureLod(uWoundLeft, cell, 0.0).r;
      float on = up.w * smoothstep(-0.13, -0.08, dot(d, up.xyz)), itch = uWoundIs[vWound].x;
      hurt.rgb *= on * mix(vec3(1.0), vec3(0.16, 0.45, 0.8) + vec3(0.84, 0.55, 0.2) * left, itch);
      hurt.a *= min(1.0, on);
      // The rim follows the tufts of the coat, not the map.
      bare = clamp(max(hurt.b * 1.25 + (tuft.a - 0.5) * 0.9 * min(1.0, hurt.b * 3.0) - 0.12, hurt.r * 1.15), 0.0, 1.0);
      lone = smoothstep(0.87, 0.91, hair.g);
      graze = uWoundIs[vWound].z;
      if (graze > 0.0) {
        // A graze is one even patch with a ragged rim. Hairs hang in from there; single ones in the middle would be specks.
        bare = clamp(hurt.b * 1.2 + (tuft.a - 0.5) * 3.2 * hurt.b * (1.0 - hurt.b), 0.0, 1.0);
        lone *= smoothstep(0.6, 0.3, bare);
      }
    }
  }
#endif

#ifdef KNOT
  float tangle = vState.z;
#else
  const float tangle = 0.0;
#endif
#ifdef DIRT
  // The edge of soap and mud is ragged and runs down in tongues. Plain hair, most of the picture, goes without.
  float runs = 0.5;
  if (vBath.y > 0.0 || mudAt > -0.7 || uStain.a * vBath.x > 0.0) {
    vec3 s = vec3(2.6, 0.55, 2.6);
    runs = textureGrad(uNoise, vRest * s + 0.21, dx * s, dy * s).b;
  }
  float mudField = mudAt + (tuft.b - 0.5) * 0.45 + (runs - 0.5) * 0.7;
  float mud = smoothstep(0.06, 0.16, mudField);
  float wet = vState.y;
  float foam = smoothstep(0.34, 0.56, vBath.y + ((tuft.b - 0.5) * 0.45 + (runs - 0.5) * 0.7) * 4.0 * vBath.y * (1.0 - vBath.y)) * (1.0 - mud);
#else
  const float mud = 0.0;
  float wet = 0.0;
#endif

  // Wet, muddy and tangled hair gathers into thicker locks.
  float lock = clamp(max(max(wet * 0.95, mud), tangle * 0.75), 0.0, 1.0);
  float h = hair.r;
  if (lock > 0.01) {
    // Water draws the locks out into long runs; mud and tangles leave them in clumps.
    vec3 s = uDensity * mix(vec3(0.42), WET_LOCKS, wet * (1.0 - max(mud, tangle)));
    h = mix(h, textureGrad(uNoise, STRAND * s + 0.37, sx * s, sy * s).r, lock * LOCKED);
  }
  h = clamp(h + (tuft.a - 0.5) * TUFTY, 0.0, 1.0);
#ifdef SKIN
  h = 0.42 + 0.22 * tuft.a;
#endif
#ifdef DIRT
  // Sand and coal: round grains of two sizes, each with a shade of its own. Towards the rim there are fewer and fewer of them.
  float grain = 0.0, shade = 1.0;
  if (uDust.w * uStain.a * vBath.x > 0.0) {
    float many = smoothstep(0.16, 0.85, vBath.x);
    vec4 big = textureGrad(uNoise, vRest * 3.4 + 0.6, dx * 3.4, dy * 3.4), small = textureGrad(uNoise, vRest * 6.2 + 0.17, dx * 6.2, dy * 6.2);
    float a = smoothstep(0.5, 0.62, big.r) * step(big.g, many * 0.42), b = smoothstep(0.42, 0.56, small.r) * step(small.g, many * 0.6);
    grain = max(a, b);
    shade = a > b ? 0.55 + 2.4 * big.g : 0.5 + 1.5 * small.g;
    // They lie on top of the hair: down its sides they would be streaks.
    h = mix(h, 0.98, grain);
    grain *= mix(1.0, smoothstep(0.78, 0.9, t), smoothstep(0.02, 0.1, vLen));
  }
#endif
#ifdef DIRT
  // Baked-on dirt comes off plate by plate; what is left has a crumbly edge.
  float gone = 1.0 - vBath.w, caked = 0.0;
  vec4 pl = vec4(0.0);
  if (crustAt > -0.3 && vBath.w > 0.0) {
    pl = textureGrad(uNoise, vRest * 1.5 + 0.11, dx * 1.5, dy * 1.5);
    caked = step(gone * 1.08, pl.g + 0.04) * smoothstep(0.02, 0.10, crustAt + (tuft.b - 0.5) * 0.7 + (tuft.a - 0.5) * 0.3);
    foam *= 1.0 - caked;
  }
#endif

  vec3 n = normalize(vNormalW), v = normalize(vToEye);
  float alpha = 1.0;
  if (t > 0.0) {
    float tall = mix(1.0, mix(0.2, 0.85, lone), bare); // how much of its length a hair has left
    float cut = 0.04 + 0.9 * pow(min(1.0, t / tall), 1.15);
    if (bare > 0.0) cut = max(cut + step(tall, t), bare * mix(0.72 + 0.28 * smoothstep(0.08, 0.4, hurt.r), 0.3 + 0.5 * smoothstep(0.1, 0.5, hurt.r), lone));
    cut += dither;
    float w = plain ? ownSoft : clamp(fwidth(h) * 0.8, 0.05, 0.3);
    alpha = smoothstep(cut - w, cut + w, h);
    // Seen edge-on a shell is a hard line: thin it out so the outline stays soft.
    float edge = dot(n, v);
    alpha *= smoothstep(-0.02, EDGE, edge + (1.0 - t) * 0.12);
#ifdef DIRT
    // On the plates themselves no hair, only stiff crumbs along the outline.
    alpha *= 1.0 - caked * smoothstep(0.45, 0.65, edge);
#endif
#ifdef CAST
    // Next to a cast the coat is tucked in under the gauze: no tip sticks out over its edge.
    alpha *= smoothstep(0.0, 0.01, vMore.y - t * 0.02);
#endif
    if (alpha < 0.04) discard;
  }

  float soft = min(1.0, vLen * 1.6);
  vec3 nt = normalize(n + (vec3(tuft.b, tuft.a, 1.0 - 0.5 * (tuft.b + tuft.a)) - 0.5) * 0.75 * soft);
  float ndv = clamp(dot(n, v), 0.0, 1.0);

  vec3 coat = mix(mix(uBase, uSecond, vMask.r), uAccent, vMask.g);
  // Deep between the hairs the colour is darker and richer, the tips catch the light.
  float shell = uShells > 0.0 ? pow(t, 0.85) : 0.45 + 0.75 * h; // without shells the hairs are painted
  vec3 deep = coat * mix(vec3(0.62), coat, 0.55);
  vec3 col = mix(coat, mix(deep, coat * 1.09, shell), soft);
  col *= 1.0 + ((hair.g - 0.5) * 0.12 + (tuft.a - 0.5) * 0.14) * soft;
#ifdef HIDE
  float shaded = mix(1.0, vMask.b, 0.9);
  paint(col, nt, shaded, h, coat, n, hair, tuft, shell, soft);
#endif
  float grey = dot(coat, vec3(0.3, 0.5, 0.2));
#ifdef KNOT
  // Matted: darker and greyer than the coat, on black coats a dusty grey. The curls on it have the same sum in pet/knot.ts.
  vec3 mat = mix(vec3(0.21, 0.165, 0.13), mix(coat, vec3(grey) * vec3(1.12, 0.98, 0.8), 0.4) * vec3(0.38, 0.31, 0.25) + 0.008, smoothstep(0.035, 0.09, grey));
  // It ends in tufts, not in a line, and splits into thick locks with dark gaps.
  float felt = smoothstep(0.28, 0.5, tangle + (tuft.b - 0.5) * 0.7 * (1.0 - tangle) + (tuft.a - 0.5) * 0.3);
  col = mix(col, mat * mix(0.4, 1.35, smoothstep(0.1, 0.75, h)), felt * 0.92);
#endif

#ifdef DIRT
  // Dust all over: a dull film with darker clouds in it, brown on light coats and grey-brown on dark ones.
#ifdef HIDE
  float dusty = vFlow.w;
#else
  float dusty = smoothstep(0.0, 0.25, vMask.a);
#endif
  float dust = vBath.x * dusty * clamp(0.34 + (tuft.b - 0.42) * 1.9 + (tuft.a - 0.5) * 0.5 + (0.5 - h) * 0.2, 0.12, 0.85);
  vec3 dirt = uDust.rgb;
  float rimOf = 0.0;
  if (uStain.a > 0.0) {
    // It has soaked in: one strong colour. Its rim is ragged, and draws back as the water gets to it.
    dust = smoothstep(0.16, 0.42, vBath.x + ((tuft.b - 0.5) * 0.5 + (runs - 0.5) * 0.8) * 4.0 * vBath.x * (1.0 - vBath.x));
    rimOf = 4.0 * dust * (1.0 - dust);
    dust *= 0.78 + 0.25 * tuft.a;
    dirt = uStain.rgb;
    if (uDust.w > 0.0) {
      // Between the grains only a film of the finest of it, which has no edge.
      dust = smoothstep(0.16, 1.0, vBath.x) * (0.36 + 0.56 * tuft.b);
      rimOf = 0.0;
    }
  }
  col = mix(col, dirt * (0.7 + 0.6 * h), dust);
  col = mix(col, dirt * shade, grain * 0.92);

  vec3 mudCol = vMudCol * mix(0.56, 1.42, clamp(h * 0.7 + tuft.a * 0.5, 0.0, 1.0));
  col = mix(col, mudCol, mud);
  if (t > 0.0) col = mix(col, vCrustCol * mix(0.6, 1.3, h), caked);
  // Water makes hair dark and deep in colour, not just dim.
  vec3 soaked = col * mix(col, vec3(1.0), 0.36) * SOAKED * (0.52 + 0.68 * h);
  col = mix(col, soaked, wet * SOAKS * (1.0 - mud));
#endif
  col = mix(col, col * vec3(1.0, 0.42, 0.42) + vec3(0.16, 0.012, 0.018) * (0.4 + 0.6 * min(1.0, dot(col, vec3(1.2)))), vMore.x * 0.8);

#ifdef WOUND
  if (max(bare, max(hurt.g, hurt.a)) > 0.002) {
    float is = uWoundIs[vWound].x, clean = uWoundIs[vWound].y, dark = smoothstep(0.12, 0.03, grey);
    // Warm, dull red: deepest right at the marks, on a black coat a little lighter to stand out at all.
    vec3 skin = mix(vec3(0.62, 0.37, 0.30), vec3(0.29, 0.145, 0.115), dark);
    skin = mix(skin, mix(vec3(0.68, 0.275, 0.21), vec3(0.33, 0.11, 0.085), dark) * (1.0 + 0.12 * clean), hurt.g * 0.9);
    // Stubble throws a little shade: without it the skin is one smooth patch.
    skin *= (0.86 + 0.28 * tuft.a) * (1.0 - 0.3 * smoothstep(0.25, 0.8, h));
    vec3 mark = mix(mix(vec3(0.42, 0.045, 0.035), vec3(0.50, 0.062, 0.048), clean), vec3(0.60, 0.125, 0.09), is);
    float red = smoothstep(0.12, 0.62, hurt.r), some = left * (1.0 - is);
    // Earth: dark brown on pink skin, clay on the dark skin of a black coat.
    vec3 earth = mix(vec3(0.225, 0.098, 0.04), vec3(0.38, 0.235, 0.14), smoothstep(0.075, 0.035, grey));
    if (graze > 0.0) {
      dark = smoothstep(0.2, 0.035, grey); // dark brown coats count as well
      // Powder pink, on dark coats a pink brown; the strokes are coral, no darker in the middle than at the rim. Earth lies
      // beside them, never on them.
      skin = mix(vec3(0.80, 0.42, 0.34), vec3(0.27, 0.108, 0.084), dark) * (0.95 + 0.1 * tuft.a) * (1.0 + 0.1 * clean);
      skin = mix(skin, earth, min(hurt.a, 0.45) * mix(1.3, 1.2, dark) * some);
      mark = mix(vec3(0.66, 0.112, 0.10), vec3(0.66, 0.175, 0.145), dark) * (1.0 + 0.08 * clean);
      red = hurt.r;
    }
    if (t > 0.0) {
      // Short hair is flushed at the root and stained along the marks; what hangs across keeps its own colour.
      col = mix(col, col * vec3(1.0, 0.5, 0.45) + vec3(0.06, 0.006, 0.006), hurt.g * (1.0 - t * mix(0.75, 0.35, is)) * (1.0 - lone * 0.5) * mix(mix(0.85, 1.0, is), 0.22, dark));
      // Stubble takes on the colour of the skin, or it would lie on it like spots on a leopard.
      col = mix(col, skin * mix(0.92, 1.0, graze), bare * (1.0 - lone) * mix(mix(0.5, 0.6, dark), 0.96, graze));
      col = mix(col, mark * 1.1, red * (1.0 - lone) * 0.85 * bare);
    } else col = mix(col, mix(skin, mark, red), bare);
    // A few soft smears, on the hair as well, and crumbs that shrink as the cotton gets to them.
    if (t > 0.0) col = mix(col, earth * mix(0.8 + 0.4 * h, 0.55, dark), min(hurt.a, 0.45) * mix(1.1, 0.95, dark) * (1.0 - bare) * some);
    float speck = smoothstep(1.0 - 0.5 * some, 1.12 - 0.5 * some, hurt.a + (hair.r - 0.5) * 0.24 * step(0.5, hurt.a)) * step(0.01, some);
    if (speck > 0.0) {
      // Lit from above: a crumb that lies on the skin. Flat ones look like holes. Out on long hair they would be splinters.
      float over = hurt.a - textureLod(uWoundMap, vec3(spot - vec2(0.008, 0.012), float(vWound)), 0.0).a;
      col = mix(col, earth * (1.0 + clamp(over * 3.0, -0.45, 0.5)), speck * smoothstep(0.35, 0.7, bare));
    }
  }
#endif

  float ao = mix(1.0, vMask.b, 0.9);
#ifdef HIDE
  ao = mix(shaded, ao, bare);
#endif
#ifdef WOUND
  if (bare > 0.0 && t == 0.0) {
    // Dots are a little swollen, strokes a little sunk.
    vec2 slope = clamp(welt * mix(-0.0012, 0.0035, uWoundIs[vWound].x) * (1.0 - graze), -0.8, 0.8);
    vec3 lies = uWoundW[vWound].xyz;
    nt = normalize(mix(nt, normalize(n - lies * slope.x - cross(lies, n) * slope.y), bare));
  }
#endif
  vec3 light = petLight(nt, ao, 0.55);
  vec3 lit = col * light;

  float rim = pow(1.0 - ndv, 2.6);
  vec3 glow = uRim * (0.25 + coat * 0.75) * rim * (0.16 + 0.34 * t) * ao * (1.0 - bare * 0.7);
#ifdef DIRT
  glow *= (1.0 - mud * 0.7) * (1.0 - vBath.x * 0.6);
#endif
  lit += glow;
#ifdef HIDE
  {
    float dull = bare;
#ifdef DIRT
    dull = max(max(bare, vBath.x * 0.85), max(mud, caked));
#endif
    lit += gleam(coat, n, nt, v, normalize(uKeyDir + v), hair, tuft, h, t, ndv, ao, wet, dull);
  }
#endif

#ifdef DIRT
  vec3 hv = normalize(uKeyDir + v);
  float spec = pow(clamp(dot(normalize(n + (vec3(hair.g, tuft.b, tuft.a) - 0.5) * 0.55), hv), 0.0, 1.0), 38.0);
  wet *= 1.0 - bare;
  lit += vec3(1.0, 0.94, 0.86) * spec * wet * 0.42 * smoothstep(0.5, 0.95, h) * (1.0 - mud);
  // Black hair cannot get any darker: there the water shows as a cold sheen on every lock.
#ifndef HIDE
  lit += vec3(0.105, 0.13, 0.17) * wet * smoothstep(0.15, 0.75, h) * smoothstep(0.12, 0.03, grey) * (0.45 + 0.55 * ndv) * ao * (1.0 - mud);
#else
  // Laid out flat in one piece it would turn blue: it stays black, and the window shines on it as on lacquer.
  float lacquer = wet * smoothstep(0.12, 0.03, grey) * ao * (1.0 - mud);
  if (lacquer > 0.0) {
    vec3 nb = normalize(n + (vec3(tuft.b, tuft.r, tuft.a) - 0.5) * 0.3);
    lit *= 1.0 - 0.45 * lacquer;
    lit += lacquer * vec3(1.0, 0.96, 0.92) * (pow(clamp(dot(nb, hv), 0.0, 1.0), 60.0) * 0.5 * (0.7 + 0.3 * hair.r) + 0.018 * smoothstep(0.0, 0.9, reflect(-v, nb).y));
  }
#endif

  if (mud > 0.003 && t == 0.0) {
    // Thick mud: one heavy, glossy lump with a rounded rim, nothing like the dust around it.
    const float D = 1.7;
    vec3 e1 = normalize(cross(n, vec3(0.12, 1.0, 0.07))) * 0.007, e2 = cross(n, e1);
    vec4 lump = textureGrad(uNoise, vRest * D + 0.63, dx * D, dy * D);
    float g1 = textureGrad(uNoise, (vRest + e1) * D + 0.63, dx * D, dy * D).r - lump.r, g2 = textureGrad(uNoise, (vRest + e2) * D + 0.63, dx * D, dy * D).r - lump.r;
    vec3 nm = normalize(n - (e1 * g1 + e2 * g2) * 60.0);
    float rim = smoothstep(0.34, 0.08, mudField);
    vec3 thick = vMudCol * mix(0.62, 1.5, clamp(lump.r * 0.8 + tuft.a * 0.4, 0.0, 1.0)) * (1.0 - rim * 0.45);
    vec3 lm = thick * petLight(nm, ao, 0.4) * 1.1;
    // Small wet glints on the bumps; one wide shine would read as fog lying on it.
    vec3 gl = normalize(n - (e1 * g1 + e2 * g2) * 150.0);
    lm += (vec3(0.5, 0.42, 0.36) + thick) * (pow(clamp(dot(gl, hv), 0.0, 1.0), 130.0) * 0.6 + pow(1.0 - clamp(dot(nm, v), 0.0, 1.0), 4.0) * 0.1) * (1.0 - rim);
    lit = mix(lit, lm, mud);
  }

  if (caked > 0.0 && t == 0.0) {
    // Baked-on dirt: plates of dry clay. Scrubbing widens the cracks, then plate after plate comes off.
    const float D = 1.5;
    vec3 e1 = normalize(cross(n, vec3(0.12, 1.0, 0.07))) * 0.007, e2 = cross(n, e1);
    float g1 = textureGrad(uNoise, (vRest + e1) * D + 0.11, dx * D, dy * D).r - pl.r, g2 = textureGrad(uNoise, (vRest + e2) * D + 0.11, dx * D, dy * D).r - pl.r;
    float gap = 0.05 + gone * 0.22;
    float plate = smoothstep(gap, gap + 0.07, pl.r) * caked;
    vec3 np = normalize(n - (e1 * g1 + e2 * g2) * 95.0 * smoothstep(0.62, 0.2, pl.r));
    vec3 clay = vCrustCol * mix(0.56, 1.42, pl.g * 0.6 + hair.g * 0.25 + tuft.a * 0.2);
    lit = mix(lit, vCrustCol * 0.16, caked * (1.0 - plate) * 0.85);
    lit = mix(lit, clay * petLight(np, ao, 0.3) * 1.05, plate);
  }

  if (foam > 0.003) {
    vec3 lf = suds(n, v, hv, ao, tuft.b, dx, dy);
    lit = mix(lit, lf, foam);
  }
#endif

#ifdef CAST
  float gauzed = smoothstep(0.003, -0.003, vMore.y);
  if (gauzed > 0.0) {
    // Plaster bandage: ivory gauze wound in slanting turns.
    float turn = fract(dot(vRest, vec3(5.0, 34.0, 3.0)));
    float edge = smoothstep(0.0, 0.10, turn) * smoothstep(1.0, 0.86, turn);
    float weave = 0.5 + 0.5 * sin(dot(vRest, vec3(330.0, 90.0, 210.0))) * sin(dot(vRest, vec3(-80.0, 360.0, 120.0)));
    vec3 gauze = mix(vec3(0.70, 0.60, 0.55), vec3(1.0, 0.95, 0.88), edge) * (0.94 + 0.08 * weave);
    gauze *= 1.0 - 0.3 * smoothstep(-0.012, 0.0, vMore.y); // the rim turns in
    lit = mix(lit, gauze * (petLight(normalize(n + vec3(0.0, (turn - 0.5) * 0.7, 0.0)), 1.0, 0.6) * 0.86 + 0.14), gauzed);
  }
#endif

#ifdef DIRT
  if (uStain.a > 1.0) {
    // The rim of the stain is a line of light, and a band of it runs up over the rest: the same call as in the bath.
    float beat = 0.5 + 0.5 * sin(dot(vRest, vec3(3.0, -9.0, 0.0)) + uTime * 6.2832);
    lit = mix(lit, vec3(1.0, 0.62, 0.16), (uStain.a - 1.0) * (1.0 - mud) * max(rimOf * (0.5 + 0.4 * beat), dust * 0.4 * beat * beat));
  }
#ifdef SKIN
  if (uDull.y > 0.0) {
    // The plates that still want polishing.
    float beat = 0.5 + 0.5 * sin(dot(vRest, vec3(3.0, -9.0, 0.0)) + uTime * 6.2832);
    lit = mix(lit, vec3(1.0, 0.66, 0.2), uDull.y * smoothstep(0.15, 0.45, vFlow.x) * vMask.r * (1.0 - mud) * (1.0 - dust) * (0.16 + 0.44 * beat * beat));
  }
#endif
  if (uMiss.w > 0.0) lit = lightUp(lit, smoothstep(-0.25, -0.5, mudAt) * (1.0 - smoothstep(-0.25, 0.0, crustAt)) * (1.0 - max(vMore.x, bare)) * (1.0 - tangle), wet, rim);
#endif

#ifdef TRIM
  lit *= 1.0 + 0.28 * min(1.0, vCall.y * 1.6); // the tuft stands in the light
  if (vCall.x > 0.0) {
    // What the clippers left out: gold, brightest at its rim, and a band of light runs along it the way they should go.
    float band = pow(0.5 + 0.5 * sin(uTime * 5.0 - vRest.y * 14.0 - vRest.x * 4.0), 5.0);
    lit = mix(lit, vec3(1.0, 0.6, 0.12) * (1.0 + 0.25 * band), vCall.x * min(0.85, 0.05 + 1.1 * rim + 0.4 * band));
  }
#endif

  gl_FragColor = vec4(lit, alpha);
  #include <colorspace_fragment>
#ifdef DIRT
  }
#endif
}
`;

export interface FurUniforms extends WoundUniforms {
  uBones: { value: Matrix4[] };
  uSpot: { value: Vector4[] };
  uSpotAmt: { value: Vector4[] };
  uSpotCol: { value: Vector4[] };
  uSpotCount: { value: number };
  uShells: { value: number };
  uMaxLen: { value: number };
  uDensity: { value: number };
  uTime: { value: number };
  uWind: { value: Vector4 };
  uWindAt: { value: Vector4 };
  uLens: { value: Vector4 };
  uCastA: { value: Vector4 };
  uCastB: { value: Vector4 };
  uCast: { value: Vector3 };
  uBelly: { value: Vector4 };
  uMiss: { value: Vector4 };
  uDust: { value: Vector4 };
  uStain: { value: Vector4 };
  uDull: { value: Vector2 };
  uAsk: { value: Float32Array };
  uAskChin: { value: Vector2 };
  uTuft: { value: Vector4[] };
  uBase: { value: Color };
  uSecond: { value: Color };
  uAccent: { value: Color };
  uCurls?: { value: Data3DTexture };
}

/** Plain dust, linear: brown on light coats, grey-brown on dark ones. */
export const DUST = [0.215, 0.135, 0.075] as const;

export function makeFurMaterial(map: DataArrayTexture, left: DataArrayTexture, coat: BufferGeometry): ShaderMaterial & { uniforms: FurUniforms } {
  const vecs = () => Array.from({ length: MAX_SPOTS }, () => new Vector4(0, -99, 0, 0.01));
  const wounds = () => Array.from({ length: MAX_WOUNDS }, () => new Vector4());
  const uniforms = {
    ...petLight,
    uNoise: { value: furNoise() },
    uBones: { value: Array.from({ length: FUR_BONES }, () => new Matrix4()) },
    uSpot: { value: vecs() },
    uSpotAmt: { value: vecs().map((v) => v.set(0, 0, 0, 0)) },
    uSpotCol: { value: vecs().map((v) => v.set(0, 0, 0, 0)) },
    uSpotCount: { value: 0 },
    uWoundAt: { value: wounds() },
    uWoundX: { value: wounds() },
    uWoundN: { value: wounds() },
    uWoundIs: { value: wounds() },
    uWoundW: { value: wounds() },
    uWoundMap: { value: map },
    uWoundLeft: { value: left },
    uShells: { value: 14 },
    uMaxLen: { value: 0.05 },
    uDensity: { value: 9.6 },
    uTime: { value: 0 },
    uWind: { value: new Vector4(0, 0, 0, 0) },
    uWindAt: { value: new Vector4(0, 0, 0, 1) },
    uLens: { value: new Vector4(0, 0, 0, 0) },
    uCastA: { value: new Vector4(0, 0, 0, -1) },
    uCastB: { value: new Vector4(0, -1, 0, 1) },
    uCast: { value: new Vector3(0.2, 0.86, 0) },
    uBelly: { value: new Vector4(0, 0, 0, 0) },
    uMiss: { value: new Vector4(0, 0, 0, 0) },
    uDust: { value: new Vector4(...DUST, 0) },
    uStain: { value: new Vector4(0, 0, 0, 0) },
    uDull: { value: new Vector2(0, 0) },
    uAsk: { value: new Float32Array(FUR_BONES).fill(1) },
    uAskChin: { value: new Vector2(1, -9) },
    uTuft: { value: SHEAR_LANES.map(() => new Vector4()) },
    uBase: { value: new Color('#ffffff') },
    uSecond: { value: new Color('#888888') },
    uAccent: { value: new Color('#ffb0b0') },
  };
  const defines = definesOf(coat);
  if (defines.STRANDS === 'uCurls') Object.assign(uniforms, { uCurls: { value: curls() } });
  return new ShaderMaterial({
    uniforms,
    defines,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    blending: NormalBlending,
    depthWrite: true,
    depthTest: true,
  }) as unknown as ShaderMaterial & { uniforms: FurUniforms };
}
