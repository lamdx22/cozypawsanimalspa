// Plain shapes with the right names and origins, used only when tools.glb or props.glb lacks a node.
import { BoxGeometry, CapsuleGeometry, ConeGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry } from 'three';

const part = (g: BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0) => {
  const m = new Mesh(g, new MeshStandardMaterial({ color, roughness: 0.45 }));
  m.position.set(x, y, z);
  m.rotation.x = rx;
  return m;
};
const group = (...m: Mesh[]) => new Group().add(...m);

export function standInTool(name: string): Group {
  const handle = (c: string) => part(new CapsuleGeometry(0.03, 0.2, 6, 12), c, 0, 0.2, 0.12, 0.5);
  switch (name) {
    case 'tool_sponge': return group(part(new BoxGeometry(0.32, 0.22, 0.12), '#ffc93c', 0, 0, 0.06));
    case 'tool_shower': return group(part(new SphereGeometry(0.12, 20, 12), '#8a4fe0', 0, 0.05, 0.1), handle('#ff5c9a'));
    case 'tool_dryer': return group(part(new SphereGeometry(0.13, 20, 12), '#e9a766', 0, 0.05, 0.2), part(new CapsuleGeometry(0.03, 0.14, 6, 12), '#2f6fe0', 0, -0.12, 0.3));
    case 'tool_bandage': return group(part(new BoxGeometry(0.36, 0.14, 0.03), '#ff7fb0'));
    case 'tool_brush': return group(part(new SphereGeometry(0.12, 20, 12), '#4fd08a', 0, 0, 0.12), handle('#4fd08a'));
    case 'tool_scrubber': return group(part(new BoxGeometry(0.3, 0.2, 0.06), '#3f8fe8', 0, 0, 0.02), part(new CapsuleGeometry(0.07, 0.16, 6, 12), '#5fc24a', 0, 0, 0.12));
    case 'tool_treat': return group(part(new CapsuleGeometry(0.06, 0.2, 6, 12), '#e39a4b'));
    default: return group(handle('#ff5c9a'));
  }
}

export function standInProp(name: string): Group {
  if (name.startsWith('acc_collar')) return group(part(new TorusGeometry(1, 0.1, 10, 40), '#8a4fe0', 0, 0, 0, Math.PI / 2));
  if (name.startsWith('acc_')) return group(part(new ConeGeometry(0.12, 0.24, 20), '#ff7fb0', 0, 0.12, 0));
  switch (name) {
    case 'thorn': return group(part(new ConeGeometry(0.03, 0.13, 10), '#8a4a2a', 0, 0.06, 0));
    case 'leaf': return group(part(new SphereGeometry(0.08, 14, 8).scale(1, 0.25, 0.6) as BufferGeometry, '#6fc23c', 0, 0.03, 0));
    case 'burr': return group(part(new SphereGeometry(0.06, 14, 10), '#8a5a2a', 0, 0.04, 0));
    case 'goo': return group(part(new SphereGeometry(0.11, 18, 12).scale(1, 0.4, 1) as BufferGeometry, '#ff6fae', 0, 0.03, 0));
    case 'grime_chip': return group(part(new BoxGeometry(0.05, 0.015, 0.04), '#8a6a4c'));
    case 'flea': return group(part(new SphereGeometry(0.05, 14, 10), '#6a4aa0', 0, 0.05, 0));
    case 'plaster': return group(part(new BoxGeometry(0.2, 0.02, 0.09), '#ff9fc2', 0, 0.04, 0));
    case 'scratch': return group(part(new BoxGeometry(0.12, 0.015, 0.02), '#ff5c78', 0, 0.045, 0), part(new BoxGeometry(0.02, 0.015, 0.12), '#ff5c78', 0, 0.045, 0));
    default: return group(part(new SphereGeometry(0.08, 14, 10), '#ff9fc2', 0, 0.06, 0));
  }
}
