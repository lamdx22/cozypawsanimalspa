"""Set 2 of the Cozy Paws pets: young animals close to the real ones, each with its own body, pose and eyes.

Built like set 1 (signed distance fields -> surface nets -> decimate -> back onto the field), new here:
  * _GROOM, the direction the hair lies in, for every fur vertex;
  * eyes as an almond slit: moving upper lid, still lower lid, dark wet rims, no white around the iris;
  * a chin that belongs to the mouth nodes, so mouth_open really drops the jaw;
  * thin markings (tabby stripes) carried by vertices that sit exactly on the stripe lines.
Set 1 (pet_lib.py, pet_<id>.py) is frozen and not imported. Runs in background Blender: sh art/blender/run.sh pet2_run.py

Blender axes: pet looks at -Y, Z is up, +X is the pet's left (_L).
"""
import json
import math
import os
import struct
import sys

import bpy
import numpy as np
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tongues                                                     # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))      # the checkout this script lies in, so that a worktree writes to itself
OUT = os.path.join(ROOT, 'art', 'pets_v2', 'glb')
REN = os.path.join(ROOT, 'art', 'pets_v2', 'renders')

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


def iron(V, T, N, rounds=40):
    """Smooth out triangles that fold over in tight creases; vertices touched get plain mesh normals."""
    V, touched = V.copy(), np.zeros(len(V), bool)
    for k in range(rounds):
        fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        M = np.where(touched[:, None], vnormals(V, T), N) if k else N
        bad = (fn * M[T].sum(1)).sum(1) <= 0
        if not bad.any():
            break
        i = np.unique(T[bad])
        V[i] = 0.3 * V[i] + 0.7 * neighbour_mean(V, T)[i]
        touched[i] = True
    return V, np.where(touched[:, None], vnormals(V, T), N)


def unfold(V, T, N, rounds=12):
    """Gentle version of iron for furry parts: vertices of folded triangles slide half way to their neighbours and nothing else moves. Returns V, T, N and
    the old numbers of the vertices that are left."""
    best = None
    for k in range(rounds):
        fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        bad = (fn * N[T].sum(1)).sum(1) <= 0
        if best is None or bad.sum() < best[0]:
            best = (int(bad.sum()), V, N)
        if not bad.any():
            break
        i = np.unique(T[bad])
        V = V.copy()
        V[i] = 0.5 * V[i] + 0.5 * neighbour_mean(V, T)[i]
        N = N.copy()
        N[i] = unit(0.5 * N[i] + 0.5 * vnormals(V, T)[i])
    _, V, N = best
    T = T.copy()
    good = lambda t: np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]]) @ N[t].sum(0) > 0
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for b in np.where((fn * N[T].sum(1)).sum(1) <= 0)[0]:       # what is left are slivers: turn the shared edge round
        for e in range(3):
            p, q, c = T[b][e], T[b][(e + 1) % 3], T[b][(e + 2) % 3]
            o = [f for f in np.where((T == p).any(1) & (T == q).any(1))[0] if f != b]
            if len(o) != 1:
                continue
            d = [v for v in T[o[0]] if v != p and v != q][0]
            t1, t2 = np.array([c, p, d]), np.array([d, q, c])
            if d != c and good(t1) and good(t2) and not ((T == c).any(1) & (T == d).any(1)).any():
                T[b], T[o[0]] = t1, t2
                break
    V, N = V.copy(), N.copy()
    dots = lambda R, V, N: (np.cross(V[R[:, 1]] - V[R[:, 0]], V[R[:, 2]] - V[R[:, 0]]) * N[R].sum(1)).sum(1)
    for b in np.where(dots(T, V, N) <= 0)[0]:                    # or close them up: two corners become one, if that folds nothing else
        best = None
        for p, q in [(x, y) for x in T[b] for y in T[b] if x != y]:
            R = T[(T == p).any(1)]
            W, M = V.copy(), N.copy()
            W[p], M[p] = V[q], N[q]
            k = (dots(R, W, M) < -1e-12).sum(), np.linalg.norm(V[p] - V[q])
            if best is None or k < best[0]:
                best = k, p, q
        if best[0][0] == 0:
            T = np.where(T == best[1], best[2], T)
    T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
    k = np.unique(T)
    re = np.zeros(len(V), int)
    re[k] = np.arange(len(k))
    return V[k], re[T], N[k], k


def mesh_sdf(f, lo, hi, h, target, weight=None, sym=False, relax=3, clean=False):
    V, F = surface_nets(f, lo, hi, h)
    V = project(f, V, 3)
    V, T = decimate(V, F, target, weight(V) if weight else None, sym)
    for _ in range(relax):
        N = unit(grad(f, V))
        d = neighbour_mean(V, T) - V
        d -= (d * N).sum(1)[:, None] * N
        V = project(f, V + 0.4 * d, 2)
    N = unit(grad(f, V, 0.004))
    if clean:
        V, N = iron(V, T, N)
    return V, T, N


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


# ------------------------------------------------------------------ materials
def mat_fur(name, coat, shell=False):
    """Preview of the game's fur (src/pet/fur.ts): same strand noise, same threshold, same root to tip colours."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes.new, nt.links.new

    def math_(op, a, b=None, c=None):
        q = N('ShaderNodeMath')
        q.operation = op
        for i, v in enumerate((a, b, c)):
            if v is None:
                continue
            if hasattr(v, 'links'):
                L(v, q.inputs[i])
            else:
                q.inputs[i].default_value = v
        return q.outputs[0]

    def mix(fac, c1, c2, mode='MIX'):
        x = N('ShaderNodeMix')
        x.data_type = 'RGBA'
        x.blend_type = mode
        x.clamp_result = False
        for c, i in ((fac, 'Factor'), (c1, 6), (c2, 7)):
            if hasattr(c, 'links'):
                L(c, x.inputs[i])
            elif i == 'Factor':
                x.inputs[i].default_value = c
            else:
                x.inputs[i].default_value = (*(srgb(c) if isinstance(c, str) else c), 1)
        return x.outputs[2]

    def attr(n, out='Fac'):
        a = N('ShaderNodeAttribute')
        a.attribute_name = n
        return a.outputs[out]

    o, b = N('ShaderNodeOutputMaterial'), N('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = 0.7
    b.inputs['Specular IOR Level'].default_value = 0.18
    b.inputs['Sheen Weight'].default_value = 0.25
    b.inputs['Sheen Roughness'].default_value = 0.5
    s = N('ShaderNodeSeparateColor')
    L(attr('Col', 'Color'), s.inputs[0])
    c = mix(s.outputs[1], mix(s.outputs[0], coat['base'], coat['second']), coat['accent'])
    pos = attr('bp', 'Vector') if shell else N('ShaderNodeNewGeometry').outputs['Position']
    tn = N('ShaderNodeTexNoise')
    tn.inputs['Scale'].default_value = 14
    tn.inputs['Detail'].default_value = 1.5
    L(pos, tn.inputs['Vector'])
    tuft = tn.outputs['Fac']
    if shell:
        t = attr('shell')
        vo = N('ShaderNodeTexVoronoi')
        vo.inputs['Scale'].default_value = STRAND
        L(pos, vo.inputs['Vector'])
        d = vo.outputs['Distance']
        h = math_('EXPONENT', math_('MULTIPLY', math_('POWER', d, 3.0), -4.6))
        h = math_('ADD', h, math_('MULTIPLY', math_('SUBTRACT', tuft, 0.5), 0.55))
        cut = math_('MULTIPLY_ADD', math_('POWER', t, 1.15), 0.90, 0.04)
        L(math_('GREATER_THAN', h, cut), b.inputs['Alpha'])
        sc = N('ShaderNodeSeparateColor')
        L(vo.outputs['Color'], sc.inputs[0])
        deep = mix(1.0, c, mix(0.55, (0.62, 0.62, 0.62), c), 'MULTIPLY')
        hi = mix(1.0, c, (1.12, 1.12, 1.12), 'MULTIPLY')
        c = mix(math_('POWER', t, 0.85), deep, hi)
        k = math_('ADD', math_('MULTIPLY_ADD', sc.outputs[1], 0.16, 0.92), math_('MULTIPLY', math_('SUBTRACT', tuft, 0.5), 0.30))
        g = N('ShaderNodeCombineColor')
        for i in range(3):
            L(k, g.inputs[i])
        c = mix(1.0, c, g.outputs[0], 'MULTIPLY')
    ao = N('ShaderNodeCombineColor')
    for i, p in enumerate((0.8, 1.0, 1.08)):
        L(math_('POWER', s.outputs[2], p), ao.inputs[i])
    c = mix(1.0, c, ao.outputs[0], 'MULTIPLY')
    L(c, b.inputs['Base Color'])
    L(b.outputs[0], o.inputs[0])
    m.diffuse_color = (*srgb(coat['base']), 1)
    return m


# name -> colour, roughness, preview specular
FACE_MATS = {
    'eye_ball': ('#2A1C18', 0.25, 0.3), 'eye_iris': ('#6B3F1E', 0.25, 0.3), 'eye_pupil': ('#0D0809', 0.2, 0.3),
    'eye_glint': ('#FFFFFF', 0.05, 0.5), 'eye_shine': ('#C9B3A2', 0.3, 0.3), 'nose': ('#2A2022', 0.3, 0.6),
    'mouth': ('#33211F', 0.6, 0.2), 'mouth_in': ('#7A2E37', 0.6, 0.2), 'tongue': (tongues.COLOR, 0.4, 0.4),
    'tooth': ('#FBF6EA', 0.3, 0.5), 'jaw': ('#F6E3C8', 0.9, 0.1), 'brow': ('#B98A55', 0.9, 0.1),
    'lid': ('#E0B67A', 1.0, 0.0), 'lid_second': ('#BB7F42', 0.8, 0.1), 'lash': ('#2A1A17', 0.6, 0.2),
    'whisker': ('#FFFFFF', 0.5, 0.3), 'ear_skin': ('#E9B3A4', 0.8, 0.2), 'pad': ('#4A3533', 0.7, 0.3),
    'claw': ('#4A3A34', 0.5, 0.3),
}
VCOL = {'eye_ball', 'eye_iris', 'mouth_in', 'ear_skin', 'nose', 'jaw', 'tongue', 'lid', 'lid_second'}
STRAND = 144                                                     # hairs per unit: uDensity 12 in src/pet/fur.ts (set 1 uses 9.6 = 115)
PRE = 'v2'                                                       # datablock prefix, so set 1 can live in the same file


LID_HAIR = 0.22                                                  # hair length on the lids, against 1 for the longest hair


class Pet:
    def __init__(self, pid, coat, mats=None):
        self.id, self.coat = pid, coat
        self.key = PRE + pid
        self.objs, self.pivot, self.fur = {}, {}, {}
        self.queue, self.clear, self.head_extra, self.face_fur = [], [], Geo(), {}
        self.sad = dict(lid=20, tilt=6, brow=20, ear=(0, 0, 0))  # degrees, Blender axes, left side; the game reads the same numbers
        self.size = 1.0                                          # whole pet, applied when the nodes are written
        self.head_dz, self.head_k = 0.0, 1.0                     # moves the finished head on the neck and scales it about the neck
        self.face = dict(FACE_MATS)
        self.face['eye_iris'] = (coat['iris'], 0.25, 0.3)
        for k, v in (mats or {}).items():
            self.face[k] = (v, *self.face[k][1:]) if isinstance(v, str) else v
        old = bpy.data.collections.get(self.key)
        if old:
            for o in list(old.objects):
                bpy.data.objects.remove(o)
            bpy.data.collections.remove(old)
        for blk in (bpy.data.meshes, bpy.data.materials):
            for d in [d for d in blk if d.name.startswith(self.key + '.')]:
                blk.remove(d)
        self.col = bpy.data.collections.new(self.key)
        bpy.context.scene.collection.children.link(self.col)
        self.root = self.empty('pet_' + pid, V3(0, 0, 0), None)

    # -- nodes
    def _link(self, o, name, pivot, parent):
        if parent and parent not in self.objs:
            self.queue.append((o, name, pivot, parent))
            return o
        self.col.objects.link(o)
        self.objs[name] = o
        self.pivot[name] = np.asarray(pivot, float)
        o.location = pivot
        if parent:
            o.parent = self.objs[parent]
            o.location = (self.pivot[name] - self.pivot[parent]) * (self.head_k if parent == 'head' else 1) + V3(0, 0, self.head_dz if name == 'head' else 0)
            o.location *= self.size
        return o

    def empty(self, name, pivot, parent, scale=1.0):
        o = bpy.data.objects.new(f'{self.key}.{name}', None)
        o.empty_display_size = 0.05
        o.scale = (scale * (self.size if name == 'a_collar' else 1),) * 3
        return self._link(o, name, pivot, parent)

    def scale_of(self, name, parent):
        return self.size * (self.head_k if name == 'head' or parent == 'head' else 1.0)

    def mat(self, name):
        full = f'{self.key}.{name}'
        m = bpy.data.materials.get(full)
        if m:
            return m
        if name == 'fur':
            return mat_fur(full, self.coat)
        c, r, s = self.face[name]
        m = mat_simple(full, c, r, s, vcol=name in VCOL)
        if name == 'eye_glint':
            b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
            b.inputs['Emission Strength'].default_value = 0.6
        return m

    def mesh(self, name, geo, pivot, parent, groom=None):
        V, T, N, C, M = geo.arrays()
        me = bpy.data.meshes.new(f'{self.key}.{name}')
        me.from_pydata(((V - pivot) * self.scale_of(name, parent)).tolist(), [], T.tolist())
        for m in geo.mats:
            me.materials.append(self.mat(m))
        me.polygons.foreach_set('material_index', M.astype(np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
        if geo.has_col or 'fur' in geo.mats:
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', C.astype(np.float32).ravel())
            me.color_attributes.active_color = a
            me.color_attributes.render_color_index = 0
        if groom is not None:                                    # stored in glTF axes: the exporter copies custom data as is
            g = np.zeros((len(V), 3))
            g[:len(groom)] = np.stack([groom[:, 0], groom[:, 2], -groom[:, 1]], 1)
            a = me.attributes.new('_GROOM', 'FLOAT_VECTOR', 'POINT')
            a.data.foreach_set('vector', g.astype(np.float32).ravel())
        me.update()
        me.normals_split_custom_set_from_vertices(N.tolist())
        o = bpy.data.objects.new(f'{self.key}.{name}', me)
        return self._link(o, name, np.asarray(pivot, float), parent)

    # -- fur parts
    def add_fur(self, name, sdf, lo, hi, h, tris, pivot, parent, mask, groom, extra=None, weight=None, sym=False, mirror=None,
                stripes=None, skin=None, skin_edge=None):
        """mask(P, N, S) -> R, G, A with S the stripe weight; groom(P) -> direction the hair lies in (any length).

        stripes: list of (points on the surface, half width, strength 0..1). Vertices are moved onto the stripe lines so thin
        markings stay unbroken on a light mesh. skin(P, N) -> True where the part shows bare skin (inside of the ears)."""
        wf = weight
        if stripes:                                              # small triangles where the markings run, large ones elsewhere
            def wf(P):
                d = np.min([np.sqrt(((P[:, None] - C[None]) ** 2).sum(-1).min(1)) / w for C, w, _ in stripes], 0)
                return np.maximum(weight(P) if weight else 0.04, 0.16 * ss(2.8, 1.3, d))
        V, T, N = mesh_sdf(sdf, lo, hi, h, tris, wf, sym)
        S = np.zeros(len(V))
        if stripes:
            V, S = snap_stripes(sdf, V, T, stripes)
            N = unit(grad(sdf, V, 0.004))
        V, T, N, k = unfold(V, T, N)
        S = S[k]
        if skin_edge:                                            # a clean outline where fur meets bare skin
            E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
            d = skin_edge(V, N)
            a, b = E[d[E[:, 0]] * d[E[:, 1]] < 0].T
            m = np.abs(d[a]) < np.abs(d[b])
            i, j = np.where(m, a, b), np.where(m, b, a)
            i, k = np.unique(i, return_index=True)
            j = j[k]
            V0, N0, on_edge = V, N, np.zeros(len(V), bool)
            on_edge[i] = True
            V = V.copy()
            V[i] = V[i] + (V[j] - V[i]) * (d[i] / (d[i] - d[j]))[:, None]
            V = project(sdf, V, 2)
            for _ in range(8):                                   # take back the moves that fold a triangle over
                N = np.where(on_edge[:, None], unit(grad(sdf, V, 0.004)), N0)
                fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
                bad = np.zeros(len(V), bool)
                bad[np.unique(T[(fn * N[T].sum(1)).sum(1) <= 0])] = True
                if not (bad & on_edge).any():
                    break
                on_edge &= ~bad
                V = np.where(on_edge[:, None], V, V0)
            V, T, N, k = unfold(V, T, N)
            S, on_edge = S[k], on_edge[k]
        G = unit(groom(V))
        for _ in range(3):
            G = G - (G * N).sum(1)[:, None] * N
            G = unit(0.5 * unit(G) + 0.5 * neighbour_mean(G, T))
        G = G - (G * N).sum(1)[:, None] * N
        G = unit(G)
        base = dict(V=V, T=T, N=N, G=G, S=S, mask=mask, groom=groom, stripes=stripes, skin=skin, edge=on_edge if skin_edge else np.zeros(len(V), bool), extra=extra, pivot=V3(*pivot), parent=parent, side=V3(1, 1, 1))
        self.fur[name] = base
        if mirror:
            s = V3(-1, 1, 1)
            self.fur[mirror] = dict(base, V=V * s, T=T[:, ::-1], N=N * s, G=G * s, extra=extra.mirrored() if extra else None,
                                    pivot=V3(*pivot) * s, side=s)

    def bake(self, ao_dist=0.30, rays=72, lo=0.45):
        VV, TT, k = [], [], 0
        nk = self.fur['head']['pivot']
        place = lambda nm, V: nk + (V - nk) * self.head_k + V3(0, 0, self.head_dz) if nm == 'head' or self.fur[nm]['parent'] == 'head' else V
        for nm, p in self.fur.items():
            VV.append(place(nm, p['V']))
            TT.append(p['T'] + k)
            k += len(p['V'])
        q = 1.2
        VV.append(np.array([(-q, -q, -.002), (q, -q, -.002), (q, q, -.002), (-q, q, -.002)]))
        TT.append(np.array([(0, 1, 2), (0, 2, 3)]) + k)
        tree = BVHTree.FromPolygons(np.vstack(VV).tolist(), np.vstack(TT).tolist())
        i = np.arange(rays) + 0.5
        r, th = np.sqrt(i / rays), i * 2.399963
        H = np.stack([r * np.cos(th), r * np.sin(th), np.sqrt(1 - i / rays)], 1)
        order = sorted(self.fur, key=lambda n: (n.startswith('ear'), n != 'body', n != 'head'))
        for nm in order:
            p = self.fur[nm]
            V, N, T = place(nm, p['V']), p['N'], p['T']
            a = np.where(np.abs(N[:, 2:3]) < 0.9, V3(0, 0, 1), V3(1, 0, 0))
            X = unit(np.cross(a, N))
            Y = np.cross(N, X)
            ao = np.empty(len(V))
            for j in range(len(V)):
                o = Vector(V[j] + N[j] * 0.005)
                D = H[:, :1] * X[j] + H[:, 1:2] * Y[j] + H[:, 2:] * N[j]
                s = 0.0
                for d in D:
                    hit = tree.ray_cast(o, Vector(d), ao_dist)[3]
                    if hit is not None:
                        s += (1 - hit / ao_dist) ** 0.7
                ao[j] = 1 - s / rays
            for _ in range(2):
                ao = 0.5 * ao + 0.5 * neighbour_mean(ao, T)
            lo_ = 0.66 if nm.startswith('ear') else lo
            p['ao'] = lo_ + (1 - lo_) * ss(0.12, 0.95, ao)
        for nm in order:
            p = self.fur[nm]
            V, N, T = p['V'], p['N'], p['T']
            R, G, A = (np.clip(np.broadcast_to(np.asarray(x, float), len(V)), 0, 1)
                       for x in p['mask'](V * p['side'], N * p['side'], p['S']))
            A = A.copy()
            if nm == 'head':
                for pts, r0, soft, floor in self.clear:
                    d = np.sqrt(((V[:, None] - pts[None]) ** 2).sum(-1).min(1))
                    A *= floor + (1 - floor) * ss(r0, r0 + soft, d)
            p['A'], p['RG'] = A, np.stack([R, G], 1)
            C = np.stack([R, G, p['ao'], A], 1)
            g = Geo()
            bare = np.zeros(len(T), bool)
            if p['skin']:
                bare = (p['skin'](V * p['side'], N * p['side']) | p['edge'])[T].all(1)
            keep = np.unique(T[~bare])
            re = -np.ones(len(V), int)
            re[keep] = np.arange(len(keep))
            g.put(V[keep], re[T[~bare]], 'fur', N[keep], C[keep])
            p['keep'], p['Tfur'] = keep, re[T[~bare]]
            if bare.any():
                kk = np.unique(T[bare])
                re = -np.ones(len(V), int)
                re[kk] = np.arange(len(kk))
                c = p['ao'][kk] ** 1.4
                g.put(V[kk], re[T[bare]], 'ear_skin', N[kk], np.stack([c, c ** 1.25, c ** 1.3, np.ones_like(c)], 1))
            ex = p['extra'] if nm != 'head' else self.head_extra
            if ex and ex.V:
                for v, t, n, c, m in zip(ex.V, ex.T, ex.N, ex.C, ex.M):
                    g.put(v, t - t.min(), ex.mats[m[0]], n, c)
            self.mesh(nm, g, p['pivot'], p['parent'] or 'pet_' + self.id, groom=p['G'][keep])
        self._bake_face()
        q, self.queue = self.queue, []
        for a in q:
            self._link(*a)

    def _bake_face(self):
        """Upper lids and smiling eyes wear the coat of the head: same masks, same markings, very short hair."""
        h = self.fur['head']
        for nm, f in self.face_fur.items():
            for sd, m in (('L', V3(1, 1, 1)), ('R', V3(-1, 1, 1))):
                P, N = f['at'] * m, f['N'] * m                       # where the skin is when the eye is shut
                q = f['tint'] * m                                    # colour of the coat a half lowered lid lies in
                S = stripe_weight(q, h['stripes']) if h['stripes'] else np.zeros(len(P))
                R, G, _ = (np.clip(np.broadcast_to(np.asarray(x, float), len(P)), 0, 1) for x in h['mask'](q, N, S))
                D = h['groom'](P)
                D = unit(unit(D) + f['lift'][:, None] * self.eye['u'] * m)
                D = unit(D - (D * N).sum(1)[:, None] * N)
                back = lambda Q: (f['back'](Q * m)) * m
                T = f['T'] if sd == 'L' else f['T'][:, ::-1]
                N0, D0 = back(N), back(D)
                C = np.stack([R, G, f['ao'], f['A']], 1)
                g = Geo().put(f['V'] * m, T, 'fur', N0, C)
                for ex in f['extra']:
                    e = ex if sd == 'L' else ex.mirrored()
                    for v, t, n, c, mt in zip(e.V, e.T, e.N, e.C, e.M):
                        g.put(v, t - t.min(), e.mats[mt[0]], n, c)
                pv = f['pivot'] * m
                self.mesh(f'{nm}_{sd}', g, pv, 'head', groom=D0)
                k = len(P)
                self.fur[f'{nm}_{sd}'] = dict(V=f['V'] * m, T=T, N=N0, G=D0, RG=C[:, :2], ao=f['ao'], A=f['A'], keep=np.arange(k), Tfur=T, pivot=pv,
                                              parent='head')

    # -- eyes: an almond slit over a ball. The upper lid moves (75 degrees shuts it), the lower one belongs to the head
    def eyes(self, head0, x, z, r=0.078, a=0.058, w=0.050, up=36, down=32, cant=0.0, yaw=1.0, pitch=0.2, bowl=0.15, k=0.03, sink=0.0,
             tear=0.0, skin=0.005, rnd=2.4, skew=0.0):
        """skin = width of the bare rim between the slit and the first hairs."""
        P, N = front(head0, x, z)
        p = P[0]
        n = unit(V3(N[0][0] * yaw, N[0][1], N[0][2] * pitch))
        rt = unit(np.cross(n, V3(0, 0, 1)))
        u = np.cross(rt, n)
        t = np.linspace(0, 2 * math.pi, 32, endpoint=False)
        low = 0.0
        for rho in (0.5, 0.8, 1.05):
            O = p + rho * a * (np.cos(t)[:, None] * rt + np.sin(t)[:, None] * u) + n * 0.10
            for _ in range(60):
                O = O - n * np.clip(head0(O) * 0.7, -0.02, 0.03)[:, None]
            low = min(low, float(((O - p) @ n).min()))
        sag = lambda rho: bowl - math.sqrt(bowl * bowl - rho * rho)
        h0 = max(low, -0.030) - 0.001 - sag(1.05 * a) - sink
        ctr = p + n * (h0 + bowl)
        c = p + n * (h0 + sag(a) - math.sqrt(r * r - a * a))
        self.eye = dict(p=p + n * h0, n=n, c=c, r=r, a=a, w=w / r, hu=math.radians(up), hl=math.radians(down), xc=n[0],
                        fc=math.asin(n[2]), cant=math.radians(cant), tear=math.radians(tear), round=rnd, skew=math.radians(skew))
        cs, sn = math.cos(math.radians(cant)), math.sin(math.radians(cant))
        self.eye.update(rt=rt * cs + u * sn, u=u * cs - rt * sn, sx=w + skin, sz=r * math.sin(math.radians((up + down) / 2)) + skin,
                        mid=c + n * r + u * r * (math.sin(math.radians(up)) - math.sin(math.radians(down))) / 2)
        self.head0 = head0
        head = head0.copy()
        self.head1 = head
        return head.sub2(lambda Q: smax(np.linalg.norm(Q - ctr, axis=1) - bowl, (self.eye_dist(Q) - 1) * self.eye['sz'], 0.012), k)

    def eye_dist(self, P):
        """1 on the rim of the almond opening, less inside (left eye)."""
        e = self.eye
        d = P - e['mid']
        x, z, y = np.abs(d @ e['rt']) / e['sx'], np.abs(d @ e['u']) / e['sz'], (d @ e['n']) / 0.075
        return ((x ** 2 + z ** 2) + np.maximum(np.abs(y) - 0.6, 0) ** 2) ** 0.5

    def eyes_dist(self, P):
        return np.minimum(self.eye_dist(P), self.eye_dist(P * V3(-1, 1, 1)))

    def _slit(self, s):
        """x, upper and lower elevation of the eye slit at s (-1 inner corner .. 1 outer corner)."""
        e = self.eye
        s = np.asarray(s, float)
        prof = np.maximum(1 - np.abs(s) ** e['round'], 0) ** 0.58
        mid = e['fc'] + e['cant'] * s - e['tear'] * ss(-0.55, -1.0, s)
        return e['xc'] + s * e['w'], mid + e['hu'] * prof - e['skew'] * np.clip(s, -1.3, 1.3) * np.minimum(prof * 1.6, 1), mid - e['hl'] * prof

    def _on_ball(self, x, f, R):
        e = self.eye
        q = np.sqrt(np.maximum(1 - x * x, 0.02))
        d = np.stack([x, -q * np.cos(f), q * np.sin(f)], -1)
        return e['c'] + d * R, d

    def _ball_patch(self, s, f0, f1, nf, R, bulge=0.0):
        """Grid on the ball between elevations f0(s) and f1(s)."""
        x = self._slit(s)[0]
        V, D = [], []
        for j in range(nf):
            q = j / (nf - 1)
            v, d = self._on_ball(x, f0 * (1 - q) + f1 * q, R + bulge * math.sin(math.pi * q))
            V.append(v)
            D.append(d)
        V, D = np.stack(V, 1).reshape(-1, 3), np.stack(D, 1).reshape(-1, 3)
        return V, orient(V, tris_of(grid_faces(len(s), nf)), D), D

    def _ball_line(self, s, f, R, r, end=0.35, seg=5):
        x = self._slit(s)[0]
        V, D = self._on_ball(x, f, R)
        return sweep(V, taper(len(s), r, end, 0.5), seg, up=D)

    def build_eyes(self, iris=36, pupil=17, slit=1.0, aim_in=0.25, glint=(0.34, 0.33), gsize=9.5, liner=0.0042, lid_mat='lid',
                   lid_mats=None, seg=26, corner=0.42):
        e = self.eye
        c, r, n = e['c'], e['r'], e['n']
        mir = V3(-1, 1, 1)
        ia = unit(n * (1 - aim_in) + V3(0, -1, 0) * aim_in)
        e['ia'] = ia
        ri, rp = math.radians(iris), math.radians(pupil)

        def ball(side):
            ax, nn, cc = (ia, n, c) if side > 0 else (ia * mir, n * mir, c * mir)
            g = Geo()
            V, F, Nn, D = cap(cc, r * 0.988, nn, 0, math.radians(62), 1, 4, seg)
            q = np.degrees(np.arccos(np.clip(D @ ax, -1, 1)))
            k = 1.0 + corner * ss(iris, iris + 8, q)              # corners of the ball: dark, a touch warmer than the iris ring
            g.put(V, F, 'eye_ball', Nn, np.stack([k, k, k, np.ones_like(k)], 1))
            # iris with a dark outer ring, fine rays and light gathering at the bottom
            rt = unit(np.cross(ax, V3(0, 0, 1)))
            up = np.cross(rt, ax)
            b = np.linspace(0, 2 * math.pi, seg, endpoint=False)
            a0 = rp / np.sqrt((np.cos(b) / slit) ** 2 + np.sin(b) ** 2)          # slit < 1: upright oval pupil
            V, F, Nn, D = cap(cc, r, ax, a0 * 0.96, ri, 1, 4, seg)
            q = np.arccos(np.clip(D @ ax, -1, 1)) / ri
            h = (D - ax)[:, 2] / math.sin(ri)
            ray = np.tile(np.where(np.arange(seg) % 2, 1.0, 0.86), (5, 1)).T.ravel()
            k = np.clip(0.66 - 0.62 * h, 0.22, 1) * (1 - 0.80 * ss(0.74, 1.0, q)) * (1 - 0.35 * ss(0.62, 0.42, q)) * (0.5 + 0.5 * ray)
            g.put(V, F, 'eye_iris', Nn, np.stack([k, k, k, np.ones_like(k)], 1))
            V, F, Nn, D = cap(cc, r * 1.001, ax, 0, a0, 1, 2, seg)
            g.put(V, F, 'eye_pupil', Nn)
            for (gx, gz, gs, m) in ((glint[0], glint[1], gsize, 'eye_glint'), (-0.36, -0.46, gsize * 0.62, 'eye_shine')):
                q = unit(ax + (V3(1, 0, 0) * gx + V3(0, 0, 1) * gz) * math.sin(ri) * 1.25)
                V, F, Nn, _ = cap(cc, r * 1.007, q, 0, math.radians(gs), 1, 1, 14 if m == 'eye_glint' else 10)
                g.put(V, F, m, Nn)
            return g
        self.mesh('eye_L', ball(1), c, 'head')
        self.mesh('eye_R', ball(-1), c * mir, 'head')

        # moving upper lid: coat hair on a ball patch, with the dark edge as a separate line
        s = np.linspace(-1.55, 1.55, 14)
        s = s[np.abs(self._slit(s)[0]) < 0.96]
        _, fu, fl = self._slit(s)
        V, F, D = self._ball_patch(s, fu, fu * 0 + e['fc'] + math.radians(124), 9, r * 1.043)
        q = np.tile(np.linspace(0, 1, 9), len(s))
        g = Geo()
        t = np.sin(np.linspace(-1, 1, 15) * math.pi / 2)
        g.put(*self._ball_line(t * 0.93 - 0.03, self._slit(t * 0.93 - 0.03)[1], r * 1.042, liner, 0.40), 'lash')
        shut = lambda Q: turn_x(Q, 0, 75)
        N = unit(0.45 * shut(D) + 0.55 * n)                         # flatter shading than a ball
        self.face_fur['lid'] = dict(V=V, T=F, N=N, at=shut(V - c) + c, tint=turn_x(V - c, 0, 35) + c, back=lambda Q: turn_x(Q, 0, -75), pivot=c, extra=[g],
                                    lift=np.full(len(V), 0.9), ao=0.70 + 0.28 * ss(0.0, 0.16, q), A=LID_HAIR * ss(0.01, 0.13, q))

        # still lower lid: a dark wet rim, then skin that runs under the fur
        g = Geo()
        V, F, D = self._ball_patch(s, fl, fl - math.radians(34), 4, r * 1.052)
        q = np.tile(np.linspace(0, 1, 4), len(s))
        k = 0.55 + 0.45 * ss(0.0, 0.5, q)
        g.put(V, F, lid_mat, D, np.stack([k, k, k, np.ones_like(k)], 1))
        t = np.sin(np.linspace(-1, 1, 15) * math.pi / 2)
        g.put(*self._ball_line(t, self._slit(t)[2], r * 1.046, liner * 0.85, 0.55), 'lash')
        for q in (g, g.mirrored()):
            for v, tt, nn, cc, m in zip(q.V, q.T, q.N, q.C, q.M):
                self.head_extra.put(v, tt - tt.min(), q.mats[m[0]], nn, cc)

    def happy_eyes(self, low=-0.22, arch=0.64, r=0.0034, bulge=0.004, nu=15):
        """Shut, smiling: a furry patch that follows the face as it was before the socket was carved, and one dark curve."""
        e = self.eye
        n, rt, u, sx, sz = e['n'], e['rt'], e['u'], e['sx'], e['sz']
        curve = lambda a: sz * (low + arch * (1 - np.minimum(np.abs(a), 1.15) ** 2.0))

        def march(f, Q):
            d = np.full(len(Q), 0.10)
            for _ in range(70):
                d = d - np.clip(f(Q + n * d[:, None]) * 0.8, -0.02, 0.03)
            return d

        def surface(X, Z):
            Q = e['mid'] + X[:, None] * rt + Z[:, None] * u
            rho = np.sqrt((X / sx) ** 2 + (Z / sz) ** 2)
            h0, h1 = march(self.head0, Q), march(self.head1, Q)
            h = h0 + bulge * np.clip(1 - rho ** 2, 0, 1)
            low_lid = lambda P: np.linalg.norm(P - e['c'], axis=1) - e['r'] * 1.098
            hb = march(low_lid, Q)
            k = ss(0.25, -0.05, Z / sz - 0.6 * ss(0.55, 0.9, np.abs(X) / sx)) * ss(1.25, 1.0, rho)
            h = np.where(np.isfinite(hb), np.maximum(h, h * (1 - k) + np.maximum(h, hb) * k), h)
            q = ss(0.92, 1.24, rho)
            return Q + n * (h * (1 - q) + (h1 - 0.0035) * q)[:, None], rho
        a = 1.27 * np.sin(np.radians(np.linspace(-83, 83, nu)))
        top = 1.27 * np.sqrt(1 - (a / 1.28) ** 2) * sz
        mid = np.clip(curve(a / 0.90), -top * 0.8, top * 0.8)
        g_ = 0.0065
        rows = [-top, (-top + mid - g_) / 2, np.maximum(mid - g_, -top * .9), mid, np.minimum(mid + g_, top * .9), (top + mid + g_) / 2, top]
        X, Z = np.repeat(a * sx, 7), np.stack(rows, 1).ravel()
        V, rho = surface(X, Z)
        dl = Z - np.repeat(mid, 7)
        N = unit(grad(self.head0, V, 0.01) + 0.6 * n)
        T = orient(V, tris_of(grid_faces(nu, 7)), N)
        t = np.sin(np.linspace(-1, 1, 15) * math.pi / 2)
        tree = BVHTree.FromPolygons(V.tolist(), T.tolist())
        C = []
        for x, z in zip(t * sx * 0.90, curve(t)):
            q = e['mid'] + rt * x + u * z
            C.append(np.array(tree.ray_cast(Vector(q + n * 0.12), Vector(-n))[0]))
        g = Geo().put(*sweep(np.array(C) + n * r * 0.35, taper(15, r, 0.3, 0.5), 5, up=np.tile(n, (15, 1))), 'lash')
        edge = ss(0.55, 1.0, rho)
        self.face_fur['eyeHappy'] = dict(
            V=V, T=T, N=N, at=V, tint=V, back=lambda Q: Q, pivot=e['c'] + n * e['r'], extra=[g], lift=np.where(dl >= 0, 1.1, -1.1) * (1 - 0.6 * edge),
            ao=1 - 0.30 * np.exp(-(dl / 0.008) ** 2), A=(LID_HAIR + 0.14 * edge) * ss(0.002, 0.010, np.abs(dl)))

    def brows(self, head, dx=0.0, dz=0.030, wide=0.72, thick=0.0088, arch=0.0115, slope=-0.14, lift=0.0095, drop=0.0):
        """One soft stroke over each eye: thickest towards the nose, thin at both ends. Never a row of single hairs, on a phone that is a scratch.

        wide = its length against the width of the eye opening, slope = how far the outer end lies below the inner one against its length,
        drop = how far it sits below its pivot. It is modelled level: the game turns it about its middle, so the angles in src/data/species.ts are angles from the horizontal."""
        e = self.eye
        x0, z0 = e['p'][0] + dx, e['p'][2] + e['a'] + dz
        P, N = front(head, x0, z0 + 0.006)
        piv, n = P[0], 13
        self.clear.append((np.vstack([P, P * V3(-1, 1, 1)]), 0.016, 0.03, 0.55))
        t = np.linspace(-1, 1, n)                                # -1 beside the nose, 1 beside the ear
        half = wide * e['w'] * e['r']
        P, N = front(head, x0 + t * half, z0 + 0.006 - drop + arch * (0.45 - t * t) + slope * half * t)
        R = thick * (0.10 + 0.90 * np.maximum(1 - np.abs(t) ** 2.3, 0) ** 0.75) * (1 - 0.20 * t)
        g = Geo().put(*sweep(P + N * lift, R, 6, 0.75, up=N), 'brow')
        self.mesh('brow_L', g, piv, 'head')
        self.mesh('brow_R', g.mirrored(), piv * V3(-1, 1, 1), 'head')

    def lip_line(self, g, f, pts, r, n=17, end=0.45, seg=5, lift=0.15, mat='mouth'):
        """Dark line on field f through 3D guesses."""
        C = project(f, catmull(pts, n), 6)
        for _ in range(2):
            C[1:-1] = 0.5 * C[1:-1] + 0.25 * (C[:-2] + C[2:])
        N = unit(grad(f, C))
        R = r * (end + (1 - end) * np.sin(np.linspace(0.0, 1, n) * math.pi) ** 0.5)
        g.put(*sweep(C + N * R[:, None] * lift, R, seg, up=N), mat)
        self.clear.append((C, r * 1.2, 0.030, 0.12))
        return C

    def eye_mask(self, P, start=1.0, soft=0.55):
        return ss(start, start + soft, self.eyes_dist(P))

    def face_weight(self, P, extra=None):
        """Mesh density for the head. The decimator reads this steeply: 0 is free, 0.2 already keeps twice as much, 1 keeps all."""
        d = self.eyes_dist(P)
        w = 0.05 + 0.50 * ss(0.40, 0.12, np.abs(d - 1.08))
        for pts, *_ in self.clear:
            q = np.sqrt(((P[:, None] - pts[None, ::3]) ** 2).sum(-1).min(1))
            w = np.maximum(w, 0.05 + 0.15 * ss(0.05, 0.015, q))
        if extra is not None:
            w = np.maximum(w, extra)
        return np.where(d < 0.75, 0.0, w)

    def expression(self, mode='idle'):
        def show(n, on):
            for q in ((n + '_L', n + '_R') if n + '_L' in self.objs else (n,)):
                for o in (self.objs[q], *(c for c in self.objs[q].children if c.name.startswith('shell'))):
                    o.hide_render = not on
                    o.hide_viewport = not on
        want = {'idle': 'smile', 'sad': 'sad', 'happy': 'open', 'blink': 'smile'}[mode]
        for m in ('smile', 'open', 'sad'):
            show('mouth_' + m, m == want)
        for n in ('eye', 'lid'):
            show(n, mode != 'happy')
        show('eyeHappy', mode == 'happy')
        for s, q in (('L', 1), ('R', -1)):
            d = self.sad
            sad = mode == 'sad'
            self.objs['lid_' + s].rotation_euler = (math.radians(75 if mode == 'blink' else d['lid'] * sad), math.radians(d['tilt'] * q * sad), 0)
            self.objs['brow_' + s].rotation_euler = (0, math.radians({'sad': d['brow'], 'happy': -4}.get(mode, 0)) * q, 0)
            self.objs['ear_' + s].rotation_euler = [math.radians(a * sad) * m for a, m in zip(d['ear'], (1, q, q))]

    # -- export
    def export(self, folder=None):
        self.expression('idle')
        for o in self.col.objects:
            o.hide_viewport = False
        bpy.context.view_layer.update()
        folder = folder or OUT
        os.makedirs(folder, exist_ok=True)
        path = os.path.join(folder, self.id + '.glb')
        pre = self.key + '.'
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
                for q in m.node_tree.nodes:                      # plain specular, or three.js needs MeshPhysicalMaterial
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
            export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False, export_attributes=True,
            export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False,
            export_extras=False)
        for d, nm in names:
            d.name = nm
        for q, v in spec:
            q.default_value = v
        for me, i in slots:
            me.materials[i] = prev
        return check_glb(path)


def stripe_weight(P, stripes):
    out = np.zeros(len(P))
    for C, w, s in stripes:
        d2 = ((P[:, None] - C[None]) ** 2).sum(-1)
        i = d2.argmin(1)
        k = s(i / (len(C) - 1)) if callable(s) else s
        out = np.maximum(out, k * ss(w * 1.25, w * 0.25, np.sqrt(d2.min(1))))
    return out


def snap_stripes(sdf, V, T, stripes):
    """Slide vertices onto the stripe centre lines (every mesh edge a line crosses gives up one end), return V and weights."""
    V = V.copy()
    E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
    EL = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
    taken = np.zeros(len(V), bool)

    def near(P, C):
        """closest point on polyline C: distance, point, position 0..1 along it"""
        best, bp, bt = np.full(len(P), 9.0), np.zeros((len(P), 3)), np.zeros(len(P))
        for i in range(len(C) - 1):
            ab = C[i + 1] - C[i]
            t = np.clip((P - C[i]) @ ab / max(ab @ ab, 1e-12), 0, 1)
            q = C[i] + t[:, None] * ab
            d = np.linalg.norm(P - q, axis=1)
            m = d < best
            best[m], bp[m], bt[m] = d[m], q[m], (i + t[m]) / (len(C) - 1)
        return best, bp, bt
    for C, w, s in stripes:
        d, q, _ = near(V, C)
        a, b = E[:, 0], E[:, 1]
        cand = (d[a] < EL * 1.05) & (d[b] < EL * 1.05) & (((V[a] - q[a]) * (V[b] - q[b])).sum(1) <= 0)
        pick = np.where(d[a] < d[b], a, b)[cand]
        pick = np.unique(pick)
        pick = pick[~taken[pick]]
        V[pick] = q[pick]
        taken[pick] = True
    V = project(sdf, V, 2)
    S = np.zeros(len(V))
    for C, w, s in stripes:
        d, _, t = near(V, C)
        k = s(t) if callable(s) else s
        S = np.maximum(S, k * ss(w * 1.25, w * 0.25, d))
    return V, S


NODES = ['body', 'leg_L', 'leg_R', 'arm_L', 'arm_R', 'tail', 'a_collar', 'head', 'ear_L', 'ear_R', 'nose', 'eye_L', 'eye_R',
         'lid_L', 'lid_R', 'eyeHappy_L', 'eyeHappy_R', 'brow_L', 'brow_R', 'mouth_smile', 'mouth_open', 'mouth_sad', 'a_hat',
         'a_mouth']
UNDER_ROOT = NODES[:8]
FUR_NODES = ['body', 'leg_L', 'leg_R', 'arm_L', 'arm_R', 'tail', 'head', 'ear_L', 'ear_R']


def check_glb(path, max_tris=15000, max_kb=450):
    """Read the file back and hold it against docs/TECH_DESIGN.md sections 3 and 12."""
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    j = json.loads(raw[20:20 + n])
    bin_ = raw[20 + n + 8:]
    acc, bad = j['accessors'], []

    def rd(i, w):
        a, bv = acc[i], j['bufferViews'][acc[i]['bufferView']]
        dt = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]
        d = np.frombuffer(bin_, dt, a['count'] * w, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
        return d, {'<f4': 1, '<u2': 65535, 'u1': 255, '<u4': 1}[dt]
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
            got = names[par[nodes[q]]] if nodes[q] in par else None
            if got != (root if q in UNDER_ROOT else 'head'):
                bad.append(f'{q} parent {got}')
            if 'rotation' in j['nodes'][nodes[q]]:
                bad.append(f'{q} has rotation')
    tris, per, ranges = 0, {}, {}
    for x in j['nodes']:
        if 'mesh' not in x:
            continue
        for p in j['meshes'][x['mesh']]['primitives']:
            k = acc[p['indices']]['count'] // 3
            per[x['name']] = per.get(x['name'], 0) + k
            tris += k
            mt = j['materials'][p['material']]['name']
            X, Y = rd(p['attributes']['POSITION'], 3)[0], rd(p['attributes']['NORMAL'], 3)[0]
            if mt == 'fur':
                c, gr = p['attributes'].get('COLOR_0'), p['attributes'].get('_GROOM')
                if c is None or acc[c]['type'] != 'VEC4':
                    bad.append(f"{x['name']} fur without VEC4 COLOR_0")
                else:
                    d, q = rd(c, 4)
                    ranges[x['name']] = [f'{lo:.2f}-{hi:.2f}' for lo, hi in zip(d.min(0) / q, d.max(0) / q)]
                if gr is None or acc[gr]['type'] != 'VEC3':
                    bad.append(f"{x['name']} fur without VEC3 _GROOM")
                else:
                    g = rd(gr, 3)[0]
                    L = np.linalg.norm(g, axis=1)
                    dot = np.abs((g * Y).sum(1))
                    if abs(L - 1).max() > 0.02 or np.percentile(dot, 99) > 0.05:
                        bad.append(f"{x['name']} _GROOM length {L.min():.2f}-{L.max():.2f}, dot normal {dot.max():.2f}")
            I = rd(p['indices'], 1)[0].astype(int).reshape(-1, 3)
            fn = np.cross(X[I[:, 1]] - X[I[:, 0]], X[I[:, 2]] - X[I[:, 0]])
            f = int(((fn * Y[I].sum(1)).sum(1) < -1e-10).sum())
            if f > 0.012 * len(I) and mt != 'tongue':                    # the root of a tongue is lit like the wall behind it: tongues.matt
                bad.append(f"{x['name']}/{mt}: {f} of {len(I)} triangles face inwards")
    for q in FUR_NODES:
        if q not in ranges:
            bad.append(f'{q} has no fur primitive')
    if j.get('extensionsUsed'):
        bad.append(f"extensions {j['extensionsUsed']}")
    kb = len(raw) / 1024
    if tris > max_tris:
        bad.append(f'tris {tris}')
    if kb > max_kb:
        bad.append(f'{kb:.0f} KB')
    return dict(file=path, kb=round(kb, 1), tris=tris, per=per, bad=bad, color=ranges,
                mats=[m['name'] for m in j['materials']], prims=sum(len(m['primitives']) for m in j['meshes']))


# ------------------------------------------------------------------ preview
VIEWS = {
    'front': ((0, -4.6, 1.05), (0, 0, .60), 18), 'q': ((2.7, -3.7, 1.25), (0, 0, .58), 18), 'side': ((4.6, -0.05, 0.95), (0, 0, .58), 18),
    'back': ((-1.8, 4.2, 1.4), (0, 0, .58), 18), 'ql': ((-2.7, -3.7, 1.25), (0, 0, .58), 18),
    'face': ((0, -4.6, 1.05), (0, -.1, .92), 8.4), 'faceq': ((2.5, -3.85, 1.1), (0, -.1, .92), 8.4),
    'faces': ((4.6, -0.2, .98), (0, -.12, .92), 8.4),
}


def shells(pet, n=16, length=0.05, keep=False):
    """Fur shells for preview. Hair leaves the skin and lies down along _GROOM, the way the game shader is meant to do it:
    q = p + len * (n * 0.62 * t + groom * (0.30 * t + 0.62 * t * t))"""
    if not keep:
        clear_shells()
    col = bpy.data.collections.get('shells')
    if not col:
        col = bpy.data.collections.new('shells')
        bpy.context.scene.collection.children.link(col)
    m = mat_fur('preview_shell_' + pet.key, pet.coat, True)
    for nm in pet.fur:
        o, p = pet.objs[nm], pet.fur[nm]
        keep_, T = p['keep'], p['Tfur']
        V, N, G = (p['V'][keep_] - p['pivot']) * pet.scale_of(nm, p['parent']), p['N'][keep_], p['G'][keep_]
        Col = np.hstack([p['RG'], p['ao'][:, None], p['A'][:, None]])[keep_].astype(np.float32)
        k = len(V)
        T = T[Col[T, 3].max(1) > 0.02]
        t = (np.arange(n) + 1) / n
        L = Col[:, 3:4] * length
        sw = np.sin(p['V'][keep_][:, [1, 2, 0]] * 9 + np.sin(p['V'][keep_][:, [2, 0, 1]] * 6 + 1.7) * 2)       # cowlicks, as in the game
        sw = sw - (sw * N).sum(1)[:, None] * N
        W = np.vstack([V + L * (N * 0.62 * s + G * (0.30 * s + 0.62 * s * s) + sw * 0.16 * s * s) + V3(0, 0, -0.10) * L * s * s for s in t])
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


def render(path, loc, tgt, fov, res, fit='VERTICAL'):
    sc = bpy.context.scene
    cam = sc.camera
    cam.location = loc
    aim(cam, tgt)
    cam.data.sensor_fit = fit
    cam.data.angle = math.radians(fov)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


def shot(pet, name, view='front', mode='idle', res=(760, 860), pose=None, dz=0.0):
    pet.expression(mode)
    for k, r in (pose or {}).items():
        pet.objs[k].rotation_euler = [math.radians(a) for a in r]
    loc, tgt, fov = VIEWS[view]
    if view.startswith('face'):                                  # faces are framed on the eyes whatever the height of the pet
        k = pet.head_k
        dz += (pet.pivot['head'][2] + (pet.eye['p'][2] - pet.pivot['head'][2]) * k + pet.head_dz) * pet.size - tgt[2] + 0.02
        fov = fov * 1.02 * pet.size * k / 1.18
        loc = (loc[0], loc[1], loc[2] + dz)
    render(os.path.join(REN, name + '.png'), loc, (tgt[0], tgt[1], tgt[2] + dz), fov, res)
    for k in (pose or {}):
        pet.objs[k].rotation_euler = (0, 0, 0)
    pet.expression('idle')


# ------------------------------------------------------------------ anatomy helpers
def squash(f, k, z0=0.0):
    """Field with everything above z0 shortened by k: baby proportions without retyping the skeleton."""
    def g(P):
        Q = P.copy()
        Q[:, 2] = np.where(P[:, 2] > z0, z0 + (P[:, 2] - z0) / k, P[:, 2])
        return f(Q) * k
    return Sdf().add(g)


def flow(*segs):
    """Groom from guide vectors: segs = (point, direction, radius). Blends by distance."""
    P0 = np.array([s[0] for s in segs], float)
    D0 = unit(np.array([s[1] for s in segs], float))
    R0 = np.array([s[2] for s in segs], float)

    def f(P):
        w = (((P[:, None] - P0[None]) ** 2).sum(-1) / (R0 * R0)[None] + 0.12) ** -2.2
        return (w[:, :, None] * D0[None]).sum(1) / w.sum(1)[:, None]
    return f


def along(pts, n=24):
    """Groom that follows a curve from its first to its last point (legs, tail, ears)."""
    C = catmull(pts, n)
    D = unit(np.gradient(C, axis=0))
    return lambda P: D[((P[:, None] - C[None]) ** 2).sum(-1).argmin(1)]


def toes(sdf, paw, xs, y, z, r, k=0.012, splay=0.25, side=0.0):
    """Four toes at the front of a paw."""
    for dx in xs:
        sdf.add(ell(paw + V3(dx, y + abs(dx) * 0.55, z), r, (0, 0, math.degrees(math.atan2(dx * splay, 0.03)))), k)
    return sdf


def claws(sdf, paw, xs, y, z, size=0.0075, splay=0.25):
    """Short dark claws at the tips of the toes."""
    g = Geo()
    for dx in xs:
        d = unit(V3(dx * splay * 2, -1, -0.55))
        a = paw + V3(dx, y + abs(dx) * 0.55, z)
        tip = project(sdf, (a + d * V3(1, 1, 0.2) * 0.03)[None], 5)[0]
        g.put(*sweep(np.stack([tip - d * size * 0.5, tip + d * size * 0.7, tip + d * size * 1.7]), size * np.array([0.62, 0.5, 0.12]), 5), 'claw')
    return g


def noise3(P, f, seed=0.0):
    """cheap smooth noise, about -1..1"""
    a = P * f + seed
    return (np.sin(a[:, 0] * 1.7 + np.sin(a[:, 1] * 1.3 + 2.1) * 1.4) + np.sin(a[:, 1] * 1.9 + np.sin(a[:, 2] * 1.1 + 0.7) * 1.5)
            + np.sin(a[:, 2] * 1.6 + np.sin(a[:, 0] * 1.5 + 4.2) * 1.3)) / 3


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


def collar_radius(body, z, pad=0.022):
    t = np.linspace(0, 2 * math.pi, 24, endpoint=False)
    r = np.zeros(24)
    for _ in range(60):
        P = np.stack([np.cos(t) * r, 0.02 + np.sin(t) * r, np.full(24, z)], 1)
        r += np.maximum(-body(P), 0) * 0.8
    return float(r.mean()) + pad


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


# ------------------------------------------------------------------ markings
def on(sdf, pts, n=12):
    """Curve through 3D guesses laid on the surface."""
    return project(sdf, catmull(pts, n), 6)


def ring(sdf, c, u, v, a0, a1, n=12, far=0.6):
    """Arc on the surface seen from inside point c: angle 0 looks along u, 90 along v (degrees)."""
    a = np.radians(np.linspace(a0, a1, n))
    c, u, v = V3(*c), unit(V3(*u)), unit(V3(*v))
    D = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
    r = np.zeros(n)
    for _ in range(60):
        r = np.clip(r - sdf(c + D * r[:, None]) * 0.8, 0, far)
    return c + D * r[:, None]


def broken(gaps, soft=0.05):
    """Stripe strength along its length: fades at both ends and at the given places (0..1)."""
    return lambda t: ss(-0.02, 0.10, t) * ss(1.02, 0.80, t) * np.min([ss(0.01, soft + 0.01, np.abs(t - g)) for g in gaps] + [np.ones_like(t)], 0)


def whiskers(pet, roots, r=0.0013, n=6):
    """roots: (start, direction, length, droop) for the left side; mirrored. They sit in the head mesh."""
    for q, d, L, drop in roots:
        q, d = V3(*q), unit(V3(*d))
        t = np.linspace(0, 1, n)[:, None]
        C = q + d * L * t + V3(0, 0, -drop) * t * t
        V, T = sweep(C, r * np.linspace(1.15, 0.25, n), 3)
        g = Geo().put(V, T, 'whisker')
        for m in (g, g.mirrored()):
            pet.head_extra.put(m.V[0], m.T[0] - m.T[0].min(), 'whisker', m.N[0])


# ------------------------------------------------------------------ nose and mouth
def dog_nose(pet, f, holes, c, tris, dark=0.12, h=0.0042, box=0.055):
    """Nose leather with real nostrils; the openings are also darkened through vertex colour."""
    for q in holes:
        f.sub(q, 0.0045)
    V, T, N = mesh_sdf(f, c - box, c + box, h, tris, clean=True)
    d = np.min([q(V) for q in holes], 0)
    k = dark + (1 - dark) * ss(-0.0005, 0.0045, d)
    k *= 0.80 + 0.20 * ss(-0.02, 0.02, V[:, 2] - c[2])
    pet.clear.append((V, 0.006, 0.035, 0.10))
    pet.mesh('nose', Geo().put(V, T, 'nose', N, np.stack([k, k, k, np.ones_like(k)], 1)), c, 'head')


def turn_x(P, hinge, deg):
    """Swing points about the X axis through hinge; positive opens the jaw (front goes down)."""
    a = math.radians(deg)
    q = np.asarray(P, float) - hinge
    y, z = q[..., 1], q[..., 2]
    return np.stack([q[..., 0], y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a)], -1) + hinge


def mouth_kit(pet, head, chin, hinge, corner, side, mid, nose_bottom, drop=24, lip=0.0040, jaw_tris=300, tongue='golden', teeth=0.0065,
              sad=0.040, dip=0.010, jaw_wide=1.0):
    """mouth_smile / mouth_sad: closed chin plus lip lines. mouth_open: a lower jaw swung down about `hinge`, a dark wall between the
    upper lip and the jaw rim (the head mesh has no hole), tongue (a name in tongues.STYLE) and small teeth."""
    hinge, corner, side, mid, nb = (np.asarray(q, float) for q in (hinge, corner, side, mid, nose_bottom))
    cc, cr = (np.asarray(q, float) for q in chin)
    mir = V3(-1, 1, 1)
    piv = mid.copy()

    def half(dc=0.0, ds=0.0, dm=0.0):
        """lip line from the middle to the left corner"""
        q = [mid + V3(0, 0, dm), V3(side[0] * .45, mid[1] * .72 + side[1] * .28, (mid[2] + side[2]) / 2 - dip + (dm + ds) / 2), side + V3(0, 0, ds),
             (side + corner) / 2 + V3(0.004, 0, -0.004 + dc * .45 + ds * .4), corner + V3(0, 0, dc)]
        return q
    whole = lambda h: [p * mir for p in h[:0:-1]] + h

    def chin_geo(g, deg, tris):
        f = Sdf().add(ell(cc, cr)).add(ell(cc + V3(0, 0.055, 0.004), (cr[0] * 1.18, 0.075, cr[2] * 1.12)), 0.03)
        V, T, N = mesh_sdf(f, cc - V3(.10, .10, .06), cc + V3(.10, .17, .06), 0.0085, tris)
        k_ = 0.72 + 0.28 * ss(-0.02, 0.035, -(V[:, 1] - cc[1]))
        g.put(turn_x(V, hinge, deg), T, 'jaw', turn_x(N, 0, deg), np.stack([k_, k_, k_, np.ones_like(k_)], 1))
    closed = head.copy().add(ell(cc, cr), 0.012)
    for name, deg, args in (('mouth_smile', 0, ()), ('mouth_sad', -1.5, (-sad, -0.006, 0.004))):
        g = Geo()
        chin_geo(g, deg, 150)
        h = half(*args)
        pet.lip_line(g, closed, whole(h), lip, 25, 0.35, 4)
        pet.lip_line(g, closed, [nb, (nb + h[0]) / 2, h[0]], lip * 0.75, 5, 0.9, 4)
        pet.mesh(name, g, piv, 'head')

    # ---- open
    g = Geo()
    h = half()
    U = pet.lip_line(g, head, whole(h), lip, 25, 0.4, 4)
    pet.lip_line(g, head, [nb, (nb + mid) / 2, mid], lip * 0.75, 5, 0.9, 4)
    W = cr[0] * 1.12 * jaw_wide
    top = cc[2] + cr[2] * 0.35
    f = Sdf().add(ell(cc + V3(0, 0.004, -0.004), (W, cr[1] * 1.02, cr[2])))
    f.add(ell(cc + V3(0, 0.055, 0.002), (W * 1.22, 0.085, cr[2] * 1.05)), 0.03)
    f.clip(lambda P: P[:, 2] - top, 0.006)                                                  # flat rim where the lower lip sits
    V, T, N = mesh_sdf(f, cc - V3(.11, .10, .06), cc + V3(.11, .18, .06), 0.0085, jaw_tris)
    k_ = 0.70 + 0.30 * ss(-0.02, 0.035, -(V[:, 1] - cc[1]))
    jaw = turn_x(V, hinge, drop), T
    g.put(turn_x(V, hinge, drop), T, 'jaw', turn_x(N, 0, drop), np.stack([k_, k_, k_, np.ones_like(k_)], 1))
    a = np.linspace(0, math.pi, 13)
    rim = np.stack([np.cos(a) * W * 0.90, cc[1] + 0.006 - np.sin(a) * cr[1] * 0.90, np.full(13, top + 0.001)], 1)
    rim = turn_x(rim, hinge, drop)
    low = np.vstack([U[-1] + V3(-.004, 0, -.002), (rim[0] + U[-1]) / 2 + V3(.004, 0, -.006), rim, (rim[-1] + U[0]) / 2 + V3(-.004, 0, -.006), U[0] + V3(.004, 0, -.002)])[::-1]
    low = catmull(low, 25)
    back = V3(0, 0.030, 0.006)
    rows = [U + V3(0, 0.002, -0.001), U * .86 + low * .14, (U * .55 + low * .45) + back * np.sin(np.linspace(0, math.pi, 25))[:, None], low + V3(0, .004, 0)]
    V = np.stack(rows, 1).reshape(-1, 3)
    for _ in range(4):                                                                     # keep the wall in front of the muzzle's underside
        V = V + unit(grad(head, V)) * np.clip(np.tile([0.0015, 0.005, 0.008, 0.008], 25) - head(V), 0, 0.03)[:, None]
    c = V.mean(0) + V3(0, 0.10, 0.02)
    T = orient(V, tris_of(grid_faces(25, 4)), V - c)
    k_ = np.tile([0.45, 0.45, 0.42, 0.80], 25)
    g.put(V, T, 'mouth_in', unit(V - c), np.stack([k_, k_, k_, np.ones_like(k_)], 1))
    pet.clear.append((V, 0.010, 0.030, 0.05))
    lower = sweep(low[2:-2], taper(21, lip * 0.8, 0.3), 4)                                        # dark lower lip
    g.put(*lower, 'mouth')
    # the tongue is made in the axes and the size of the GLB, relative to the node: see tongues.py
    s = pet.scale_of('mouth_open', 'head')
    out = lambda P: (np.asarray(P) - piv)[:, [0, 2, 1]] * V3(1, 1, -1) * s
    lip_geo = Geo().put(*lower, 'mouth')
    TV, TT, TN, TC = tongues.build(tongue, (out(V), T, out(unit(V - c) + piv) / s, k_[:, None] * tongues.linear(pet.face['mouth_in'][0])), (out(lip_geo.V[0]), lip_geo.T[0]), (out(jaw[0]), jaw[1]))
    g.put(TV[:, [0, 2, 1]] * V3(1, -1, 1) / s + piv, TT, 'tongue', TN[:, [0, 2, 1]] * V3(1, -1, 1), TC)
    if teeth:
        for sx in (1, -1):
            for (q, ph) in ((0.42, 1.0), (1.0, 0.55)):                                       # lower canine, incisor
                aa = q * math.pi / 2 - (0.12 if q == 1 else 0)
                b = V3(sx * math.cos(aa) * W * 0.80, cc[1] + 0.006 - math.sin(aa) * cr[1] * 0.80, top - 0.002)
                b = np.stack([b, b + V3(0, 0, teeth * .8 * ph), b + V3(0, 0, teeth * 1.6 * ph)])
                g.put(*sweep(turn_x(b, hinge, drop), teeth * np.array([.55, .45, .12]), 5), 'tooth')
            i = 12 + sx * 5
            b = U[i] + V3(0, 0.003, 0)                                                       # upper canine tip under the lip
            g.put(*sweep(np.stack([b + V3(0, 0, .003), b + V3(0, 0, -.006), b + V3(0, .001, -.006 - teeth * 1.3)]), teeth * np.array([.6, .5, .12]), 5), 'tooth')
    pet.mesh('mouth_open', g, piv, 'head')
