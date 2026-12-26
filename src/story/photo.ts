// The game's camera for the story: cut-out portraits of 3D things, and prints of what is on the screen.
import {
  Box3, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderTarget,
} from 'three';
import type { Object3D, Texture, WebGLRenderer } from 'three';

/** A canvas goes on the page as it is, so it shows in one place at a time: the last one. */
export type Picture = HTMLCanvasElement | string;

export function pictureEl(p: Picture): HTMLElement {
  if (typeof p !== 'string') return p;
  const img = new Image();
  img.src = p;
  img.alt = '';
  img.draggable = false;
  return img;
}

export interface PortraitOptions {
  /** Longest side in real pixels, before the empty margins are cut off. */
  size: number;
  /** World box to fit; the whole object when left out. */
  box?: Box3;
  /** Camera angle around the object and above it, in degrees. */
  yaw?: number;
  pitch?: number;
  /** What glossy things reflect: `stage.scene.environment`. */
  environment?: Texture | null;
  /** Keep the full square, for pictures that must line up. */
  uncut?: boolean;
}

interface Sitting {
  scene: Scene;
  cam: PerspectiveCamera;
  target: WebGLRenderTarget;
  /** The object goes back where it was. */
  leave(): void;
}

/** Photograph one object on a clear background, with the colours it has on the screen. The object goes back where it was. */
export function portrait(renderer: WebGLRenderer, object: Object3D, o: PortraitOptions): HTMLCanvasElement {
  return shoot(renderer, sit(object, o), o);
}

/**
 * The same picture without a stop: most of what a portrait costs is the wait for its shaders, and here they are made
 * beside the game. The object belongs to the camera until the picture is there.
 */
export async function portraitSoon(renderer: WebGLRenderer, object: Object3D, o: PortraitOptions): Promise<HTMLCanvasElement> {
  const s = sit(object, o), before = renderer.getRenderTarget();
  renderer.setRenderTarget(s.target); // where it is drawn is part of the shader
  const ready = renderer.compileAsync(s.scene, s.cam);
  renderer.setRenderTarget(before);
  await ready;
  return shoot(renderer, s, o);
}

function sit(object: Object3D, o: PortraitOptions): Sitting {
  const { size } = o;
  const scene = new Scene();
  scene.environment = o.environment ?? null;
  scene.environmentIntensity = 0.75;
  const key = new DirectionalLight('#fff0d8', 2.1);
  key.position.set(2.6, 3.2, 2.6);
  scene.add(key, new HemisphereLight('#fff4f0', '#f0a9a0', 1.0));

  const home = object.parent, seen = object.visible;
  scene.add(object);
  object.visible = true;
  object.updateMatrixWorld(true);
  const box = o.box ?? new Box3().setFromObject(object);
  const look = box.getCenter(new Vector3()), span = box.getSize(new Vector3());
  const reach = Math.max(span.x, span.y) * 0.56, yaw = ((o.yaw ?? 0) * Math.PI) / 180, pitch = ((o.pitch ?? 6) * Math.PI) / 180;
  const cam = new PerspectiveCamera(24, 1, 0.05, 60);
  const far = reach / Math.tan((12 * Math.PI) / 180) + span.z * 0.5;
  cam.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * far, look.y + Math.sin(pitch) * far, look.z + Math.cos(yaw) * Math.cos(pitch) * far);
  cam.lookAt(look);

  // Marked as a screen, the target gets the same sRGB output (and blending) as the canvas instead of linear light.
  const target = new WebGLRenderTarget(size, size, { samples: 4, colorSpace: SRGBColorSpace, internalFormat: 'RGBA8' });
  (target as WebGLRenderTarget & { isXRRenderTarget: boolean }).isXRRenderTarget = true;
  const leave = (): void => {
    target.dispose();
    if (home) home.add(object);
    else object.removeFromParent();
    object.visible = seen;
  };
  return { scene, cam, target, leave };
}

function shoot(renderer: WebGLRenderer, { scene, cam, target, leave }: Sitting, { size, uncut }: PortraitOptions): HTMLCanvasElement {
  const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
  renderer.setRenderTarget(target);
  renderer.setClearAlpha(0);
  renderer.clear();
  renderer.render(scene, cam);
  const px = new Uint8Array(size * size * 4);
  renderer.readRenderTargetPixels(target, 0, 0, size, size, px);
  renderer.setRenderTarget(before);
  renderer.setClearAlpha(alpha);
  leave();

  // Rows come bottom first and colours come multiplied by alpha: put both right, and find the edges on the way.
  const img = new ImageData(size, size), out = img.data;
  let x0 = size, x1 = -1, y0 = size, y1 = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const a = (y * size + x) * 4, b = ((size - 1 - y) * size + x) * 4, v = px[a + 3];
      if (v === 0) continue;
      const k = 255 / v;
      out[b] = px[a] * k;
      out[b + 1] = px[a + 1] * k;
      out[b + 2] = px[a + 2] * k;
      out[b + 3] = v;
      if (v < 24) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (size - 1 - y < y0) y0 = size - 1 - y;
      if (size - 1 - y > y1) y1 = size - 1 - y;
    }
  }
  if (uncut || x1 < 0) x0 = y0 = 0, x1 = y1 = size - 1;
  const cv = document.createElement('canvas');
  cv.width = x1 - x0 + 1;
  cv.height = y1 - y0 + 1;
  cv.getContext('2d')!.putImageData(img, -x0, -y0);
  return cv;
}

/**
 * A print of part of the game canvas, `rect` in CSS pixels. Call it right after `stage.render()` in the same frame:
 * later the drawing buffer is empty.
 */
export function snapshot(source: HTMLCanvasElement, rect: { x: number; y: number; width: number; height: number }, width: number): HTMLCanvasElement {
  const k = source.width / (source.clientWidth || source.width);
  const cv = document.createElement('canvas');
  cv.width = Math.round(width);
  cv.height = Math.round((width * rect.height) / rect.width);
  const g = cv.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, rect.x * k, rect.y * k, rect.width * k, rect.height * k, 0, 0, cv.width, cv.height);
  return cv;
}

// ---- Quack ----------------------------------------------------------------------------------------------------------

/** Quack turns his head and nods while he talks: one short film, played by quack.ts. */
export const FILM = { frames: 10, size: 176 };
let film: HTMLCanvasElement | null = null;

/** Once, when the props are loaded: `prepareQuack(stage.renderer, makeProp('duck'), stage.scene.environment)`. */
export function prepareQuack(renderer: WebGLRenderer, duck: Object3D, environment: Texture | null): void {
  if (film) return;
  const { frames, size } = FILM;
  const cv = document.createElement('canvas');
  cv.width = frames * size;
  cv.height = size;
  const g = cv.getContext('2d')!;
  duck.position.set(0, 0, 0);
  duck.rotation.set(0, 0, 0);
  // Room for the leaning, the same in every frame, so the duck stands still while it moves.
  const box = new Box3().setFromObject(duck).expandByScalar(0.012);
  for (let i = 0; i < frames; i++) {
    const a = (i / frames) * Math.PI * 2;
    duck.rotation.set(Math.sin(a * 2) * 0.09, 0.5 + Math.sin(a) * 0.2, Math.sin(a) * 0.075);
    g.drawImage(portrait(renderer, duck, { size, box, pitch: 8, environment, uncut: true }), i * size, 0);
  }
  duck.rotation.set(0, 0, 0);
  film = cv;
}

export function quackFrame(g: CanvasRenderingContext2D, frame: number): void {
  const { frames, size } = FILM;
  g.clearRect(0, 0, size, size);
  if (film) g.drawImage(film, (frame % frames) * size, 0, size, size, 0, 0, size, size);
}

/** Quack standing still, a new canvas each time: the stamp, the last reunion. */
export function quackStill(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = FILM.size;
  quackFrame(cv.getContext('2d')!, 0);
  return cv;
}
