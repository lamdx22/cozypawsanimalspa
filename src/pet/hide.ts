// Eight kinds of coat out of one fur shader. pet/fur.ts draws the plush one by itself; every other kind sets a few numbers
// and fills in the hooks below: how a hair leaves the skin, what the strands look like, how they catch the light. Dirt, soap,
// water, tangles and wounds stay the business of fur.ts, so every kind can have all of them.
import { Box3, BufferAttribute, type BufferGeometry, Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType, Vector3 } from 'three';

/** PLUSH   a soft toy                 GROOMED  hair that lies along the body      CURLY  wool in round curls
 * LONG     straight locks that hang   VELVET   short and sleek, folds show        DOWN   fluff without strands
 * SPINES   hard spines in velvet      SKIN     no hair at all */
export type Hide = 'plush' | 'groomed' | 'curly' | 'long' | 'velvet' | 'down' | 'spines' | 'skin';

interface Make {
  /** What the shader is built with; numbers of its own win over the defaults in fur.ts. */
  defines: Record<string, string>;
  /** Share of the shells a quality step allows: a coat that hides its layers well needs fewer. */
  shells: number;
  /** Hair shorter than this belongs to eyes, noses and pads: nobody washes it, no wound sits on it. */
  bare: number;
  /** Its model has to say which way the hair lies. */
  groomed: boolean;
  /** How far the coat stands out from the skin, against a plush one. */
  depth: number;
}

/** TUFTS, HAIRS  how close together tufts and hairs stand   LONGER  length against plush   SOFT  how blurred a strand is
 * TUFTY  how much tufts say in the height of a strand   LOCKED  how much water, mud and knots make of its own look go
 * EDGE  how early the outline thins out   SOAKS  how dark it gets when wet   FOAM_TO, FOAM_UP  the shells that carry the bubbles, and their step */
const make = (name: string, shells: number, longer: number, depth: number, own: Record<string, string>, bare = 0.1, groomed = true): Make => ({
  defines: { HIDE: '', [name]: '', LONGER: longer.toFixed(3), TUFTY: '0.0', FOAM_UP: (2 * shells).toFixed(3), FOAM_TO: Math.min(1.1, 0.52 / shells).toFixed(3), ...own },
  shells, bare, groomed, depth,
});

/** Mud and knots clump any hair; water leaves a curl a curl, and velvet has no locks to make. */
const WETTER = (share: number): string => `mix(${share.toFixed(2)}, 0.85, clamp(max(mud, tangle) * 2.0, 0.0, 1.0))`;

export const MAKES: Record<Hide, Make> = {
  plush: { defines: {}, shells: 1, bare: 0.25, groomed: false, depth: 1 },
  groomed: make('GROOMED', 1, 1.15, 0.8, { TUFTS: '2.4', HAIRS: 'vec3(12.0, 7.4, 12.0)' }),
  curly: make('CURLY', 0.75, 0.85, 1, { TUFTS: '2.1', HAIRS: '2.15', STRANDS: 'uCurls', EDGE: '0.10', LOCKED: WETTER(0.2), SOAKS: 'mix(0.4, 1.0, woolly)' }),
  long: make('LONG', 0.71, 1.35, 0.9, { EDGE: '0.34', TUFTS: '2.9', HAIRS: '10.5', STRAND: 'vStrand', STRAND_X: 'dFdx(vStrand)', STRAND_Y: 'dFdy(vStrand)', WET_LOCKS: 'vec3(0.62)' }),
  velvet: make('VELVET', 0.5, 0.42, 0.3, { TUFTS: '2.1', HAIRS: '17.0', LOCKED: WETTER(0.3) }),
  down: make('DOWN', 0.72, 1.0, 0.95, { TUFTS: '2.7', HAIRS: '11.0', SOFT: '0.27', EDGE: '0.30' }),
  spines: make('VELVET', 0.5, 0.5, 0.3, { TUFTS: '2.1', HAIRS: '15.0', SPINY: '', LOCKED: WETTER(0.3) }, 0.1, false),
  skin: make('SKIN', 0.5, 0.0, 0, { TUFTS: '2.1', HAIRS: '6.4', SOAKS: '0.55' }, 0, false),
};

/** The kind of coat a model can really have: one that does not say which way its hair lies stays plush. */
export function hideFor(wanted: Hide, fur: BufferGeometry): Hide {
  const lies = !!fur.getAttribute('aGroom'), hide = MAKES[wanted].groomed && !lies ? 'plush' : wanted;
  if (hide !== 'plush' && !lies) fur.setAttribute('aGroom', hanging(fur));
  if (hide === 'long') fur.setAttribute('aStrand', combed(fur));
  KIND.set(fur, hide);
  return hide;
}

const KIND = new WeakMap<BufferGeometry, Hide>();

export const makeOf = (fur: BufferGeometry): Make => MAKES[KIND.get(fur) ?? 'plush'];

/** What the shader of this model is built with. Wool that was modelled lock by lock says where every curl is (aCurl) and how
 * far it sinks when it is cut (aShorn); other wool curls by itself. */
export function definesOf(fur: BufferGeometry): Record<string, string> {
  const { defines } = makeOf(fur), has = (name: string): boolean => !!fur.getAttribute(name);
  return {
    ...defines,
    ...('CURLY' in defines && has('aCurl') && { LOCKS: '', STRANDS: 'uNoise', HAIRS: '9.8', LONGER: '1.0', EDGE: '0.32' }),
    ...(has('aShorn') && { SHORN: '' }),
  };
}

/** The locks long hair hangs over the eyes, by corner: 1 to 6 on the left, 7 to 12 on the right, from the middle outwards; 0 is
 * other hair. The model numbers them in sixteenths. */
export function locksOf(fur: BufferGeometry): Uint8Array | null {
  const curl = KIND.get(fur) === 'long' && fur.getAttribute('aCurl');
  return curl ? Uint8Array.from({ length: curl.count }, (_, i) => Math.round(curl.getZ(i) * 16)) : null;
}

export const shellsFor = (hide: Hide, shells: number): number => Math.round(shells * MAKES[hide].shells);

/** Straight down over the skin, for models without a word on it. */
function hanging(fur: BufferGeometry): BufferAttribute {
  const nor = fur.getAttribute('normal'), out = new Float32Array(nor.count * 3), n = new Vector3(), d = new Vector3();
  for (let i = 0; i < nor.count; i++) {
    n.fromBufferAttribute(nor, i);
    d.set(0, -1, 0).addScaledVector(n, n.y);
    if (d.lengthSq() < 1e-4) d.set(0, 0, -1).addScaledVector(n, n.z);
    d.normalize().toArray(out, i * 3);
  }
  return new BufferAttribute(out, 3);
}

/** How much longer than wide the pattern of long hair is. */
const STRETCH = 9;

/** Where the strands of long hair are looked up: the rest pose with its height pressed together. The coat of the body falls like
 * a bell: there a strand stays on its own side all the way down, or the slope would cut the pattern across, into scales. */
function combed(fur: BufferGeometry): BufferAttribute {
  const pos = fur.getAttribute('position'), tag = fur.getAttribute('aBone'), out = new Float32Array(pos.count * 3), p = new Vector3(), mid = new Vector3(), box = new Box3();
  for (let i = 0; i < pos.count; i++) if (tag.getX(i) === 0) box.expandByPoint(p.fromBufferAttribute(pos, i));
  box.getCenter(mid);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    if (tag.getX(i) === 0) {
      const wide = (0.4 * (box.max.x - box.min.x)) / Math.max(0.02, Math.hypot(p.x - mid.x, p.z - mid.z));
      p.x = (p.x - mid.x) * wide;
      p.z = (p.z - mid.z) * wide;
    }
    p.y /= STRETCH;
    p.toArray(out, i * 3);
  }
  return new BufferAttribute(out, 3);
}

// ---- wool ------------------------------------------------------------------------------------------------------

const SIZE = 64;
/** Curls along one side of the tile. */
const CURLS = 8;
let wool: Data3DTexture | null = null;

/** A tile of space filled with curls: RGB the way from the middle of the nearest one, in curls (0.5 is none), A how far that is.
 * Between two curls the way turns round, and a filtered look-up finds nothing there; how far it is stays true. */
export function curls(): Data3DTexture {
  if (wool) return wool;
  let seed = 77001;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const n = CURLS ** 3, at = new Float32Array(n * 3), step = SIZE / CURLS, wrap = (v: number) => (v + CURLS) % CURLS;
  for (let i = 0; i < n; i++) {
    at[i * 3] = (i % CURLS) + 0.2 + 0.6 * rnd();
    at[i * 3 + 1] = (Math.floor(i / CURLS) % CURLS) + 0.2 + 0.6 * rnd();
    at[i * 3 + 2] = Math.floor(i / CURLS / CURLS) + 0.2 + 0.6 * rnd();
  }
  const data = new Uint8Array(SIZE ** 3 * 4);
  for (let i = 0; i < SIZE ** 3; i++) {
    const x = ((i % SIZE) + 0.5) / step, y = ((Math.floor(i / SIZE) % SIZE) + 0.5) / step, z = (Math.floor(i / SIZE / SIZE) + 0.5) / step;
    let best = 9, bx = 0, by = 0, bz = 0;
    for (let c = 0; c < 27; c++) {
      const cx = Math.floor(x) + (c % 3) - 1, cy = Math.floor(y) + (Math.floor(c / 3) % 3) - 1, cz = Math.floor(z) + Math.floor(c / 9) - 1;
      const o = (wrap(cx) + (wrap(cy) + wrap(cz) * CURLS) * CURLS) * 3;
      const dx = x - (cx - wrap(cx) + at[o]), dy = y - (cy - wrap(cy) + at[o + 1]), dz = z - (cz - wrap(cz) + at[o + 2]), d = dx * dx + dy * dy + dz * dz;
      if (d >= best) continue;
      best = d;
      bx = dx;
      by = dy;
      bz = dz;
    }
    data[i * 4] = Math.round(255 * (0.5 + 0.5 * bx));
    data[i * 4 + 1] = Math.round(255 * (0.5 + 0.5 * by));
    data[i * 4 + 2] = Math.round(255 * (0.5 + 0.5 * bz));
    data[i * 4 + 3] = Math.round(255 * Math.min(1, Math.sqrt(best)));
  }
  const tex = new Data3DTexture(data, SIZE, SIZE, SIZE);
  tex.format = RGBAFormat;
  tex.type = UnsignedByteType;
  tex.wrapS = tex.wrapT = tex.wrapR = RepeatWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  wool = tex;
  return tex;
}

// ---- hooks in the vertex shader --------------------------------------------------------------------------------

export const HIDE_VERTEX = /* glsl */ `
#ifdef LOCKS
attribute vec3 aCurl;          // where in its curl this is, halved; the phase of the curl
varying vec3 vCurl;
#endif
#ifdef LONG
attribute vec3 aStrand;        // where to look its strands up
varying vec3 vStrand;
#endif
#ifdef HIDE
attribute vec3 aGroom;         // the way the hair lies, along the skin
varying vec4 vFlow;            // the same in the world, after gravity had its say; how much of the spot can get dirty

/** A hair goes straight out by "rise" and along by "lean"; "bend" grows with the square of the way. */
void grow_(vec3 p, vec3 n, vec3 swirl, float wet, inout vec3 bend, out vec3 lean, out float rise, out vec3 flow) {
  flow = aGroom;
  rise = 1.0;
  lean = vec3(0.0);
#ifdef GROOMED
  rise = 0.62 - 0.2 * wet;
  lean = flow * 0.30;
  bend = flow * 0.62 + swirl * 0.16 - vec3(0.0, 0.10 + 0.5 * wet, 0.0);
#endif
#ifdef LONG
  vStrand = aStrand;
  // What lies on top follows the parting, the rest hangs. A breath of air moves the ends.
  flow = normalize(aGroom * 0.6 + vec3(0.0, -1.0, 0.0) + n * n.y);
  rise = 0.42 - 0.2 * wet;
  lean = flow * 0.42;
  bend = flow * 0.5 + swirl * 0.10 - vec3(0.0, 0.3, 0.0) + cross(n, flow) * (sin(uTime * 1.7 + p.x * 5.0 + p.y * 3.0) * 0.09 + sin(uTime * 2.9 + p.z * 7.0) * 0.04);
#endif
#ifdef CURLY
#ifdef LOCKS
  // The locks have their shape from the model: their hair stands on it and rolls back over itself. The rest is short nap.
  vCurl = aCurl;
  float wool = smoothstep(0.35, 0.65, aMask.a);
  rise = mix(0.62, 1.0, wool);
  lean = flow * 0.30 * (1.0 - wool);
  bend = mix(flow * 0.62, flow * 0.35 + cross(n, flow) * 0.10, wool) - vec3(0.0, 0.5 * wet, 0.0);
#else
  rise = 0.92;
  bend = vec3(0.0, -0.12 - 0.5 * wet, 0.0);
#endif
#endif
#ifdef VELVET
  rise = 0.55;
  lean = flow * 0.45;
  bend = flow * 0.35;
#endif
#ifdef DOWN
  rise = 0.95 - 0.2 * wet;
  lean = flow * 0.08;
  bend = swirl * 0.22 - vec3(0.0, 0.16 + 0.7 * wet, 0.0);
#endif
}
#endif
#ifdef SHORN
attribute vec3 aShorn;         // from the wool to the body under it
#endif
#ifdef TRIM
attribute vec4 aTrim;          // how much of it the clippers have taken, and how it calls for them: see pet/trim.ts
varying float vTrim;
#endif
`;

// ---- hooks in the fragment shader ------------------------------------------------------------------------------

export const HIDE_FRAGMENT = /* glsl */ `
#ifdef LONG
varying vec3 vStrand;
#endif
#ifdef HIDE
varying vec4 vFlow;
#ifdef CURLY
#ifdef LOCKS
varying vec3 vCurl;
#else
uniform sampler3D uCurls;
#endif
vec3 curl = vec3(0.0);         // from the middle of this curl
float woolly = 1.0;            // short hair on a face or a leg is no wool
#endif
#ifdef SKIN
vec4 drop = vec4(0.0);         // the slope of the water drop here, and how high it stands
uniform vec2 uDull;            // 1: how much this shell shines is told plate by plate (pet/shine.ts); how much the dull ones call
#endif
#ifdef TRIM
varying float vTrim;
#endif

/** Turns what was looked up into strands: hair.r how high the one here is, hair.g its own random number. */
void weave(inout vec4 hair, vec4 tuft, vec3 dx, vec3 dy) {
#ifdef GROOMED
  hair.r = clamp(hair.r * 0.94 + (tuft.a - 0.5) * 0.4 + 0.03, 0.0, 1.0);
#endif
#ifdef LONG
  // Hairs gather into locks: only the middle of a lock reaches its end.
  hair.r = clamp(hair.r * 0.7 + tuft.r * 0.36 + 0.06, 0.0, 1.0);
#endif
#ifdef LOCKS
  // A ridge that winds round the middle of its lock, with fine frizz on it.
  float r = length(vCurl.xy) * 2.0;
  curl.x = pow(0.5 + 0.5 * cos(6.28319 * (1.55 * r - vCurl.z) - atan(vCurl.y, vCurl.x + 1e-5)), 0.7) * (1.0 - 1.5 * clamp(r - 0.75, 0.0, 0.45));
  woolly = smoothstep(0.35, 0.65, vMask.a) * step(0.02, vCurl.z);
  hair.r = mix(hair.r, 0.66 * curl.x + 0.36 * (0.4 + 0.6 * hair.r) - 0.06, woolly);
#elif defined(CURLY)
  curl = hair.xyz * 2.0 - 1.0;
  float len = vMask.a;
#ifdef TRIM
  len = mix(len, min(len, 0.25), vTrim);
#endif
  woolly = smoothstep(0.3, 0.5, len);
  // The middle is the same all over a curl: that gives each one a number of its own.
  hair.g = fract(dot(vRest * HAIRS * 8.0 - curl, vec3(1.71, 2.37, 3.13)));
  hair.r = clamp(1.04 - hair.a * hair.a * 1.65, 0.0, 1.0);
  if (woolly < 1.0) {
    vec4 nap = textureGrad(uNoise, vRest * 15.0, dx * 15.0, dy * 15.0);
    hair = mix(vec4(nap.r, nap.g, 0.0, 0.0), hair, woolly);
  }
#endif
#ifdef VELVET
  hair.r = clamp(hair.r * 0.9 + 0.1, 0.0, 1.0);
#endif
#ifdef SKIN
  if (vState.y > 0.01) {
    // Water stands on bare skin in drops, here more of them and there fewer.
    const float D = 3.5, E = 0.004;
    vec3 p = vRest * D + 0.27, gx = dx * D, gy = dy * D;
    float low = mix(0.93, 0.7, smoothstep(0.35, 0.75, tuft.b)), m = textureGrad(uNoise, p, gx, gy).r;
    if (m > low - 0.06) {
      vec3 g = vec3(textureGrad(uNoise, p + vec3(E * D, 0.0, 0.0), gx, gy).r, textureGrad(uNoise, p + vec3(0.0, E * D, 0.0), gx, gy).r, textureGrad(uNoise, p + vec3(0.0, 0.0, E * D), gx, gy).r) - m;
      drop = vec4(g / E * 0.035, smoothstep(low - 0.06, low + 0.02, m)) * vState.y;
    }
  }
#endif
#ifdef DOWN
  hair.r = clamp(0.5 + (hair.r - 0.5) * 0.34 + (tuft.a - 0.5) * 0.9 + (tuft.r - 0.5) * 0.12, 0.0, 1.0);
#endif
}

/** Colour and slope of clean hair. "shell" is 0 at the root and 1 at the tip. */
void paint(inout vec3 col, inout vec3 nt, inout float ao, inout float h, vec3 coat, vec3 n, vec4 hair, vec4 tuft, float shell, float soft) {
  vec3 deep = coat * mix(vec3(0.62), coat, 0.55);
#ifdef GROOMED
  // Longer runs of light and dark along the hair; the slope of a lock shows more than on plush.
  col = mix(coat, mix(deep, coat * 1.08, shell), soft) * (1.0 + ((hair.g - 0.5) * 0.2 + (tuft.a - 0.5) * 0.1) * soft);
#endif
#ifdef LONG
  float lock = smoothstep(0.05, 0.75, tuft.r);
  col = mix(deep * 0.86, coat * 1.04, clamp(shell * 0.55 + lock * 0.55, 0.0, 1.0)) * (0.92 + 0.16 * hair.g);
  nt = normalize(n + (vec3(tuft.b, 0.5, tuft.a) - 0.5) * 1.1);
  ao *= 0.72 + 0.28 * lock;
#endif
#ifdef LOCKS
  // White on the ridges, warm and deep in the grooves; the slope comes from the height of the pile itself.
  float pile = smoothstep(0.05, 0.85, hair.r);
#ifdef TRIM
  float cropped = vTrim * 0.75;
#else
  const float cropped = 0.0;
#endif
  vec3 px = dFdx(vToEye), py = dFdy(vToEye), rx = cross(py, n), ry = cross(n, px);
  float det = dot(px, rx), d1 = clamp(dFdx(curl.x), -0.25, 0.25), d2 = clamp(dFdy(curl.x), -0.25, 0.25);
  // Seen from the side the slope between two pixels is noise: it drew thin dark lines into the folds between the locks.
  vec3 slope = sign(det) * (d1 * rx + d2 * ry) * smoothstep(0.1, 0.5, abs(det) / max(1e-12, length(px) * length(py)));
  if (woolly > 0.0) nt = normalize(mix(nt, (abs(det) * n + slope * 0.012 * (1.0 - 0.5 * cropped)) / max(1e-9, length(abs(det) * n + slope * 0.012)) + (vec3(tuft.b, tuft.a, hair.g) - 0.5) * 0.35, woolly));
  col = mix(mix(coat, mix(deep, coat * 1.04, shell), soft * 0.6), mix(mix(deep, coat, 0.45), coat * 1.06, clamp(pile * 0.75 + shell * 0.35 + cropped * 0.45, 0.0, 1.0)), woolly);
  ao *= mix(1.0, 0.74 + 0.26 * max(pile, cropped), woolly);
#elif defined(CURLY)
  vec3 o = curl - n * dot(curl, n), e1 = normalize(cross(n, vec3(0.12, 1.0, 0.07))), e2 = cross(n, e1);
  float r = length(o), hand = hair.g > 0.5 ? 1.0 : -1.0;
  // A lock rolled up: one thick strand going round and round.
  float s = fract(atan(dot(o, e2), dot(o, e1)) * 0.15915 * hand + r * 3.1 + hair.g * 7.0), rope = 1.0 - abs(s * 2.0 - 1.0);
  float round_ = smoothstep(0.0, 0.55, rope), dome = smoothstep(0.15, 0.85, h), clear = woolly * smoothstep(0.4, 0.16, fwidth(r) * 3.1) * smoothstep(0.1, 0.6, dome);
  vec3 way = o / max(r, 0.02);
  nt = normalize(mix(nt, n + o * 2.6 + way * (s < 0.5 ? -0.5 : 0.5) * (1.0 - round_) * clear, woolly));
  vec3 ball = mix(mix(deep, coat, 0.35), coat * 1.05, dome) * mix(1.0, 0.8 + 0.24 * round_, clear);
  col = mix(mix(coat, mix(deep, coat * 1.04, shell), soft * 0.6), ball, woolly);
  ao *= mix(1.0, 0.66 + 0.34 * dome, woolly);
#endif
#ifdef CURLY
  h = mix(h, 0.46, vState.y * 0.75 * (1.0 - woolly)); // wet, the short hair of the face lies flat
#endif
#ifdef VELVET
  // Sleek: hardly a strand to see, but every fold of the skin.
  col = mix(coat * mix(vec3(0.86), coat, 0.2), coat * 1.03, shell * 0.6 + 0.4 * h) * (0.97 + 0.06 * hair.g);
  nt = normalize(n + (vec3(tuft.b, tuft.a, 1.0 - 0.5 * (tuft.b + tuft.a)) - 0.5) * 0.22);
  ao *= mix(0.55, 1.0, smoothstep(0.35, 0.95, ao));
  h = mix(h, 0.46, vState.y * 0.75); // wet it lies flat: no single hair catches the light
#endif
#ifdef DOWN
  col = mix(coat * mix(vec3(0.80), coat, 0.5), coat * 1.05, shell * 0.75 + 0.25 * tuft.a);
  nt = normalize(n + (vec3(tuft.b, tuft.a, tuft.r) - 0.5) * 0.55 * soft);
#endif
#ifdef SKIN
  // Fine pebbles; a shell, where the second colour is, has a grain of darker clouds instead.
  float plate = vMask.r, pebble = smoothstep(0.02, 0.4, hair.r);
  col = coat * mix(mix(0.9, 1.02, pebble) * (0.92 + 0.16 * tuft.a), 0.86 + 0.18 * smoothstep(0.3, 0.7, tuft.b) + 0.1 * tuft.a, plate);
  nt = normalize(n + (vec3(tuft.b, tuft.a, tuft.r) - 0.5) * mix(0.3, 0.08, plate));
  if (uDull.x > 0.0) {
    // Without its shine there is a grey bloom on it, with streaks in it; polished the colour comes out deep and warm.
    float dull = vFlow.x * plate;
    vec3 bloom = vec3(dot(col, vec3(0.34))) * 0.5 + vec3(0.21, 0.2, 0.19);
    col = mix(col * mix(vec3(1.0), vec3(1.1, 1.0, 0.86), plate), bloom * (0.72 + 0.4 * tuft.b + 0.16 * tuft.a), smoothstep(0.0, 0.8, dull) * 0.82);
  }
#ifdef LINING
  col = coat; // what is under a shell: soft and smooth
  nt = n;
#endif
#endif
#ifdef TRIM
#ifndef SKIN
  // Freshly cut: even, pale tips, the skin not far below.
  col = mix(col, coat * (0.92 + 0.16 * h), vTrim * 0.7);
#endif
#endif
}

/** What a coat gives back of the light besides its colour. "dull" is how much dirt, foam and sore skin take of it. */
vec3 gleam(vec3 coat, vec3 n, vec3 nt, vec3 v, vec3 hv, vec4 hair, vec4 tuft, float h, float t, float ndv, float ao, float wet, float dull) {
  vec3 out_ = vec3(0.0);
  float sun = clamp(dot(n, uKeyDir) * 0.75 + 0.35, 0.0, 1.0);
#if defined(GROOMED) || defined(LONG)
  // A strand shines in a band across the hair, not in a dot.
  vec3 along = normalize(vFlow.xyz + n * ((hair.g - 0.5) * 0.35 + (tuft.b - 0.5) * 0.3));
  float th = dot(along, hv);
#ifdef LONG
  float band = pow(max(0.0, 1.0 - th * th), 22.0) * 0.30;
#else
  float band = pow(max(0.0, 1.0 - th * th), 14.0) * 0.13;
#endif
  out_ = (coat * 0.75 + 0.18) * band * sun * (0.35 + 0.65 * h) * (0.4 + 0.6 * t) * (1.0 - 0.6 * dot(coat, vec3(0.3, 0.5, 0.2)));
#endif
#ifdef VELVET
  // Light grazes over the pile: bright where the skin turns away, a soft shine where it faces the window. Wet it is like oiled.
  float th = dot(normalize(vFlow.xyz + n * (tuft.b - 0.5) * 0.4 * wet), hv);
  out_ = (coat * 0.8 + 0.12) * (pow(1.0 - ndv, 1.7) * 0.22 + pow(max(0.0, 1.0 - th * th), 9.0) * 0.10 * sun) + vec3(1.0, 0.95, 0.88) * wet * pow(max(0.0, 1.0 - th * th), 24.0) * sun * 0.14;
#endif
#ifdef CURLY
  out_ = vec3(1.0, 0.95, 0.88) * wet * woolly * pow(clamp(dot(nt, hv), 0.0, 1.0), 26.0) * 0.5;
#endif
#ifdef DOWN
  // Light goes right through the fluff at the outline.
  out_ = (coat * 0.6 + 0.3) * pow(1.0 - ndv, 1.5) * 0.26 * (0.3 + 0.7 * t);
#endif
#ifdef SKIN
  float plate = vMask.r, fres = pow(1.0 - ndv, 4.0);
  vec3 ns = normalize(mix(n, nt, 0.6)), r = reflect(-v, ns);
  float spec = pow(clamp(dot(ns, hv), 0.0, 1.0), mix(16.0, 90.0, plate));
  out_ = vec3(1.0, 0.95, 0.88) * (spec * mix(0.12, 0.6, plate) + (smoothstep(0.15, 0.85, r.y) * 0.09 + fres * 0.22) * mix(0.35, 1.0, plate));
  if (uDull.x > 0.0) {
    // A polished plate mirrors the window, panes and all.
    float shine = (1.0 - smoothstep(0.0, 0.5, vFlow.x)) * plate;
    vec2 at = abs(vec2(r.x - 0.32, r.y - 0.52)), pane = smoothstep(0.27, 0.22, at) * smoothstep(0.012, 0.035, at);
    out_ *= mix(1.0, 0.15 + 1.35 * shine, plate);
    out_ += shine * vec3(1.0, 0.97, 0.92) * (pane.x * pane.y * 0.42 + smoothstep(0.2, 0.9, r.y) * 0.07);
  }
  // Wet: a film that mirrors the window, and drops with a light of their own.
  out_ += wet * (vec3(1.0, 0.97, 0.92) * (pow(clamp(dot(ns, hv), 0.0, 1.0), 40.0) * 0.45 + smoothstep(0.3, 0.9, r.y) * 0.10) + fres * vec3(0.12, 0.15, 0.18));
  if (drop.a > 0.0) {
    vec3 nd = normalize(n - (drop.xyz - n * dot(drop.xyz, n)));
    out_ += drop.a * (vec3(1.0, 0.98, 0.95) * pow(clamp(dot(nd, hv), 0.0, 1.0), 22.0) * 0.8 + (dot(nd, uKeyDir) - dot(n, uKeyDir)) * coat * 0.35);
  }
#endif
  return out_ * ao * (1.0 - dull);
}
#endif
`;
