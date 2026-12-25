// Tool pictures come from src/assets/icons; until they exist the game photographs its own 3D tools once.
import { AmbientLight, Box3, DirectionalLight, OrthographicCamera, Scene, Sphere, Vector3, WebGLRenderTarget } from 'three';
import type { WebGLRenderer } from 'three';
import { iconUrl } from '../core/assets';
import { makeProp } from '../core/props';

const made = new Map<string, string>();
const PROP: Record<string, string> = { heart: 'heart', star: 'star' };

export function prepareIcons(renderer: WebGLRenderer, names: readonly string[]): void {
  const missing = names.filter((n) => !iconUrl(n) && !made.has(n));
  if (!missing.length) return;
  const size = 192;
  const scene = new Scene();
  const key = new DirectionalLight('#ffffff', 2.6);
  key.position.set(1, 2, 3);
  scene.add(key, new AmbientLight('#ffe9e6', 1.7));
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  const target = new WebGLRenderTarget(size, size, { samples: 4 });
  const px = new Uint8Array(size * size * 4);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d')!;
  const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
  const gamma = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * (i / 255) ** (1 / 2.2));
  for (const name of missing) {
    const m = makeProp(PROP[name] ?? `tool_${name}`);
    if (!PROP[name]) m.rotation.set(0.12, name === 'shower' || name === 'dryer' || name === 'brush' ? 2.5 : -0.35, name === 'treat' ? 0.4 : -0.35);
    scene.add(m);
    const s = new Box3().setFromObject(m).getBoundingSphere(new Sphere());
    cam.position.copy(s.center).add(new Vector3(0, 0, 3));
    cam.left = cam.bottom = -s.radius * 0.8;
    cam.right = cam.top = s.radius * 0.8;
    cam.updateProjectionMatrix();
    renderer.setRenderTarget(target);
    renderer.setClearAlpha(0);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, size, size, px);
    const img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const a = (y * size + x) * 4, b = ((size - 1 - y) * size + x) * 4;
        const k = px[a + 3] ? 255 / px[a + 3] : 0;
        for (let c = 0; c < 3; c++) img.data[b + c] = gamma[Math.min(255, Math.round(px[a + c] * k))];
        img.data[b + 3] = px[a + 3];
      }
    }
    g.putImageData(img, 0, 0);
    made.set(name, cv.toDataURL('image/png'));
    scene.remove(m);
  }
  renderer.setRenderTarget(before);
  renderer.setClearAlpha(alpha);
  target.dispose();
}

export function iconSrc(name: string): string {
  return iconUrl(name) ?? made.get(name) ?? '';
}

const svg = (body: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
export const GLYPH = {
  pause: svg('<rect x="12" y="10" width="9" height="28" rx="4.5"/><rect x="27" y="10" width="9" height="28" rx="4.5"/>'),
  home: svg('<path d="M24 7 6 23a3 3 0 0 0 2 5h3v10a4 4 0 0 0 4 4h5V31h8v11h5a4 4 0 0 0 4-4V28h3a3 3 0 0 0 2-5z"/>'),
  check: svg('<path d="m12 25 8 8 16-18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'),
  sound: svg('<path d="M8 19h7l10-8v26l-10-8H8z"/><path d="M31 17c4 4 4 10 0 14M36 12c7 7 7 17 0 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'),
  music: svg('<path d="M18 12 38 8v23.500a6 5 0 1 1-4-4.700V16.500L22 19v15.500a6 5 0 1 1-4-4.700z"/>'),
  play: svg('<path d="M15 9.500v29a3 3 0 0 0 4.600 2.500l22-14.500a3 3 0 0 0 0-5L19.600 7a3 3 0 0 0-4.600 2.500z"/>'),
};

const starPath = 'M24 4.500 30 17.200l13.800 1.800-10.100 9.600 2.500 13.800L24 35.700l-12.200 6.700 2.500-13.800L4.200 19 18 17.200z';
export const starSvg = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${starPath}" stroke-linejoin="round" stroke-width="5"/></svg>`;
