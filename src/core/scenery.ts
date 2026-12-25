// The baked places: the spa room, the clinic and the garden. Their light is painted into the textures, so they draw unlit.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector4,
} from 'three';
import type { MeshStandardMaterial, Texture } from 'three';
import type { StationId } from '../data/levels';
import { loadModel } from './assets';

function unlit(scene: Group): Group {
  const done = new Map<string, MeshBasicMaterial>();
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const src = (Array.isArray(o.material) ? o.material[0] : o.material) as MeshStandardMaterial;
    let m = done.get(src.uuid);
    if (!m) {
      const map: Texture | null = src.map ?? src.emissiveMap;
      if (map) {
        map.colorSpace = SRGBColorSpace;
        map.anisotropy = 4;
      }
      m = new MeshBasicMaterial({ map, color: map ? '#ffffff' : src.color, side: src.side, vertexColors: !map && !!o.geometry.getAttribute('color') });
      m.toneMapped = false;
      done.set(src.uuid, m);
    }
    o.material = m;
    o.matrixAutoUpdate = false;
    o.updateMatrix();
  });
  return scene;
}

const box = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => {
  const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: c }));
  m.position.set(x, y, z);
  return m;
};

/** One of the two rooms with the shadow the pet casts on its seat. The pet's origin is the same in both. */
export async function buildRoom(station: StationId): Promise<Group> {
  const group = new Group();
  const spa = station === 'spa';
  const glb = await loadModel(spa ? 'room' : 'clinic');
  if (glb) group.add(unlit(glb));
  else if (spa) {
    group.add(box(9, 5, 0.1, '#f0a99c', 0, 1.9, -2.3), box(9, 0.1, 7, '#f7c3a8', 0, -0.37, 1), box(1.9, 0.3, 1.35, '#ffd3cb', 0, -0.16, 0));
    const rim = new Mesh(new CylinderGeometry(1, 0.9, 0.3, 48, 1, true), new MeshBasicMaterial({ color: '#ffe3dc', side: 2 }));
    rim.scale.set(0.95, 1, 0.67);
    group.add(rim);
  } else group.add(box(9, 5, 0.1, '#a9e2cf', 0, 1.9, -2.3), box(9, 0.1, 7, '#f3e6d3', 0, -0.8, 1), box(1.9, 0.75, 1.3, '#f59ab0', 0, -0.375, 0));
  const shade = blobShadow(1.25, 1.0, spa ? '#7a3b34' : '#8c2f4c', spa ? 0.5 : 0.42);
  shade.position.set(0, 0.006, 0.08);
  group.add(shade);
  return group;
}

export interface GardenPlace { group: Group; slots: Object3D[] }

export async function buildGarden(count: number): Promise<GardenPlace> {
  const group = new Group();
  const slots: Object3D[] = [];
  const glb = await loadModel('garden');
  if (glb) {
    group.add(unlit(glb));
    glb.updateMatrixWorld(true);
    for (let i = 1; i <= count; i++) {
      const s = glb.getObjectByName(`slot_${String(i).padStart(2, '0')}`);
      if (s) slots.push(s);
    }
  } else {
    const lawn = new Mesh(new CylinderGeometry(4.6, 4.1, 0.5, 64), [new MeshBasicMaterial({ color: '#c98f5e' }), new MeshBasicMaterial({ color: '#a5d86a' }), new MeshBasicMaterial({ color: '#c98f5e' })]);
    lawn.position.y = -0.25;
    group.add(lawn);
  }
  // Missing seats: two arcs that face the camera.
  for (let i = slots.length; i < count; i++) {
    const row = i < 5 ? 0 : 1, n = row ? 7 : 5, k = row ? i - 5 : i;
    const o = new Object3D();
    o.position.set((k - (n - 1) / 2) * (row ? 1.15 : 1.25), 0, row ? -0.9 + Math.abs(k - 3) * 0.18 : 1.2);
    group.add(o);
    slots.push(o);
  }
  group.updateMatrixWorld(true);
  return { group, slots };
}

/** The open sky around the garden: clear above, warm near the ground. */
export function skyTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d')!, fill = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, col] of [[0, '#8fd3ee'], [0.34, '#c3e9f0'], [0.6, '#ffeadb'], [1, '#ffc9bd']] as const) fill.addColorStop(at, col);
  g.fillStyle = fill;
  g.fillRect(0, 0, 4, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A soft round shadow lying on the ground. */
export function blobShadow(w: number, d: number, color: string, alpha: number): Mesh {
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uCol: { value: new Color(color) }, uA: { value: alpha } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uCol; uniform float uA; varying vec2 vP; void main() { float a = smoothstep(1.0, 0.25, length(vP)); gl_FragColor = vec4(uCol, a * uA);\n#include <colorspace_fragment>\n}',
  });
  const m = new Mesh(new PlaneGeometry(1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(w, d, 1);
  m.renderOrder = -1;
  return m;
}

const RIPPLES = 5;

/** Bath water: rises before a bath, clouds over with the soap, clears with the rinse and drains away at the end. */
export class Water {
  readonly mesh: Mesh;
  private level = 0;
  private want = 0;
  private murk = 0;
  private murkWant = 0;
  private next = 0;
  private readonly u = {
    uTime: { value: 0 }, uA: { value: 0 }, uMurk: { value: 0 }, uTint: { value: new Color('#ffffff') },
    uRipple: { value: Array.from({ length: RIPPLES }, () => new Vector4(0, 0, 9, 0)) },
  };

  constructor() {
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: this.u,
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime, uA, uMurk; uniform vec3 uTint; uniform vec4 uRipple[${RIPPLES}]; varying vec2 vP;
        void main() {
          vec2 p = vP * 9.0;
          float ring = 0.0;
          for (int i = 0; i < ${RIPPLES}; i++) {
            float d = distance(vP * vec2(1.0, 0.7), uRipple[i].xy * vec2(1.0, 0.7)), r = uRipple[i].z * 0.75;
            ring += uRipple[i].w * smoothstep(0.075, 0.0, abs(d - r)) * max(0.0, 1.0 - uRipple[i].z * 0.8);
          }
          p += ring * 0.8;
          float a = sin(p.x * 1.3 + uTime * 1.1 + sin(p.y * 1.7 - uTime * 0.8) * 1.6);
          float b = sin(p.y * 1.9 - uTime * 0.9 + sin(p.x * 1.1 + uTime * 0.6) * 1.9);
          float glint = clamp(smoothstep(0.72, 1.0, a * b) + ring, 0.0, 1.0);
          vec3 clear = vec3(0.60, 0.85, 0.94), cloudy = mix(vec3(0.86, 0.80, 0.84), uTint, 0.55);
          float swirl = 0.5 + 0.5 * sin(p.x * 0.5 + sin(p.y * 0.8 + uTime * 0.35) * 2.2 + uTime * 0.2);
          vec3 col = mix(mix(clear, cloudy, uMurk * (0.75 + 0.25 * swirl)), vec3(1.0), glint * 0.85);
          float edge = smoothstep(1.0, 0.965, length(vP));
          gl_FragColor = vec4(col, min(0.94, 0.52 + uMurk * 0.3 + glint * 0.35) * uA * edge);
        }`,
    });
    this.mesh = new Mesh(new CircleGeometry(1, 48), mat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.visible = false;
    this.mesh.renderOrder = 2; // over the coat: what is under water is seen through it
  }

  reset(): void {
    this.level = this.want = this.murk = this.murkWant = 0;
  }

  /** 0 empty, 1 a full bath. `now` skips the pouring. */
  fill(to: number, now = false): void {
    this.want = to;
    if (now) this.level = to;
  }

  /** 0 clear, 1 as dirty as it gets; `tint` is what came off the coat. */
  cloud(to: number, tint?: string): void {
    this.murkWant = to;
    if (tint) this.u.uTint.value.set(tint).convertLinearToSRGB();
  }

  /** Height of the surface, or null while the tub is dry. */
  get surface(): number | null {
    return this.level > 0.02 ? this.mesh.position.y : null;
  }

  /** A ring runs over the water from a world point. */
  ripple(x: number, z: number, strength: number): void {
    const s = this.mesh.scale;
    this.u.uRipple.value[this.next].set(x / s.x, -z / s.y, 0, strength);
    this.next = (this.next + 1) % RIPPLES;
  }

  update(dt: number): void {
    this.level += (this.want - this.level) * Math.min(1, dt * 1.6);
    this.murk += (this.murkWant - this.murk) * Math.min(1, dt * 1.2);
    this.mesh.visible = this.level > 0.02;
    this.mesh.position.y = 0.012 + this.level * 0.1;
    this.mesh.scale.set(0.84 + this.level * 0.045, 0.56 + this.level * 0.045, 1);
    this.u.uA.value = Math.min(1, this.level * 4);
    this.u.uMurk.value = this.murk;
    this.u.uTime.value += dt;
    for (const r of this.u.uRipple.value) r.z += dt;
  }
}
