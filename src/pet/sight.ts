// What the camera sees of a pet sitting still. A small depth buffer filled on the CPU answers "is anything in front of
// it" for every vertex at once: a raycast per vertex takes a phone most of a second.
import type { BufferGeometry, Matrix4 } from 'three';
import { Vector3 } from 'three';
import { makeOf } from './hide';
import { BONES, LIDS } from './model';

/** Eye of both rooms' camera. */
export const EYE = new Vector3(0, 1.22, 4.6);

export interface Sight {
  /** 1 where nothing lies between the vertex and the camera. */
  seen: Uint8Array;
  /** Cosine between the skin and the way to the camera: 1 looks straight at it, 0 is the outline. */
  facing: Float32Array;
}

const cache = new WeakMap<BufferGeometry, Sight>();
const parts = new WeakMap<BufferGeometry, Map<number, Uint8Array>>();
/** How far the hair of one part reaches out over the next. */
const HAIR = 0.055;
/** The front edge of the tub: in the spa it hides the feet. Its height, and how far it stands from the middle of the room. */
const RIM = { y: 0.165, z: 0.58 };
/** A pet that needs help hangs its head: its chin comes down this far over the chest. */
const SAG = 0.065;
/** The picture they are looked up in: its size, its corner and the size of a cell, at distance 1 from the eye. */
const W = 220, H = 280, X0 = -0.21, Y0 = -0.32, CELL = 0.0019;
const P = new Vector3();
const N = new Vector3();

/** How squarely a rest-pose point with this normal looks at the camera. */
export function facing(point: Vector3, normal: Vector3): number {
  return P.copy(EYE).sub(point).normalize().dot(normal);
}

/** The tub is between this place and the camera. */
export const belowRim = (at: Vector3): boolean => at.z < RIM.z && EYE.y + ((at.y - EYE.y) * (EYE.z - RIM.z)) / (EYE.z - at.z) < RIM.y;

export function sightOf(fur: BufferGeometry): Sight {
  let hit = cache.get(fur);
  if (!hit) cache.set(fur, (hit = look(fur)));
  return hit;
}

/** The same for one part with the hair of all others in front of it: 1 where a wound on that part shows. */
export function clearOf(fur: BufferGeometry, bone: number): Uint8Array {
  let all = parts.get(fur);
  if (!all) parts.set(fur, (all = new Map()));
  let hit = all.get(bone);
  if (!hit) all.set(bone, (hit = look(fur, bone).seen));
  return hit;
}

/** The same for a pet as it sits right now, hair included: 1 where a vertex shows. `bones` take the rest pose to the world.
 * One pass keeps the two nearest parts of every cell, so a part never hides behind its own hair. */
export function seenNow(fur: BufferGeometry, bones: readonly Matrix4[], least: number): Uint8Array {
  const pos = fur.getAttribute('position'), nor = fur.getAttribute('normal'), tag = fur.getAttribute('aBone').array, mask = fur.getAttribute('aMask'), index = fur.index!.array;
  const n = pos.count, sx = new Float32Array(n), sy = new Float32Array(n), sd = new Float32Array(n), own = new Float32Array(n), out = new Uint8Array(n);
  const near = new Float32Array(W * H).fill(Infinity), next = new Float32Array(W * H).fill(Infinity), who = new Int8Array(W * H).fill(-1);
  const p = new Vector3(), m = new Vector3(), hair = HAIR * makeOf(fur).depth;
  for (let i = 0; i < n; i++) {
    const bone = bones[tag[i]];
    p.fromBufferAttribute(pos, i).applyMatrix4(bone);
    m.fromBufferAttribute(nor, i).transformDirection(bone);
    out[i] = facing(p, m) >= least ? 1 : 0;
    own[i] = EYE.z - p.z;
    p.addScaledVector(m, hair * mask.getW(i));
    const d = (sd[i] = EYE.z - p.z);
    sx[i] = ((p.x - EYE.x) / d - X0) / CELL;
    sy[i] = ((p.y - EYE.y) / d - Y0) / CELL;
  }
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2], part = tag[a];
    if (part >= LIDS) continue; // lids come and go
    const area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]);
    if (area <= 0) continue;
    const loX = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[c]))), hiX = Math.min(W - 1, Math.ceil(Math.max(sx[a], sx[b], sx[c])));
    const loY = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[c]))), hiY = Math.min(H - 1, Math.ceil(Math.max(sy[a], sy[b], sy[c])));
    for (let y = loY; y <= hiY; y++) {
      for (let x = loX; x <= hiX; x++) {
        const u = ((sx[b] - x) * (sy[c] - y) - (sx[c] - x) * (sy[b] - y)) / area, v = ((sx[c] - x) * (sy[a] - y) - (sx[a] - x) * (sy[c] - y)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const d = u * sd[a] + v * sd[b] + (1 - u - v) * sd[c], o = y * W + x;
        if (d < near[o]) {
          if (who[o] !== part) next[o] = near[o];
          near[o] = d;
          who[o] = part;
        } else if (who[o] !== part && d < next[o]) next[o] = d;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (!out[i]) continue;
    // Looked up where the skin itself is, not the tip of its hair.
    p.fromBufferAttribute(pos, i).applyMatrix4(bones[tag[i]]);
    const x = Math.round(((p.x - EYE.x) / own[i] - X0) / CELL), y = Math.round(((p.y - EYE.y) / own[i] - Y0) / CELL);
    if (x < 0 || y < 0 || x >= W || y >= H) { out[i] = 0; continue; }
    const o = y * W + x, other = who[o] === tag[i] ? next[o] : near[o];
    if (other < own[i]) out[i] = 0;
  }
  return out;
}

function look(fur: BufferGeometry, behind = -1): Sight {
  const pos = fur.getAttribute('position'), nor = fur.getAttribute('normal'), tag = fur.getAttribute('aBone'), mask = fur.getAttribute('aMask'), index = fur.index!;
  const depth = new Float32Array(W * H).fill(Infinity);
  const n = pos.count, sx = new Float32Array(n), sy = new Float32Array(n), sd = new Float32Array(n);
  const head = BONES.indexOf('head'), hangs = behind >= 0 && behind < head, coat = HAIR * makeOf(fur).depth;
  for (let i = 0; i < n; i++) {
    const hair = behind >= 0 && tag.getX(i) !== behind ? coat * mask.getW(i) : 0, sag = hangs && tag.getX(i) === head ? SAG : 0;
    const d = (sd[i] = EYE.z - pos.getZ(i) - nor.getZ(i) * hair);
    sx[i] = ((pos.getX(i) + nor.getX(i) * hair - EYE.x) / d - X0) / CELL;
    sy[i] = ((pos.getY(i) - sag + nor.getY(i) * hair - EYE.y) / d - Y0) / CELL;
  }
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    if (tag.getX(a) === behind || tag.getX(a) >= LIDS) continue;
    const area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]);
    if (area <= 0) continue;
    const loX = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[c]))), hiX = Math.min(W - 1, Math.ceil(Math.max(sx[a], sx[b], sx[c])));
    const loY = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[c]))), hiY = Math.min(H - 1, Math.ceil(Math.max(sy[a], sy[b], sy[c])));
    for (let y = loY; y <= hiY; y++) {
      for (let x = loX; x <= hiX; x++) {
        const u = ((sx[b] - x) * (sy[c] - y) - (sx[c] - x) * (sy[b] - y)) / area, v = ((sx[c] - x) * (sy[a] - y) - (sx[a] - x) * (sy[c] - y)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const d = u * sd[a] + v * sd[b] + (1 - u - v) * sd[c];
        if (d < depth[y * W + x]) depth[y * W + x] = d;
      }
    }
  }
  const out: Sight = { seen: new Uint8Array(n), facing: new Float32Array(n) };
  const at = new Vector3();
  for (let i = 0; i < n; i++) {
    out.facing[i] = facing(at.fromBufferAttribute(pos, i), N.fromBufferAttribute(nor, i));
    const x = Math.round(sx[i]), y = Math.round(sy[i]);
    out.seen[i] = x >= 0 && y >= 0 && x < W && y < H && sd[i] <= depth[y * W + x] + (behind < 0 ? 0.035 : 0) ? 1 : 0;
  }
  return out;
}
