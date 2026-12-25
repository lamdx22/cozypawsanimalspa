// A contact sheet of coats, for looking and for measuring. Development only: vite.config.ts builds index.html and nothing else.
//   ?pets=lamb,tabby:gray,puppy:gold:velvet   id, coat, a kind of coat put on by force (needs a groomed model)
//   &states=clean,dust,mud,soap,half,wet,drying,tangle,wound,rash,shear,snip,shorn,miss,acc_bow,...   one row each
//   ?models=room,tools,...   whole models instead, as they come out of loadModel, 640 pixels each
//   &q=high|mid|low  &cell=240  &turn=0.6  &steps=60  &live=1 (moves)  &gray=1 (one grey for all)  &black=1 (outlines)  &fringe=1 (locks over the eyes)
import { AmbientLight, Box3, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, type MeshStandardMaterial, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { loadModel } from '../src/core/assets';
import { loadProps } from '../src/core/props';
import { QUALITY, type Quality } from '../src/core/stage';
import { COATS, type Coat } from '../src/data/coats';
import type { AccessoryId, PetId } from '../src/data/levels';
import { SPECIES } from '../src/data/species';
import { buildAilments } from '../src/pet/ailments';
import { dress } from '../src/pet/dress';
import { hideFor, type Hide } from '../src/pet/hide';
import { loadPet, type PetModel } from '../src/pet/model';
import { Pet } from '../src/pet/pet';

const ask = new URLSearchParams(location.search);
const say = (k: string, or: string): string => ask.get(k) ?? or;
const LIVE = say('live', '') === '1';

// The same picture every time.
let seed = Number(say('seed', '7'));
Math.random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

type State = 'clean' | 'dust' | 'mud' | 'soap' | 'half' | 'wet' | 'drying' | 'tangle' | 'wound' | 'rash' | 'shear' | 'snip' | 'shorn' | 'miss' | AccessoryId;
const FRONT = new Vector3();

/** Brings a fresh pet into one of the states a level can put it in. */
function put(pet: Pet, state: State): void {
  const ail = (type: 'cut' | 'scratch' | 'rash' | 'tangle' | 'mud' | 'grime', dir: [number, number, number], part: 'body' | 'head' = 'body') => ({ type, part, dir }) as const;
  const some = (...list: ReturnType<typeof ail>[]) => {
    const all = buildAilments([{ station: 'clinic', tray: [], ailments: list }], 0, pet);
    for (const a of all) a.update(1 / 30, pet, all, () => {});
  };
  const bath = () => pet.bath;
  if (state.startsWith('acc_')) return void dress(pet, state as AccessoryId);
  if (state === 'dust' || state === 'mud') bath().soil();
  if (state === 'mud') some(ail('mud', [-0.35, -0.1, 1]), ail('grime', [0.6, 0.35, 0.8]), ail('mud', [0.45, 0.75, 0.6], 'head'));
  if (state === 'soap' || state === 'half' || state === 'miss') {
    bath().soil();
    bath().soak();
    if (state === 'soap') bath().finish('dirty', FRONT);
    else for (let y = 0; y < 1.4; y += 0.06) for (let i = 0; i < 4; i++) bath().sweep('dirty', FRONT.set(0.32, y, 0.25), FRONT.clone(), 0.1);
  }
  if (state === 'wet' || state === 'drying') {
    bath().finish('dirty', FRONT);
    bath().finish('soapy', FRONT);
  }
  if (state === 'drying') for (let y = 0; y < 1.4; y += 0.06) for (let i = 0; i < 4; i++) bath().sweep('wet', FRONT.set(0.32, y, 0.25), FRONT.clone(), 0.1);
  if (state === 'tangle') some(ail('tangle', [-0.2, 0.1, 1]));
  if (state === 'wound') some(ail('cut', [-0.35, 0.1, 1]), ail('scratch', [0.5, 0.5, 0.7]));
  if (state === 'rash') some(ail('rash', [-0.1, 0, 1]));
  if (state === 'shear') for (let i = 0; i < 6; i++) pet.shear.cut(FRONT.set(4, 0.5, 0.2), 4, 1); // one half of it, gone over a few times
  if (state === 'snip') pet.shear.cut(FRONT.set(0.09, 0.72, 0.3), 0.04, 1); // one place, whatever hangs there
  if (state === 'shorn') pet.shear.cut(FRONT.set(0, 0.5, 0), 4, 1);
  if (state === 'miss') pet.furU.uMiss.value.set(1, 0, 0, 1);
}

/** The model of a pet, in another coat than its own when one is asked for. */
async function modelOf(id: PetId, hide?: Hide): Promise<PetModel> {
  const model = await loadPet(id);
  if (!hide) return model;
  const fur = model.fur.clone();
  return { ...model, fur, hide: hideFor(hide, fur) };
}

export interface Sheet { draw(): void; renderer: WebGLRenderer; pets: Pet[][]; bench(rounds?: number): Promise<unknown> }

/** Rooms from where the player stands, anything else from the front with a little light on it. */
async function openModels(names: string[]): Promise<Sheet> {
  const cell = 640, renderer = new WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#sheet')!, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Number(say('dpr', String(devicePixelRatio))));
  renderer.setSize(cell * names.length, cell);
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  const box = new Box3(), size = new Vector3(), mid = new Vector3(), shots: { scene: Scene; camera: PerspectiveCamera }[] = [];
  for (const name of names) {
    const model = (await loadModel(name))!, scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.05, 60), sun = new DirectionalLight('#fff0d8', 2.1), place = /^(room|clinic|garden)$/.test(name);
    if (place) model.traverse((o) => { if (o instanceof Mesh) o.material = new MeshBasicMaterial({ map: (o.material as MeshStandardMaterial).map, side: 2 }); });
    else model.children.forEach((o, i) => o.position.set((i % 4) * 0.7, -Math.floor(i / 4) * 0.7, 0)); // they all stand in one place
    scene.background = new Color('#f6c3b8');
    sun.position.set(2.6, 3.2, 2.6);
    scene.add(model, sun, new AmbientLight('#ffe4dc', 1.2));
    box.setFromObject(model).getCenter(mid);
    if (place) camera.position.set(0, 1.6, name === 'garden' ? 9 : 5.4);
    else camera.position.copy(mid).add(new Vector3(0, 0, box.getSize(size).length() * 1.75));
    if (place) mid.set(0, 0.5, 0);
    camera.lookAt(mid);
    shots.push({ scene, camera });
  }
  const draw = () => shots.forEach(({ scene, camera }, i) => {
    renderer.setViewport(i * cell, 0, cell, cell);
    renderer.setScissor(i * cell, 0, cell, cell);
    renderer.clear();
    renderer.render(scene, camera);
  });
  draw();
  return { draw, renderer, pets: [], bench: async () => null };
}

async function open(): Promise<Sheet> {
  const pets = say('pets', 'puppy,kitten,bunny,panda').split(',').map((s) => s.split(':'));
  const states = say('states', 'clean').split(',') as State[];
  const cell = Number(say('cell', '240')), high = Math.round(cell * Number(say('tall', '1.25')));
  const shells = QUALITY[say('q', 'high') as Quality].shells, turn = Number(say('turn', '0')), steps = Number(say('steps', '40'));
  const canvas = document.querySelector<HTMLCanvasElement>('#sheet')!;
  const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Number(say('dpr', String(devicePixelRatio))));
  renderer.setSize(cell * pets.length, high * states.length);
  renderer.autoClear = false;
  const camera = new PerspectiveCamera(Number(say('fov', '20')), cell / high, 0.4, 60), mid = Number(say('mid', '0.56'));
  camera.position.set(0, mid + 0.55, 4.6);
  camera.lookAt(0, mid, 0);
  const flat = new MeshBasicMaterial({ color: '#000000' });

  if (say('fringe', '')) for (const s of Object.values(SPECIES)) s.cropped = false;
  await loadProps();
  const grid: { pet: Pet; scene: Scene }[][] = [];
  for (const [row, state] of states.entries()) {
    const line: { pet: Pet; scene: Scene }[] = [];
    for (const [col, [id, coat, hide]] of pets.entries()) {
      const kind = id as PetId, coats = COATS[kind] as Record<string, Coat>;
      const pet = new Pet(kind, await modelOf(kind, hide as Hide | undefined), coat ? coats[coat] : Object.values(coats)[0], SPECIES[kind], shells);
      if (say('gray', '')) {
        for (const u of [pet.furU.uBase, pet.furU.uSecond, pet.furU.uAccent]) u.value = new Color('#a8a4a0');
      }
      const scene = new Scene(), turned = new Group();
      scene.background = new Color(say('bg', '#f6c3b8'));
      const sun = new DirectionalLight('#fff0d8', 2.1);
      sun.position.set(2.6, 3.2, 2.6);
      turned.rotation.y = turn;
      turned.add(pet.group);
      turned.updateMatrixWorld();
      scene.add(turned, sun, new AmbientLight('#ffe4dc', 1.2));
      pet.setComfort(Number(say('comfort', '0.9')));
      put(pet, state);
      if (say('win', '')) pet.setStage('win');
      if (say('hold', '')) {
        pet.hold = say('hold', '') as Pet['hold'];
        pet.holdAt.set(0.2, 0.6, 0.4);
      }
      if (say('black', '')) scene.overrideMaterial = flat;
      for (let i = 0; i < steps; i++) {
        pet.update(1 / 30);
        if (/dust|mud|soap|half|wet|drying|miss/.test(state)) pet.bath.update(1 / 30);
      }
      line.push({ pet, scene });
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.style.left = `${col * cell + 6}px`;
      tag.style.top = `${row * high + 6}px`;
      tag.textContent = `${id}${hide ? ' as ' + hide : ''}  ${state}`;
      if (say('tags', '1') === '1') document.body.append(tag);
    }
    grid.push(line);
  }

  const one = (col: number, row: number): void => {
    renderer.setViewport(col * cell, (states.length - 1 - row) * high, cell, high);
    renderer.setScissor(col * cell, (states.length - 1 - row) * high, cell, high);
    renderer.clear();
    renderer.render(grid[row][col].scene, camera);
  };
  const draw = (): void => {
    renderer.setScissorTest(true);
    grid.forEach((line, row) => line.forEach((_, col) => one(col, row)));
  };
  /** Milliseconds the GPU needs for one picture of every pet, the median of many, taken in turns so that a busy machine is
   * unfair to none. */
  const bench = async (rounds = 40): Promise<unknown> => {
    const gl = renderer.getContext() as WebGL2RenderingContext, px = new Uint8Array(4), many = Number(say('many', '12'));
    const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
    const took: number[][] = pets.map(() => []);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, cell * pets.length, high * states.length);
    camera.aspect = (cell * pets.length) / (high * states.length);
    camera.updateProjectionMatrix();
    const wait = () => new Promise((r) => setTimeout(r, 0));
    for (let r = -3; r < rounds; r++) for (let i = 0; i < pets.length; i++) {
      const c = (i + Math.max(0, r)) % pets.length, q = timer ? gl.createQuery() : null, t0 = performance.now();
      if (q) gl.beginQuery(timer!.TIME_ELAPSED_EXT, q);
      for (let k = 0; k < many; k++) {
        renderer.clear();
        renderer.render(grid[0][c].scene, camera);
      }
      if (q) gl.endQuery(timer!.TIME_ELAPSED_EXT);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let ms = performance.now() - t0;
      if (q) {
        while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) await wait();
        ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q);
      }
      if (r >= 0) took[c].push(ms / many);
      await wait();
    }
    return { gpu: (gl.getExtension('WEBGL_debug_renderer_info') && gl.getParameter(37446)) || '?', timer: !!timer, ms: took.map((v, i) => ({ pet: pets[i].join(':'), median: v.sort((a, b) => a - b)[v.length >> 1], best: v[Math.floor(v.length * 0.1)] })) };
  };
  draw();
  if (LIVE) {
    let last = performance.now();
    const loop = (now: number): void => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const line of grid) for (const { pet } of line) pet.update(dt);
      draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  return { draw, renderer, pets: grid.map((l) => l.map((c) => c.pet)), bench };
}

declare global { interface Window { coats?: Sheet; coatsError?: string } }
(ask.has('models') ? openModels(say('models', '').split(',')) : open()).then((s) => { window.coats = s; }, (e) => { window.coatsError = String(e?.stack ?? e); });
