"""What differs between two versions of a pet, node by node: places, meshes with every attribute, materials. Needs numpy only.

python art/blender/glb_diff.py old.glb new.glb [old2.glb new2.glb ...]        prints the nodes and materials that are not the same, bit for bit
"""
import json
import struct
import sys

import numpy as np


def read(path):
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    j, blob = json.loads(raw[20:20 + n]), raw[20 + n + 8:]

    def data(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        t = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
        w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        size = np.dtype(t).itemsize * w
        step = v.get('byteStride', size)
        at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        b = np.frombuffer(blob, 'u1', (a['count'] - 1) * step + size, at)
        return t, w, np.stack([b[k:k + size] for k in range(0, len(b), step)]).tobytes()
    mats = {m['name']: json.dumps(m, sort_keys=True) for m in j['materials']}
    nodes = {}
    up = {c: x['name'] for x in j['nodes'] for c in x.get('children', [])}
    for i, x in enumerate(j['nodes']):
        prims = j['meshes'][x['mesh']]['primitives'] if 'mesh' in x else []
        nodes[x['name']] = dict(
            place=[x.get(k) for k in ('translation', 'rotation', 'scale')] + [up.get(i)],
            mesh=[(j['materials'][p['material']]['name'], {**{k: data(v) for k, v in p['attributes'].items()}, 'index': data(p['indices'])}) for p in prims])
    return nodes, mats


if __name__ == '__main__':
    for old, new in zip(sys.argv[1::2], sys.argv[2::2]):
        (a, am), (b, bm) = read(old), read(new)
        out = [f'{q}: {"gone" if q not in b else "new"}' for q in sorted(set(a) ^ set(b))]
        out += [f'{q}: place' for q in a if q in b and a[q]['place'] != b[q]['place']]
        same = points = 0
        for q in a:
            if q not in b:
                continue
            x, y = a[q]['mesh'], b[q]['mesh']
            if [m for m, _ in x] != [m for m, _ in y]:
                out.append(f'{q}: other materials')
                continue
            for (m, u), (_, v) in zip(x, y):
                if u == v:
                    same += 1
                    points += len(u['POSITION'][2]) // 12
                else:
                    out.append(f'{q}/{m}: mesh')
        out += [f'material {q}' for q in sorted(set(am) | set(bm)) if am.get(q) != bm.get(q)]
        print(new.replace('\\', '/').split('/')[-1].ljust(14), f'{len(a)} nodes, {same} parts with {points} points the same, differ:', ', '.join(out) or 'nothing')
