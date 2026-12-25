"""UV + bake Cycles COMBINED + ghi JPEG nhúng GLB, dùng chung cho phòng và vườn.

Cách làm: mỗi mảnh được mở UV riêng với mật độ texel theo kích thước trên màn hình; mặt không camera nào thấy thì bị bỏ
khỏi UV (nhưng vẫn ở trong cảnh lúc bake để đổ bóng) và bị xoá trước khi xuất. Bake nhìn từ đúng camera game nên đốm bóng
và gương nằm sẵn trong ảnh.
"""
import sys, time
import numpy as np
from env_lib import *
from mathutils.bvhtree import BVHTree


def scene_bvh(objs):
    v, f = [], []
    for o in objs:
        b = len(v)
        v += [tuple(x.co) for x in o.data.vertices]
        f += [tuple(b + i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(v, f)


def flip_leaves(o, cam):
    """Lá một lớp: quay cả lá về phía camera để bake đúng mặt đang thấy."""
    leafs = {i for i, m in enumerate(o.data.materials) if m and 'leaf' in m.name}
    if not leafs:
        return
    bm = bmesh.new(); bm.from_mesh(o.data)
    seen = set()
    for f0 in bm.faces:
        if f0 in seen or f0.material_index not in leafs:
            continue
        st, isl = [f0], []
        seen.add(f0)
        while st:
            f = st.pop(); isl.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in seen:
                        seen.add(g); st.append(g)
        if any(len(e.link_faces) == 1 for f in isl for e in f.edges):
            if sum(f.normal.dot(cam - f.calc_center_median()) * f.calc_area() for f in isl) < 0:
                bmesh.ops.reverse_faces(bm, faces=isl)
    bm.to_mesh(o.data); bm.free()


def visible_faces(o, bvh, cams, slope):
    vis = []
    me = o.data
    for p in me.polygons:
        n = p.normal
        c = p.center
        pts = [c] + [c.lerp(me.vertices[i].co, .86) for i in p.vertices]
        if p.area > .05:
            vs = [me.vertices[i].co for i in p.vertices]
            pts += [c.lerp(v, .45) for v in vs] + [((a + b) / 2).lerp(c, .1) for a, b in zip(vs, vs[1:] + vs[:1])]
        ok = False
        for q in pts:
            for cam in cams:
                d = cam - q
                L = d.length
                d = d / L
                if n.dot(d) < 0.015:
                    continue
                if slope and abs(q.x - cam.x) > slope * abs(q.y - cam.y) + .1:
                    continue
                if bvh.ray_cast(q + n * .0015 + d * .0015, d, L - .01)[0] is None:
                    ok = True
                    break
            if ok:
                break
        vis.append(ok)
    return vis


def only_faces(me, vis):
    """Ẩn mặt khuất để các lệnh UV trong Edit Mode bỏ qua hẳn chúng; chọn phần còn lại."""
    me.vertices.foreach_set('select', [True] * len(me.vertices))
    me.edges.foreach_set('select', [True] * len(me.edges))
    me.polygons.foreach_set('select', [bool(v) for v in vis])
    me.polygons.foreach_set('hide', [not v for v in vis])


def uv_round(o, vis, uv, cam):
    """Vật tròn (bọt, chân, bóng): mỗi quả một đảo liền, trải đều quanh trục nhìn về camera."""
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    comp = {}
    for v0 in bm.verts:
        if v0.index in comp:
            continue
        st, isl = [v0], [v0]
        comp[v0.index] = None
        while st:
            v = st.pop()
            for e in v.link_edges:
                w = e.other_vert(v)
                if w.index not in comp:
                    comp[w.index] = None; st.append(w); isl.append(w)
        c = sum((v.co for v in isl), Vector()) / len(isl)
        closed = all(len(e.link_faces) == 2 for v in isl for e in v.link_edges)
        ax = (cam - c).normalized()
        if not closed:                      # mảnh hở gần phẳng: chiếu thẳng
            ax = sum((f.normal * f.calc_area() for v in isl for f in v.link_faces), Vector()).normalized()
        x = ax.orthogonal().normalized(); y = ax.cross(x)
        off = Vector((len(comp) * 3.1, 0))
        for v in isl:
            d = v.co - c
            if closed:
                r = d.length
                th = math.acos(max(-1, min(1, d.dot(ax) / max(r, 1e-9))))
                p = Vector((d.dot(x), d.dot(y)))
                q = p.normalized() * (2 * sin(th / 2) * r) if p.length > 1e-9 else Vector((0, 0))
            else:
                q = Vector((d.dot(x), d.dot(y)))
            comp[v.index] = q + off
    bm.free()
    for l in me.loops:
        uv.data[l.index].uv = comp[l.vertex_index]


def uv_part(o, vis, dens, uvname, angle, cam):
    """Mở UV các mặt thấy được với mật độ dens (đơn vị UV thô trên đơn vị thế giới)."""
    me = o.data
    uv = me.uv_layers.get(uvname) or me.uv_layers.new(name=uvname)
    me.uv_layers.active = uv
    select_only([o])
    if not any(vis):
        uv.data.foreach_set('uv', [0.0] * (2 * len(uv.data)))
        return
    only_faces(me, vis)
    mode = o.get('uvmode')
    if mode == 'round':
        uv_round(o, vis, uv, cam)
    elif mode:                              # UV đã đặt sẵn lúc dựng, đơn vị thế giới
        src = me.uv_layers[mode]
        for i in range(len(me.loops)):
            uv.data[i].uv = src.data[i].uv
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    if not mode:
        bpy.ops.uv.smart_project(angle_limit=radians(angle), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for seq in (me.polygons, me.edges, me.vertices):
        seq.foreach_set('hide', [False] * len(seq))
    uv = me.uv_layers[uvname]
    a3 = auv = 0.0
    for p, v in zip(me.polygons, vis):
        if not v:
            for li in p.loop_indices:
                uv.data[li].uv = (0, 0)
            continue
        a3 += p.area
        q = [uv.data[li].uv for li in p.loop_indices]
        auv += abs(sum(a.x * b.y - b.x * a.y for a, b in zip(q, q[1:] + q[:1]))) / 2
    k = dens * math.sqrt(a3 / max(auv, 1e-12))
    if 'uvlog' in sys.argv:
        print(f'   uv {o.name:<14} vis {sum(vis)}/{len(vis)} dens {dens:.2f} a3 {a3:.4f} auv {auv:.6f} k {k:.2f}')
    for p, v in zip(me.polygons, vis):
        if v:
            for li in p.loop_indices:
                uv.data[li].uv = uv.data[li].uv * k


def atlas(parts, name, bvh, cams, density, slope, margin):
    """parts: [(obj, node, hệ số)] -> một object đã ghép, UV 'bake' đã xếp, thuộc tính mặt node/vis."""
    names = []
    objs = []
    for o, node, w in parts:
        if node not in names:
            names.append(node)
        flip_leaves(o, cams[0])
        vis = visible_faces(o, bvh, cams, slope)
        ang = 82 if any(m and 'leaf' in m.name for m in o.data.materials) else 66
        uv_part(o, vis, density(o, vis) * w, 'bake', ang, cams[0])
        at = o.data.attributes.new('node_id', 'INT', 'FACE')
        at.data.foreach_set('value', [names.index(node)] * len(o.data.polygons))
        av = o.data.attributes.new('vis', 'INT', 'FACE')
        av.data.foreach_set('value', [int(v) for v in vis])
        objs.append(o)
    big = join(name, objs)
    me = big.data
    me.uv_layers.active = me.uv_layers['bake']
    for l in me.uv_layers:
        l.active_render = l.name == 'bake'
    vis = [d.value for d in me.attributes['vis'].data]
    only_faces(me, vis)
    select_only([big])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.uv.select_all(action='SELECT')
    t = time.time()
    bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', scale=True, merge_overlap=False, margin_method='FRACTION', margin=margin, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    for seq in (me.polygons, me.edges, me.vertices):
        seq.foreach_set('hide', [False] * len(seq))
    uv = me.uv_layers['bake']
    used = 0
    for p, v in zip(me.polygons, vis):
        if v:
            q = [uv.data[li].uv for li in p.loop_indices]
            used += abs(sum(a.x * b.y - b.x * a.y for a, b in zip(q, q[1:] + q[:1]))) / 2
    print(f'[uv] {name}: thấy {sum(vis)}/{len(vis)} mặt, lấp đầy {used * 100:.0f}% ({time.time() - t:.0f}s)')
    return big, names


def bake(big, size, samples, margin_px):
    img = bpy.data.images.new('bk_' + big.name, size, size, alpha=False, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    for m in big.data.materials:
        nt = m.node_tree
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
        for n in nt.nodes:
            n.select = False
        t.select = True
        nt.nodes.active = t
    sc = bpy.context.scene
    sc.cycles.samples = samples
    sc.cycles.adaptive_threshold = 0.005
    b = sc.render.bake
    b.use_pass_direct = b.use_pass_indirect = b.use_pass_diffuse = b.use_pass_glossy = b.use_pass_transmission = b.use_pass_emit = True
    b.view_from = 'ACTIVE_CAMERA'
    b.margin = margin_px
    b.margin_type = 'EXTEND'
    b.use_clear = True
    b.use_selected_to_active = False
    select_only([big])
    t = time.time()
    bpy.ops.object.bake(type='COMBINED', pass_filter={'DIRECT', 'INDIRECT', 'DIFFUSE', 'GLOSSY', 'TRANSMISSION', 'EMIT'},
                        margin=0, use_clear=True, target='IMAGE_TEXTURES')
    print(f'[bake] {big.name} {size}px {samples} mẫu {time.time() - t:.0f}s')
    a = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(size, size, 4)


def dilate(a, mask, it):
    """Loang màu mép đảo UV ra vùng trống (mask = texel có dữ liệu) để không lộ đường nối."""
    a = a.copy(); a[~mask] = 0
    m = mask.astype(np.float32)
    for _ in range(it):
        s = np.zeros_like(a); c = np.zeros_like(m)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            s += np.roll(a * m[..., None], (dy, dx), (0, 1)); c += np.roll(m, (dy, dx), (0, 1))
        new = (m == 0) & (c > 0)
        a[new] = s[new] / c[new][:, None]
        m[new] = 1
        if new.sum() == 0:
            break
    # phần còn trống: màu trung bình, nén JPEG nhẹ hơn nền đen
    a[m == 0] = a[mask].mean(0)
    return a


def clean(a, name):
    """Khử nhiễu có đệm mép: loang trước để bộ khử nhiễu không trộn nền đen, loang lại sau."""
    mask = a[..., 3] > .5                   # bake để alpha = 0 ở texel không thuộc đảo nào
    # texel chìm trong vật khác (chỗ hai quả bọt cắt nhau, sàn dưới thảm) đen kịt: coi như trống, nới thêm 1 texel
    dark = mask & (a[..., :3].max(-1) < .02)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        dark = dark | (np.roll(dark, (dy, dx), (0, 1)) & (a[..., :3].max(-1) < .12))
    mask &= ~dark
    b = denoise(dilate(a, mask, 24), name)
    return dilate(b, mask, 32)


def denoise(a, name):
    """OIDN qua compositor (bake của Cycles không tự khử nhiễu)."""
    h, w = a.shape[:2]
    src = bpy.data.images.new('dn_' + name, w, h, float_buffer=True)
    src.colorspace_settings.name = 'Non-Color'
    src.pixels.foreach_set(a.astype(np.float32).ravel())
    tmp = os.path.join(RENDERS, f'_dn_{name}.exr')
    src.filepath_raw = tmp
    src.file_format = 'OPEN_EXR'
    src.save()
    sc = bpy.data.scenes.new('dn')
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    ng = bpy.data.node_groups.new('dn', 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    sc.compositing_node_group = ng
    im = ng.nodes.new('CompositorNodeImage'); im.image = bpy.data.images.load(tmp)
    im.image.colorspace_settings.name = 'Non-Color'
    dn = ng.nodes.new('CompositorNodeDenoise')
    go = ng.nodes.new('NodeGroupOutput')
    ng.links.new(im.outputs[0], dn.inputs[0]); ng.links.new(dn.outputs[0], go.inputs[0])
    out = os.path.join(RENDERS, f'_dn_{name}_out.exr')
    sc.render.image_settings.file_format = 'OPEN_EXR'
    sc.render.image_settings.color_depth = '32'
    sc.render.image_settings.color_management = 'OVERRIDE'
    sc.render.image_settings.linear_colorspace_settings.name = 'Non-Color'
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True, scene=sc.name)
    r = bpy.data.images.load(out)
    r.colorspace_settings.name = 'Non-Color'
    b = np.empty(w * h * 4, dtype=np.float32)
    r.pixels.foreach_get(b)
    os.remove(tmp); os.remove(out)
    return b.reshape(h, w, 4)


def tone(x, gain=1.0, knee=0.78, contrast=0.16):
    """Màu cuối trên màn hình: giữ nguyên tới knee, sau đó cong mềm về 1 để nắng không cháy bệt."""
    x = np.maximum(x[..., :3] * gain, 0)
    y = np.where(x < knee, x, knee + (1 - knee) * (1 - np.exp(-(x - knee) / (1 - knee))))
    y = np.where(y <= .0031308, y * 12.92, 1.055 * np.power(np.maximum(y, 1e-6), 1 / 2.4) - .055)
    y = np.clip(y, 0, 1)
    return y * (1 - contrast) + contrast * y * y * (3 - 2 * y)


def to_jpeg(rgb8, path, quality):
    h, w = rgb8.shape[:2]
    img = bpy.data.images.new(os.path.basename(path), w, h, alpha=False)
    img.colorspace_settings.name = 'sRGB'
    a = np.ones((h, w, 4), dtype=np.float32)
    a[..., :3] = np.clip(rgb8, 0, 1)
    img.pixels.foreach_set(a.ravel())
    img.filepath_raw = path
    img.file_format = 'JPEG'
    img.save(quality=quality)
    print(f'[jpeg] {os.path.basename(path)} {os.path.getsize(path) / 1024:.0f} KB q{quality}')
    return path


def finish(big, names, matname, jpg):
    """Xoá mặt khuất, thay vật liệu bằng ảnh đã bake, tách thành các node."""
    m = bpy.data.materials.new(matname)
    m.use_nodes = True
    t = m.node_tree.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(jpg)
    p = m.node_tree.nodes['Principled BSDF']
    m.node_tree.links.new(t.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 1
    me = big.data
    for l in [l for l in me.uv_layers if l.name != 'bake']:
        me.uv_layers.remove(l)
    out = []
    for i, n in enumerate(names):
        o = dup(big)
        bm = bmesh.new(); bm.from_mesh(o.data)
        a, v = bm.faces.layers.int['node_id'], bm.faces.layers.int['vis']
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[a] != i or not f[v]], context='FACES')
        for f in bm.faces:
            f.material_index = 0
            f.smooth = True
        bm.to_mesh(o.data); bm.free()
        for at in ('node_id', 'vis'):
            o.data.attributes.remove(o.data.attributes[at])
        o.data.materials.clear()
        o.data.materials.append(m)
        o.name = n; o.data.name = n
        out.append(o)
    return out


def compact_glb(path):
    """Đổi TEXCOORD_0 float32 -> uint16 chuẩn hoá (glTF lõi, không cần extension): bớt 4 byte mỗi đỉnh."""
    j, blob = read_glb(path)
    uvs = {p['attributes']['TEXCOORD_0'] for m in j['meshes'] for p in m['primitives'] if 'TEXCOORD_0' in p['attributes']}
    owner = {j['accessors'][i]['bufferView']: i for i in uvs if j['accessors'][i]['componentType'] == 5126}
    out = bytearray()
    for k, bv in enumerate(j['bufferViews']):
        a = bv.get('byteOffset', 0)
        raw = blob[a:a + bv['byteLength']]
        if k in owner:
            acc = j['accessors'][owner[k]]
            assert acc['count'] * 8 == bv['byteLength'] and acc.get('byteOffset', 0) == 0
            raw = np.round(np.clip(np.frombuffer(raw, np.float32), 0, 1) * 65535).astype('<u2').tobytes()
            acc.update(componentType=5123, normalized=True)
            acc.pop('min', None); acc.pop('max', None)
        while len(out) % 4:
            out.append(0)
        bv['byteOffset'], bv['byteLength'] = len(out), len(raw)
        out += raw
    while len(out) % 4:
        out.append(0)
    j['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(out)))
        f.write(struct.pack('<I4s', len(js), b'JSON') + js)
        f.write(struct.pack('<I4s', len(out), b'BIN\0') + out)
    print(f'[compact] {os.path.basename(path)} {os.path.getsize(path) / 1024:.0f} KB')


def preview_glb(path, prefix, cams, samples=24, extra=None):
    """Nhập lại GLB vừa xuất, vật liệu phát sáng từ texture (giống MeshBasicMaterial), chụp các camera."""
    reset()
    bpy.ops.import_scene.gltf(filepath=path)
    for m in bpy.data.materials:
        if not m.node_tree:
            continue
        img = next((n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE'), None)
        if not img:
            continue
        e = m.node_tree.nodes.new('ShaderNodeEmission')
        m.node_tree.links.new(img.outputs[0], e.inputs[0])
        out = next(n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL')
        m.node_tree.links.new(e.outputs[0], out.inputs[0])
    world('#f6c3b8', 1.0)
    if extra:
        extra()
    for n, (p, t, f, res) in cams.items():
        cam = camera(p, t, f)
        cycles(samples, res, denoise=False)
        render(os.path.join(RENDERS, f'{prefix}_{n}.png'))
        bpy.data.objects.remove(cam)
