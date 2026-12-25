"""Bộ hàm dựng hình dùng chung cho mọi script env_*.py (chạy Blender nền).

Toạ độ trong script là toạ độ Blender: Z lên, thú nhìn về -Y (phía camera game).
Đổi sang game (glTF): game.x = x, game.y = z, game.z = -y. Hàm G(x, y, z) nhận toạ độ game, trả toạ độ Blender.
"""
import bpy, bmesh, math, random, os, json, struct
from math import pi, sin, cos, radians
from mathutils import Vector, Matrix, Euler, noise

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ASSETS = os.path.join(ROOT, 'src', 'assets')
RENDERS = os.path.join(ROOT, 'art', 'renders')


def G(x, y, z):
    return Vector((x, -z, y))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()


# ---------------------------------------------------------------- màu, vật liệu
_mats = {}


def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgb(h):
    h = h.lstrip('#')
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


def mat(name, color='#ffffff', rough=0.4, metal=0.0, emit=0.0, coat=0.0, sss=0.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.12
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (0.06, 0.03, 0.02)
    if emit:
        b.inputs['Emission Color'].default_value = (*rgb(color), 1)
        b.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = (*rgb(color), 1)
    _mats[name] = m
    return m


# ---------------------------------------------------------------- tạo mesh
def obj(name, verts, faces, m=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    if smooth:
        me.shade_smooth()
    return o


def fix_normals(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.dot(f.calc_center_median()) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def xf(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    """Áp biến đổi thẳng vào lưới; rot tính bằng độ, thứ tự XYZ."""
    if isinstance(scale, (int, float)):
        scale = (scale,) * 3
    M = Matrix.LocRotScale(Vector(loc), Euler([radians(a) for a in rot]), Vector(scale))
    o.data.transform(M)
    if M.determinant() < 0:
        o.data.flip_normals()
    o.data.update()
    return o


def xm(o, M):
    o.data.transform(M)
    if M.determinant() < 0:
        o.data.flip_normals()
    o.data.update()
    return o


def frame(origin, z_axis, y_hint=(0, 1, 0)):
    """Ma trận đưa trục Z cục bộ về hướng z_axis, đặt tại origin."""
    z = Vector(z_axis).normalized()
    y = Vector(y_hint)
    x = y.cross(z)
    if x.length < 1e-5:
        x = Vector((1, 0, 0))
    x.normalize()
    y = z.cross(x)
    M = Matrix((x, y, z)).transposed().to_4x4()
    M.translation = Vector(origin)
    return M


def lathe(prof, seg=20, m=None, name='lathe'):
    """prof: [(r, z)...] từ dưới lên; r = 0 ở đầu mút là cực."""
    verts, rings = [], []
    for r, z in prof:
        if r < 1e-6:
            rings.append([len(verts)])
            verts.append((0, 0, z))
        else:
            rings.append(list(range(len(verts), len(verts) + seg)))
            verts += [(r * cos(2 * pi * i / seg), r * sin(2 * pi * i / seg), z) for i in range(seg)]
    faces = []
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                faces.append((a[0], b[j], b[i]))
            elif len(b) == 1:
                faces.append((a[i], a[j], b[0]))
            else:
                faces.append((a[i], a[j], b[j], b[i]))
    return obj(name, verts, faces, m)


def arc(cx, cz, r, a0, a1, n):
    """Cung tròn cho profile của lathe, góc tính bằng độ."""
    return [(max(0.0, cx + r * cos(radians(a0 + (a1 - a0) * i / n))), cz + r * sin(radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def tube(pts, rad, seg=10, m=None, closed=False, cap=True, ref=None, name='tube', round_cap=2):
    """Ống dọc theo pts. rad: số, list số, hoặc list (a, b) cho tiết diện bầu dục (a theo trục ref)."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    if not isinstance(rad, (list, tuple)) or (isinstance(rad, tuple) and len(rad) == 2 and n != 2):
        rad = [rad] * n
    rad = [(r, r) if isinstance(r, (int, float)) else r for r in rad]
    tan = []
    for i in range(n):
        if closed:
            t = pts[(i + 1) % n] - pts[i - 1]
        else:
            t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]
        tan.append(t.normalized())
    # đầu bo tròn
    if cap and not closed and round_cap:
        a0, b0 = rad[0]
        a1, b1 = rad[-1]
        head, hr, tail, tr = [], [], [], []
        for k in range(round_cap, 0, -1):
            ang = k / (round_cap + 0.35) * pi / 2
            head.append(pts[0] - tan[0] * min(a0, b0) * sin(ang)); hr.append((a0 * cos(ang), b0 * cos(ang)))
        for k in range(1, round_cap + 1):
            ang = k / (round_cap + 0.35) * pi / 2
            tail.append(pts[-1] + tan[-1] * min(a1, b1) * sin(ang)); tr.append((a1 * cos(ang), b1 * cos(ang)))
        pts = head + pts + tail
        rad = hr + rad + tr
        tan = [tan[0]] * round_cap + tan + [tan[-1]] * round_cap
        n = len(pts)
    if ref is not None:
        u = Vector(ref)
    else:
        u = Vector((0, 0, 1)) if abs(tan[0].z) < 0.9 else Vector((1, 0, 0))
    u = (u - tan[0] * u.dot(tan[0])).normalized()
    frames = []
    for i in range(n):
        if ref is not None:
            u = Vector(ref)
        elif i:
            u = tan[i - 1].rotation_difference(tan[i]) @ u
        u = (u - tan[i] * u.dot(tan[i])).normalized()
        frames.append((u.copy(), tan[i].cross(u)))
    if closed and ref is None:  # triệt xoắn
        end = tan[-1].rotation_difference(tan[0]) @ frames[-1][0]
        tw = math.atan2(end.dot(frames[0][1]), end.dot(frames[0][0]))
        frames = [(Matrix.Rotation(-tw * i / n, 3, tan[i]) @ a, Matrix.Rotation(-tw * i / n, 3, tan[i]) @ b) for i, (a, b) in enumerate(frames)]
    verts, faces = [], []
    for i in range(n):
        a, b = rad[i]
        for k in range(seg):
            t = 2 * pi * k / seg
            verts.append(pts[i] + frames[i][0] * a * cos(t) + frames[i][1] * b * sin(t))
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for k in range(seg):
            l = (k + 1) % seg
            faces.append((i * seg + k, i * seg + l, j * seg + l, j * seg + k))
    if cap and not closed:
        faces.append(tuple(reversed(range(seg))))
        faces.append(tuple(range((n - 1) * seg, n * seg)))
    return obj(name, verts, faces, m)


def bez(p0, p1, p2, p3, n=10):
    p0, p1, p2, p3 = map(Vector, (p0, p1, p2, p3))
    out = []
    for i in range(n + 1):
        t = i / n
        s = 1 - t
        out.append(p0 * s ** 3 + p1 * 3 * s * s * t + p2 * 3 * s * t * t + p3 * t ** 3)
    return out


def rbox(size, r=0.02, seg=2, m=None, name='rbox'):
    """Hộp bo cạnh, tâm ở gốc."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    r = min(r, min(size) * 0.499)
    if r > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    me.shade_smooth()
    return o


def ball(r=1.0, seg=16, rings=10, m=None, scale=(1, 1, 1), loc=(0, 0, 0), name='ball'):
    prof = [(r * sin(pi * i / rings), -r * cos(pi * i / rings)) for i in range(rings + 1)]
    prof[0] = (0, -r)
    prof[-1] = (0, r)
    o = lathe(prof, seg, m, name)
    return xf(o, loc, (0, 0, 0), scale)


def dome(r=1.0, seg=10, rings=3, m=None, scale=(1, 1, 1), loc=(0, 0, 0), sink=0.15, name='dome'):
    """Nửa cầu hướng +Z (chi tiết nổi trên bề mặt, bỏ nửa chìm); sink = phần chân chìm xuống."""
    prof = [(r, -r * sink)] + [(r * cos(pi / 2 * i / rings), r * sin(pi / 2 * i / rings)) for i in range(rings)] + [(0, r)]
    return xf(lathe(prof, seg, m, name), loc, (0, 0, 0), scale)


def conform(o, target, axis=(0, 0, 1), far=1.0):
    """Dán chi tiết lên bề mặt target: độ cao theo axis (hướng ra ngoài) được giữ, phần đế ép sát mặt."""
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons([v.co[:] for v in target.data.vertices], [p.vertices[:] for p in target.data.polygons])
    a = Vector(axis).normalized()
    for v in o.data.vertices:
        h = v.co.dot(a)
        hit = bvh.ray_cast(v.co - a * h + a * far, -a)[0]
        if hit is not None:
            v.co = hit + a * h
    o.data.update()
    return o


def ico(r=1.0, sub=2, m=None, scale=(1, 1, 1), loc=(0, 0, 0), name='ico'):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    me.shade_smooth()
    return xf(o, loc, (0, 0, 0), scale)


def puff(outline, h, rings=4, m=None, back=None, name='puff', power=1.0):
    """Khối phồng từ đường viền 2D (mặt phẳng XY, phồng theo +Z và -Z). Viền phải hình sao quanh gốc.
    back: độ dày mặt sau (None = đối xứng, 0 = phẳng)."""
    n = len(outline)
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(outline, list(outline[1:]) + [outline[0]])) < 0:
        outline = list(reversed(outline))      # luôn ngược chiều kim đồng hồ để pháp tuyến quay ra
    if back is None:
        back = h
    verts, faces = [], []

    def add_side(hh, sign, base):
        prev = base
        for k in range(1, rings + 1):
            t = k / rings
            s, z = cos(t * pi / 2), hh * sin(t * pi / 2) ** power * sign
            if k == rings:
                c = len(verts)
                verts.append((0, 0, z))
                for i in range(n):
                    j = (i + 1) % n
                    faces.append((prev[i], prev[j], c) if sign > 0 else (prev[j], prev[i], c))
            else:
                cur = list(range(len(verts), len(verts) + n))
                verts.extend((x * s, y * s, z) for x, y in outline)
                for i in range(n):
                    j = (i + 1) % n
                    faces.append((prev[i], prev[j], cur[j], cur[i]) if sign > 0 else (prev[j], prev[i], cur[i], cur[j]))
                prev = cur
    base = list(range(n))
    verts.extend((x, y, 0) for x, y in outline)
    add_side(h, 1, base)
    if back:
        add_side(back, -1, base)      # back = 0: mặt sau để hở vì luôn dán lên vật khác
    return obj(name, verts, faces, m)


def soften(o, it=6, keep_rim=True, f=0.5):
    """Làm mềm nếp gấp của khối phồng, giữ nguyên đường viền."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    vs = [v for v in bm.verts if not keep_rim or abs(v.co.z) > 1e-5]
    for _ in range(it):
        bmesh.ops.smooth_vert(bm, verts=vs, factor=f, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(o.data)
    bm.free()
    return o


def heart2d(n=28, w=1.0):
    """Viền trái tim rộng w, mũi nhọn về -Y, tâm gần trọng tâm."""
    out = []
    for i in range(n):
        t = 2 * pi * i / n + pi / 2 + 1e-3
        a = t - pi / 2
        x = 16 * sin(a) ** 3
        y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)
        out.append((-x / 32 * w, (y + 1.5) / 32 * w))
    return out


def star2d(r=1.0, inner=0.56, n=5, sub=3, soft=0.35):
    """Sao bo tròn đầu cánh."""
    raw = []
    for i in range(n * 2):
        a = pi / 2 + pi * i / n
        rr = r if i % 2 == 0 else r * inner
        raw.append(Vector((rr * cos(a), rr * sin(a))))
    out = []
    N = len(raw)
    for i in range(N):
        p, a, b = raw[i], raw[i - 1], raw[(i + 1) % N]
        k = soft if i % 2 == 0 else soft * 0.55
        p0, p2 = p.lerp(a, k), p.lerp(b, k)
        for s in range(sub + 1):
            t = s / sub
            out.append(tuple(p0 * (1 - t) ** 2 + p * 2 * t * (1 - t) + p2 * t * t))
    return out


def ellipse2d(rx, ry, n=16, cx=0, cy=0):
    return [(cx + rx * cos(2 * pi * i / n), cy + ry * sin(2 * pi * i / n)) for i in range(n)]


def paw(m, size=1.0, h=0.12, rings=3, n=14, name='paw'):
    """Dấu chân thú phồng nhẹ trong mặt phẳng XY, hướng +Z, cỡ size theo bề ngang."""
    parts = []
    pad = []
    for i in range(n + 6):
        t = 2 * pi * i / (n + 6)
        x, y = cos(t), sin(t)
        rx = 0.33 * (1.0 - 0.18 * y)
        ry = 0.26 * (1 + 0.10 * cos(2 * t + pi) * (1 if y < 0 else 0.2))
        pad.append((x * rx, y * ry + (0.05 * (abs(x) ** 2) if y < 0 else 0) * -1))
    o = puff(pad, h, rings, m, back=0)
    parts.append(xf(o, (0, -0.16, 0)))
    for x, y, rx, ry, a in ((-0.40, 0.12, 0.115, 0.155, 28), (-0.155, 0.33, 0.12, 0.165, 8), (0.155, 0.33, 0.12, 0.165, -8), (0.40, 0.12, 0.115, 0.155, -28)):
        o = puff(ellipse2d(rx, ry, n), h * 0.8, rings, m, back=0)
        parts.append(xf(o, (x, y, 0), (0, 0, a)))
    o = join(name, parts)
    return xf(o, scale=(size, size, size))


def leaf_mesh(L=1.0, W=0.5, m=None, bend=0.25, cup=0.12, nl=6, name='leaf', tip=1.6, half=1):
    """Lá một lớp: gốc ở (0,0,0), mọc theo +Y, mặt trên +Z. half = số ô mỗi bên gân."""
    verts, faces = [], []
    cols = 2 * half + 1
    for i in range(nl + 1):
        t = i / nl
        w = W * 0.5 * (sin(pi * min(1, t ** 0.72)) ** 0.8 if 0 < t < 1 else 0)
        z = bend * L * (sin(t * pi * 0.75) * 0.7 - t * t * 0.75)
        for k in range(cols):
            u = (k - half) / half
            verts.append((u * w, t * L * (1 - 0.0 * abs(u)), z + cup * abs(u) ** 1.4 * w * 2 * 0.9))
    for i in range(nl):
        for k in range(cols - 1):
            a = i * cols + k
            faces.append((a, a + 1, a + 1 + cols, a + cols))
    o = obj(name, verts, faces, m)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()
    return o


def select_only(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def join(name, objs):
    if len(objs) > 1:
        select_only(objs)
        bpy.ops.object.join()
    o = objs[0]
    o.name = name
    o.data.name = name
    return o


def dup(o):
    c = o.copy()
    c.data = o.data.copy()
    bpy.context.scene.collection.objects.link(c)
    return c


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def weighted_normals(o):
    select_only([o])
    md = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    md.keep_sharp = True
    md.weight = 50
    bpy.ops.object.modifier_apply(modifier=md.name)


def check_normals(objs):
    """Báo mảnh nào có pháp tuyến quay vào trong (game sẽ cull mất)."""
    bad = 0
    for o in objs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        seen = set()
        for f0 in bm.faces:
            if f0 in seen:
                continue
            stack, part = [f0], []
            seen.add(f0)
            while stack:
                f = stack.pop()
                part.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g not in seen:
                            seen.add(g)
                            stack.append(g)
            c = sum((f.calc_center_median() for f in part), Vector()) / len(part)
            vol = sum(f.normal.dot(f.calc_center_median() - c) * f.calc_area() for f in part)
            if vol < -1e-9:
                bad += 1
                print('!! pháp tuyến ngược:', o.name, o.data.materials[part[0].material_index].name, len(part), 'mặt')
        bm.free()
    print('[normals] mảnh ngược:', bad)


def check_strays(parts):
    """Báo lưới nằm trong cảnh mà không thuộc danh sách xuất: nó đổ bóng vào bake nhưng game không có nó."""
    own = {o.name for o, *_ in parts}
    bad = [o.name for o in bpy.data.objects if o.type == 'MESH' and o.name in bpy.context.scene.objects and o.name not in own
           and not o.visible_shadow is False]
    print('[strays]', bad or 'không có')
    return bad


def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.05
    bpy.context.scene.collection.objects.link(e)
    e.location = loc
    if parent:
        e.parent = parent
    return e


# ---------------------------------------------------------------- xuất và kiểm file
def export(path, objs, uv=False, normals=True, images='AUTO', quality=88):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
        for c in o.children_recursive:
            c.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
                              export_texcoords=uv, export_normals=normals, export_materials='EXPORT', export_animations=False,
                              export_vertex_color='NONE', export_image_format=images, export_jpeg_quality=quality, export_extras=False,
                              export_cameras=False, export_lights=False, export_skins=False, export_morph=False)
    return glb_report(path)


def read_glb(path):
    d = open(path, 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]
    return json.loads(d[20:20 + n]), d[20 + n + 8:]


def glb_report(path):
    j, _ = read_glb(path)
    print(f'[GLB] {os.path.basename(path)} {os.path.getsize(path) / 1024:.0f} KB')
    total = 0
    for nd in j['nodes']:
        if 'mesh' in nd:
            t = sum(j['accessors'][p['indices']]['count'] // 3 for p in j['meshes'][nd['mesh']]['primitives'])
            v = sum(j['accessors'][p['attributes']['POSITION']]['count'] for p in j['meshes'][nd['mesh']]['primitives'])
            lo = [min(j['accessors'][p['attributes']['POSITION']]['min'][k] for p in j['meshes'][nd['mesh']]['primitives']) for k in range(3)]
            hi = [max(j['accessors'][p['attributes']['POSITION']]['max'][k] for p in j['meshes'][nd['mesh']]['primitives']) for k in range(3)]
            print(f"  {nd['name']:<16} tris {t:>6} verts {v:>6} prims {len(j['meshes'][nd['mesh']]['primitives'])} "
                  f"min {[round(a, 2) for a in lo]} max {[round(a, 2) for a in hi]} t={nd.get('translation')} r={nd.get('rotation')}")
            total += t
        else:
            print(f"  {nd['name']:<16} (empty) t={[round(a, 3) for a in nd.get('translation', [0, 0, 0])]} children={nd.get('children')}")
    print('  tổng tam giác', total, 'materials', [m['name'] for m in j.get('materials', [])])
    return j


# ---------------------------------------------------------------- Cycles
def cycles(samples=64, res=(512, 512), transparent=False, denoise=True, view='Standard', look='None', exposure=0.0):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    dev = 'CPU'
    for t in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = t
            prefs.get_devices()
            if any(d.type == t for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == t
                dev = 'GPU'
                break
        except Exception as e:
            print('không dùng được', t, e)
    sc.cycles.device = dev
    print('[cycles]', dev, prefs.compute_device_type)
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = denoise
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 8
    sc.cycles.diffuse_bounces = 5
    sc.cycles.glossy_bounces = 4
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 6
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.view_settings.view_transform = view
    sc.view_settings.look = look
    sc.view_settings.exposure = exposure
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'


def world(color='#ffffff', strength=1.0):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*rgb(color), 1)
    bg.inputs[1].default_value = strength
    return w


def look_at(o, target):
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def area(loc, target, size, power, color='#ffffff', name='area', shape='DISK'):
    l = bpy.data.lights.new(name, 'AREA')
    l.shape = shape
    l.size = size
    l.energy = power
    l.color = rgb(color)
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    look_at(o, target)
    return o


def sun(direction, strength, angle=1.0, color='#ffffff', name='sun'):
    l = bpy.data.lights.new(name, 'SUN')
    l.energy = strength
    l.angle = radians(angle)
    l.color = rgb(color)
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    return o


def camera(loc, target, vfov=None, ortho=None, name='cam'):
    c = bpy.data.cameras.new(name)
    if ortho:
        c.type = 'ORTHO'
        c.ortho_scale = ortho
    else:
        c.sensor_fit = 'VERTICAL'
        c.angle = radians(vfov or 33.5)
    c.clip_start = 0.01
    o = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    look_at(o, target)
    bpy.context.scene.camera = o
    return o


def render(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('[render]', path)
