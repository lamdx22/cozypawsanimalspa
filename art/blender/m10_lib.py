"""Phần dùng chung của bộ M10: bảng màu, trộn khối mềm, đóng gói GLB nhỏ, bảng ảnh có tên.
Trục như env_lib: Blender -Y = về phía người chơi (game +Z), +Y = vào thú, Z lên (game Y).
"""
import sys, os, struct, json, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_tools as T
import clinic_tools as C
from env_props import chaikin

OUT = os.path.join(ROOT, 'art', 'm10')
SHOTS = os.path.join(OUT, 'renders')


def palette():
    P = C.palette()
    P.update(
        lilac=mat('m10_lilac', '#a873f2', 0.36), lilacD=mat('m10_lilac_dark', '#7d45d0', 0.4), orchid=mat('m10_orchid', '#c79bff', 0.32), pad=mat('m10_pad', '#ff8fbc', 0.4),
        cuff=mat('m10_cuff', '#fff3e2', 0.8), bear=mat('m10_bear', '#4fd6b0', 0.3), bearD=mat('m10_bear_dark', '#1fa585', 0.4),
        steel=mat('m10_steel', '#dfe7f1', 0.2, 0.45), steelD=mat('m10_steel_dark', '#9fb0c8', 0.3, 0.35), tuft=mat('m10_tuft', '#fbf3ff', 0.9),
        bubble=C.clear('m10_bubble', '#aee4ff', 0.45), bubbleL=mat('m10_bubble_shine', '#ffffff', 0.15),
        rib=mat('m10_ribbon', '#ff4f97', 0.34), ribL=mat('m10_ribbon_light', '#ffc3dc', 0.4), ribD=mat('m10_ribbon_dark', '#d92f78', 0.4),
    )
    return P


def blend(parts, voxel=0.008, smooth=8, target=1400, m=None, name='blend', f=0.6):
    """Hợp các khối thành một da liền, làm mềm chỗ nối rồi giảm lưới còn khoảng target tam giác."""
    o = join(name, parts)
    select_only([o])

    def app(kind, **kw):
        md = o.modifiers.new('m', kind)
        for k, v in kw.items():
            setattr(md, k, v)
        bpy.ops.object.modifier_apply(modifier=md.name)
    app('REMESH', mode='VOXEL', voxel_size=voxel, adaptivity=0)
    app('SMOOTH', factor=f, iterations=smooth)
    app('DECIMATE', ratio=min(1, target / max(1, tris(o))))
    o.data.materials.clear()
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.material_index = 0
    o.data.shade_smooth()
    return o


def capsule(a, b, ra, rb, seg=14, n=4):
    a, b = Vector(a), Vector(b)
    return tube([a.lerp(b, i / n) for i in range(n + 1)], [ra + (rb - ra) * i / n for i in range(n + 1)], seg, None, round_cap=4)


def ribbon(pts, w, up, m, th=0.0030, edge=None, taper=None, name='ribbon'):
    """Dải ruy băng mỏng dọc pts; up[i] là pháp tuyến mặt ngoài. Mặt cắt hộp dẹt bốn đỉnh, có viền sáng nếu cho edge."""
    P = [Vector(p) for p in pts]
    n = len(P)
    k = 4
    vs, fs, mi = [], [], []
    e = 0.72 if edge else 1.0
    row = [(-1, 0), (-e, 1), (e, 1), (1, 0), (e, -1), (-e, -1)] if edge else [(-1, 1), (1, 1), (1, -1), (-1, -1)]
    k = len(row)
    for i in range(n):
        t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        u = Vector(up[i] if isinstance(up, list) else up)
        u = (u - t * u.dot(t)).normalized()
        s = t.cross(u)
        q = w / 2 * (taper[i] if taper else 1)
        for a, b in row:
            vs.append(P[i] + s * a * q + u * b * th / 2)
    for i in range(n - 1):
        for j in range(k):
            l = (j + 1) % k
            fs.append((i * k + j, i * k + l, (i + 1) * k + l, (i + 1) * k + j))
            mi.append(1 if edge and j in (0, 2, 3, 5) else 0)
    fs += [tuple(reversed(range(k))), tuple(range((n - 1) * k, n * k))]
    mi += [0, 0]
    o = obj(name, vs, fs, m)
    if edge:
        o.data.materials.append(edge)
        o.data.polygons.foreach_set('material_index', mi)
    fix_normals(o)
    o.data.set_sharp_from_angle(angle=radians(50))
    return o


def round_normals(o, c, k=1.0):
    """Pháp tuyến toả tròn từ tâm c: bề mặt xù nhưng sáng tối êm như một quả bông."""
    c = Vector(c)
    ns = [((v.co - c).normalized() * k + v.normal * (1 - k)).normalized() for v in o.data.vertices]
    o.data.normals_split_custom_set_from_vertices(ns)
    return o


def tidy(poly, gap):
    """Bỏ các đỉnh dồn sát đỉnh trước."""
    out = []
    for p in poly:
        if not out or (Vector(p) - Vector(out[-1])).length > gap:
            out.append(tuple(p))
    while len(out) > 3 and (Vector(out[-1]) - Vector(out[0])).length < gap:
        out.pop()
    return out


def miter(P, closed=True, lim=.45):
    """Pháp tuyến hướng ra ngoài ở từng đỉnh của đường ngược chiều kim đồng hồ, đã nhân hệ số góc."""
    n = len(P)
    out = []
    for i in range(n):
        a = (P[i] - P[i - 1]).normalized() if closed or i else (P[1] - P[0]).normalized()
        b = (P[(i + 1) % n] - P[i]).normalized() if closed or i < n - 1 else a
        na, nb = Vector((a.y, -a.x)), Vector((b.y, -b.x))
        q = na + nb
        q = q.normalized() if q.length > 1e-6 else na
        out.append(q / max(lim, q.dot(na)))
    return out


def ccw(poly):
    P = [Vector(p) for p in poly]
    return P if sum(a.x * b.y - b.x * a.y for a, b in zip(P, P[1:] + P[:1])) > 0 else P[::-1]


def chunk(poly, th, bev, m, back=True, z=0.0, rings=1, name='chunk'):
    """Tấm dày từ đa giác 2D bất kỳ: mép trước vát hoặc bo (rings > 1), mặt sau phẳng hoặc bỏ hẳn. Ít tam giác hơn fat2d. Mặt trước ở z + th / 2."""
    P = ccw(poly)
    n = len(P)
    N = miter(P)
    rows = [[(p, z - th / 2) for p in P], [(p, z + th / 2 - bev) for p in P]]
    for r in range(1, rings + 1):
        t = r / rings * pi / 2
        q = [p - k * bev * (1 - cos(t) if rings > 1 else 1) for p, k in zip(P, N)]
        for _ in range(3):                           # cạnh ngắn bị lật khi thu vào thì chập hai đầu lại
            for i in range(n):
                e = (i + 1) % n
                if (q[e] - q[i]).dot(P[e] - P[i]) <= 0:
                    q[i] = q[e] = (q[i] + q[e]) / 2
        rows.append([(p, z + th / 2 - bev * (1 - sin(t) if rings > 1 else 0)) for p in q])
    vs = [(p.x, p.y, h) for row in rows for p, h in row]
    k = len(rows)
    fs = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(k - 1) for i in range(n)]
    fs.append(tuple(range((k - 1) * n, k * n)))
    if back:
        fs.append(tuple(reversed(range(n))))
    o = obj(name, vs, fs, m)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()
    o.data.set_sharp_from_angle(angle=radians(42))
    return o


def finish(objs, limit):
    for o in objs:
        for q in [o] + list(o.children_recursive):
            if q.type != 'MESH':
                continue
            while q.data.uv_layers:
                q.data.uv_layers.remove(q.data.uv_layers[0])
            if not q.get('keep') and q.data.polygons:
                weighted_normals(q)
        n = total(o)
        print(f'[tri] {o.name:<16} {n}' + (f'   !! QUÁ {limit}' if n > limit else ''))
    check_normals([q for o in objs for q in [o] + list(o.children_recursive) if q.type == 'MESH'])


def total(o):
    return sum(tris(q) for q in [o] + list(o.children_recursive) if q.type == 'MESH')


# ---------------------------------------------------------------- đóng gói
def pack(path):
    """Pháp tuyến float32 -> int8 (KHR_mesh_quantization, three đọc sẵn), chỉ số -> uint8 khi mảnh dưới 256 đỉnh,
    khối dữ liệu trùng nhau chỉ lưu một lần, JSON gọn."""
    j, raw = read_glb(path)
    acc, bv = j['accessors'], j['bufferViews']
    nor = {p['attributes']['NORMAL'] for m in j['meshes'] for p in m['primitives'] if 'NORMAL' in p['attributes']}
    pool = {k: bytearray() for k in ('pos', 'nor', 'u16', 'u8')}   # mỗi loại một bufferView, accessor trỏ bằng byteOffset
    seen = {}
    for i, a in enumerate(acc):
        v = bv[a['bufferView']]
        s = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        size = {5126: 4, 5123: 2}[a['componentType']] * {'SCALAR': 1, 'VEC3': 3}[a['type']]
        d = raw[s:s + size * a['count']]
        kind = 'pos' if a['type'] == 'VEC3' else 'u16'
        if i in nor:
            f = struct.unpack(f'<{a["count"] * 3}f', d)
            q = bytearray()
            for k in range(0, len(f), 3):
                q += struct.pack('<4b', *(max(-127, min(127, round(c * 127))) for c in f[k:k + 3]), 0)
            d, kind = bytes(q), 'nor'
            a.update(componentType=5120, normalized=True)
        elif kind == 'u16' and max(d[1::2]) == 0:
            d, kind = d[::2], 'u8'
            a['componentType'] = 5121
        elif kind == 'pos':
            for k in ('min', 'max'):
                a[k] = [round(x, 5) for x in a[k]]
        a.pop('name', None)
        a.pop('byteOffset', None)
        key = (kind, hashlib.md5(d).digest())
        if key not in seen:
            seen[key] = len(pool[kind])
            pool[kind] += d
        a['bufferView'] = kind
        if seen[key]:
            a['byteOffset'] = seen[key]
    blob, views, at = bytearray(), [], {}
    for k, d in pool.items():
        if not d:
            continue
        while len(blob) % 4:
            blob.append(0)
        at[k] = len(views)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(d), 'target': 34962 if k in ('pos', 'nor') else 34963, **({'byteStride': 4 if k == 'nor' else 12} if k in ('pos', 'nor') else {})})
        blob += d
    for a in acc:
        a['bufferView'] = at[a['bufferView']]
    # accessor giống hệt nhau gộp làm một
    uniq, remap = {}, {}
    out = []
    for i, a in enumerate(acc):
        k = json.dumps(a, sort_keys=True)
        if k not in uniq:
            uniq[k] = len(out)
            out.append(a)
        remap[i] = uniq[k]
    for m in j['meshes']:
        m.pop('name', None)
        for p in m['primitives']:
            p['attributes'] = {k: remap[v] for k, v in p['attributes'].items()}
            p['indices'] = remap[p['indices']]
    j['accessors'], j['bufferViews'] = out, views
    j['buffers'] = [{'byteLength': len(blob)}]
    for k in ('extensionsUsed', 'extensionsRequired'):
        j[k] = sorted(set(j.get(k, [])) | {'KHR_mesh_quantization'})
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    while len(blob) % 4:
        blob.append(0)
    before = os.path.getsize(path)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)))
        f.write(struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    print(f'[pack] {os.path.basename(path)} {before / 1024:.0f} -> {os.path.getsize(path) / 1024:.0f} KB (JSON {len(js) / 1024:.0f})')


def ship(name, objs):
    """Xuất, đóng gói, chép bản .blend làm việc."""
    path = os.path.join(OUT, name + '.glb')
    export(path, objs)
    pack(path)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, name + '.blend'))


# ---------------------------------------------------------------- bảng ảnh
def label(txt, x, z, size, m):
    c = bpy.data.curves.new('t', 'FONT')
    c.body, c.size, c.align_x = txt, size, 'CENTER'
    c.materials.append(m)
    o = bpy.data.objects.new('t', c)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = (x, -2, z), (radians(90), 0, 0)
    o.visible_shadow = False
    return o


def sheet(objs, path, yaw=0, pitch=8, step=0.5, cols=5, px=300, fit=False, names=True, samples=40, spin=None):
    """Lưới các món kèm tên và số tam giác. fit: phóng từng món cho đầy ô (đồ nhỏ)."""
    rows = math.ceil(len(objs) / cols)
    show = {q for o in objs for q in [o] + list(o.children_recursive)}
    for o in bpy.data.objects:
        if o.type in ('MESH', 'FONT'):
            o.hide_render = o not in show
    ink = mat('sheet_ink', '#3a2a35', 1)
    keep, tmp = [], []
    for i, o in enumerate(objs):
        keep.append((o, o.matrix_world.copy()))
        a = spin.get(o.name, (yaw, pitch)) if spin else (yaw, pitch)
        R = Matrix.Rotation(radians(a[1]), 4, 'X') @ Matrix.Rotation(radians(a[0]), 4, 'Z')
        pts = [R @ (Matrix.Translation(q.location) if q is not o else Matrix()) @ v.co for q in [o] + list(o.children_recursive) if q.type == 'MESH' for v in q.data.vertices]
        lo, hi = (Vector([f(p[k] for p in pts) for k in range(3)]) for f in (min, max))
        k = step * .74 / max(hi.x - lo.x, hi.z - lo.z) if fit else 1
        c = Vector(((i % cols - (cols - 1) / 2) * step, 0, ((rows - 1) / 2 - i // cols) * step + step * .05))
        o.matrix_world = Matrix.Translation(c) @ Matrix.Scale(k, 4) @ Matrix.Translation(-(lo + hi) / 2) @ R
        if names:
            tmp.append(label(f'{o.name}  {total(o)}', c.x, c.z - step * .52, step * .066, ink))
    cam = camera((0, -6, 0), (0, 0, 0), ortho=max(cols, rows) * step)
    cycles(samples, (px * cols, px * rows))
    bpy.context.scene.cycles.transparent_max_bounces = 12
    render(path)
    for o, mw in keep:
        o.matrix_world = mw
    for o in tmp + [cam]:
        bpy.data.objects.remove(o)
