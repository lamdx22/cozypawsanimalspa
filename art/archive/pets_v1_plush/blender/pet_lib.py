"""Shared builder for the Cozy Paws pets.

Every fur part is a signed distance field (soft unions of ellipsoids and tubes) that is meshed with surface nets,
decimated to a budget, pulled back onto the field and given the field's gradient as normals. Face features are placed on
the real head surface by marching rays from the front, so nothing sinks or floats.

Blender axes: pet looks at -Y, Z is up, +X is the pet's left (_L). glTF export turns that into +Z / Y up.
"""
import json
import math
import os
import struct

import bpy
import numpy as np
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

ROOT = r'd:\Projects\PixiJS\cozy-paws-animal-spa'
OUT = os.path.join(ROOT, 'src', 'assets', 'pets')
REN = os.path.join(ROOT, 'art', 'renders')

V3 = lambda *a: np.array(a, float)


# ------------------------------------------------------------------ maths
def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * h * k / 6


def smax(a, b, k):
    return -smin(-a, -b, k)


def ss(e0, e1, x):
    """smoothstep; e0 > e1 gives the falling version."""
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def rotm(deg):
    return np.array(Euler([math.radians(d) for d in deg], 'XYZ').to_matrix())


def catmull(pts, n):
    """Smooth curve through pts, n samples."""
    P = np.asarray(pts, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    segs = len(P) - 3
    for t in np.linspace(0, segs, n):
        i = min(int(t), segs - 1)
        u = t - i
        a, b, c, d = P[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


# ------------------------------------------------------------------ SDF primitives (P is N x 3)
def ell(c, r, rot=None):
    c, r = np.asarray(c, float), np.asarray(r, float)
    R = rotm(rot) if rot is not None else None

    def f(P):
        q = P - c
        if R is not None:
            q = q @ R
        k0 = np.linalg.norm(q / r, axis=1)
        k1 = np.maximum(np.linalg.norm(q / (r * r), axis=1), 1e-6)
        return np.where(k0 < 1e-3, -r.min(), k0 * (k0 - 1) / k1)
    return f


def tube(pts, radii, n=18):
    """Round tube through pts; radii are interpolated along it."""
    C = catmull(pts, n)
    R = catmull(np.asarray(radii, float)[:, None], n)[:, 0]

    def f(P):
        d = np.full(len(P), 1e9)
        for a, b, ra, rb in zip(C[:-1], C[1:], R[:-1], R[1:]):
            ab = b - a
            t = np.clip((P - a) @ ab / max(ab @ ab, 1e-12), 0, 1)
            d = np.minimum(d, np.linalg.norm(P - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t))
        return d
    return f


def mirror_x(f):
    return lambda P: f(P * V3(-1, 1, 1))


class Sdf:
    def __init__(self):
        self.ops = []

    def add(self, f, k=0.08):
        self.ops.append(('u', f, k))
        return self

    def add2(self, f, k=0.08):
        return self.add(f, k).add(mirror_x(f), k)

    def sub(self, f, k=0.04):
        self.ops.append(('s', f, k))
        return self

    def sub2(self, f, k=0.04):
        return self.sub(f, k).sub(mirror_x(f), k)

    def clip(self, f, k=0.04):
        self.ops.append(('i', f, k))
        return self

    def copy(self):
        s = Sdf()
        s.ops = list(self.ops)
        return s

    def __call__(self, P):
        P = np.atleast_2d(np.asarray(P, float))
        d = None
        for op, f, k in self.ops:
            e = f(P)
            if d is None:
                d = e
            elif op == 'u':
                d = smin(d, e, k)
            elif op == 's':
                d = smax(d, -e, k)
            else:
                d = smax(d, e, k)
        return d


def grad(f, P, e=0.002):
    g = np.empty_like(P)
    for i in range(3):
        o = np.zeros(3)
        o[i] = e
        g[:, i] = (f(P + o) - f(P - o)) / (2 * e)
    return g


def project(f, P, it=4):
    for _ in range(it):
        g = grad(f, P)
        d = np.clip(f(P), -0.02, 0.02)
        P = P - (d / np.maximum((g * g).sum(1), 0.05))[:, None] * g
    return P


def front(f, x, z, y0=-1.0, y1=0.4):
    """Points where rays going +Y (from the camera side) first meet the surface."""
    x, z = np.broadcast_arrays(np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float)))
    y = np.full(len(x), y0)
    for _ in range(90):
        d = f(np.stack([x, y, z], 1))
        y = np.minimum(y + np.clip(d * 0.7, 0, 0.05), y1)
    P = np.stack([x, y, z], 1)
    return P, unit(grad(f, P))


# ------------------------------------------------------------------ meshing
def surface_nets(f, lo, hi, h):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    D = np.concatenate([f(g) for g in np.array_split(G, max(1, len(G) // 200000))]).reshape(n)
    S = D < 0
    nc = n - 1
    cs = [np.array((i, j, k)) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    c = np.zeros(nc, int)
    for a in cs:
        c += S[a[0]:a[0] + nc[0], a[1]:a[1] + nc[1], a[2]:a[2] + nc[2]]
    act = (c > 0) & (c < 8)
    idx = -np.ones(nc, int)
    idx[act] = np.arange(act.sum())
    ci = np.argwhere(act)
    acc, cnt = np.zeros((len(ci), 3)), np.zeros(len(ci))
    for a in cs:
        for i in range(3):
            if a[i]:
                continue
            b = a.copy()
            b[i] = 1
            da, db = D[tuple((ci + a).T)], D[tuple((ci + b).T)]
            x = (da < 0) != (db < 0)
            t = da[x] / (da[x] - db[x])
            acc[x] += a + t[:, None] * (b - a)
            cnt += x
    V = lo + h * (ci + acc / cnt[:, None])
    F = []
    for a in range(3):
        b, c_ = (a + 1) % 3, (a + 2) % 3
        sl0, sl1 = [None] * 3, [None] * 3
        sl0[a], sl1[a] = slice(0, n[a] - 1), slice(1, n[a])
        for q in (b, c_):
            sl0[q] = sl1[q] = slice(1, n[q] - 1)
        s0, s1 = S[tuple(sl0)], S[tuple(sl1)]
        e = np.argwhere(s0 != s1)
        ins = s0[tuple(e.T)]
        base = e.copy()          # b, c indices are already shifted by 1, so e is the (b-1, c-1) cell
        o = []
        for db, dc in ((0, 0), (1, 0), (1, 1), (0, 1)):
            q = base.copy()
            q[:, b] += db
            q[:, c_] += dc
            o.append(idx[tuple(q.T)])
        o = np.stack(o, 1)
        o[~ins] = o[~ins][:, ::-1]
        F.append(o)
    return V, np.vstack(F)


def tris_of(F):
    F = np.asarray(F)
    return F if F.shape[1] == 3 else np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])


def vnormals(V, T):
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    n = np.zeros_like(V)
    for i in range(3):
        np.add.at(n, T[:, i], fn)
    return unit(n)


def orient(V, T, out):
    """Flip every triangle whose face looks against the outward direction given per vertex."""
    T = np.array(T)
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    bad = (fn * (out[T[:, 0]] + out[T[:, 1]] + out[T[:, 2]])).sum(1) < 0
    T[bad] = T[bad][:, ::-1]
    return T


def neighbour_mean(X, T):
    s, c = np.zeros_like(X), np.zeros(len(X))
    for a, b in ((0, 1), (1, 2), (2, 0)):
        for i, j in ((a, b), (b, a)):
            np.add.at(s, T[:, i], X[T[:, j]])
            np.add.at(c, T[:, i], 1)
    return s / np.maximum(c, 1).reshape(-1, *([1] * (X.ndim - 1)))


def decimate(V, F, target, weight=None, sym=False):
    me = bpy.data.meshes.new('_tmp')
    me.from_pydata(V.tolist(), [], F.tolist())
    ob = bpy.data.objects.new('_tmp', me)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('d', 'DECIMATE')
    m.ratio = min(1, target / (len(F) * (F.shape[1] - 2)))
    m.use_collapse_triangulate = True
    m.use_symmetry = sym
    if weight is not None:
        vg = ob.vertex_groups.new(name='w')
        q = np.round(np.clip(weight, 0, 1), 2)
        for w in np.unique(q):
            vg.add(np.nonzero(q == w)[0].tolist(), float(w), 'REPLACE')
        m.vertex_group = 'w'
        m.vertex_group_factor = 1.0
        m.invert_vertex_group = True
    dg = bpy.context.evaluated_depsgraph_get()
    e = ob.evaluated_get(dg).to_mesh()
    e.calc_loop_triangles()
    v = np.empty(len(e.vertices) * 3)
    e.vertices.foreach_get('co', v)
    t = np.empty(len(e.loop_triangles) * 3, int)
    e.loop_triangles.foreach_get('vertices', t)
    t = t.reshape(-1, 3)
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    t = t[np.unique(np.sort(t, 1), axis=0, return_index=True)[1]]
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return v.reshape(-1, 3), t.reshape(-1, 3)


def mesh_sdf(f, lo, hi, h, target, weight=None, sym=False, relax=3):
    V, F = surface_nets(f, lo, hi, h)
    V = project(f, V, 3)
    V, T = decimate(V, F, target, weight(V) if weight else None, sym)
    for _ in range(relax):
        N = unit(grad(f, V))
        d = neighbour_mean(V, T) - V
        d -= (d * N).sum(1)[:, None] * N
        V = project(f, V + 0.4 * d, 2)
    return V, T, unit(grad(f, V, 0.004))


# ------------------------------------------------------------------ geometry bag
class Geo:
    """World-space triangles with a material name per triangle, optional normals and colours."""

    def __init__(self):
        self.V, self.T, self.N, self.C, self.M = [], [], [], [], []
        self.n = 0
        self.mats = []
        self.has_col = False

    def put(self, V, T, mat, N=None, C=None):
        T = tris_of(np.asarray(T, int))
        V = np.asarray(V, float)
        if N is None:
            N = vnormals(V, T)
        if C is None:
            C = np.ones((len(V), 4))
        else:
            self.has_col = True
        if mat not in self.mats:
            self.mats.append(mat)
        self.V.append(V)
        self.T.append(T + self.n)
        self.N.append(N)
        self.C.append(C)
        self.M.append(np.full(len(T), self.mats.index(mat)))
        self.n += len(V)
        return self

    def mirrored(self):
        g = Geo()
        s = V3(-1, 1, 1)
        g.V = [v * s for v in self.V]
        g.N = [v * s for v in self.N]
        g.T = [t[:, ::-1] for t in self.T]
        g.C = [c.copy() for c in self.C]
        g.M, g.n, g.mats, g.has_col = list(self.M), self.n, list(self.mats), self.has_col
        return g

    def arrays(self):
        return np.vstack(self.V), np.vstack(self.T), np.vstack(self.N), np.vstack(self.C), np.concatenate(self.M)

    @property
    def tris(self):
        return sum(len(t) for t in self.T)


def grid_faces(nu, nv, closed_u=False):
    F = []
    for i in range(nu if closed_u else nu - 1):
        for j in range(nv - 1):
            a, b = i * nv + j, ((i + 1) % nu) * nv + j
            F.append((a, b, b + 1, a + 1))
    return np.array(F, int).reshape(-1, 4)


def sweep(C, R, seg=8, flat=1.0, up=None):
    """Tube along points C with radii R; round ends. flat squashes it along `up` (per point normals)."""
    C, R = np.asarray(C, float), np.asarray(R, float)
    T = unit(np.gradient(C, axis=0))
    U = np.tile(V3(0, -1, 0), (len(C), 1)) if up is None else np.asarray(up, float)
    U = unit(U - (U * T).sum(1)[:, None] * T)
    B = np.cross(T, U)
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    rings = [C + R[:, None] * (math.cos(t) * B + math.sin(t) * U * flat) for t in a]
    V = np.stack(rings, 0).reshape(-1, 3)
    n = len(C)
    F = grid_faces(seg, n, True)
    V = np.vstack([V, C[0] - T[0] * R[0] * 0.8, C[-1] + T[-1] * R[-1] * 0.8])
    T3 = [tris_of(F)]
    T3.append(np.array([((i + 1) % seg * n, i * n, seg * n) for i in range(seg)]))
    T3.append(np.array([(i * n + n - 1, (i + 1) % seg * n + n - 1, seg * n + 1) for i in range(seg)]))
    T3 = np.vstack(T3)
    mid = np.vstack([np.tile(C, (seg, 1)), C[0], C[-1]])
    T3 = orient(V, T3, V - mid)
    return V, T3


def taper(n, r, end=0.35, p=0.6):
    t = np.linspace(-1, 1, n)
    return r * (end + (1 - end) * np.maximum(1 - t * t, 0) ** p)


def ring(center, r, axis, ang, rad, sx, seg, sides=5):
    """Soft liner tube on the eyeball at angle ang around axis."""
    C, _, U, _ = cap(center, r, axis, ang, ang, sx, 1, seg)
    C, U = C[::2], U[::2]
    T = unit(np.roll(C, -1, 0) - np.roll(C, 1, 0))
    B = np.cross(T, U)
    t = np.linspace(0, 2 * math.pi, sides, endpoint=False)
    rad = np.broadcast_to(rad, seg)[:, None]
    N = np.stack([math.cos(a) * B + math.sin(a) * U for a in t], 1)
    V = C[:, None] + rad[:, None] * N
    F = []
    for i in range(seg):
        for j in range(sides):
            a, b = i * sides + j, (i + 1) % seg * sides + j
            F.append((a, b, (i + 1) % seg * sides + (j + 1) % sides, i * sides + (j + 1) % sides))
    F, V, N = tris_of(np.array(F)), V.reshape(-1, 3), N.reshape(-1, 3)
    if (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * N[F[:, 0]]).sum() < 0:
        F = F[:, ::-1]
    return V, F, N


def cap(center, r, axis, a0, a1, sx=1.0, rings=6, seg=28):
    """Patch of the eye ellipsoid between angles a0..a1 (arrays of len seg allowed) around axis."""
    ax = unit(axis)
    right = unit(np.cross(ax, V3(0, 0, 1)))
    up = np.cross(right, ax)
    b = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    a0, a1 = np.broadcast_to(a0, seg), np.broadcast_to(a1, seg)
    V = []
    disc = bool(np.all(a0 <= 0))
    ts = np.linspace(0, 1, rings + 1)
    if disc:
        ts = ts[1:]
    for t in ts:
        a = a0 + (a1 - a0) * t
        d = np.cos(a)[:, None] * ax + np.sin(a)[:, None] * (np.cos(b)[:, None] * right + np.sin(b)[:, None] * up)
        V.append(d)
    m = len(V)
    V = np.stack(V, 1).reshape(-1, 3)
    F = tris_of(grid_faces(seg, m, True))
    if disc:
        V = np.vstack([V, ax])
        c = len(V) - 1
        F = np.vstack([F, [(c, i * m, (i + 1) % seg * m) for i in range(seg)]])
    s = V3(sx, 1, 1)
    P = center + V * r * s
    N = unit(V / s)
    return P, orient(P, F, N), N, V


# ------------------------------------------------------------------ Blender objects
def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def mat_simple(name, hexc, rough=0.5, spec=0.5, vcol=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs[0], o.inputs[0])
    c = (*srgb(hexc), 1)
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    m.diffuse_color = c
    if vcol:
        a = nt.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        x = nt.nodes.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        x.blend_type = 'MULTIPLY'
        x.inputs['Factor'].default_value = 1
        x.inputs[6].default_value = c
        nt.links.new(a.outputs['Color'], x.inputs[7])
        nt.links.new(x.outputs[2], b.inputs['Base Color'])
    return m


def mat_fur(name, coat, shell=False):
    """Preview of the in-game fur: mix(mix(base, second, R), accent, G) * AO, plus a soft fuzzy rim."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes.new, nt.links.new
    o, b = N('ShaderNodeOutputMaterial'), N('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = 0.95
    b.inputs['Specular IOR Level'].default_value = 0.1
    b.inputs['Sheen Weight'].default_value = 0.35
    b.inputs['Sheen Roughness'].default_value = 0.5
    b.inputs['Subsurface Weight'].default_value = 0.0
    a = N('ShaderNodeAttribute')
    a.attribute_name = 'Col'
    s = N('ShaderNodeSeparateColor')
    L(a.outputs['Color'], s.inputs[0])

    def mix(fac, c1, c2, mode='MIX'):
        x = N('ShaderNodeMix')
        x.data_type = 'RGBA'
        x.blend_type = mode
        if hasattr(fac, 'links'):
            L(fac, x.inputs['Factor'])
        else:
            x.inputs['Factor'].default_value = fac
        for c, i in ((c1, 6), (c2, 7)):
            if hasattr(c, 'links'):
                L(c, x.inputs[i])
            else:
                x.inputs[i].default_value = (*srgb(c), 1)
        return x.outputs[2]
    c = mix(s.outputs[0], coat['base'], coat['second'])
    c = mix(s.outputs[1], c, coat['accent'])
    ao = N('ShaderNodeCombineColor')          # warm the shadows a touch, as the game does with its lights
    for i, p in enumerate((0.75, 1.0, 1.05)):
        q = N('ShaderNodeMath')
        q.operation = 'POWER'
        L(s.outputs[2], q.inputs[0])
        q.inputs[1].default_value = p
        L(q.outputs[0], ao.inputs[i])
    c = mix(1.0, c, ao.outputs[0], 'MULTIPLY')
    if shell:
        t = N('ShaderNodeAttribute')
        t.attribute_name = 'shell'
        k = N('ShaderNodeMapRange')
        k.inputs['To Min'].default_value = 0.80
        k.inputs['To Max'].default_value = 1.12
        L(t.outputs['Fac'], k.inputs['Value'])
        v = N('ShaderNodeVectorMath')
        v.operation = 'SCALE'
        L(c, v.inputs[0])
        L(k.outputs[0], v.inputs['Scale'])
        c = v.outputs[0]
        p = N('ShaderNodeAttribute')
        p.attribute_name = 'bp'
        vo = N('ShaderNodeTexVoronoi')
        vo.inputs['Scale'].default_value = 85
        L(p.outputs['Vector'], vo.inputs['Vector'])
        th = N('ShaderNodeMath')
        th.operation = 'MULTIPLY_ADD'
        L(t.outputs['Fac'], th.inputs[0])
        th.inputs[1].default_value = -0.62
        th.inputs[2].default_value = 0.72
        lt = N('ShaderNodeMath')
        lt.operation = 'LESS_THAN'
        L(vo.outputs['Distance'], lt.inputs[0])
        L(th.outputs[0], lt.inputs[1])
        L(lt.outputs[0], b.inputs['Alpha'])
    L(c, b.inputs['Base Color'])
    L(b.outputs[0], o.inputs[0])
    m.diffuse_color = (*srgb(coat['base']), 1)
    return m


FACE_MATS = {
    'eye_white': ('#FFFDF8', 0.12, 0.5), 'eye_iris': ('#5A3A22', 0.35, 0.1), 'eye_pupil': ('#1B1214', 0.35, 0.1),
    'eye_glint': ('#FFFFFF', 0.05, 0.5), 'nose': ('#3A2A2A', 0.28, 0.5), 'mouth': ('#5B3230', 0.5, 0.3),
    'mouth_in': ('#A23F4B', 0.6, 0.2), 'tongue': ('#F58A97', 0.4, 0.4), 'tooth': ('#FFFDF6', 0.25, 0.5),
    'pad': ('#F2A3A6', 0.6, 0.3), 'brow': ('#7A5A48', 0.8, 0.2), 'lid': ('#EBDCCB', 0.8, 0.2),
    'lash': ('#33211F', 0.5, 0.3), 'lid_second': ('#E3C7A6', 0.8, 0.2), 'whisker': ('#FFFFFF', 0.5, 0.3),
    'lash_light': ('#FFF1E4', 0.6, 0.2),
}
SELF_LIT = {'eye_glint'}


class Pet:
    def __init__(self, pid, coat, mats=None):
        self.id = pid
        self.coat = coat
        self.objs = {}
        self.pivot = {}
        self.fur = {}
        self.queue = []          # nodes whose parent does not exist yet
        self.clear = []          # (points, radius, softness, floor): fur keeps away from face features
        self.face = dict(FACE_MATS)
        self.face['eye_iris'] = (coat['iris'], 0.35, 0.1)
        for k, v in (mats or {}).items():
            self.face[k] = (v, *self.face[k][1:]) if isinstance(v, str) else v
        old = bpy.data.collections.get(pid)
        if old:
            for o in list(old.objects):
                bpy.data.objects.remove(o)
            bpy.data.collections.remove(old)
        for blk in (bpy.data.meshes, bpy.data.materials):
            for d in [d for d in blk if d.name.startswith(pid + '.')]:
                blk.remove(d)
        self.col = bpy.data.collections.new(pid)
        bpy.context.scene.collection.children.link(self.col)
        self.root = self._empty('pet_' + pid, V3(0, 0, 0), None)

    # -- nodes
    def _link(self, o, name, pivot, parent):
        if parent and parent not in self.objs:
            self.queue.append((o, name, pivot, parent))
            return o
        self.col.objects.link(o)
        self.objs[name] = o
        self.pivot[name] = np.asarray(pivot, float)
        if parent:
            o.parent = self.objs[parent]
            o.location = self.pivot[name] - self.pivot[parent]
        else:
            o.location = pivot
        return o

    def _empty(self, name, pivot, parent, scale=1.0):
        o = bpy.data.objects.new(f'{self.id}.{name}', None)
        o.empty_display_size = 0.05
        o.scale = (scale,) * 3
        return self._link(o, name, pivot, parent)

    def empty(self, name, pivot, parent, scale=1.0):
        return self._empty(name, pivot, parent, scale)

    def mat(self, name):
        full = f'{self.id}.{name}'
        m = bpy.data.materials.get(full)
        if m:
            return m
        if name == 'fur':
            return mat_fur(full, self.coat)
        c, r, s = self.face[name]
        m = mat_simple(full, c, r, s, vcol=name in ('eye_iris', 'eye_white', 'mouth_in', 'pad'))
        if name in SELF_LIT:
            b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
            b.inputs['Emission Strength'].default_value = 0.6
        return m

    def mesh(self, name, geo, pivot, parent):
        V, T, N, C, M = geo.arrays()
        me = bpy.data.meshes.new(f'{self.id}.{name}')
        me.from_pydata((V - pivot).tolist(), [], T.tolist())
        for m in geo.mats:
            me.materials.append(self.mat(m))
        me.polygons.foreach_set('material_index', M.astype(np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
        if geo.has_col or 'fur' in geo.mats:
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', C.astype(np.float32).ravel())
            me.color_attributes.active_color = a
            me.color_attributes.render_color_index = 0
        me.update()
        me.normals_split_custom_set_from_vertices(N.tolist())
        o = bpy.data.objects.new(f'{self.id}.{name}', me)
        return self._link(o, name, np.asarray(pivot, float), parent)

    # -- fur parts are kept until bake() so ambient occlusion can see all of them
    def add_fur(self, name, sdf, lo, hi, h, tris, pivot, parent, mask, extra=None, weight=None, sym=False, mirror=None):
        """mask(P, N) -> R, G, A. mirror='leg_R' also makes the mirrored twin (it gets the same mask, mirrored)."""
        if weight is None:                                       # colour borders get more triangles
            def weight(P):
                m = mask(P, unit(grad(sdf, P)))
                q, g = (np.broadcast_to(np.asarray(v, float), len(P)) for v in m[:2])
                return 0.45 + 0.55 * np.maximum(4 * q * (1 - q), 0.5 * (4 * g * (1 - g)))
        V, T, N = mesh_sdf(sdf, lo, hi, h, tris, weight, sym)
        items = [(name, V, T, N, extra, V3(*pivot), V3(1, 1, 1))]
        if mirror:
            s = V3(-1, 1, 1)
            items.append((mirror, V * s, T[:, ::-1], N * s, extra.mirrored() if extra else None, V3(*pivot) * s, s))
        for nm, v, t, n, ex, pv, side in items:
            self.fur[nm] = dict(side=side, V=v, T=t, N=n, mask=mask, extra=ex, pivot=pv, parent=parent)
        return V, T, N

    def bake(self, ao_dist=0.42, rays=72, lo=0.5, floor=True):
        VV, TT, k = [], [], 0
        for p in self.fur.values():
            VV.append(p['V'])
            TT.append(p['T'] + k)
            k += len(p['V'])
        if floor:
            q = 1.2
            VV.append(np.array([(-q, -q, -.002), (q, -q, -.002), (q, q, -.002), (-q, q, -.002)]))
            TT.append(np.array([(0, 1, 2), (0, 2, 3)]) + k)
        tree = BVHTree.FromPolygons(np.vstack(VV).tolist(), np.vstack(TT).tolist())
        i = np.arange(rays) + 0.5                                # cosine weighted fibonacci hemisphere
        r, th = np.sqrt(i / rays), i * 2.399963
        H = np.stack([r * np.cos(th), r * np.sin(th), np.sqrt(1 - i / rays)], 1)
        order = sorted(self.fur, key=lambda n: (n.startswith('ear'), n != 'body', n != 'head'))
        for nm in order:
            p = self.fur[nm]
            V, N, T = p['V'], p['N'], p['T']
            a = np.where(np.abs(N[:, 2:3]) < 0.9, V3(0, 0, 1), V3(1, 0, 0))
            X = unit(np.cross(a, N))
            Y = np.cross(N, X)
            ao = np.empty(len(V))
            for j in range(len(V)):
                o = Vector(V[j] + N[j] * 0.006)
                D = H[:, :1] * X[j] + H[:, 1:2] * Y[j] + H[:, 2:] * N[j]
                s = 0.0
                for d in D:
                    hit = tree.ray_cast(o, Vector(d), ao_dist)[3]
                    if hit is not None:
                        s += (1 - hit / ao_dist) ** 0.7
                ao[j] = 1 - s / rays
            for _ in range(2):
                ao = 0.5 * ao + 0.5 * neighbour_mean(ao, T)
            p['ao'] = lo + (1 - lo) * ss(0.12, 0.95, ao)
        for nm in order:
            p = self.fur[nm]
            R, G, A = (np.clip(np.broadcast_to(np.asarray(x, float), len(p['V'])), 0, 1) for x in p['mask'](p['V'] * p['side'], p['N'] * p['side']))
            if nm == 'head':
                A = A.copy()
                for pts, r0, soft, floor in self.clear:
                    d = np.sqrt(((p['V'][:, None] - pts[None]) ** 2).sum(-1).min(1))
                    A *= floor + (1 - floor) * ss(r0, r0 + soft, d)
            g = Geo().put(p['V'], p['T'], 'fur', p['N'], np.stack([R, G, p['ao'], A], 1))
            if p['extra']:
                for v, t, n, c, m in zip(p['extra'].V, p['extra'].T, p['extra'].N, p['extra'].C, p['extra'].M):
                    base = t.min()
                    g.put(v, t - base, p['extra'].mats[m[0]], n, c)
            self.mesh(nm, g, p['pivot'], p['parent'] or 'pet_' + self.id)
        q, self.queue = self.queue, []
        for a in q:
            self._link(*a)

    # -- face kit
    def eyes(self, head0, x, z, a, sx=0.94, half=32, yaw=1.0, pitch=0.12, bowl=0.24, k=0.05):
        """Seat the eyeballs on head field head0 and return the head with two round, shallow bowls pressed into it.

        The bowl is deep enough to own the whole border, so the opening is a clean circle of radius a and the ball shows
        exactly `half` degrees around its axis: that is what the 75 degree swing of the lid is made for."""
        P, N = front(head0, x, z)
        p = P[0]
        n = unit(V3(N[0][0] * yaw, N[0][1], N[0][2] * pitch))
        rt = unit(np.cross(n, V3(0, 0, 1)))
        up = np.cross(rt, n)
        t = np.linspace(0, 2 * math.pi, 32, endpoint=False)
        low = 0.0
        for rho in (0.5, 0.8, 1.1):
            O = p + rho * a * (np.cos(t)[:, None] * rt + np.sin(t)[:, None] * up) + n * 0.12
            for _ in range(60):
                O = O - n * np.clip(head0(O) * 0.7, -0.02, 0.03)[:, None]
            low = min(low, float(((O - p) @ n).min()))
        sag = lambda rho: bowl - math.sqrt(bowl * bowl - rho * rho)
        h0 = low - 0.001 - sag(1.1 * a)
        ctr = p + n * (h0 + bowl)
        r = a / math.sin(math.radians(half))
        c = p + n * (h0 + sag(a) - r * math.cos(math.radians(half)))
        self.eye = dict(p=p + n * h0, n=n, c=c, r=r, a=a, sx=sx, half=half)
        head = head0.copy()
        return head.sub2(lambda Q: smax(np.linalg.norm(Q - ctr, axis=1) - bowl, np.linalg.norm(Q - p, axis=1) - 1.42 * a, 0.03), k)

    def build_eyes(self, head, iris=0.84, pupil=0.56, look=(0.0, 0.0), rim=0.0058, glint=(0.42, 0.45), gsize=0.25,
                   lid_drop=10, lash=0.0062, lashes=0, seg=26, follow=0.7, lid_over=1.0, aim_out=0.80, lid_mat=('lid', 'lid'), lash_mat='lash'):
        e = self.eye
        c, r, n, a, sx = e['c'], e['r'], e['n'], e['a'], e['sx']
        # where the eyeball leaves the fur, per direction
        right = unit(np.cross(n, V3(0, 0, 1)))
        up = np.cross(right, n)
        b = np.linspace(0, 2 * math.pi, seg, endpoint=False)
        lo, hi = np.full(seg, 0.05), np.full(seg, 1.45)
        for _ in range(24):
            m = (lo + hi) / 2
            d = np.cos(m)[:, None] * n + np.sin(m)[:, None] * (np.cos(b)[:, None] * right + np.sin(b)[:, None] * up)
            out = head(c + d * r * V3(sx, 1, 1)) > 0
            lo, hi = np.where(out, m, lo), np.where(out, hi, m)
        edge = lo
        e['span'] = (math.degrees(edge.min()), math.degrees(edge.max()))
        half = float(edge.mean())
        fwd = V3(0, -1, 0)
        ia = unit(n * aim_out + fwd * (1 - aim_out))
        ia = unit(ia + V3(look[0], 0, look[1]))
        self.eye['ia'] = ia
        g = Geo()
        V, F, N_, D = cap(c, r * 0.990, n, 0, edge + 0.10, sx, 5, seg)
        q = np.arccos(np.clip(D @ n, -1, 1)) / half
        sh = 1 - (0.10 + 0.30 * ss(-0.2, 0.8, (D - n)[:, 2] / math.sin(half))) * ss(0.62, 1.02, q)
        g.put(V, F, 'eye_white', N_, np.stack([sh, sh ** 1.25, sh ** 1.35, np.ones_like(sh)], 1))
        ub = np.linspace(math.radians(-8), math.radians(188), 17)
        ue = np.interp(ub, np.concatenate([b - 2 * math.pi, b]), np.concatenate([edge, edge]))
        ue = ue - 0.75 * rim / r
        d = np.cos(ue)[:, None] * n + np.sin(ue)[:, None] * (np.cos(ub)[:, None] * right + np.sin(ub)[:, None] * up)
        g.put(*sweep(c + d * r * 0.989 * V3(sx, 1, 1), taper(17, rim, 0.12, 0.8), 6, up=d), 'eye_pupil')
        # iris: brighter at the bottom, dark towards the top and the outer ring (vertex colour multiplies eye_iris)
        ri, rp = half * iris, half * pupil
        V, F, N_, D = cap(c, r, ia, rp, ri, sx, 3, seg)
        ang = np.arccos(np.clip(D @ ia, -1, 1)) / ri
        h = (D - ia)[:, 2] / math.sin(ri)
        sh = np.clip(0.80 - 0.55 * h, 0.32, 1) * (1 - 0.62 * ss(0.80, 1.0, ang))
        g.put(V, F, 'eye_iris', N_, np.stack([sh, sh, sh, np.ones_like(sh)], 1))
        V, F, N_, _ = cap(c, r, ia, 0, rp, sx, 2, seg)
        g.put(V, F, 'eye_pupil', N_)
        for k, (gx, gz, gs) in enumerate(((glint[0], glint[1], gsize), (-0.38, -0.42, gsize * 0.45))):
            q = unit(ia + (V3(1, 0, 0) * gx + V3(0, 0, 1) * gz) * math.sin(ri) * 0.86)
            V, F, N_, _ = cap(c, r * 1.012, q, 0, half * gs, sx, 1, (16, 10, 8)[k])
            g.put(V, F, 'eye_glint', N_)
        # same glint side on both eyes: only x of positions/axes is mirrored for the ball
        gR = Geo()
        mir = V3(-1, 1, 1)
        for i, (v, t, nn, cc, mm) in enumerate(zip(g.V, g.T, g.N, g.C, g.M)):
            t = t - t.min()
            mt = g.mats[mm[0]]
            if mt == 'eye_glint':
                k = i - 4
                gx, gz, gs = ((glint[0], glint[1], gsize), (-0.38, -0.42, gsize * 0.45))[k]
                q = unit(ia * mir + (V3(1, 0, 0) * gx + V3(0, 0, 1) * gz) * math.sin(ri) * 0.86)
                v, t, nn, _ = cap(c * mir, r * 1.012, q, 0, half * gs, sx, 1, (16, 10, 8)[k])
                gR.put(v, t, mt, nn)
            else:
                gR.put(v * mir, t[:, ::-1], mt, nn * mir, cc if mt in ('eye_iris', 'eye_white') else None)
        self.mesh('eye_L', g, c, 'head')
        self.mesh('eye_R', gR, c * mir, 'head')

        # upper lid: a slice of a slightly larger ball, hinged on X. Rest pose = open. Its edge follows the lower border of
        # the opening, so at +75 degrees it rests along that border as a sleeping lash line, and it is out of sight at rest.
        R = r * 1.035
        top = math.asin(n[2]) + math.radians(e['half'])
        bot = 2 * math.asin(n[2]) - top
        xs = (cap(c, r, n, edge, edge, sx, 1, seg)[0] - c) / r
        low = xs[xs[:, 2] < n[2]]
        low = low[np.argsort(low[:, 0])]

        def lid_edge(t):
            x = np.cos(t) * sx
            q = np.interp(x, low[:, 0], np.arctan2(low[:, 2], -low[:, 1]))
            flat = bot + (q - bot) * follow
            return flat + math.radians(75 + lid_over) - math.radians(lid_drop) * (np.cos(t) - n[0])
        t0, t1 = math.acos(min(0.98, low[-1, 0] / sx + 0.12)), math.acos(max(-0.98, low[0, 0] / sx - 0.12))
        nt, nf = 15, 9
        t = np.linspace(t0, t1, nt)
        V = []
        for j in range(nf):
            k = j / (nf - 1)
            f = lid_edge(t) * (1 - k) + (top + math.radians(105)) * k
            V.append(np.stack([np.cos(t) * sx, -np.sin(t) * np.cos(f), np.sin(t) * np.sin(f)], 1))
        V = np.stack(V, 1).reshape(-1, 3)
        Nn = unit(V / V3(sx, 1, 1))
        gl = Geo().put(c + V * R, orient(V, tris_of(grid_faces(nt, nf)), Nn), 'lid', Nn)
        te = np.linspace(math.acos(min(0.98, low[-1, 0] / sx * 0.93)), math.acos(max(-0.98, low[0, 0] / sx * 0.93)), 15)
        f = lid_edge(te) + math.radians(1.0)
        E = np.stack([np.cos(te) * sx, -np.sin(te) * np.cos(f), np.sin(te) * np.sin(f)], 1)
        gl.put(*sweep(c + E * (R + 0.001), taper(15, lash, 0.35, 0.6), 5, up=E), lash_mat)
        for k in range(lashes):                                  # little lashes at the outer corner
            u = te[0] + 0.05 + 0.22 * k
            fe = float(lid_edge(np.array([u]))[0])
            s = V3(math.cos(u) * sx, -math.sin(u) * math.cos(fe), math.sin(u) * math.sin(fe))
            tip = unit(s + V3(0.17 - 0.03 * k, -0.08, 0.10 + 0.03 * k)) * 1.05
            gl.put(*sweep(c + catmull([s * R, unit(s * 0.5 + tip * 0.5) * R * 1.035, tip * R], 6),
                          np.linspace(lash * 0.85, lash * 0.2, 6), 4, up=np.tile(s, (6, 1))), lash_mat)
        e['lid_peek'] = round(float(head(np.vstack(gl.V)).max()), 4)          # above 0 = pokes out of the skin when open
        for side, m, o in (('L', gl, c), ('R', gl.mirrored(), c * mir)):
            m.mats = [lid_mat[side == 'R'] if q == 'lid' else q for q in m.mats]
            self.mesh('lid_' + side, m, o, 'head')

    def on_face(self, head, x, z, lift):
        P, N = front(head, x, z)
        return P + N * np.asarray(lift).reshape(-1, 1), N

    def line(self, head, pts, r, mat, n=22, end=0.35, seg=7, lift=0.25, geo=None):
        """Drawn line on the face: pts are (x, z) seen from the front."""
        c = catmull(pts, n)
        R = taper(n, r, end)
        P, N = self.on_face(head, c[:, 0], c[:, 1], R * lift)
        for _ in range(2):                                       # calm small wobbles of the projection
            P[1:-1] = 0.5 * P[1:-1] + 0.25 * (P[:-2] + P[2:])
        if mat == 'mouth':
            self.clear.append((P, r * 1.0, 0.045, 0.10))
        return (geo or Geo()).put(*sweep(P, R, seg, up=N), mat)

    def happy_eyes(self, head, w=0.85, h=0.5, r=0.0125, lashes=0, dz=0.0, mat='lash'):
        e = self.eye
        x0 = e['p'][0] + e['n'][0] * 0.01
        z0, a = e['p'][2] - 0.18 * e['a'] + dz, e['a']
        t = np.linspace(-1, 1, 7)
        pts = [(x0 + s * w * a, z0 + h * a * (1 - abs(s) ** 2.2) * 1.25) for s in t]
        g = self.line(head, pts, r, mat, 15, 0.45, 6)
        for k in range(lashes):
            s = 0.93 - 0.24 * k
            b0 = V3(x0 + s * w * a, 0, z0 + h * a * (1 - s ** 2.2) * 1.25)
            tip = b0 + V3(0.034 - 0.006 * k, 0, 0.018 + 0.010 * k)
            self.line(head, [(b0[0], b0[2]), ((b0[0] + tip[0]) / 2, (b0[2] + tip[2]) / 2 - 0.004), (tip[0], tip[2])],
                      r * 0.62, 'lash', 6, 0.3, 5, geo=g)
        piv = self.on_face(head, x0, z0 + h * a * 0.6, 0)[0][0]
        self.mesh('eyeHappy_L', g, piv, 'head')
        self.mesh('eyeHappy_R', g.mirrored(), piv * V3(-1, 1, 1), 'head')

    def brows(self, head, dx=0.0, dz=0.055, w=0.042, r=0.012, slope=0.012, arch=0.010, flat=0.75):
        e = self.eye
        x0, z0 = e['p'][0] + dx, e['p'][2] + e['a'] + dz
        pts = [(x0 - w, z0 + slope - arch), (x0 - w * 0.3, z0 + slope * .4 + arch * .4), (x0 + w * .4, z0), (x0 + w, z0 - slope - arch)]
        c = catmull(pts, 9)
        R = r * np.linspace(1.0, 0.7, 9) * (0.5 + 0.5 * np.maximum(1 - np.linspace(-1, 1, 9) ** 2, 0) ** 0.5)
        P, N = self.on_face(head, c[:, 0], c[:, 1], R * 0.5 + 0.009)
        self.clear.append((np.vstack([P, P * V3(-1, 1, 1)]), 0.012, 0.045, 0.18))
        g = Geo().put(*sweep(P, R, 7, flat, up=N), 'brow')
        piv = P[4] - N[4] * 0.004
        self.mesh('brow_L', g, piv, 'head')
        self.mesh('brow_R', g.mirrored(), piv * V3(-1, 1, 1), 'head')

    def mouth_shapes(self, head, z, w, r=0.0095, drop=0.030, philtrum=None, open_h=0.085, open_w=None, teeth=0,
                     smile_tongue=False, sad_w=None, sad_dz=-0.012, sad_h=0.026, tongue_out=0.010, lip=1.0):
        """z = height of the point where the two smile arcs meet, w = half width of the smile."""
        P0 = front(head, 0, z)[0][0]
        self.mouth_p = P0
        piv = P0

        def arc(s, d=drop, up=0.55):       # two soft scallops that lift again at the corners
            q = np.clip(np.abs(s), 0, 1)
            return z - d * np.sin(q ** 0.85 * math.pi) ** 0.8 + d * up * ss(0.55, 1.0, q)

        def philt(g):
            if philtrum:
                self.line(head, [(0, z + philtrum), (0, z + philtrum * .5), (0, z - 0.002)], r * 0.8, 'mouth', 5, 0.8, 5, geo=g)

        def teeth_on(g, top, lift):
            for sx in ((-1, 1) if teeth else ()):
                b = V3(teeth * 0.5, 0.0065, teeth * 0.62)
                rr = 0.0062
                P, N = self.on_face(head, sx * (b[0] + 0.0004), top - b[2], lift)

                def f(Q):
                    q = np.abs(Q) - (b - rr)
                    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - rr
                V, T, Nn = mesh_sdf(f, (-.03, -.014, -.04), (.03, .014, .04), 0.0042, 70)
                g.put(V + P[0], T, 'tooth', Nn)

        # --- smile
        s = np.linspace(-1, 1, 17)
        g = self.line(head, list(zip(s * w, arc(s))), r, 'mouth', 25, 0.45, 6)
        philt(g)
        teeth_on(g, z - 0.012, 0.0015)          # tucked behind the smile line
        if smile_tongue:
            P, N = self.on_face(head, 0, z - 0.020, 0.0)
            f = ell(P[0], (0.017, 0.012, 0.018))
            V, T, Nn = mesh_sdf(f, P[0] - .03, P[0] + .03, 0.007, 80)
            g.put(V, T, 'tongue', Nn)
        self.mesh('mouth_smile', g, piv, 'head')

        # --- open laugh: dark inside, dark lip line, plump tongue
        ow = open_w or w * 0.86
        nu, nv = 19, 7
        u = np.linspace(-1, 1, nu)
        topz = z - drop * 0.55 * np.sin(np.clip(np.abs(u) / 0.75, 0, 1) * math.pi / 2) + drop * 0.42 * ss(0.5, 1.0, np.abs(u))
        botz = topz.min() - open_h * np.maximum(1 - np.abs(u) ** 2.4, 0) ** 0.6 + (topz[0] - topz.min()) * np.abs(u) ** 8
        X, Z = [], []
        for i in range(nu):
            for v in np.linspace(0, 1, nv):
                X.append(u[i] * ow)
                Z.append(topz[i] + (botz[i] - topz[i]) * v)
        P, N = self.on_face(head, np.array(X), np.array(Z), 0.0075)
        F = tris_of(grid_faces(nu, nv))
        self.clear.append((P, 0.010, 0.045, 0.10))
        area = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
        F = F[area > 1e-9]
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        if (fn * N[F[:, 0]]).sum() < 0:
            F = F[:, ::-1]
        v = np.tile(np.linspace(0, 1, nv), nu)
        sh = 0.42 + 0.58 * ss(0.0, 0.8, v)
        g = Geo().put(P, F, 'mouth_in', N, np.stack([sh, sh, sh, np.ones_like(sh)], 1))
        G2 = P.reshape(nu, nv, 3)
        N2 = N.reshape(nu, nv, 3)
        for k, rr in ((0, r), (nv - 1, r * lip)):
            g.put(*sweep(G2[:, k], taper(nu, rr, 0.7), 5, up=N2[:, k]), 'mouth')
        philt(g)
        zc = botz.min() + open_h * 0.42
        tp, tn = self.on_face(head, 0, zc, tongue_out - 0.010)
        tw, th = ow * 0.56, open_h * 0.45
        rx = math.degrees(math.atan2(-tn[0][2], -tn[0][1]))
        f = Sdf().add(ell(tp[0], (tw, 0.022, th), (-rx, 0, 0)))
        f.sub(tube([tp[0] + tn[0] * 0.027 + V3(0, 0, th), tp[0] + tn[0] * 0.027 - V3(0, 0, th * 0.5)], [0.006, 0.005], 3), 0.014)
        V, T, Nn = mesh_sdf(f, tp[0] - V3(.11, .06, .08), tp[0] + V3(.11, .06, .08), 0.009, 150)
        g.put(V, T, 'tongue', Nn)
        teeth_on(g, z - 0.006, 0.0055)
        self.mesh('mouth_open', g, piv, 'head')

        # --- sad: small wobbly frown
        sw = sad_w or w * 0.62
        zz = z + sad_dz
        pts = [(-sw, zz - sad_h), (-sw * .62, zz - sad_h * .28), (0, zz), (sw * .62, zz - sad_h * .28), (sw, zz - sad_h)]
        g = self.line(head, pts, r * 1.08, 'mouth', 17, 0.5, 6)
        if philtrum:
            self.line(head, [(0, z + philtrum), (0, z + philtrum * .4), (0, zz + 0.002)], r * 0.75, 'mouth', 5, 0.8, 5, geo=g)
        self.mesh('mouth_sad', g, piv, 'head')

    def nose(self, f, lo, hi, h, tris, pivot, extra=None):
        V, T, N = mesh_sdf(f, lo, hi, h, tris)
        g = Geo().put(V, T, 'nose', N)
        self.clear.append((V, 0.008, 0.045, 0.0))
        self.mesh('nose', g, pivot, 'head')

    # -- measurements and expressions
    def eye_mask(self, P, start=1.04, soft=0.085):
        e = self.eye
        d = np.minimum(*(np.linalg.norm((P - e['p'] * m) / V3(e['sx'], 1, 1), axis=1) for m in (V3(1, 1, 1), V3(-1, 1, 1))))
        return ss(e['a'] * start, e['a'] * start + soft, d)

    def face_weight(self, P, extra=None):
        """Where the head needs triangles: the rim of the eyes, the face lines, colour borders (extra)."""
        e = self.eye
        d = np.minimum(*(np.linalg.norm((P - e['p'] * m) / V3(e['sx'], 1, 1), axis=1) for m in (V3(1, 1, 1), V3(-1, 1, 1))))
        w = 0.42 + 0.58 * ss(0.045, 0.015, np.abs(d - e['a'] * 1.04))
        for pts, *_ in self.clear:
            q = np.sqrt(((P[:, None] - pts[None, ::3]) ** 2).sum(-1).min(1))
            w = np.maximum(w, 0.42 + 0.34 * ss(0.06, 0.02, q))
        if extra is not None:
            w = np.maximum(w, extra)
        w = np.where(d < e['a'] * 0.8, 0.22, w)               # behind the eyeball
        return w

    def expression(self, mode='idle'):
        """Same switches as the game: idle | sad | happy | blink."""
        def show(n, on):
            for q in ((n + '_L', n + '_R') if n + '_L' in self.objs else (n,)):
                self.objs[q].hide_render = not on
                self.objs[q].hide_viewport = not on
        for m in ('smile', 'open', 'sad'):
            show('mouth_' + m, m == {'idle': 'smile', 'sad': 'sad', 'happy': 'open', 'blink': 'smile'}[mode])
        for n in ('eye', 'lid'):
            show(n, mode != 'happy')
        show('eyeHappy', mode == 'happy')
        lid = {'sad': 30, 'blink': 75}.get(mode, 0)
        for s, q in (('L', 1), ('R', -1)):
            self.objs['lid_' + s].rotation_euler = (math.radians(lid), 0, 0)
            self.objs['brow_' + s].rotation_euler = (0, math.radians({'sad': 16, 'happy': -4}.get(mode, 0)) * q, 0)

    # -- export
    def export(self):
        self.expression('idle')
        for o in self.col.objects:
            o.hide_viewport = False
        bpy.context.view_layer.update()
        path = os.path.join(OUT, self.id + '.glb')
        os.makedirs(OUT, exist_ok=True)
        pre = self.id + '.'
        clean = mat_simple('fur', '#FFFFFF', 0.95)
        prev = bpy.data.materials[pre + 'fur']
        slots, names, spec = [], [], []
        for o in self.objs.values():
            if o.type == 'MESH':
                for i, m in enumerate(o.data.materials):
                    if m == prev:
                        o.data.materials[i] = clean
                        slots.append((o.data, i))
        for m in list(bpy.data.materials):
            if m.name.startswith(pre) and m != prev:
                names.append((m, m.name))
                m.name = m.name[len(pre):]
                for q in m.node_tree.nodes:              # plain specular, or three.js needs MeshPhysicalMaterial
                    if q.type == 'BSDF_PRINCIPLED':
                        spec.append((q.inputs['Specular IOR Level'], q.inputs['Specular IOR Level'].default_value))
                        spec[-1][0].default_value = 0.5
        for o in self.objs.values():
            names.append((o, o.name))
            o.name = o.name[len(pre):]
            if o.type == 'MESH':
                names.append((o.data, o.data.name))
                o.data.name = o.name
        bpy.ops.object.select_all(action='DESELECT')
        for o in self.objs.values():
            o.select_set(True)
        bpy.context.view_layer.objects.active = self.root
        bpy.ops.export_scene.gltf(
            filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True,
            export_texcoords=False, export_normals=True, export_tangents=False, export_materials='EXPORT',
            export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False,
            export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False,
            export_extras=False)
        for d, nm in names:
            d.name = nm
        for q, v in spec:
            q.default_value = v
        for me, i in slots:
            me.materials[i] = prev
        return check_glb(path)


NODES = ['body', 'leg_L', 'leg_R', 'arm_L', 'arm_R', 'tail', 'a_collar', 'head', 'ear_L', 'ear_R', 'nose', 'eye_L', 'eye_R',
         'lid_L', 'lid_R', 'eyeHappy_L', 'eyeHappy_R', 'brow_L', 'brow_R', 'mouth_smile', 'mouth_open', 'mouth_sad', 'a_hat',
         'a_mouth']
UNDER_ROOT = NODES[:8]
FUR_NODES = ['body', 'leg_L', 'leg_R', 'arm_L', 'arm_R', 'tail', 'head', 'ear_L', 'ear_R']


def check_glb(path):
    """Read the file back and hold it against docs/TECH_DESIGN.md section 3."""
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    j = json.loads(raw[20:20 + n])
    bin_ = raw[20 + n + 8:]
    acc, bad = j['accessors'], []
    nodes = {x['name']: i for i, x in enumerate(j['nodes'])}
    par = {c: i for i, x in enumerate(j['nodes']) for c in x.get('children', [])}
    pid = os.path.basename(path)[:-4]
    names = [x['name'] for x in j['nodes']]
    root = 'pet_' + pid
    for q in [root] + NODES:
        if names.count(q) != 1:
            bad.append(f'node {q} x{names.count(q)}')
    extra = [q for q in names if q not in NODES + [root]]
    if extra:
        bad.append(f'extra nodes {extra}')
    for q in NODES:
        if q in nodes:
            want = root if q in UNDER_ROOT else 'head'
            got = names[par[nodes[q]]] if nodes[q] in par else None
            if got != want:
                bad.append(f'{q} parent {got}')
            if 'rotation' in j['nodes'][nodes[q]]:
                bad.append(f'{q} has rotation')
    tris, per, ranges = 0, {}, {}
    for x in j['nodes']:
        if 'mesh' not in x:
            continue
        t = 0
        for p in j['meshes'][x['mesh']]['primitives']:
            k = acc[p['indices']]['count'] // 3
            t += k
            mt = j['materials'][p['material']]['name']
            c = p['attributes'].get('COLOR_0')
            if mt == 'fur':
                if c is None or acc[c]['type'] != 'VEC4':
                    bad.append(f"{x['name']} fur without VEC4 COLOR_0")
                else:
                    a = acc[c]
                    bv = j['bufferViews'][a['bufferView']]
                    dt = {5126: '<f4', 5123: '<u2', 5121: 'u1'}[a['componentType']]
                    d = np.frombuffer(bin_, dt, a['count'] * 4, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 4)
                    d = d / {'<f4': 1, '<u2': 65535, 'u1': 255}[dt]
                    ranges[x['name']] = [f'{lo:.2f}-{hi:.2f}' for lo, hi in zip(d.min(0), d.max(0))] + [dt]
            def rd(i, dt, w):
                a, bv = acc[i], j['bufferViews'][acc[i]['bufferView']]
                return np.frombuffer(bin_, dt, a['count'] * w, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
            I = rd(p['indices'], {5123: '<u2', 5125: '<u4', 5121: 'u1'}[acc[p['indices']]['componentType']], 1).astype(int).reshape(-1, 3)
            X, Y = rd(p['attributes']['POSITION'], '<f4', 3), rd(p['attributes']['NORMAL'], '<f4', 3)
            fn = np.cross(X[I[:, 1]] - X[I[:, 0]], X[I[:, 2]] - X[I[:, 0]])
            f = int(((fn * Y[I].sum(1)).sum(1) < -1e-9).sum())
            if f > 0.01 * len(I):
                bad.append(f"{x['name']}/{mt}: {f} of {len(I)} triangles face inwards")
            if any(q.startswith('TEXCOORD') for q in p['attributes']):
                bad.append('uv')
        per[x['name']] = t
        tris += t
    for q in FUR_NODES:
        if q not in ranges:
            bad.append(f'{q} has no fur primitive')
    kb = len(raw) / 1024
    if j.get('extensionsUsed'):
        bad.append(f"extensions {j['extensionsUsed']}")
    if tris > 14000:
        bad.append(f'tris {tris}')
    if kb > 450:
        bad.append(f'{kb:.0f} KB')
    return dict(file=path, kb=round(kb, 1), tris=tris, per=per, bad=bad, color=ranges,
                mats=[m['name'] for m in j['materials']], prims=sum(len(m['primitives']) for m in j['meshes']))


# ------------------------------------------------------------------ preview stage
def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()


def stage():
    sc = bpy.context.scene
    for n in ('Cube', 'Light', 'Camera'):
        o = bpy.data.objects.get(n)
        if o:
            bpy.data.objects.remove(o)
    col = bpy.data.collections.get('stage')
    if col:
        for o in list(col.objects):
            bpy.data.objects.remove(o)
    else:
        col = bpy.data.collections.new('stage')
        sc.collection.children.link(col)

    def area(name, loc, target, size, power, color):
        l = bpy.data.lights.new(name, 'AREA')
        l.size, l.energy, l.color = size, power, srgb(color)
        o = bpy.data.objects.new(name, l)
        o.location = loc
        col.objects.link(o)
        aim(o, target)
    area('key', (2.4, -2.6, 2.9), (0, 0, .7), 1.8, 86, '#FFF0DA')
    area('fill', (-2.8, -2.8, 1.5), (0, 0, .6), 3.2, 58, '#FFEFEC')
    area('wall', (0, 1.0, 4.4), (0, 4.2, 1.4), 4.0, 130, '#FFE9DE')
    area('rim', (-1.2, 2.2, 2.4), (0, 0, .8), 1.6, 55, '#FFF0DE')
    # pink cyclorama
    pr = [(-9, 0)] + [(2.6 + 1.6 * math.sin(a), 1.6 - 1.6 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 10)] + [(4.2, 8)]
    V = [(x, y, z - 0.003) for y, z in pr for x in (-12, 12)]
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pr) - 1)]
    me = bpy.data.meshes.new('cyc')
    me.from_pydata(V, [], F)
    me.polygons.foreach_set('use_smooth', [True] * len(F))
    me.materials.append(mat_simple('stage_wall', '#EFC0B2', 0.9, 0.1))
    col.objects.link(bpy.data.objects.new('cyc', me))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    col.objects.link(cam)
    sc.camera = cam
    w = sc.world or bpy.data.worlds.new('World')
    sc.world = w
    w.use_nodes = True
    bg = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None)
    bg.inputs[0].default_value = (*srgb('#FFEFE8'), 1)
    bg.inputs[1].default_value = 0.75
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 48
    sc.eevee.use_raytracing = True
    sc.eevee.use_shadows = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.film_transparent = False


VIEWS = {
    'front': ((0, -4.6, 1.05), (0, 0, .63), 19), 'q': ((2.7, -3.7, 1.25), (0, 0, .60), 19),
    'tall': ((0, -4.6, 1.05), (0, 0, .84), 25), 'tallq': ((2.7, -3.7, 1.25), (0, 0, .82), 25),
    'side': ((4.7, -0.3, 1.0), (0, 0, .60), 19), 'back': ((-1.8, 4.2, 1.4), (0, 0, .6), 19),
    'face': ((0, -4.6, 1.05), (0, 0, .84), 11), 'faceq': ((2.4, -3.9, 1.1), (0, 0, .84), 11),
}


def shells(pet, n=14, length=0.05, keep=False):
    """Fur shells that imitate the game shader, for preview only."""
    if not keep:
        clear_shells()
    col = bpy.data.collections.get('shells')
    if not col:
        col = bpy.data.collections.new('shells')
        bpy.context.scene.collection.children.link(col)
    m = mat_fur('preview_shell_' + pet.id, pet.coat, True)
    for nm in FUR_NODES:
        o = pet.objs[nm]
        p = pet.fur[nm]
        Col = np.empty(len(o.data.vertices) * 4, np.float32)
        o.data.color_attributes['Col'].data.foreach_get('color', Col)
        k = len(p['V'])
        Col = Col.reshape(-1, 4)[:k]
        V, N, T = p['V'] - p['pivot'], p['N'], p['T']
        T = T[(Col[T, 3].max(1) > 0.02)]
        t = (np.arange(n) + 1) / n
        W = np.vstack([V + N * (Col[:, 3:4] * length * s) + V3(0, 0, -0.012) * (Col[:, 3:4] * s * s) for s in t])
        F = np.vstack([T + i * k for i in range(n)])
        me = bpy.data.meshes.new('shell')
        me.from_pydata(W.tolist(), [], F.tolist())
        me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.tile(Col, (n, 1)).ravel())
        a = me.attributes.new('shell', 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.repeat(t, k).astype(np.float32))
        a = me.attributes.new('bp', 'FLOAT_VECTOR', 'POINT')
        a.data.foreach_set('vector', np.tile(V + p['pivot'], (n, 1)).astype(np.float32).ravel())
        me.materials.append(m)
        me.normals_split_custom_set_from_vertices(np.tile(N, (n, 1)).tolist())
        s = bpy.data.objects.new('shell.' + nm, me)
        s.visible_shadow = False
        s.parent = o
        col.objects.link(s)


def clear_shells():
    c = bpy.data.collections.get('shells')
    if c:
        for o in list(c.objects):
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        bpy.data.collections.remove(c)


def shot(pet, name, view='front', mode='idle', res=(760, 860), pose=None):
    sc = bpy.context.scene
    for c in sc.collection.children:
        if c.name in ('puppy', 'kitten', 'bunny', 'panda'):
            c.hide_render = c != pet.col
    pet.expression(mode)
    for k, r in (pose or {}).items():
        pet.objs[k].rotation_euler = [math.radians(a) for a in r]
    loc, tgt, fov = VIEWS[view]
    cam = sc.camera
    cam.location = loc
    aim(cam, tgt)
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.angle = math.radians(fov)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    p = os.path.join(REN, name + '.png')
    sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    for k in (pose or {}):
        pet.objs[k].rotation_euler = (0, 0, 0)
    pet.expression('idle')
    return p


def family(pets, name, res=(1500, 760)):
    """All pets side by side with fur. Leaves them side by side, so call it after exporting."""
    clear_shells()
    for i, p in enumerate(pets):
        shells(p, keep=True)
        p.col.hide_render = False
        p.expression(('idle', 'happy', 'idle', 'idle')[i])
        p.root.location.x = (i - (len(pets) - 1) / 2) * 1.12
    sc = bpy.context.scene
    cam = sc.camera
    cam.location = (0, -9.0, 1.5)
    aim(cam, (0, 0, 0.80))
    cam.data.sensor_fit = 'HORIZONTAL'
    cam.data.angle = math.radians(29.5)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = os.path.join(REN, name + '.png')
    bpy.ops.render.render(write_still=True)
    clear_shells()
    for p in pets:
        p.expression('idle')


# ------------------------------------------------------------------ shared body parts
def flat_tube(pts, radii, normal, flat=0.45, n=16):
    """Tube squashed along `normal`: ears."""
    P0 = np.asarray(pts[0], float)
    u = unit(np.asarray(pts[-1], float) - P0)
    t = unit(np.asarray(normal, float) - np.dot(normal, u) * u)
    B = np.stack([np.cross(u, t), u, t], 1)
    s = V3(1, 1, 1 / flat)
    f = tube([((np.asarray(p, float) - P0) @ B) * s for p in pts], radii, n)
    return (lambda P: f(((P - P0) @ B) * s) * 0.7), t


def cup_ear(pts, radii, normal, flat=0.45, inner=0.66, depth=0.62, shift=0.0, k=0.03):
    """Ear with a hollow front. Returns the field and inner(P, N), 1 inside the hollow."""
    f, t = flat_tube(pts, radii, normal, flat)
    mid = max(radii)
    P = np.asarray(pts, float)
    u = unit(P[-1] - P[0])
    ip = [p + t * mid * flat * depth + u * shift * (1 - i / (len(P) - 1)) - (u * mid * 0.25 if i == len(P) - 1 else 0) for i, p in enumerate(P)]
    g, _ = flat_tube(ip, [q * inner for q in radii], normal, flat * 0.9)
    e = Sdf().add(f).sub(g, k)
    return e, lambda Q, N: ss(0.016, -0.006, g(Q)) * ss(-0.1, 0.3, N @ t)


def std_body(pet, tris=1480, belly=(0.300, 0.265, 0.270), bz=0.255, chest=(0.205, 0.185, 0.225), hips=0.165, bib=None,
             mask=None):
    body = Sdf().add(ell((0, 0.0, bz), belly))
    body.add(ell((0, 0.02, 0.47), chest), 0.20)
    body.add2(ell((hips, 0.03, 0.14), (0.165, 0.20, 0.145)), 0.14)
    if bib:
        body.add(ell(*bib), 0.06)
    body.clip(lambda P: -P[:, 2], 0.09)
    pet.add_fur('body', body, (-.44, -.38, -.03), (.44, .38, .74), 0.020, tris, (0, 0, 0), None, mask, sym=True)
    pet.empty('a_collar', V3(0, 0.02, 0.505), 'pet_' + pet.id, collar_radius(body, 0.505))
    return body


def std_legs(pet, tris=660, foot_r=(0.112, 0.080, 0.138), fz=0.142, x=0.268, R=None, A=0.75):
    """Stretched out legs, sole towards the player with pads. R(P) = weight of the second colour."""
    leg = Sdf().add(tube([(0.175, 0.0, 0.135), (0.225, -0.17, 0.130), (x - 0.013, -0.36, 0.118)], [0.130, 0.112, 0.098]))
    foot = V3(x, -0.425, fz)
    q = foot_r[2] / 0.138
    leg.add(ell(foot, foot_r, (0, 0, 14)), 0.06)
    for dx, dz in ((-0.062, 0.095), (0.002, 0.118), (0.064, 0.092)):
        leg.add(ell(foot + V3(dx * foot_r[0] / 0.112, -0.025 + 0.25 * dx, dz * q), (0.043, 0.052, 0.045)), 0.035)
    leg.clip(lambda P: -P[:, 2], 0.05)
    z = lambda v: fz + (v - 0.142) * q
    beans = ((x - .002, z(0.112), 0.053, 0.044 * q), (x - .062, z(0.196), 0.0225, 0.027), (x + .002, z(0.216), 0.0235, 0.029),
             (x + .065, z(0.193), 0.0225, 0.027))
    pads, pts = make_pads(leg, beans)

    def mask(P, N):
        return R(P) if R else 0, 0, A * pad_mask(P, pts, beans) * (1 - 0.55 * ss(-0.36, -0.46, P[:, 1]))
    pet.add_fur('leg_L', leg, (.0, -.56, -.03), (.46, .16, .44), 0.015, tris, (0.175, 0.0, 0.135), None, mask, extra=pads, mirror='leg_R')
    return leg


def std_arms(pet, tris=440, r=1.0, R=None, A=0.78):
    arm = Sdf().add(tube([(0.180, 0.0, 0.480), (0.285, -0.070, 0.405), (0.330, -0.170, 0.325)], [0.080 * r, 0.078 * r, 0.074 * r]))
    paw = V3(0.332, -0.200, 0.300)
    arm.add(ell(paw, (0.083 * r, 0.090 * r, 0.076 * r)), 0.05)
    for dx in (-0.050, 0.0, 0.050):
        arm.add(ell(paw + V3(dx, -0.058 + 0.2 * abs(dx), -0.022) * r, (0.034, 0.044, 0.040)), 0.022)

    def mask(P, N):
        return R(P) if R else 0, 0, A - 0.40 * ss(-0.13, -0.22, P[:, 1])
    pet.add_fur('arm_L', arm, (.05, -.36, .16), (.49, .12, .61), 0.014, tris, (0.190, 0.0, 0.470), None, mask, mirror='arm_R')
    return arm


def blush(head, P, x, z, size=0.085, k=0.75):
    return k * sum(ss(size, size * 0.18, np.linalg.norm((P - front(head, s * x, z)[0][0]) * V3(1, .8, 1.25), axis=1)) for s in (1, -1))


def hat_and_mouth(pet, head, z=1.17, y=0.02, lift=(0, 0, 0)):
    pet.empty('a_hat', project(head, V3(0, y, z)[None], 8)[0] - V3(0, 0, .008) + V3(*lift), 'head')
    pet.empty('a_mouth', pet.mouth_p + V3(0, -0.07, -0.03), 'head')


# ------------------------------------------------------------------ paws and neck helpers
def make_pads(leg, beans):
    """Pads on the sole. beans = (x, z, rx, rz); the first one is the big pad. Returns Geo and centre points."""
    g, pts = Geo(), []
    for i, (x, z, rx, rz) in enumerate(beans):
        P, N = front(leg, x, z)
        p, n = P[0], unit(N[0] * V3(0.7, 1, 0.7))
        pts.append(p)
        rot = (math.degrees(math.asin(n[2])) * -1, 0, math.degrees(math.atan2(n[0], -n[1])))
        R = rotm(rot)
        if i == 0:                                              # soft three-lobed pad
            f = Sdf().add(ell(p + R @ V3(0, 0, rz * .18), (rx * .78, 0.019, rz * .75), rot))
            for s in (-1, 1):
                f.add(ell(p + R @ V3(s * rx * .48, 0, -rz * .32), (rx * .52, 0.018, rz * .56), rot), 0.03)
            tr = 170
        else:
            f, tr = ell(p, (rx, 0.017, rz), rot), 80
        m = max(rx, rz) + 0.02
        V, T, Nn = mesh_sdf(f, p - m, p + m, 0.0095 if i == 0 else 0.0075, tr)
        keep = (N[0] @ (V - p).T) > -0.010                       # the buried back is never seen
        T = T[keep[T].all(1)]
        u = np.unique(T)
        q = -np.ones(len(V), int)
        q[u] = np.arange(len(u))
        c = 0.80 + 0.20 * ss(-0.004, 0.012, N[0] @ (V[u] - p).T)
        g.put(V[u], q[T], 'pad', Nn[u], np.stack([c, c, c, np.ones_like(c)], 1))
    return g, np.array(pts)


def pad_mask(P, pts, beans):
    a = np.ones(len(P))
    Q = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1)
    for p, (_, _, rx, rz) in zip(pts, beans):
        d = np.linalg.norm((Q - p) / V3(rx, 0.04, rz), axis=1)
        a = np.minimum(a, 0.02 + ss(0.95, 2.1, d))
    return a


def collar_radius(body, z, pad=0.022):
    t = np.linspace(0, 2 * math.pi, 24, endpoint=False)
    r = np.zeros(24)
    for _ in range(60):
        P = np.stack([np.cos(t) * r, 0.02 + np.sin(t) * r, np.full(24, z)], 1)
        r += np.maximum(-body(P), 0) * 0.8
    return float(r.mean()) + pad
