"""Tongues that look like tongues: one shape for a tongue that hangs over the lower lip, one for a tongue that lies in the mouth.

python art/blender/tongues.py old.glb new.glb [pet]     puts new tongues into a finished pet; needs numpy only, no Blender

Only the triangles with the material `tongue` in mouth_open (and in the pug's mouth_smile) are replaced, and the colour of that material.
Every other byte of geometry is copied. `mouth_kit` in pet2_lib.py calls `build` too, so a pet built anew comes out the same. The first four pets
(puppy, kitten, bunny, panda) have only this way: pet_lib.py, which built them, writes into the main checkout and makes the old tongue.

Axes are those of the GLB, relative to the node: x to the side, y up, z out of the face. Lengths in metres of the model.
"""
import json
import os
import struct
import sys

import numpy as np

COLOR = '#EE8E98'
# hang, in metres: width (half of the tongue), root (height in the open mouth it comes out at, 0 lip .. 1 upper lip), out (how far below the lip), thick
# lie: width (share of the lower lip), high (share of the open mouth it fills), bulge (how far it stands out)
STYLE = {
    'golden': dict(kind='hang', width=.041, root=.66, out=.059, thick=.0058),
    'pug': dict(kind='hang', width=.0445, root=.62, out=.070, thick=.0066, peep=dict(width=.0245, out=.054, thick=.0050)),
    'shihtzu': dict(kind='hang', width=.031, root=.68, out=.047, thick=.0050),
    'fox': dict(kind='hang', width=.026, root=.66, out=.040, thick=.0044),
    'puppy': dict(kind='lie', width=.70, high=.49, bulge=.018),
    'tabby': dict(kind='lie', width=.66, high=.52, bulge=.012),
    'lamb': dict(kind='lie', width=.70, high=.50, bulge=.012),
    'hedgehog': dict(kind='lie', width=.70, high=.50, bulge=.012),
    'kitten': dict(kind='lie', width=.70, high=.49, bulge=.016),
    'bunny': dict(kind='lie', width=.70, high=.49, bulge=.016),
    'panda': dict(kind='lie', width=.70, high=.49, bulge=.018),
}


def linear(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def ss(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def curve(P, n):
    """Smooth curve through P, n samples evenly spaced along it."""
    P = np.asarray(P, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for t in np.linspace(0, len(P) - 3, 200):
        i = min(int(t), len(P) - 4)
        u, (a, b, c, d) = t - i, P[i:i + 4]
        out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    out = np.array(out)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))])
    n = np.asarray(n, float) * s[-1] if np.ndim(n) else np.linspace(0, s[-1], n)
    return np.stack([np.interp(n, s, out[:, k]) for k in range(out.shape[1])], 1), s[-1]


def front(V, T, x, y):
    """Foremost z of a mesh at (x, y), nan beside it."""
    a, b, c = (V[T[:, i]][None] for i in range(3))
    x, y = np.asarray(x, float).reshape(-1, 1), np.asarray(y, float).reshape(-1, 1)
    d = (b[..., 0] - a[..., 0]) * (c[..., 1] - a[..., 1]) - (c[..., 0] - a[..., 0]) * (b[..., 1] - a[..., 1])
    d = np.where(np.abs(d) < 1e-14, 1e-14, d)
    u = ((x - a[..., 0]) * (c[..., 1] - a[..., 1]) - (c[..., 0] - a[..., 0]) * (y - a[..., 1])) / d
    v = ((b[..., 0] - a[..., 0]) * (y - a[..., 1]) - (x - a[..., 0]) * (b[..., 1] - a[..., 1])) / d
    z = np.where((u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6), a[..., 2] + u * (b[..., 2] - a[..., 2]) + v * (c[..., 2] - a[..., 2]), -9.)
    z = z.max(1)
    return np.where(z < -8, np.nan, z)


def cut(V, T, x):
    """Where the plane at x cuts the mesh: the (y, z) of every edge it crosses."""
    E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    a, b = V[E[:, 0]], V[E[:, 1]]
    k = (a[:, 0] - x) * (b[:, 0] - x) < 0
    a, b = a[k], b[k]
    return (a + (b - a) * ((x - a[:, 0]) / (b[:, 0] - a[:, 0]))[:, None])[:, 1:]


def lip_at(lip, x):
    """Middle (y, z) and radius of the line of the lower lip at x."""
    P = cut(*lip, x)
    m = (P.max(0) + P.min(0)) / 2
    return m[0], m[1], np.ptp(P, 0).max() / 2


def normals(V, T):
    n = np.zeros_like(V)
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for i in range(3):
        np.add.at(n, T[:, i], f)
    return unit(n)


def shade(k, dark, crease):
    """Vertex colour: k = 0 is the inside of the mouth, 1 the tongue itself."""
    k = k[:, None]
    c = np.clip((dark * (1 - k) + k) * (1 - crease[:, None] * np.array([.16, .30, .26])), 0, 1)
    return np.hstack([c, np.ones_like(k)])


def opening(wall, lip):
    """The line of the lower lip in the middle, y z r, and how high the mouth is open above it."""
    yl, zl, r = lip_at(lip, 1e-4)
    ys = np.linspace(yl, yl + .2, 80)
    return yl, zl, r, ys[~np.isnan(front(*wall, np.full(80, 1e-4), ys))].max() - yl


def hang(wall, lip, others, width, root, out, thick, paint):
    """Out of the dark, over the lower lip and softly down in front of the chin."""
    yl, zl, r, H = opening(wall, lip)
    on = lambda y: front(*wall, [1e-4], [y])[0]
    chin = [front(*m, np.full(9, x), yl - np.linspace(0, out, 9)) for m in [*others, lip] for x in (1e-4, .35 * width)]
    face = np.nanmax(np.vstack(chin)) + thick * 1.15                                           # in front of lip and chin
    y0 = yl + root * H
    C = [(y0, on(y0) - .010), (y0 - .12 * H, on(y0 - .12 * H) + thick * .6), ((y0 + yl) / 2 - .02 * H, max(on((y0 + yl) / 2) + thick, (on(y0) + face) / 2)),
         (yl + r + .4 * thick, face + .005), (yl - .22 * out, face + .007), (yl - .60 * out, face + .005), (yl - out, face - .001)]
    return skin(C, wall, width, thick, .56 * root * H, paint)


def peep(skins, lip, width, out, thick, dark):
    """The tip of a tongue between closed lips. skins: what lies below the lip line."""
    y0 = cut(*lip, 1e-4)[:, 0].min() + .003                                                     # not the middle: the line up to the nose is in it
    on = lambda y: np.nanmax([front(*m, [x], [y])[0] for m in skins for x in (1e-4, .6 * width)])
    C = [(y0, on(y0) - .010)] + [(y0 - k * out, on(y0 - k * out) + thick * q) for k, q in ((.14, .5), (.34, 1.1), (.62, 1.25), (.84, 1.15), (1, .7))]
    side = y0 - lip_at(lip, .8 * width)[0]
    return skin(C, skins[0], width, thick, side * 1.4, dark, 0, 0)


def skin(C, wall, width, thick, arch, paint, wet=.31, inside=.17):
    """A closed skin of 14 rings of 14 points along the curve C (y, z): a round root, a neck where it crosses the lip, a tip that is half a circle.
    paint: what the wall looks like (see beside), or one dark colour; wet: how far a wet spot over the lip is turned to the light."""
    flare = 1.08
    round_ = np.radians([18, 36, 52, 66, 77, 85, 90])
    _, long = curve(C, 9)
    tip = 1 - min(width * flare / long, .55)
    f = np.concatenate([np.array([0, .13, .28, .45, .63, .81, 1]) * tip, tip + (1 - tip) * np.sin(round_)])
    C, _ = curve(C, f)
    d = unit(np.gradient(C, axis=0))
    n = np.stack([d[:, 1], -d[:, 0]], 1)                                                        # to the front below the lip, up inside
    n *= np.sign(n[8, 1])
    end = np.concatenate([np.ones(7), np.cos(round_)])                                          # 1, falling to 0 round the tip
    w = width * (.88 + .12 * ss(0, .24, f)) * (1 + (flare - 1) * ss(.40, .75, f)) * end ** .96
    t = thick * (.35 + .65 * end ** .5)
    bend = width * (.46 - .12 * ss(.25, .5, f) - .10 * ss(.5, 1, f)) * end ** 1.7
    arch = arch * (1 - ss(0, .42, f))                                                           # the root is a round hill, seen from the front
    a = np.concatenate([np.linspace(0, np.pi, 9), np.pi + np.radians([28, 66, 90, 114, 152])])  # the upper side has more points than the lower
    m, k, V = len(a), len(C) - 1, []
    u, up = np.cos(a), np.sin(a)
    groove = ss(.04, .20, f) * (1 - ss(.62, .82, f))
    for i in range(k):
        h = t[i] * (np.sign(up) * np.abs(up) ** .75 - .95 * np.exp(-(u / .22) ** 2) * (up > 0) * groove[i])
        P = np.stack([w[i] * u, C[i, 0] + n[i, 0] * h - arch[i] * (1 - np.sqrt(1 - (.98 * u) ** 2)), C[i, 1] + n[i, 1] * h - bend[i] * np.abs(u) ** 2.2], 1)
        z = front(*wall, P[:, 0], P[:, 1]) + (-.008 + (.010 + t[i] * np.maximum(up, 0)) * ss(0, .13, f[i]))     # clear of the wall, but for the root
        P[:, 2] = np.where((up > -.01) & ~np.isnan(z), np.maximum(P[:, 2], z) if i else z, P[:, 2])
        V.append(P)
    V = np.stack(V)
    for _ in range(3):                                                                          # no kink where it leaves the wall
        V[1:-2, :, 2] += (V[:-3, :, 2] - 2 * V[1:-2, :, 2] + V[2:-1, :, 2]) / 4
    V = np.vstack([V.reshape(-1, 3), [[0, C[-1, 0] - .0004, C[-1, 1]]]])
    T = [q for i in range(k - 1) for j in range(m) for b, c in [(i * m + j, i * m + (j + 1) % m)] for q in ((b, c, c + m), (b, c + m, b + m))]
    T = np.array(T + [((k - 1) * m + j, (k - 1) * m + (j + 1) % m, k * m) for j in range(m)])
    if normals(V, T)[8 * m + 4, 2] < 0:
        T = T[:, ::-1]
    f = np.append(np.repeat(f[:k], m), 1)
    under = np.append(np.tile(up, k), 0) < -.01
    crease = np.exp(-(np.append(np.tile(u, k), 0) / .13) ** 2) * ~under * np.append(np.repeat(groove[:k], m), 0)
    N = normals(V, T)
    N[:, 1] = np.where(under | (f > .7), N[:, 1], np.minimum(N[:, 1], .05) + wet * np.exp(-((f - .33) / .07) ** 2))      # one wet spot, over the lip
    to, dark = beside(paint, V) if isinstance(paint, tuple) else ((0, -.35, .94), paint)
    k = ss(inside, inside + .20, f)                                                             # up to there it is the wall, to the eye
    return V, T, matt(unit(N), k, to), shade(k * np.where(under, .8, 1), dark, crease * 1.35 * k)


def matt(N, k, to=(0, -.35, .94)):
    """Where k is 0 the tongue is lit like the wall it comes out of: a rim that shines there would be the edge of a piece of plastic."""
    return unit(N * k[:, None] + np.asarray(to) * (1 - k[:, None]))


def beside(paint, V):
    """Normal and colour of the wall behind each point, seen from the front. paint: vertices, normals, colours of the wall."""
    d = 1 / (((V[:, None, :2] - paint[0][None, :, :2]) ** 2).sum(2) + 1e-7) ** 2
    d /= d.sum(1, keepdims=True)
    return unit(d @ paint[1]), d @ paint[2]


def bridged(y, z):
    """z raised to the tightest curve over (y, z) that has no hollow in it."""
    out = z.copy()
    for i in range(len(y)):
        for j in range(i + 1, len(y)):
            t = (y - y[i]) / (y[j] - y[i])
            out = np.where((t > 0) & (t < 1), np.maximum(out, z[i] + t * (z[j] - z[i])), out)
    return out


def lie(wall, lip, width, high, bulge, dark):
    """A soft wide mound on the floor of the mouth: its front edge goes behind the line of the lower lip; the others into the wall."""
    yl, zl, r, H = opening(wall, lip)
    half = np.abs(lip[0][:, 0]).max() * width
    k = 11
    a = np.linspace(-1, 1, 15)
    u = np.sin(a * np.pi / 2 * .96) / np.sin(np.pi / 2 * .96)
    V, F, G = [], [], []
    for q in u:
        x = q * half + 1e-4
        y, z, rr = lip_at(lip, x)
        side = max(1 - abs(q) ** 3, 0)
        tall = max(yl + high * H * side ** .5 * (1 - .09 * np.exp(-(q / .24) ** 2)) - y, 0) + .002
        yy = np.linspace(y, y + tall, 41)
        zz = front(*wall, np.full(41, x), yy)
        good = ~np.isnan(zz)
        zz = np.interp(yy, yy[good], zz[good]) if good.any() else np.full(41, z)
        lies = np.sqrt(np.maximum(rr ** 2 - (yy - y) ** 2, 0))
        v = np.linspace(0, 1, 41)
        zz = np.maximum(zz, z + lies - rr * 1.2)
        zz = bridged(yy, zz + bulge * side ** .8 * np.sin(np.pi * v ** .55) ** .7)
        crease = np.exp(-(q / .17) ** 2) * np.sin(np.pi * v) ** .7
        zz = zz - .3 * bulge * crease - .004 * ss(.93, 1, v) - .003 * ss(.9, 1, abs(q)) - .002 * (v == 0)
        at = (1 - np.cos(np.linspace(0, np.pi, k))) / 2                                          # rows close to each other where it turns away
        V.append(np.stack([np.full(k, x), np.interp(at, v, yy), np.interp(at, v, zz)], 1))
        F.append(at)
        G.append(np.interp(at, v, .7 * crease))
    V, v, crease = np.vstack(V), np.concatenate(F), np.concatenate(G)
    T = np.array([q for i in range(len(u) - 1) for j in range(k - 1) for b in [i * k + j] for q in ((b, b + k, b + k + 1), (b, b + k + 1, b + 1))])
    if normals(V, T)[:, 2].sum() < 0:
        T = T[:, ::-1]
    return V, T, matt(normals(V, T), .6 * (1 - ss(.70, .97, v))), shade((1 - .8 * ss(.72, 1, v)) * (1 - .4 * ss(.8, 1, np.repeat(np.abs(u), k))), dark, crease)


# ------------------------------------------------------------------ in and out of a GLB
KIND = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


class Glb:
    def __init__(self, path):
        raw = open(path, 'rb').read()
        n = struct.unpack('<I', raw[12:16])[0]
        self.j = json.loads(raw[20:20 + n])
        blob = raw[28 + n:]
        self.views = [blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in self.j['bufferViews']]

    def get(self, i):
        a = self.j['accessors'][i]
        w = WIDE[a['type']]
        data = np.frombuffer(self.views[a['bufferView']], KIND[a['componentType']], a['count'] * w, a.get('byteOffset', 0)).reshape(-1, w)
        return data / np.iinfo(data.dtype).max if a.get('normalized') else data

    def put(self, i, data):
        a = self.j['accessors'][i]
        users = sum(b.get('bufferView') == a['bufferView'] for b in self.j['accessors'])
        assert users == 1 and not a.get('byteOffset'), 'shared data'
        data = np.asarray(data)
        if a.get('normalized'):
            data = np.round(data * np.iinfo(KIND[a['componentType']]).max)
        data = data.astype(KIND[a['componentType']]).reshape(len(data), -1)
        self.views[a['bufferView']] = data.tobytes()
        if 'min' in a:
            a['min'], a['max'] = data.min(0).tolist(), data.max(0).tolist()
        a['count'] = data.size // WIDE[a['type']]
        self.j['bufferViews'][a['bufferView']]['byteLength'] = data.nbytes

    def parts(self, node):
        nd = next(q for q in self.j['nodes'] if q['name'] == node)
        return {self.j['materials'][p['material']]['name']: p for p in self.j['meshes'][nd['mesh']]['primitives']}

    def mesh(self, p):
        return self.get(p['attributes']['POSITION']).astype(float), self.get(p['indices']).reshape(-1, 3).astype(int)

    def save(self, path):
        blob = b''
        for v, b in zip(self.j['bufferViews'], self.views):
            v['byteOffset'] = len(blob)
            blob += b + b'\0' * (-len(b) % 4)
        self.j['buffers'][0]['byteLength'] = len(blob)
        head = json.dumps(self.j, separators=(',', ':')).encode()
        head += b' ' * (-len(head) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(head) + len(blob), len(head), 0x4E4F534A) + head + struct.pack('<II', len(blob), 0x004E4942) + blob)


def pieces(V, T):
    """The separate pieces of a mesh, as triangle lists."""
    _, at = np.unique(np.round(V * 1e5).astype(int), axis=0, return_inverse=True)
    at = at.ravel()[T]
    p = np.arange(at.max() + 1)
    while True:
        q = p.copy()
        np.minimum.at(q, at.ravel(), np.repeat(p[at].min(1), 3))
        q = q[q]
        if (q == p).all():
            break
        p = q
    return [T[p[at[:, 0]] == k] for k in np.unique(p[at[:, 0]])]


def lower_lip(V, T):
    t = min(pieces(V, T), key=lambda t: V[t][..., 1].min())
    k, i = np.unique(t, return_inverse=True)
    return V[k], i.reshape(-1, 3)


def build(pet, wall, lip, jaw=None):
    """The tongue of mouth_open: points, triangles, normals, vertex colours. wall: points, triangles, normals and colours (linear) of the mouth's inside."""
    style = {k: v for k, v in STYLE[pet].items() if k not in ('kind', 'peep')}
    tint, face = linear(COLOR), wall[:2]
    if STYLE[pet]['kind'] == 'hang':
        return hang(face, lip, [jaw] if jaw else [], paint=(wall[0], wall[2], wall[3] / tint), **style)
    return lie(face, lip, dark=np.clip(wall[3].max(0) * .69 / tint, 0, 1), **style)


def build_peep(pet, skins, lip, inside):
    """The tip that shows in mouth_smile. inside: colour (linear) of the mouth's inside."""
    return peep(skins, lip, dark=np.clip(np.asarray(inside) * .55 / linear(COLOR), 0, 1), **STYLE[pet]['peep'])


def renew(old, new, pet):
    g = Glb(old)
    mats = {m['name']: m['pbrMetallicRoughness'] for m in g.j['materials']}
    red = np.array(mats['mouth_in']['baseColorFactor'][:3])
    p = g.parts('mouth_open')
    a = p['mouth_in']['attributes']
    wall = (*g.mesh(p['mouth_in']), g.get(a['NORMAL']), g.get(a['COLOR_0'])[:, :3] * red)
    todo = [(p['tongue'], build(pet, wall, lower_lip(*g.mesh(p['mouth'])), g.mesh(p['jaw']) if 'jaw' in p else None))]
    if 'peep' in STYLE[pet]:
        p = g.parts('mouth_smile')
        at = next(np.array(q['translation']) for q in g.j['nodes'] if q['name'] == 'mouth_smile')
        V, T = g.mesh(g.parts('head')['fur'])
        todo.append((p['tongue'], build_peep(pet, [(V - at, T), g.mesh(p['jaw'])], g.mesh(p['mouth']), red)))
    mats['tongue']['baseColorFactor'] = [*(float(c) for c in linear(COLOR)), 1]
    for q, (V, T, N, C) in todo:
        assert len(T) <= 400, len(T)
        a = q['attributes']
        g.put(a['POSITION'], V)
        g.put(a['NORMAL'], N)
        g.put(a['COLOR_0'], C)
        g.put(q['indices'], T.reshape(-1, 1))
    g.save(new)
    return [len(q[1][1]) for q in todo]


if __name__ == '__main__':
    old, new = sys.argv[1:3]
    print(os.path.basename(new), 'tongue triangles', renew(old, new, sys.argv[3] if len(sys.argv) > 3 else os.path.splitext(os.path.basename(new))[0]))
