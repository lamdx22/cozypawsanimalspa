// One tileable 3D texture drives the fur. Sampled at the skin position (not the shell position), every strand is a
// column that runs through all shells, and mipmaps keep it from shimmering at a distance.
//   R strand height, equalised: a threshold t leaves exactly (1 - t) of the surface covered
//   G random value of the strand    B, A two soft low-frequency fields for tufts and ragged edges
import { Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three';

const SIZE = 64;
const CELLS = 12;

let shared: Data3DTexture | null = null;

export function furNoise(): Data3DTexture {
  if (shared) return shared;
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const n = SIZE ** 3;
  const best = new Float32Array(n).fill(9);
  const ids = new Float32Array(n);
  const step = SIZE / CELLS;
  const reach = Math.ceil(step * 1.25);
  for (let c = 0; c < CELLS ** 3; c++) {
    const px = ((c % CELLS) + rnd()) * step;
    const py = ((Math.floor(c / CELLS) % CELLS) + rnd()) * step;
    const pz = (Math.floor(c / CELLS / CELLS) + rnd()) * step;
    const id = rnd();
    const size = 0.8 + 0.45 * rnd(); // some strands are taller and thicker
    const bx = Math.floor(px), by = Math.floor(py), bz = Math.floor(pz);
    for (let z = -reach; z <= reach; z++) {
      const dz = bz + z - pz, iz = ((bz + z + SIZE) % SIZE) * SIZE * SIZE;
      for (let y = -reach; y <= reach; y++) {
        const dy = by + y - py, iy = iz + ((by + y + SIZE) % SIZE) * SIZE;
        const dyz = dy * dy + dz * dz;
        for (let x = -reach; x <= reach; x++) {
          const dx = bx + x - px;
          const d = Math.sqrt(dx * dx + dyz) / (step * size);
          const i = iy + ((bx + x + SIZE) % SIZE);
          if (d < best[i]) {
            best[i] = d;
            ids[i] = id;
          }
        }
      }
    }
  }

  // Equalise: the share of voxels below a value is the value itself.
  const BINS = 2048;
  const hist = new Float32Array(BINS);
  const bin = (d: number) => Math.min(BINS - 1, Math.floor(Math.min(d, 1.999) * (BINS / 2)));
  for (let i = 0; i < n; i++) hist[bin(best[i])]++;
  for (let i = 1; i < BINS; i++) hist[i] += hist[i - 1];

  const smooth = (cells: number) => {
    const v = new Float32Array(cells ** 3);
    for (let i = 0; i < v.length; i++) v[i] = rnd();
    const s = (t: number) => t * t * (3 - 2 * t);
    return (x: number, y: number, z: number) => {
      const fx = (x / SIZE) * cells, fy = (y / SIZE) * cells, fz = (z / SIZE) * cells;
      const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
      const tx = s(fx - ix), ty = s(fy - iy), tz = s(fz - iz);
      const at = (a: number, b: number, c: number) => v[(a % cells) + (b % cells) * cells + (c % cells) * cells * cells];
      const l = (a: number, b: number, t: number) => a + (b - a) * t;
      return l(
        l(l(at(ix, iy, iz), at(ix + 1, iy, iz), tx), l(at(ix, iy + 1, iz), at(ix + 1, iy + 1, iz), tx), ty),
        l(l(at(ix, iy, iz + 1), at(ix + 1, iy, iz + 1), tx), l(at(ix, iy + 1, iz + 1), at(ix + 1, iy + 1, iz + 1), tx), ty),
        tz,
      );
    };
  };
  const b1 = smooth(5), b2 = smooth(11), a1 = smooth(6), a2 = smooth(13);

  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = i % SIZE, y = Math.floor(i / SIZE) % SIZE, z = Math.floor(i / SIZE / SIZE);
    data[i * 4] = Math.round(255 * (1 - hist[bin(best[i])] / n));
    data[i * 4 + 1] = Math.round(255 * ids[i]);
    data[i * 4 + 2] = Math.round(255 * (b1(x, y, z) * 0.65 + b2(x, y, z) * 0.35));
    data[i * 4 + 3] = Math.round(255 * (a1(x, y, z) * 0.65 + a2(x, y, z) * 0.35));
  }
  const tex = new Data3DTexture(data, SIZE, SIZE, SIZE);
  tex.format = RGBAFormat;
  tex.type = UnsignedByteType;
  tex.wrapS = tex.wrapT = tex.wrapR = RepeatWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  shared = tex;
  return tex;
}
