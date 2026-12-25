// Camera-facing sprites from one small atlas drawn at start-up: hearts, sparkles, bubbles, puffs, hair, crumbs, wind.
// One draw call for all of them.
import {
  BufferAttribute, CanvasTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh,
  ShaderMaterial, Vector3,
} from 'three';
import { rand } from '../core/tween';

export type SpriteId =
  | 'heart' | 'spark' | 'bubble' | 'puff' | 'star' | 'hair' | 'crumb' | 'wind' | 'ring' | 'zed' | 'dot' | 'shadow' | 'petal' | 'face' | 'swirl' | 'snow';
const ORDER: SpriteId[] = ['heart', 'spark', 'bubble', 'puff', 'star', 'hair', 'crumb', 'wind', 'ring', 'zed', 'dot', 'shadow', 'petal', 'face', 'swirl', 'snow'];
const GRID = 4;
const CELL = 128;

export interface Sprite {
  on: boolean;
  pos: Vector3;
  vel: Vector3;
  size: number;
  grow: number;
  rot: number;
  spin: number;
  life: number;
  age: number;
  gravity: number;
  drag: number;
  wobble: number;
  cell: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
}

export interface SpriteOptions {
  size?: number;
  /** Size at the end of its life, as a share of `size`. */
  grow?: number;
  vel?: [number, number, number];
  life?: number;
  gravity?: number;
  drag?: number;
  wobble?: number;
  rot?: number;
  spin?: number;
  color?: [number, number, number];
  alpha?: number;
}

export class Sprites {
  readonly mesh: Mesh;
  private readonly pool: Sprite[];
  private readonly geo = new InstancedBufferGeometry();
  private readonly aPos: InstancedBufferAttribute;
  private readonly aMisc: InstancedBufferAttribute;
  private readonly aCol: InstancedBufferAttribute;
  private next = 0;

  constructor(max: number) {
    const g = this.geo;
    g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aPos = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    this.aMisc = new InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    this.aCol = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    g.setAttribute('aPos', this.aPos);
    g.setAttribute('aMisc', this.aMisc);
    g.setAttribute('aCol', this.aCol);
    g.instanceCount = 0;
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uMap: { value: drawAtlas() } },
      vertexShader: /* glsl */ `
        attribute vec4 aPos; attribute vec2 aMisc; attribute vec4 aCol;
        varying vec2 vUv; varying vec4 vCol;
        void main() {
          float c = cos(aMisc.x), s = sin(aMisc.x);
          vec2 q = mat2(c, s, -s, c) * position.xy * aPos.w;
          vec4 v = viewMatrix * vec4(aPos.xyz, 1.0);
          v.xy += q;
          vec2 cell = vec2(mod(aMisc.y, ${GRID}.0), floor(aMisc.y / ${GRID}.0));
          vUv = vec2(cell.x + position.x + 0.5, ${GRID}.0 - 1.0 - cell.y + position.y + 0.5) / ${GRID}.0;
          vCol = aCol;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv; varying vec4 vCol;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a * vCol.a < 0.004) discard;
          gl_FragColor = vec4(t.rgb * vCol.rgb, t.a * vCol.a);
        }`,
    });
    this.mesh = new Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.pool = Array.from({ length: max }, () => ({
      on: false, pos: new Vector3(), vel: new Vector3(), size: 0, grow: 1, rot: 0, spin: 0, life: 1, age: 0, gravity: 0, drag: 0, wobble: 0, cell: 0, r: 1, g: 1, b: 1, alpha: 1,
    }));
  }

  /** Returns the live sprite, so a caller can carry it along by moving `pos`. */
  emit(id: SpriteId, at: Vector3, o: SpriteOptions = {}): Sprite {
    const s = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    s.on = true;
    s.pos.copy(at);
    s.vel.set(...(o.vel ?? [0, 0, 0]));
    s.size = o.size ?? 0.1;
    s.grow = o.grow ?? 1;
    s.rot = o.rot ?? 0;
    s.spin = o.spin ?? 0;
    s.life = o.life ?? 1;
    s.age = 0;
    s.gravity = o.gravity ?? 0;
    s.drag = o.drag ?? 0;
    s.wobble = o.wobble ?? 0;
    s.cell = ORDER.indexOf(id);
    [s.r, s.g, s.b] = o.color ?? [1, 1, 1];
    s.alpha = o.alpha ?? 1;
    return s;
  }

  // Ready-made bursts, so every caller speaks the same visual language.

  hearts(at: Vector3, n: number, spread = 0.12): void {
    for (let i = 0; i < n; i++) {
      this.emit('heart', P.copy(at).add(V.set(rand(-spread, spread), rand(-spread, spread) * 0.6, rand(0, 0.08))), {
        size: rand(0.07, 0.13), vel: [rand(-0.18, 0.18), rand(0.3, 0.6), 0.1], life: rand(0.9, 1.5), drag: 0.8, wobble: 0.35, rot: rand(-0.3, 0.3),
      });
    }
  }

  sparkle(at: Vector3, n: number, spread = 0.14): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), r = rand(0.3, 1) * spread;
      this.emit('spark', P.set(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, at.z + rand(0.02, 0.08)), {
        size: rand(0.06, 0.15), grow: 0.2, vel: [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0], life: rand(0.45, 0.95), spin: rand(-1.5, 1.5), rot: rand(0, 1.5),
      });
    }
  }

  bubble(at: Vector3, size = rand(0.03, 0.09), life = rand(2.4, 4.5)): void {
    this.emit('bubble', at, { size, vel: [rand(-0.1, 0.1), rand(0.12, 0.3), rand(0, 0.08)], life, wobble: rand(0.06, 0.16), drag: 0.15, alpha: 0.95, grow: 1.12 });
  }

  puff(at: Vector3, n: number, color: [number, number, number] = [1, 1, 1], spread = 0.4): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      this.emit('puff', at, { size: rand(0.05, 0.1), grow: 2, vel: [Math.cos(a) * spread, Math.sin(a) * spread, 0.1], drag: 4, life: rand(0.35, 0.6), color, alpha: 0.8 });
    }
  }

  /** Dirty water running down the coat. */
  trickle(at: Vector3, n: number, color: [number, number, number] = [0.42, 0.27, 0.16]): void {
    for (let i = 0; i < n; i++) {
      this.emit('dot', P.copy(at).add(V.set(rand(-0.05, 0.05), rand(-0.04, 0.03), 0.05)), {
        size: rand(0.025, 0.05), grow: 0.5, vel: [rand(-0.02, 0.02), rand(-0.25, -0.05), 0.02], gravity: rand(0.25, 0.8), life: rand(0.5, 1), color, alpha: 0.8,
      });
    }
  }

  clear(): void {
    for (const s of this.pool) s.on = false;
  }

  update(dt: number): void {
    let n = 0;
    const p = this.aPos.array as Float32Array, m = this.aMisc.array as Float32Array, c = this.aCol.array as Float32Array;
    for (const s of this.pool) {
      if (!s.on) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.on = false;
        if (s.cell === BUBBLE && s.size > 0.045) this.emit('ring', s.pos, { size: s.size, grow: 1.7, life: 0.18 });
        continue;
      }
      const f = Math.exp(-s.drag * dt);
      s.vel.multiplyScalar(f);
      s.vel.y -= s.gravity * dt;
      s.pos.addScaledVector(s.vel, dt);
      s.rot += s.spin * dt;
      const k = s.age / s.life;
      const pop = Math.min(1, s.age * 9);
      const fade = s.cell === BUBBLE ? 1 : Math.min(1, (1 - k) * 3);
      p[n * 4] = s.pos.x + Math.sin(s.age * 3.1 + s.life * 20) * s.wobble * Math.min(1, s.age) * 0.4;
      p[n * 4 + 1] = s.pos.y;
      p[n * 4 + 2] = s.pos.z;
      p[n * 4 + 3] = s.size * (1 + (s.grow - 1) * k) * (0.35 + 0.65 * pop);
      m[n * 2] = s.rot;
      m[n * 2 + 1] = s.cell;
      c[n * 4] = s.r;
      c[n * 4 + 1] = s.g;
      c[n * 4 + 2] = s.b;
      c[n * 4 + 3] = s.alpha * fade * Math.min(1, s.age * 14);
      n++;
    }
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    this.aPos.needsUpdate = this.aMisc.needsUpdate = this.aCol.needsUpdate = true;
  }
}

const P = new Vector3();
const V = new Vector3();
const BUBBLE = ORDER.indexOf('bubble');

function drawAtlas(): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = GRID * CELL;
  const g = cv.getContext('2d')!;
  const at = (id: SpriteId, draw: () => void) => {
    const i = ORDER.indexOf(id);
    g.save();
    g.beginPath();
    g.rect((i % GRID) * CELL, Math.floor(i / GRID) * CELL, CELL, CELL);
    g.clip();
    g.translate((i % GRID) * CELL + CELL / 2, Math.floor(i / GRID) * CELL + CELL / 2);
    draw();
    g.restore();
  };
  const radial = (r0: number, r1: number, stops: [number, string][], x = 0, y = 0) => {
    const gr = g.createRadialGradient(x, y, r0, 0, 0, r1);
    for (const [k, c] of stops) gr.addColorStop(k, c);
    return gr;
  };
  const disc = (r: number, fill: string | CanvasGradient, x = 0, y = 0) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = fill;
    g.fill();
  };

  at('heart', () => {
    g.beginPath();
    g.moveTo(0, 44);
    g.bezierCurveTo(-62, 4, -50, -46, -24, -44);
    g.bezierCurveTo(-8, -43, 0, -30, 0, -22);
    g.bezierCurveTo(0, -30, 8, -43, 24, -44);
    g.bezierCurveTo(50, -46, 62, 4, 0, 44);
    g.lineJoin = 'round';
    g.lineWidth = 9;
    g.strokeStyle = '#ffffff';
    g.stroke();
    const gr = g.createLinearGradient(0, -44, 0, 44);
    gr.addColorStop(0, '#ff8fb4');
    gr.addColorStop(1, '#f8437d');
    g.fillStyle = gr;
    g.fill();
    g.save();
    g.translate(-22, -24);
    g.rotate(-0.6);
    g.scale(1, 0.6);
    disc(9, 'rgba(255,255,255,.85)');
    g.restore();
  });
  at('spark', () => {
    disc(60, radial(0, 60, [[0, 'rgba(255,244,200,.75)'], [0.35, 'rgba(255,232,170,.2)'], [1, 'rgba(255,232,170,0)']]));
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      g.lineTo(Math.cos(a) * 58, Math.sin(a) * 58);
      g.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * 58, Math.sin(a + Math.PI / 2) * 58);
    }
    g.fillStyle = '#fffdf2';
    g.fill();
  });
  at('bubble', () => {
    disc(58, radial(8, 58, [[0, 'rgba(255,255,255,.04)'], [0.7, 'rgba(235,240,255,.12)'], [0.88, 'rgba(214,205,255,.42)'], [0.95, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]));
    g.lineCap = 'round';
    g.lineWidth = 7;
    const arc = (r: number, a: number, b: number, c: string) => {
      g.beginPath();
      g.arc(0, 0, r, a, b);
      g.strokeStyle = c;
      g.stroke();
    };
    arc(47, 0.3, 1.2, 'rgba(255,190,225,.75)');
    arc(47, 1.35, 2.2, 'rgba(178,226,255,.75)');
    arc(47, -0.7, 0.1, 'rgba(255,240,190,.6)');
    g.save();
    g.translate(-22, -24);
    g.rotate(-0.75);
    g.scale(1.7, 1);
    disc(9, 'rgba(255,255,255,.98)');
    g.restore();
    disc(4.5, 'rgba(255,255,255,.95)', -36, -4);
  });
  at('puff', () => disc(56, radial(0, 56, [[0, 'rgba(255,255,255,.95)'], [0.5, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']])));
  at('star', () => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 24 : 50;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 14;
    g.strokeStyle = '#fff6d8';
    g.stroke();
    g.fillStyle = '#ffc93c';
    g.fill();
  });
  at('hair', () => {
    g.beginPath();
    g.moveTo(-44, 14);
    g.quadraticCurveTo(-6, -30, 46, -6);
    g.quadraticCurveTo(-4, -14, -44, 14);
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.fill();
  });
  at('crumb', () => {
    g.beginPath();
    g.moveTo(-26, -10);
    g.lineTo(4, -28);
    g.lineTo(28, 0);
    g.lineTo(10, 26);
    g.lineTo(-22, 20);
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 14;
    g.strokeStyle = g.fillStyle = '#d98a3c';
    g.stroke();
    g.fill();
  });
  at('wind', () => {
    const gr = g.createLinearGradient(-60, 0, 60, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.6, 'rgba(255,255,255,.8)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = gr;
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-58, 8);
    g.quadraticCurveTo(-10, -14, 58, 2);
    g.stroke();
  });
  at('ring', () => {
    g.beginPath();
    g.arc(0, 0, 50, 0, 7);
    g.lineWidth = 7;
    g.strokeStyle = 'rgba(255,255,255,.95)';
    g.stroke();
  });
  at('zed', () => {
    g.font = '700 92px Fredoka, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 14;
    g.lineJoin = 'round';
    g.strokeStyle = '#ffffff';
    g.strokeText('z', 0, 0);
    g.fillStyle = '#8f7bd6';
    g.fillText('z', 0, 0);
  });
  at('dot', () => disc(40, '#ffffff'));
  at('shadow', () => disc(62, radial(0, 62, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.62)'], [1, 'rgba(255,255,255,0)']])));
  at('petal', () => {
    g.beginPath();
    g.ellipse(0, 0, 48, 26, 0.5, 0, 7);
    g.fillStyle = '#ffffff';
    g.fill();
  });

  at('face', () => {
    disc(54, '#ffffff');
    disc(48, '#ffd75e');
    disc(9, '#ff8f7a', -29, 12);
    disc(9, '#ff8f7a', 29, 12);
    g.strokeStyle = '#6b4a3a';
    g.lineWidth = 7;
    g.lineCap = 'round';
    for (const x of [-18, 18]) {
      g.beginPath();
      g.arc(x, -2, 8, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 8, 17, 0.25, Math.PI - 0.25);
    g.stroke();
  });
  at('swirl', () => {
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = i * 0.21, r = 4 + i * 0.75;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 15;
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.stroke();
    g.lineWidth = 8;
    g.strokeStyle = '#a48be0';
    g.stroke();
  });
  at('snow', () => {
    g.lineCap = 'round';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 7;
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -48);
      g.moveTo(-13, -44);
      g.lineTo(0, -30);
      g.lineTo(13, -44);
      g.stroke();
      g.restore();
    }
  });

  const tex = new CanvasTexture(cv);
  // No colour space: sprites write their display colours straight to the screen.
  tex.anisotropy = 2;
  return tex;
}
