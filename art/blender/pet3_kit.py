"""Phần dùng chung của rùa và cánh cụt (bộ 3): da trơn thay cho lông, miệng vẽ sát da, chụp ảnh, tự kiểm GLB.
Chỉ gọi pet2_lib, không sửa nó. Trục Blender như pet2_lib: thú nhìn -Y, Z lên, +X là bên trái con thú (_L)."""
import contextlib
import io
import json
import math
import os
import struct
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pet2_lib as L                                               # noqa: E402
from pet2_lib import (V3, Geo, Sdf, along, cap, catmull, ell, flow, front, grad, grid_faces, neighbour_mean, noise3, orient, project, smax, smin, srgb, ss,  # noqa: E402,F401
                      sweep, taper, tris_of, tube, unit, vnormals)

ROOT = L.ROOT
OUT = os.path.join(ROOT, 'art', 'pets_v3', 'glb')
REN = os.path.join(ROOT, 'art', 'pets_v3', 'renders')
MIR = V3(-1, 1, 1)


def mat_skin(name, coat, skin=0.46, shell=0.17):
    """Da trơn và mai bóng: cùng công thức màu với shader lông (base, second theo R, accent theo G, nhân AO), không có sợi.
    R cũng là độ bóng: cả mai lẫn viền mai có R = 1."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, K = nt.nodes.new, nt.links.new

    def mix(fac, a, b, mode='MIX'):
        x = N('ShaderNodeMix')
        x.data_type, x.blend_type = 'RGBA', mode
        for c, i in ((fac, 'Factor'), (a, 6), (b, 7)):
            if hasattr(c, 'links'):
                K(c, x.inputs[i])
            else:
                x.inputs[i].default_value = c if i == 'Factor' else (*srgb(c), 1)
        return x.outputs[2]
    at = N('ShaderNodeAttribute')
    at.attribute_name = 'Col'
    s = N('ShaderNodeSeparateColor')
    K(at.outputs['Color'], s.inputs[0])
    c = mix(s.outputs[1], mix(s.outputs[0], coat['base'], coat['second']), coat['accent'])
    ao = N('ShaderNodeCombineColor')
    for i, p in enumerate((0.8, 1.0, 1.08)):
        q = N('ShaderNodeMath')
        q.operation = 'POWER'
        K(s.outputs[2], q.inputs[0])
        q.inputs[1].default_value = p
        K(q.outputs[0], ao.inputs[i])
    c = mix(1.0, c, ao.outputs[0], 'MULTIPLY')
    b, o = N('ShaderNodeBsdfPrincipled'), N('ShaderNodeOutputMaterial')
    K(c, b.inputs['Base Color'])
    r = N('ShaderNodeMapRange')
    K(s.outputs[0], r.inputs[0])
    r.inputs[1].default_value, r.inputs[2].default_value = 0.35, 0.95
    r.inputs[3].default_value, r.inputs[4].default_value = skin, shell
    K(r.outputs[0], b.inputs['Roughness'])
    b.inputs['Specular IOR Level'].default_value = 0.35
    b.inputs['Subsurface Weight'].default_value = 0.0
    K(b.outputs[0], o.inputs[0])
    m.diffuse_color = (*srgb(coat['base']), 1)
    return m


def seen(f, P, swing=30, lift=8):
    """0 .. 1: điểm trên bề mặt f có quay về phía camera game không, tính cả khi con thú lắc sang hai bên `swing` độ."""
    N = unit(grad(f, P))
    t = math.radians(lift)
    q = [N @ V3(math.sin(a) * math.cos(t), -math.cos(a) * math.cos(t), math.sin(t)) for a in np.radians([-swing, 0, swing])]
    return np.max(q, 0)


def nearest(V, X, k=4):
    """Chỉ số k đỉnh V gần nhất với từng điểm X."""
    return np.array([np.argpartition(((V - x) ** 2).sum(1), k)[:k] for x in X])


class SkinPet(L.Pet):
    """Con không lông: A = 0 ở mọi nơi, không ghi _GROOM. Phần dựng riêng (add_part) nướng AO cùng cả con rồi gộp vào node của nó."""
    hairless = True

    def add_part(self, name, into, V, T, N, mask):
        """Lưới có cấu trúc dùng material `fur`, gộp vào node `into`. mask(P, N, S) -> R, G, A như add_fur."""
        T = tris_of(np.asarray(T, int))
        G = np.tile(V3(0, 0, -1), (len(V), 1))
        self.parts = getattr(self, 'parts', {})
        self.parts.setdefault(into, []).append(name)
        self.fur[name] = dict(V=V, T=T, N=N, G=G, S=np.zeros(len(V)), mask=mask, groom=None, stripes=None, skin=None, edge=np.zeros(len(V), bool), extra=None,
                              pivot=None, parent=None, side=V3(1, 1, 1), into=into)

    def mat(self, name):
        full = f'{self.key}.{name}'
        if name == 'fur' and self.hairless and not bpy.data.materials.get(full):
            return mat_skin(full, self.coat)
        return super().mat(name)

    def mesh(self, name, geo, pivot, parent, groom=None):
        parts = getattr(self, 'parts', {})
        if name in [q for v in parts.values() for q in v]:         # phần rời: cất lại, node chủ lấy sau
            self.stash[name] = geo
            return None
        if name in parts and name not in self.held:
            self.held[name] = (geo, pivot, parent, groom)
            return None
        return super().mesh(name, geo, pivot, parent, None if self.hairless else groom)

    def _bake_face(self):
        f = self.face_fur.get('eyeHappy')
        if f and 'rho' in f:                                       # sáng tối của miếng da nối tiếp với da mặt quanh nó
            h = self.fur['head']
            far = self.eyes_dist(h['V']) > 1.45
            f['ao'] = h['ao'][far][nearest(h['V'][far], f['V'])].mean(1)
        super()._bake_face()

    def bake(self, *a, **k):
        if self.hairless:
            for f in self.face_fur.values():
                f['A'] = np.zeros_like(f['A'])
        self.stash, self.held = {}, {}
        super().bake(*a, **k)
        held, parts, self.parts = self.held, getattr(self, 'parts', {}), {}
        for nm, (geo, pivot, parent, groom) in held.items():
            for q in parts[nm]:
                g = self.stash[q]
                for v, t, n, c, m in zip(g.V, g.T, g.N, g.C, g.M):
                    geo.put(v, t - t.min(), g.mats[m[0]], n, c)
                del self.fur[q]
            self.mesh(nm, geo, pivot, parent, groom)
        q, self.queue = self.queue, []
        for w in q:
            self._link(*w)


# ------------------------------------------------------------------ miệng cho mặt trơn
def soft_mouth(pet, f, half, sad, deep, lip=0.0050, n=25, tongue=0.55, mats=('mouth', 'mouth_in', 'tongue')):
    """Ba miệng trên mặt trơn f. half: nửa trái của đường cười, từ giữa ra khoé (điểm 3D gần mặt); sad: như thế cho miệng mếu;
    deep: độ sâu xuống dưới của miệng há ở giữa. Miệng há là lòng miệng lõm giả sát da, lưỡi phồng, môi tròn viền quanh."""
    whole = lambda h: [np.asarray(p, float) * MIR for p in h[:0:-1]] + [np.asarray(p, float) for p in h]
    piv = project(f, np.asarray(half[0], float)[None], 6)[0]
    for name, h in (('mouth_smile', half), ('mouth_sad', sad)):
        g = Geo()
        C = pet.lip_line(g, f, whole(h), lip, n, 0.75, 6, 0.10, mats[0])
        for i, s in ((0, 1), (-1, -1)):                                                      # chấm tròn ở khoé cho nét mềm
            g.put(*ball(C[i], lip * 1.18, 8, 5), mats[0])
        pet.mesh(name, g, piv, 'head')
    g = Geo()
    U = project(f, catmull(whole(half), n), 6)
    s = np.linspace(-1, 1, n)
    D = project(f, U - V3(0, 0, 1) * (deep * np.maximum(1 - np.abs(s) ** 2.3, 0) ** 0.62)[:, None], 6)
    rows = 5
    V = []
    for j in range(rows):
        q = j / (rows - 1)
        P = project(f, U * (1 - q) + D * q, 6)
        V.append(P + unit(grad(f, P)) * 0.0022)
    V = np.stack(V, 1).reshape(-1, 3)
    N = unit(grad(f, V, 0.02))
    T = orient(V, tris_of(grid_faces(n, rows)), N)
    q = np.tile(np.linspace(0, 1, rows), n)
    k = 0.40 + 0.75 * q
    g.put(V, T, mats[1], N, np.stack([k, k, k, np.ones_like(k)], 1))
    # lưỡi: đệm phồng nằm nửa dưới, tự khum theo mặt
    c0 = project(f, (U[n // 2] * 0.32 + D[n // 2] * 0.68)[None], 6)[0]
    w = abs(U[0][0]) * tongue
    a = np.linspace(0, 2 * math.pi, 18, endpoint=False)
    rs = np.array([0, .5, .82, 1.0])
    P, H = [], []
    for r in rs:
        x = c0[0] + w * r * np.cos(a)
        z = c0[2] - deep * 0.02 + deep * 0.30 * r * np.sin(a)
        P.append(np.stack([x, np.full(18, c0[1]), z], 1))
        H.append(np.full(18, 0.0125 * max(1 - r ** 2.6, 0) ** 0.5 + 0.0024 - 0.003 * (r == 1)))
    P, H = np.stack(P, 1).reshape(-1, 3), np.stack(H, 1).ravel()
    P = project(f, P, 8)
    low = np.interp(P[:, 0], D[:, 0], D[:, 2])                                                 # không tràn khỏi môi dưới
    P[:, 2] = np.maximum(P[:, 2], low + 0.004)
    P = project(f, P, 4)
    N0 = unit(grad(f, P, 0.02))
    P = P + N0 * H[:, None]
    T = orient(P, tris_of(grid_faces(18, 4, True)), N0)
    k = 0.86 + 0.14 * ss(c0[2] - deep * .2, c0[2] + deep * .2, P[:, 2])
    g.put(P, T, mats[2], vnormals(P, T), np.stack([k, k, k, np.ones_like(k)], 1))
    R = np.vstack([U, D[::-1][1:-1]])
    R = np.vstack([R, R[:1]])
    Nn = unit(grad(f, R))
    g.put(*sweep(R + Nn * lip * 0.25, np.full(len(R), lip * 0.95), 6, up=Nn), mats[0])
    pet.mesh('mouth_open', g, piv, 'head')
    pet.clear.append((np.vstack([U, D]), 0.004, 0.02, 0.1))
    return U, D


def ball(c, r, seg=10, rings=6, scale=(1, 1, 1), R=None):
    a, b = np.linspace(0, 2 * math.pi, seg, endpoint=False), np.linspace(0, math.pi, rings + 1)[1:-1]
    D = np.stack([np.outer(np.cos(a), np.sin(b)).ravel(), np.outer(np.sin(a), np.sin(b)).ravel(), np.tile(np.cos(b), seg)], 1)
    m = len(b)
    T = [tris_of(grid_faces(seg, m, True))]
    D = np.vstack([D, V3(0, 0, 1), V3(0, 0, -1)])
    T.append(np.array([(i * m, (i + 1) % seg * m, seg * m) for i in range(seg)]))
    T.append(np.array([((i + 1) % seg * m + m - 1, i * m + m - 1, seg * m + 1) for i in range(seg)]))
    P = D * V3(*scale) * r
    if R is not None:
        P = P @ np.asarray(R).T
    return P + np.asarray(c), orient(P, np.vstack(T), P)


def long_lid(pet, top=150, dip=0.030, hair=0.0, edge=(0.10, 0.32)):
    """Mí trên của pet2_lib hụt một chút ở mép trên khi nhắm (lông che được, da trơn thì không): kéo mí cao thêm vào trong đầu."""
    e, f, nf = pet.eye, pet.face_fur['lid'], 8
    # cột dày ở hai khoé: mép mí phải đi đúng đường viền mi, nếu không sẽ hở ra tam giác thấy mống mắt
    s = np.concatenate([[-1.5, -1.2], np.sin(np.radians(np.linspace(-90, 90, 13))), [1.2, 1.5]])
    s = s[np.abs(pet._slit(s)[0]) < 0.96]
    fu = pet._slit(s)[1]
    V, F, D = pet._ball_patch(s, fu, fu * 0 + e['fc'] + math.radians(top), nf, e['r'] * 1.043)
    q, side = np.tile(np.linspace(0, 1, nf), len(s)), np.repeat(ss(1.0, 1.45, np.abs(s)), nf)
    V = V - D * (e['r'] * dip * side)[:, None]                  # ngoài khe mắt: chìm dần vào da để đường giao gọn
    shut = lambda Q: L.turn_x(Q, 0, 75)
    at = shut(V - e['c']) + e['c']
    skin = 0.8 * np.repeat(ss(0.70, 1.12, np.abs(s)), nf)[:, None]
    N = unit(unit(0.6 * shut(D) + 0.4 * e['n']) * (1 - skin) + unit(grad(pet.head0, at, 0.006)) * skin)
    N = unit(N + shut(D) * np.maximum(0.35 - (N * shut(D)).sum(1), 0)[:, None])       # đừng để pháp tuyến quay ngược mặt
    f.update(V=V, T=F, N=N, at=at, tint=L.turn_x(V - e['c'], 0, 35) + e['c'],
             lift=np.full(len(V), 0.9), ao=0.70 + 0.28 * ss(0.0, 0.16, q), A=hair * ss(*edge, q))


def smooth_happy(pet, low=-0.22, arch=0.64, r=0.0046, nu=17, ext=1.55, bulge=0.003):
    """Mắt cười cho da trơn: miếng da phủ kín cả hốc mắt lẫn vùng lõm quanh hốc, mép nằm sát mặt và cùng pháp tuyến nên không lộ viền."""
    e = pet.eye
    n, rt, u, sx, sz = e['n'], e['rt'], e['u'], e['sx'], e['sz']

    def march(f, Q):
        d = np.full(len(Q), 0.10)
        for _ in range(80):
            d = d - np.clip(f(Q + n * d[:, None]) * 0.8, -0.02, 0.03)
        return d
    curve = lambda a: sz * (low + arch * (1 - np.minimum(np.abs(a), 1.15) ** 2.0))
    a = ext * np.sin(np.radians(np.linspace(-84, 84, nu)))
    top = ext * np.sqrt(1 - (a / (ext + .01)) ** 2) * sz
    mid = np.clip(curve(a / 0.90), -top * .8, top * .8)
    rows = [-top, -top * .72 + mid * .28, -top * .3 + mid * .7, mid, top * .3 + mid * .7, top * .72 + mid * .28, top]
    X, Z = np.repeat(a * sx, 7), np.stack(rows, 1).ravel()
    Q = e['mid'] + X[:, None] * rt + Z[:, None] * u
    rho = np.sqrt((X / sx) ** 2 + (Z / sz) ** 2)
    h0, h1 = march(pet.head0, Q), march(pet.head1, Q)
    q = ss(1.18, ext * .97, rho)
    V = Q + n * ((h0 + bulge * np.clip(1 - rho ** 2, 0, 1)) * (1 - q) + (h1 - 0.0008) * q)[:, None]
    N = unit(unit(grad(pet.head0, V, 0.004)) * (1 - q)[:, None] + unit(grad(pet.head1, V, 0.004)) * q[:, None])
    T = orient(V, tris_of(grid_faces(nu, 7)), N)
    t = np.sin(np.linspace(-1, 1, 15) * math.pi / 2)
    tree = BVHTree.FromPolygons(V.tolist(), T.tolist())
    C = np.array([np.array(tree.ray_cast(Vector(e['mid'] + rt * x + u * z + n * .12), Vector(-n))[0]) for x, z in zip(t * sx * .94, curve(t))])
    g = Geo().put(*sweep(C + n * r * .35, taper(15, r, .4, .5), 5, up=np.tile(n, (15, 1))), 'lash')
    pet.face_fur['eyeHappy'] = dict(V=V, T=T, N=N, at=V, tint=V, back=lambda Q: Q, pivot=e['c'] + n * e['r'], extra=[g], lift=np.ones(len(V)),
                                    ao=np.ones(len(V)), A=np.zeros(len(V)), rho=rho)


def brow_ridge(pet, f, dx=0.0, dz=0.028, w=0.034, r=0.0060, arch=0.010, slant=0.0):
    """Mày của con không lông: một gờ da cong cùng tông."""
    e = pet.eye
    x0, z0 = e['p'][0] + dx, e['p'][2] + e['a'] + dz
    t = np.linspace(-1, 1, 9)
    P, N = front(f, x0 + t * w, z0 + arch * (1 - t * t) + slant * t)
    g = Geo().put(*sweep(P + N * r * 0.35, taper(9, r, 0.45, 0.6), 7, 0.8, up=N), 'brow')
    pv = front(f, x0, z0 + arch * .5)[0][0]
    pet.mesh('brow_L', g, pv, 'head')
    pet.mesh('brow_R', g.mirrored(), pv * MIR, 'head')


# ------------------------------------------------------------------ xuất và kiểm
def read_glb(path):
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    return json.loads(raw[20:20 + n]), raw[20 + n + 8:], len(raw)


def check(path, no_ears=True, extra=(), max_tris=15000, max_kb=380, groom=False):
    j, bin_, size = read_glb(path)
    pid, acc, bad = os.path.basename(path)[:-4], j['accessors'], []
    names = [x['name'] for x in j['nodes']]
    par = {c: i for i, x in enumerate(j['nodes']) for c in x.get('children', [])}
    root = 'pet_' + pid
    for q in [root, *L.NODES, *extra]:
        if names.count(q) != 1:
            bad.append(f'node {q} x{names.count(q)}')
    more = [q for q in names if q not in [root, *L.NODES, *extra]]
    if more:
        bad.append(f'node thừa {more}')
    for q in L.NODES:
        if q in names:
            i = names.index(q)
            got = names[par[i]] if i in par else None
            if got != (root if q in L.UNDER_ROOT else 'head'):
                bad.append(f'{q} nằm dưới {got}')
            if 'rotation' in j['nodes'][i]:
                bad.append(f'{q} có xoay')

    def rd(i, w):
        a = acc[i]
        bv = j['bufferViews'][a['bufferView']]
        dt = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]
        d = np.frombuffer(bin_, dt, a['count'] * w, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
        return d / {'<f4': 1, '<u2': 65535, 'u1': 255, '<u4': 1}[dt] if w == 4 else d
    tris, per, rng, lo, hi = 0, {}, {}, np.full(3, 9.), np.full(3, -9.)

    def world(i):
        t = np.zeros(3)
        while i is not None:
            t = t + np.array(j['nodes'][i].get('translation', (0, 0, 0)))
            i = par.get(i)
        return t
    for i, x in enumerate(j['nodes']):
        if 'mesh' not in x:
            continue
        for p in j['meshes'][x['mesh']]['primitives']:
            k = acc[p['indices']]['count'] // 3
            tris += k
            per[x['name']] = per.get(x['name'], 0) + k
            P, Y = rd(p['attributes']['POSITION'], 3), rd(p['attributes']['NORMAL'], 3)
            W = P + world(i)
            if not x['name'].startswith(('mouth', 'eyeHappy')):
                lo, hi = np.minimum(lo, W.min(0)), np.maximum(hi, W.max(0))
            if j['materials'][p['material']]['name'] == 'fur':
                c = p['attributes'].get('COLOR_0')
                if c is None or acc[c]['type'] != 'VEC4':
                    bad.append(f"{x['name']} fur không có COLOR_0 VEC4")
                else:
                    d = rd(c, 4)
                    rng[x['name']] = ' '.join(f'{n_}{a:.2f}-{b:.2f}' for n_, a, b in zip('RGBA', d.min(0), d.max(0)))
                if groom and '_GROOM' not in p['attributes']:
                    bad.append(f"{x['name']} thiếu _GROOM")
            I = rd(p['indices'], 1).astype(int).reshape(-1, 3)
            fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
            f = int(((fn * Y[I].sum(1)).sum(1) < -1e-10).sum())
            if f > 0.012 * len(I):
                bad.append(f"{x['name']}/{j['materials'][p['material']]['name']}: {f}/{len(I)} mặt ngược")
    if no_ears:
        for q in ('ear_L', 'ear_R'):
            if q in per:
                bad.append(f'{q} có mesh')
    if tris > max_tris:
        bad.append(f'{tris} tam giác')
    if size / 1024 > max_kb:
        bad.append(f'{size / 1024:.0f} KB')
    return dict(kb=round(size / 1024, 1), tris=tris, bad=bad, size=[f'{a:.2f}..{b:.2f}' for a, b in zip(lo, hi)], per=per, color=rng, mats=[m['name'] for m in j['materials']])


def strip_groom(path):
    """Bỏ _GROOM khỏi các primitive không phải lông (vuốt, viền mi): Blender ghi nó cho cả mesh, code chỉ đọc ở `fur`."""
    j, bin_, _ = read_glb(path)
    for m in j['meshes']:
        for p in m['primitives']:
            if j['materials'][p['material']]['name'] != 'fur':
                p['attributes'].pop('_GROOM', None)
    refs = [(d, k) for m in j['meshes'] for p in m['primitives'] for d, k in [*((p['attributes'], k) for k in p['attributes']), (p, 'indices')]]
    used = sorted({d[k] for d, k in refs})
    acc, views, out = [], [], b''
    for i in used:
        a = dict(j['accessors'][i])
        v = dict(j['bufferViews'][a['bufferView']])
        o = v.get('byteOffset', 0)
        v['byteOffset'], a['bufferView'] = len(out), len(views)
        out += bin_[o:o + v['byteLength']]
        out += b'\0' * (-len(out) % 4)
        views.append(v)
        acc.append(a)
    new = {i: k for k, i in enumerate(used)}
    for d, k in refs:
        d[k] = new[d[k]]
    j['accessors'], j['bufferViews'], j['buffers'] = acc, views, [dict(byteLength=len(out))]
    t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
    t += b' ' * (-len(t) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out)


def export(pet, strip=False, **k):
    with contextlib.redirect_stdout(io.StringIO()):
        pet.export(OUT)
    if strip:
        strip_groom(os.path.join(OUT, pet.id + '.glb'))
    return check(os.path.join(OUT, pet.id + '.glb'), **k)


# ------------------------------------------------------------------ ảnh
def shot(pet, name, view='front', mode='idle', res=(560, 640), face=None, zoom=1.0, target=None):
    """view: front = camera game; q / ql = 3/4; side; back; face, faceq = cận mặt (face = điểm nhìn)."""
    pet.expression(mode)
    F = np.asarray(face if face is not None else (0, 0, .6), float)
    cam = {'front': ((0, -4.6, 1.05), (0, 0, .60), 18), 'q': ((2.7, -3.7, 1.25), (0, 0, .55), 18), 'ql': ((-2.7, -3.7, 1.25), (0, 0, .55), 18),
           'side': ((4.6, -.05, .95), (0, 0, .55), 18), 'back': ((-1.8, 4.2, 1.4), (0, 0, .55), 18), 'top': ((1.0, -2.6, 3.8), (0, 0, .5), 18),
           'face': ((F[0] * .5, -4.6, 1.05), F, 8.4), 'faceq': ((F[0] + 2.5, -3.85, 1.1), F, 8.4)}[view]
    p = L.render(os.path.join(REN, name + '.png'), cam[0], target if target is not None else cam[1], cam[2] / zoom, res)
    pet.expression('idle')
    return p


def arg(n, d=None):
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return a[a.index(n) + 1] if n in a else d


def has(n):
    return '--' in sys.argv and n in sys.argv[sys.argv.index('--') + 1:]
