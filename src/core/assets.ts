// Every asset is inlined into dist/index.html by Vite. A file that is not there yet (or does not parse)
// resolves to null and the caller falls back to a stand-in built in code, so the game always runs.
import type { Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { unpack } from './unpack';

// Only what the game uses is named here: anything else lying in src/assets would still end up in the build,
// and the whole page must stay under 11 MB.
const glbUrls = import.meta.glob<string>(
  ['../assets/{room,clinic,garden,tools,props,tools_clinic,props_clinic}.glb', '../assets/pets/{puppy,pug,kitten,bunny,panda,fox,golden,tabby,lamb,hedgehog,turtle,penguin,shihtzu}.glb'],
  { eager: true, query: '?url', import: 'default' },
);
const iconUrls = import.meta.glob<string>(
  [
    '../assets/icons/{tweezers,sponge,scrubber,shower,dryer,bandage,brush,treat,heart,star,home}.webp',
    '../assets/icons/{cotton,ointment,icepack,xray,wrap,thermometer,syrup,stethoscope,eyedrops,magnifier}.webp',
  ],
  { eager: true, query: '?url', import: 'default' },
);

const loader = new GLTFLoader();
const cache = new Map<string, Promise<Group | null>>();

async function bytes(url: string): Promise<Uint8Array<ArrayBuffer>> {
  if (!url.startsWith('data:')) return new Uint8Array(await (await fetch(url)).arrayBuffer()); // the dev server only
  const text = atob(url.slice(url.indexOf(',') + 1));
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out;
}

export const hasModel = (name: string): boolean => `../assets/${name}.glb` in glbUrls;

/** The scene of `src/assets/<name>.glb`, parsed once. The caller must clone what it changes. */
export function loadModel(name: string): Promise<Group | null> {
  let hit = cache.get(name);
  if (!hit) {
    const url = glbUrls[`../assets/${name}.glb`];
    hit = !url
      ? Promise.resolve(null)
      : bytes(url)
          .then((data) => loader.parseAsync(unpack(data), ''))
          .then((gltf) => gltf.scene as Group)
          .catch((e) => {
            console.warn(`[assets] ${name}.glb does not load, using the stand-in`, e);
            return null;
          });
    cache.set(name, hit);
  }
  return hit;
}

export function iconUrl(name: string): string | null {
  return iconUrls[`../assets/icons/${name}.webp`] ?? null;
}
