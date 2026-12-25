"""Set 3 helpers for coats that are not plain hair: wool in locks (lamb) and real spines (hedgehog).

Everything about bodies, eyes, mouths, export and the preview stage still comes from pet2_lib, which this file only reads.
"""
import os

import pet2_lib as L
from pet2_lib import *                                             # noqa: F401,F403
from pet2_lib import BVHTree, V3, bpy, np

L.OUT = os.path.join(L.ROOT, 'art', 'pets_v3', 'glb')
L.REN = os.path.join(L.ROOT, 'art', 'pets_v3', 'renders')
L.VCOL.update({'spine', 'hoof'})
L.FACE_MATS.update({'spine': ('#F7E8CE', 0.55, 0.3), 'hoof': ('#5A4A44', 0.5, 0.3)})
MAX_KB = 380
_unfold = L.unfold


def _unfold_safe(V, T, N, rounds=12):
    """L.unfold trips over a triangle it has just closed up itself (rare, only on very bumpy fields). Then keep the mesh as it was."""
    try:
        return _unfold(V, T, N, rounds)
    except TypeError:
        return V, T, N, np.arange(len(V))


L.unfold = _unfold_safe


# ------------------------------------------------------------------ wool: round locks on a neat body
class Wool:
    """Locks as balls sitting on a shorn body. field() is the woolly surface; shorn(V) says how far each of its points sinks when it is cut."""

    def __init__(self, bare, lo, hi, size, region, lift=0.035, seed=1, pack=0.80, h=0.02, squeeze=0.004, first=()):
        """first = locks put down by hand (point, radius). size(P) -> radius of a lock there; region(P, N) -> 0..1 how thick the wool is, 0 bare skin."""
        self.bare, self.region, self.lift, self.k = bare, region, lift, squeeze
        P, _ = L.surface_nets(bare, lo, hi, h)
        P = L.project(bare, P, 3)
        N = L.unit(L.grad(bare, P, 0.004))
        r, w = size(P), region(P, N)
        rng = np.random.default_rng(seed)
        order = np.argsort(rng.random(len(P)) - 0.5 * (r - r.min()) / max(np.ptp(r), 1e-9))      # the big ones find a place first
        C, D, R = [], [], []
        for c, ri in first:
            c = L.project(bare, V3(*c)[None], 8)
            C.append(c[0])
            D.append(L.unit(L.grad(bare, c, 0.004))[0])
            R.append(ri)
        for i in order:
            if w[i] < 0.6:
                continue
            ri = r[i] * rng.uniform(0.84, 1.14) * (0.62 + 0.38 * w[i])
            if C and (np.linalg.norm(np.array(C) - P[i], axis=1) < pack * (np.array(R) + ri)).any():
                continue
            C.append(P[i])
            D.append(N[i])
            R.append(ri)
        self.C, self.D, self.R = np.array(C), np.array(D), np.array(R)
        self.top = self.C + self.D * lift * region(self.C, self.D)[:, None]
        self.hand = np.where(rng.random(len(C)) < 0.5, 1.0, -1.0)

    def field(self, P):
        d = self.bare(P)
        g = L.unit(L.grad(self.bare, P, 0.004)) if len(P) < 60000 else None
        d = d - self.lift * (self.region(P, g) if g is not None else self.region(P, None))
        for c, r in zip(self.top, self.R):
            m = np.abs(P - c).max(1) < r + 0.05
            if m.any():
                d[m] = L.smin(d[m], np.linalg.norm(P[m] - c, axis=1) - r, self.k)
        return d

    def shorn(self, V, keep=0.0):
        """Offset of every point onto the neat body, straight along its normal."""
        P = V.copy()
        for _ in range(14):
            g = L.grad(self.bare, P, 0.004)
            d = np.clip(self.bare(P) - keep, -0.03, 0.03)
            P = P - (d / np.maximum((g * g).sum(1), 0.05))[:, None] * g
        return P - V

    def lock(self, P):
        """Nearest lock of each point: its number and the distance from its middle in radii."""
        d = np.linalg.norm(P[:, None] - self.top[None], axis=2) / self.R
        i = d.argmin(1)
        return i, d[np.arange(len(P)), i]

    def groom(self, fall=(0, 0, -0.35), other=None):
        """Hair runs round every lock like a snail shell."""
        def f(P):
            i, _ = self.lock(P)
            n = self.D[i]
            q = P - self.top[i]
            q = q - (q * n).sum(1)[:, None] * n
            q = L.unit(q)
            g = np.cross(n, q) * self.hand[i][:, None] + 0.30 * q + V3(*fall) * 0.4
            if other is not None:
                w = self.region(P, L.unit(L.grad(self.bare, P, 0.004)))[:, None]
                g = L.unit(g) * w + L.unit(other(P)) * (1 - w)
            return g
        return f


def split_locks(pet, name, wool, on=None):
    """Cut the mesh along the seams between locks (no gap: the corners stay where they are) and note for each corner where it sits on its lock:
    p['curl'] = u, v across the lock in radii, phase 0.1..1 (0 = no wool here)."""
    p = pet.fur[name]
    V, T = p['V'], p['T']
    w = (on(V) if on else wool.region(V, p['N']))[T].mean(1)
    M = V[T].mean(1)
    L_, _ = wool.lock(M)
    L_ = np.where(w > 0.5, L_, -1)
    key = np.stack([T.ravel(), np.repeat(L_, 3)], 1)
    u, inv = np.unique(key, axis=0, return_inverse=True)
    old, lk = u[:, 0], u[:, 1]
    for k in ('V', 'N', 'G', 'S', 'edge'):
        p[k] = p[k][old]
    p['T'] = inv.reshape(-1, 3)
    n = wool.D[lk]
    t1 = L.unit(np.cross(n, V3(0.13, 0.21, 1)))
    t2 = np.cross(n, t1)
    q = (p['V'] - wool.top[lk]) / wool.R[lk][:, None]
    ph = 0.1 + 0.9 * ((lk * 0.61803) % 1.0)
    c = np.stack([(q * t1).sum(1), (q * t2).sum(1) * wool.hand[lk], ph], 1)
    p['curl'] = np.where(lk[:, None] >= 0, c, 0.0)
    p['wool'] = wool


def add_curl(pet, name):
    """_CURL on a node: u/2, v/2, phase."""
    o, p = pet.objs[name], pet.fur[name]
    a = p['curl'][p['keep']] * V3(0.5, 0.5, 1)
    g = np.zeros((len(o.data.vertices), 3))
    g[:len(a)] = np.clip(a, -1, 1)
    at = o.data.attributes.new('_CURL', 'FLOAT_VECTOR', 'POINT')
    at.data.foreach_set('vector', g.astype(np.float32).ravel())


def ao_against(pet, names, bodies, dist=0.30, rays=64, lo=0.45):
    """Light and shade of some parts as if the wool were cut: bodies = {name: vertices} replaces those parts in the way of the light."""
    VV, TT, k = [], [], 0
    for nm, p in pet.fur.items():
        if nm.startswith(('lid', 'eyeHappy')) or p['parent'] == 'head' or nm == 'head':
            continue
        VV.append(bodies.get(nm, p['V']))
        TT.append(p['T'] + k)
        k += len(VV[-1])
    VV.append(np.array([(-2, -2, -.002), (2, -2, -.002), (2, 2, -.002), (-2, 2, -.002)], float))
    TT.append(np.array([(0, 1, 2), (0, 2, 3)]) + k)
    tree = BVHTree.FromPolygons(np.vstack(VV).tolist(), np.vstack(TT).tolist())
    i = np.arange(rays) + 0.5
    q, th = np.sqrt(i / rays), i * 2.399963
    H = np.stack([q * np.cos(th), q * np.sin(th), np.sqrt(1 - i / rays)], 1)
    for nm in names:
        p = pet.fur[nm]
        V, N = p['V'], p['N']
        X = unit(np.cross(np.where(np.abs(N[:, 2:3]) < 0.9, V3(0, 0, 1), V3(1, 0, 0)), N))
        Y = np.cross(N, X)
        ao = np.empty(len(V))
        for j in range(len(V)):
            hits = (tree.ray_cast(Vector(V[j] + N[j] * 0.005), Vector(d), dist)[3] for d in H[:, :1] * X[j] + H[:, 1:2] * Y[j] + H[:, 2:] * N[j])
            ao[j] = 1 - sum((1 - h / dist) ** 0.7 for h in hits if h is not None) / rays
        ao = 0.5 * ao + 0.5 * neighbour_mean(ao, p['T'])
        p['ao'] = lo + (1 - lo) * ss(0.12, 0.95, ao)
        me = pet.objs[nm].data
        c = np.empty(len(me.vertices) * 4, np.float32)
        me.color_attributes['Col'].data.foreach_get('color', c)
        c = c.reshape(-1, 4)
        c[:len(p['keep']), 2] = p['ao'][p['keep']]
        me.color_attributes['Col'].data.foreach_set('color', c.ravel())


def add_shorn(pet, name, off):
    """_SHORN on a node: where each vertex goes when its wool is cut (glTF axes, units of the finished pet)."""
    o, p = pet.objs[name], pet.fur[name]
    k = pet.scale_of(name, p['parent'])
    a = off[p['keep']] * p.get('side', 1) * k
    g = np.zeros((len(o.data.vertices), 3))
    g[:len(a)] = np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    at = o.data.attributes.new('_SHORN', 'FLOAT_VECTOR', 'POINT')
    at.data.foreach_set('vector', g.astype(np.float32).ravel())
    p['shorn'] = off


def make(pid):
    ns = {'__name__': 'pet3_' + pid}
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'pet3_{pid}.py')
    exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
    return ns['build']()


# ------------------------------------------------------------------ packing
def pack(path):
    """Smaller file, same picture: COLOR_0 as normalised bytes, _GROOM as normalised signed bytes, _SHORN as normalised shorts. All of it is
    core glTF, no extension: GLTFLoader hands over normalised attributes and getX() returns the real number."""
    raw = open(path, 'rb').read()
    n = L.struct.unpack('<I', raw[12:16])[0]
    j, blob = L.json.loads(raw[20:20 + n]), raw[20 + n + 8:]
    role = {}
    for m in j['meshes']:
        for p in m['primitives']:
            if j['materials'][p['material']]['name'] != 'fur':           # lashes and lower lids live in the head mesh and carry no hair
                for k in ('_GROOM', '_SHORN', '_CURL'):
                    p['attributes'].pop(k, None)
            for k, i in p['attributes'].items():
                role[i] = k
    out, views = bytearray(), []
    done = {}
    used = {i for m in j['meshes'] for p in m['primitives'] for i in (*p['attributes'].values(), p['indices'])}
    new = {i: k for k, i in enumerate(sorted(used))}
    for m in j['meshes']:
        for p in m['primitives']:
            p['attributes'] = {k: new[i] for k, i in p['attributes'].items()}
            p['indices'] = new[p['indices']]
    j['accessors'] = [j['accessors'][i] for i in sorted(used)]
    role = {new[i]: k for i, k in role.items()}
    for i, a in enumerate(j['accessors']):
        bv = j['bufferViews'][a['bufferView']]
        w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        d = np.frombuffer(blob, dt, a['count'] * w, off).reshape(-1, w)
        k, view = role.get(i), {}
        if k == 'COLOR_0' and dt != 'u1':
            f = d / 65535 if dt == '<u2' else d
            d, a['componentType'], a['normalized'], view = np.round(np.clip(f, 0, 1) * 255).astype('u1'), 5121, True, {'byteStride': 4}
        elif k in ('_GROOM', '_CURL') and dt == '<f4':
            d = np.hstack([np.round(d * 127), np.zeros((len(d), 1))]).astype('i1')
            a['componentType'], a['normalized'], view = 5120, True, {'byteStride': 4}
        elif k == '_SHORN' and dt == '<f4':
            d = np.hstack([np.round(d * 32767), np.zeros((len(d), 1))]).astype('<i2')
            a['componentType'], a['normalized'], view = 5122, True, {'byteStride': 8}
        if k in ('COLOR_0', '_GROOM', '_SHORN', '_CURL'):
            a.pop('min', None), a.pop('max', None)
        b = d.tobytes()
        if b in done:
            a['bufferView'] = done[b]
        else:
            out += b'\0' * (-len(out) % 4)
            q = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b), **view}
            if 'target' in bv:
                q['target'] = bv['target']
            views.append(q)
            out += b
            a['bufferView'] = done[b] = len(views) - 1
        a.pop('byteOffset', None)
    out += b'\0' * (-len(out) % 4)
    j['bufferViews'], j['buffers'] = views, [{'byteLength': len(out)}]
    t = L.json.dumps(j, separators=(',', ':')).encode()
    t += b' ' * (-len(t) % 4)
    with open(path, 'wb') as f:
        f.write(L.struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + L.struct.pack('<II', len(t), 0x4E4F534A) + t
                + L.struct.pack('<II', len(out), 0x004E4942) + bytes(out))
    return len(t), len(out)


def recheck(path, wool=()):
    """After packing: names of attributes, their types and what the numbers decode to."""
    raw = open(path, 'rb').read()
    n = L.struct.unpack('<I', raw[12:16])[0]
    j, blob, bad = L.json.loads(raw[20:20 + n]), raw[20 + n + 8:], []
    if len(raw) != L.struct.unpack('<I', raw[8:12])[0]:
        bad.append('length')

    def rd(i, w, dt, step, k):
        a = j['accessors'][i]
        o = j['bufferViews'][a['bufferView']]['byteOffset']
        return np.frombuffer(blob, dt, a['count'] * step, o).reshape(-1, step)[:, :w] / k
    for x in j['nodes']:
        for p in j['meshes'][x['mesh']]['primitives'] if 'mesh' in x else ():
            if j['materials'][p['material']]['name'] != 'fur':
                continue
            at, nm = p['attributes'], x['name']
            c, g = j['accessors'][at['COLOR_0']], j['accessors'][at['_GROOM']]
            if c['type'] != 'VEC4' or c['componentType'] != 5121 or not c.get('normalized'):
                bad.append(nm + ' COLOR_0')
            if g['type'] != 'VEC3' or abs(np.linalg.norm(rd(at['_GROOM'], 3, 'i1', 4, 127), axis=1) - 1).max() > 0.02:
                bad.append(nm + ' _GROOM')
            if (nm in wool) != ('_SHORN' in at) or (nm in wool) != ('_CURL' in at):
                bad.append(nm + ' _SHORN / _CURL')
    return round(len(raw) / 1024, 1), bad


def export(pet):
    g = pet.export()
    pack(g['file'])
    wool = [k for k, p in pet.fur.items() if 'shorn' in p]
    g['kb'], bad = recheck(g['file'], wool)
    g['bad'] = [b for b in g['bad'] if not b.endswith(' KB')] + bad + ([f"{g['kb']} KB"] if g['kb'] > MAX_KB else [])
    return g


# ------------------------------------------------------------------ preview
def soften(m, coat):
    """Two things the game's shader does and the old preview did not: short hair takes on less of the root to tip shading, and shells seen
    edge-on fade out."""
    m.use_backface_culling = True
    nt = m.node_tree
    N, K = nt.nodes.new, nt.links.new
    b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED')

    def f(op, a, b_=None, c=None):
        q = N('ShaderNodeMath')
        q.operation = op
        for i, v in enumerate((a, b_, c)):
            if v is not None:
                if hasattr(v, 'links'):
                    K(v, q.inputs[i])
                else:
                    q.inputs[i].default_value = v
        return q.outputs[0]

    def mix(fac, c1, c2, mode='MIX'):
        x = N('ShaderNodeMix')
        x.data_type, x.blend_type = 'RGBA', mode
        for c, i in ((fac, 'Factor'), (c1, 6), (c2, 7)):
            if hasattr(c, 'links'):
                K(c, x.inputs[i])
            else:
                x.inputs[i].default_value = (*srgb(c), 1) if isinstance(c, str) else c
        return x.outputs[2]
    a = N('ShaderNodeAttribute')
    a.attribute_name = 'Col'
    sp = N('ShaderNodeSeparateColor')
    K(a.outputs['Color'], sp.inputs[0])
    ao = N('ShaderNodeCombineColor')
    for i, p in enumerate((0.8, 1.0, 1.08)):
        K(f('POWER', sp.outputs[2], p), ao.inputs[i])
    plain = mix(1.0, mix(sp.outputs[1], mix(sp.outputs[0], coat['base'], coat['second']), coat['accent']), ao.outputs[0], 'MULTIPLY')
    old = b.inputs['Base Color'].links[0].from_socket
    K(mix(f('MINIMUM', f('MULTIPLY', a.outputs['Alpha'], 1.6), 1.0), plain, old), b.inputs['Base Color'])
    if b.inputs['Alpha'].links:
        g = N('ShaderNodeNewGeometry')
        d = N('ShaderNodeVectorMath')
        d.operation = 'DOT_PRODUCT'
        K(g.outputs['Normal'], d.inputs[0])
        K(g.outputs['Incoming'], d.inputs[1])
        t = N('ShaderNodeAttribute')
        t.attribute_name = 'shell'
        k = f('ADD', d.outputs['Value'], f('MULTIPLY', f('SUBTRACT', 1.0, t.outputs['Fac']), 0.12))
        wn = N('ShaderNodeTexWhiteNoise')
        K(g.outputs['Position'], wn.inputs[0])
        on = f('GREATER_THAN', f('DIVIDE', f('ADD', k, 0.02), 0.24), wn.outputs['Value'])
        K(f('MULTIPLY', b.inputs['Alpha'].links[0].from_socket, on), b.inputs['Alpha'])
    return m


TURNS = 1.55                                                      # windings of a lock


def mat_wool(name, coat):
    """Shell material for wool. Height of the pile at a point: a ridge that winds round the middle of its lock (_CURL), with fine frizz on it."""
    m = L.mat_fur(name, coat, True)
    nt = m.node_tree
    N, K = nt.nodes.new, nt.links.new
    vo = next(q for q in nt.nodes if q.type == 'TEX_VORONOI')
    vo.inputs['Scale'].default_value = 118
    b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED')
    b.inputs['Sheen Weight'].default_value = 0.4

    def f(op, a, b_=None, c=None):
        q = N('ShaderNodeMath')
        q.operation = op
        for i, v in enumerate((a, b_, c)):
            if v is not None:
                if hasattr(v, 'links'):
                    K(v, q.inputs[i])
                else:
                    q.inputs[i].default_value = v
        return q.outputs[0]

    def attr(n, out):
        q = N('ShaderNodeAttribute')
        q.attribute_name = n
        return q.outputs[out]
    s = N('ShaderNodeSeparateXYZ')
    K(attr('curl', 'Vector'), s.inputs[0])
    u, v, ph = s.outputs
    r = f('SQRT', f('ADD', f('MULTIPLY', u, u), f('MULTIPLY', v, v)))
    a = f('SUBTRACT', f('MULTIPLY', f('SUBTRACT', f('MULTIPLY', r, TURNS), ph), 2 * math.pi), f('ARCTAN2', v, u))
    ridge = f('MULTIPLY_ADD', f('COSINE', a), 0.5, 0.5)
    frizz = f('EXPONENT', f('MULTIPLY', f('POWER', vo.outputs['Distance'], 2.0), -2.2))
    rim = f('SUBTRACT', 1.0, f('MULTIPLY', f('SMOOTH_MIN', f('MAXIMUM', f('SUBTRACT', r, 0.75), 0.0), 0.45, 0.1), 1.5))
    h = f('ADD', f('MULTIPLY', f('MULTIPLY', f('POWER', ridge, 0.7), rim), 0.66), f('MULTIPLY', frizz, 0.36))
    t = attr('shell', 'Fac')
    K(f('GREATER_THAN', h, f('MULTIPLY_ADD', t, 0.86, 0.10)), b.inputs['Alpha'])
    return soften(m, coat)


def shells(pet, n=16, length=0.05, cut=0.0):
    """L.shells, but where a part has wool (A above 0.5) the strands curl: they leave the skin along the groom and roll back over themselves.
    cut 0..1 or a function of the rest position: how far the wool is shorn."""
    L.shells(pet, n, length)
    soften(bpy.data.materials['preview_shell_' + pet.key], pet.coat)
    col = bpy.data.collections['shells']
    for nm, p in pet.fur.items():
        if 'wool' not in p and 'shorn' not in p:
            continue
        o = pet.objs[nm]
        for s in [s for s in col.objects if s.parent == o]:
            bpy.data.objects.remove(s)
        k_, T = p['keep'], p['Tfur']
        sc = pet.scale_of(nm, p['parent'])
        V, N, G, A = p['V'][k_], p['N'][k_], p['G'][k_], p['A'][k_][:, None].copy()
        w = ss(0.35, 0.65, A) if 'wool' in p else A * 0
        if 'shorn' in p:
            c = (cut(p['V'][k_]) if callable(cut) else np.full(len(V), float(cut)))[:, None]
            off = p['shorn'][k_]
            V = V + off * c
        if 'wool' in p and 'shorn' in p:
            flat = L.unit(-off)
            q = np.clip(np.linalg.norm(off, axis=1, keepdims=True) / 0.01, 0, 1) * ss(0.2, 0.9, c)
            N = L.unit(N * (1 - q) + flat * q)
            G = L.unit(G - (G * N).sum(1)[:, None] * N)
            A = A * (1 - c) + np.minimum(A, 0.25) * c
            lit = p['ao'][k_][:, None] * (1 - 0.6 * c) + 0.6 * c
        B = np.cross(N, G)
        V0 = (V - p['pivot']) * sc
        Len = A * length
        W = []
        for t in (np.arange(n) + 1) / n:
            hair = N * 0.62 * t + G * (0.30 * t + 0.62 * t * t)
            lock = N * t + (G * 0.35 + B * 0.10) * t * t
            W.append(V0 + Len * (hair * (1 - w) + lock * w))
        m = len(V)
        F = T[A[T, 0].max(1) > 0.02]
        for tag, mt, pick in (('hair', soften(L.mat_fur('preview_shell_' + pet.key, pet.coat, True), pet.coat), w[F, 0].mean(1) < 0.5),
                              ('wool', mat_wool('preview_wool_' + pet.key, pet.coat), w[F, 0].mean(1) >= 0.5)):
            if not pick.any():
                continue
            f = F[pick]
            me = bpy.data.meshes.new('shell')
            me.from_pydata(np.vstack(W).tolist(), [], np.vstack([f + i * m for i in range(n)]).tolist())
            me.polygons.foreach_set('use_smooth', np.ones(len(f) * n, bool))
            Col = np.hstack([p['RG'][k_], lit if 'shorn' in p and 'wool' in p else p['ao'][k_][:, None], A]).astype(np.float32)
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', np.tile(Col, (n, 1)).ravel())
            a = me.attributes.new('shell', 'FLOAT', 'POINT')
            a.data.foreach_set('value', np.repeat((np.arange(n) + 1) / n, m).astype(np.float32))
            a = me.attributes.new('bp', 'FLOAT_VECTOR', 'POINT')
            a.data.foreach_set('vector', np.tile(V0 + p['pivot'] if 'wool' in p else p['V'][k_], (n, 1)).astype(np.float32).ravel())
            if 'curl' in p:
                a = me.attributes.new('curl', 'FLOAT_VECTOR', 'POINT')
                a.data.foreach_set('vector', np.tile(p['curl'][k_], (n, 1)).astype(np.float32).ravel())
            me.materials.append(mt)
            me.normals_split_custom_set_from_vertices(np.tile(N, (n, 1)).tolist())
            s = bpy.data.objects.new(f'shell.{nm}.{tag}', me)
            s.visible_shadow = False
            s.parent = o
            col.objects.link(s)
        if 'shorn' in p and (callable(cut) or cut):                     # the skin under the shells follows
            me = o.data
            if 'rest' not in p:
                p['rest'] = np.array([v.co for v in me.vertices])
            X = p['rest'].copy()
            X[:len(V0)] = V0
            if 'nn' not in p:
                p['nn'] = None if 'wool' in p else [tuple(c.vector) for c in me.corner_normals]
            nn = p['nn']
            me.vertices.foreach_set('co', X.ravel())
            me.update()
            if nn:                                                  # hair that only gets shorter keeps its light
                me.normals_split_custom_set(nn)
    if getattr(pet, 'long', None):
        streak(pet, pet.long)


def streak(pet, k=0.30):
    """Preview of long straight hair: the strand pattern is drawn out along the fall of the hair (up and down) instead of round tufts."""
    for o in bpy.data.collections['shells'].objects:
        at = o.data.attributes.get('bp')
        q = np.empty(len(at.data) * 3, np.float32)
        at.data.foreach_get('vector', q)
        q = q.reshape(-1, 3) * np.array([1, 1, k], np.float32)
        at.data.foreach_set('vector', q.ravel())


def unshear(pet):
    for nm, p in pet.fur.items():
        if 'rest' in p:
            pet.objs[nm].data.vertices.foreach_set('co', p['rest'].ravel())
            pet.objs[nm].data.update()


# ------------------------------------------------------------------ spines
def scatter(f, lo, hi, gap, region, seed=1, h=0.014, rounds=1):
    """Points spread evenly over the part of a surface where region(P, N) > 0; gap(P) = distance between them there."""
    P, _ = L.surface_nets(f, lo, hi, h)
    rng = np.random.default_rng(seed)
    P = L.project(f, P + rng.normal(0, h * 0.35, P.shape), 4)
    N = L.unit(L.grad(f, P, 0.004))
    ok = region(P, N) > 0
    P, N = P[ok], N[ok]
    g = gap(P)
    C, D = np.empty((0, 3)), []
    for i in rng.permutation(len(P)):
        if len(C) and (np.linalg.norm(C - P[i], axis=1) < g[i]).any():
            continue
        C = np.vstack([C, P[i]])
        D.append(N[i])
    return C, np.array(D)


def spine(g, c, d, length, r, bands, fine=True, sides=5, bend=None):
    """One spine: a slim cone, dark at the root and light at the tip. bands = grey-brown factors at root and shoulder; the tip is 1.
    COLOR_0.a runs from 0 at the root to 1 at the tip, so a coat can mix two colours of its own along it."""
    d = unit(d)
    x = unit(np.cross(d, V3(0.3, 0.2, 1) if abs(d[2]) < 0.9 else V3(1, 0, 0)))
    y = np.cross(d, x)
    a = np.arange(sides) * 2 * math.pi / sides
    ring = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
    b = V3(0, 0, 0) if bend is None else bend * length
    lv = [(0.0, r, bands[0]), (0.55, r * 0.74, bands[1])] if fine else [(0.0, r, bands[0])]
    V = [c + d * length * t + b * t * t + ring * q for t, q, _ in lv]
    N = [unit(ring + d * (r / length)) for _ in lv]
    C = [np.tile([*k, t], (sides, 1)) for t, _, k in lv]
    V.append((c + d * length + b)[None])
    N.append(unit(d)[None])
    C.append(np.ones((1, 4)))
    F = []
    for j in range(len(lv) - 1):
        for i in range(sides):
            p, q = j * sides + i, j * sides + (i + 1) % sides
            F += [(p, q, q + sides), (p, q + sides, p + sides)]
    e = (len(lv) - 1) * sides
    F += [(e + i, e + (i + 1) % sides, e + sides) for i in range(sides)]
    g.put(np.vstack(V), np.array(F), 'spine', np.vstack(N), np.vstack(C))


# ------------------------------------------------------------------ eyelids
def soft_lids(pet, hair):
    """A shut lid that looks like the face around it: lit like the skin that was there before the socket, hair as long as next to it."""
    f = pet.face_fur['lid']
    q = np.tile(np.linspace(0, 1, 9), len(f['V']) // 9)                # 0 at the lashes, 1 far up under the brow
    n = unit(grad(pet.head0, project(pet.head0, f['at'], 6), 0.012))
    n = unit(n * 0.80 + f['N'] * 0.20)
    f['N'] = n
    f['ao'] = 0.86 + 0.12 * ss(0.0, 0.12, q)
    f['A'] = hair * ss(0.0, 0.12, q)


# ------------------------------------------------------------------ long straight hair
def rnd(i, seed=0.0):
    """Fixed random number 0..1 for a lock number."""
    return np.abs(np.sin((np.asarray(i, float) + seed) * 127.1 + 311.7) * 43758.5453) % 1.0


def comb(th, z, n, seed=0.0, wave=0.22):
    """Locks side by side round a body: number of the lock at angle th (0..n-1) and -1..1 across it. They wander a little on the way down."""
    q = n * th / (2 * math.pi) + 0.32 * np.sin(2 * th + seed) + wave * np.sin(z * 11 + 3 * th + seed)
    i = np.floor(q)
    return i % n, 2 * (q - i) - 1


def locks(paths, k=0.008):
    """Field of tapered locks: [(points, radii)], optionally with a flattening normal and factor: (points, radii, normal, flat)."""
    f = Sdf()
    for p in paths:
        f.add(tube(p[0], p[1], 14) if len(p) == 2 else flat_tube(p[0], p[1], p[2], p[3])[0], k)
    return f


def add_fringe(pet, name, strands, seg=6, n=8, flat=0.5):
    """Hair in front of the face as closed locks in the fur of a node, each with a second, cut shape.
    strands: [(centre line, radii, normals along it, part that is left after the cut, R, G)]. Call between add_fur(name) and bake().
    Afterwards p['cut'] = offsets for _SHORN, p['curl'] = (0 at the root .. 1 at the tip, 0, number of the lock / 16). In the file _CURL.x is half of that:
    0 at the root .. 0.5 at the tip."""
    p = pet.fur[name]
    old = len(p['V'])
    Vs, Ts, Ns, Gs, Off, Cu, Col = [], [], [], [], [], [], []
    k = old
    for i, (C, R, U, left, r_, g_) in enumerate(strands):
        t = np.linspace(0, 1, n)
        many = catmull(C, 60)
        at = lambda A, q: np.stack([np.interp(q, np.linspace(0, 1, len(A)), A[:, j]) for j in range(A.shape[1])], 1)
        UU = unit(catmull(np.asarray(U, float), 60))
        rr = catmull(np.asarray(R, float)[:, None], n)[:, 0]
        V, T = sweep(at(many, t), rr, seg, flat, up=unit(at(UU, t)))
        V2, _ = sweep(at(many, t * left), rr * 0.72, seg, flat, up=unit(at(UU, t * left)))
        N = np.zeros_like(V)
        fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        for j in range(3):
            np.add.at(N, T[:, j], fn)
        N = unit(N)
        tt = np.concatenate([np.tile(t, seg), [0, 1]])
        D = unit(np.gradient(at(many, t), axis=0))
        D = np.vstack([np.tile(D, (seg, 1)), D[0], D[-1]])
        G = D - (D * N).sum(1)[:, None] * N
        dull = np.linalg.norm(G, axis=1) < 0.2
        alt = unit(at(UU, tt))
        G[dull] = (alt - (alt * N).sum(1)[:, None] * N)[dull]
        Vs.append(V), Ts.append(T + k), Ns.append(N), Gs.append(unit(G)), Off.append(V2 - V)
        Cu.append(np.stack([tt, 0 * tt, np.full(len(tt), (i + 1) / 16)], 1))
        Col.append(np.stack([np.full(len(tt), r_), np.full(len(tt), g_)], 1))
        k += len(V)
    m = k - old
    p['T'] = np.vstack([p['T'], *Ts])
    for key, a in (('V', Vs), ('N', Ns), ('G', Gs)):
        p[key] = np.vstack([p[key], *a])
    p['S'], p['edge'] = np.append(p['S'], np.zeros(m)), np.append(p['edge'], np.zeros(m, bool))
    p['cut'], p['curl'] = np.vstack([np.zeros((old, 3)), *Off]), np.vstack([np.zeros((old, 3)), *Cu])
    col, inner = np.vstack(Col), p['mask']

    def mask(P, N, S):
        R, G, A = (np.array(np.broadcast_to(np.asarray(x, float), len(P))) for x in inner(P, N, S))
        if len(P) == k:                                            # the head itself; lids and smiling eyes ask with fewer points
            t = p['curl'][old:, 0]
            R[old:], G[old:], A[old:] = col[:, 0], col[:, 1], 0.34 * ss(0.0, 0.15, t) * (1 - 0.35 * ss(0.85, 1.0, t))
        return R, G, A
    p['mask'], p['loose'] = mask, (old, k)


def bake_without(pet, name):
    """pet.bake(), but the loose locks of a node throw no baked shade: the face under them must be clean once they are cut."""
    a, b = pet.fur[name]['loose']
    first = 0
    for nm in pet.fur:
        if nm == name:
            break
        first += len(pet.fur[nm]['V'])
    real = L.BVHTree

    class Filter:
        @staticmethod
        def FromPolygons(V, T):
            return real.FromPolygons(V, [t for t in T if not first + a <= t[0] < first + b])
    L.BVHTree = Filter
    try:
        pet.bake()
    finally:
        L.BVHTree = real
