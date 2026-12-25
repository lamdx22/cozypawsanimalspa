"""Ảnh kiểm: đặt vết và dụng cụ phòng khám (đọc lại từ GLB) lên thân thú thật ở camera game, lông giả lập như shader.
Chạy: sh art/blender/run.sh clinic_onpet.py -> art/renders/clinic_onpet_*.png
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import numpy as np
import pet_lib as PL
from mathutils.bvhtree import BVHTree

FUR = ('body', 'leg_L', 'leg_R', 'arm_L', 'arm_R', 'tail', 'head', 'ear_L', 'ear_R')
COAT = {
    'panda': dict(base='#FBF7F1', second='#2F2B36', accent='#F6C1C0', iris='#6A4430'),
    'puppy': dict(base='#F4C987', second='#CB8A48', accent='#FCE6CB', iris='#5A3620'),
}
HIDE = ('mouth_open', 'mouth_smile', 'eyeHappy_L', 'eyeHappy_R')
# (vết, x, z, xoay độ) theo khung chính diện, y do tia chiếu tìm
SPOTS = {
    'panda': [('cut_grimy', -0.105, 0.335, 12), ('rash', 0.115, 0.215, 0), ('stinger', -0.215, 1.000, 0), ('bump', 0.155, 1.030, 0), ('splinter', 0.03, 0.12, 10), ('cut_clean', -0.330, 0.400, 60),
              ('cut_grimy', 0.325, 0.420, -50), ('splinter', 0.05, 0.515, 0), ('stinger', -0.175, 0.505, 40), ('rash', 0.0, 0.93, 0)],
    'panda2': [('bump', -0.10, 0.27, 0), ('cut_clean', 0.12, 0.25, 0), ('rash', 0.325, 0.42, 0), ('bump', -0.325, 0.40, 0), ('stinger', 0.05, 0.53, 0), ('cut_grimy', 0.0, 1.00, 0), ('sticker', -0.24, 0.95, 0), ('cream', 0.23, 0.98, 0)],
    'bath1': [('scratch', -0.10, 0.34, 0), ('cut_clean', 0.12, 0.33, 0), ('goo', -0.16, 0.99, 0), ('scratch', 0.02, 1.05, 30), ('scratch', 0.325, 0.42, -40), ('goo', 0.03, 0.17, 80), ('grime_chip', 0.0, 0.33, 20), ('grime_chip', 0.0, 0.52, 80), ('grime_chip', 0.17, 1.05, 0), ('scratch', -0.33, 0.40, 20)],
    'bath2': [('goo', -0.10, 0.34, 0), ('scratch', 0.12, 0.30, 0), ('goo', 0.15, 1.03, 40), ('scratch', -0.15, 1.03, 0), ('goo', 0.33, 0.40, 90), ('cut_clean', 0.0, 0.14, 0), ('grime_chip', 0.0, 0.45, 0), ('grime_chip', 0.0, 1.03, 50)],
    'puppy': [('cut_grimy', -0.10, 0.36, 12), ('rash', 0.12, 0.24, 0), ('stinger', -0.16, 1.02, 0), ('bump', 0.13, 1.02, 0), ('splinter', 0.0, 0.13, 10), ('cut_clean', 0.335, 0.41, -50), ('splinter', -0.335, 0.42, 30), ('cream', 0.05, 0.42, 0)],
}


# (dụng cụ, x, z, đẩy ra khỏi da, tỉ lệ): đứng thẳng như HOLD.face = 'camera'
TOOLS = {
    'tools1': [('tool_thermometer', 0.0, 0.985, .05, .85), ('tool_syrup', 0.0, 0.655, .04, .8), ('tool_stethoscope', -0.10, 0.27, .05, .85), ('tool_cotton', 0.325, 0.42, .05, .85)],
    'tools2': [('tool_xray', -0.27, 0.36, .16, .85), ('tool_icepack', 0.10, 1.03, .05, .8), ('tool_ointment', 0.15, 0.30, .06, .85)],
    'tools4': [('tool_scrubber', -0.10, 0.30, .05, .85), ('tool_brush', 0.31, 0.36, .05, .85), ('tool_sponge', 0.02, 1.02, .05, .7)],
    'tools3': [('tool_magnifier', 0.0, 0.30, .14, .85), ('tool_eyedrops', 0.158, 0.90, .08, .8), ('tool_wrap', -0.31, 0.40, .06, .85)],
}


def load(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return {o.name.split('.')[0]: o for o in bpy.data.objects if o not in before}


def pet(pid):
    path = os.path.join(ASSETS, 'pets', pid + '.glb')
    P = load(path)
    base = {m['name']: m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1]) for m in read_glb(path)[0]['materials']}
    fm, sm = PL.mat_fur('fur_' + pid, COAT[pid]), PL.mat_fur('shell_' + pid, COAT[pid], True)
    for n in HIDE:
        P[n].hide_render = True
    for m in {s.material for o in P.values() if o.type == 'MESH' for s in o.material_slots}:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        f = base.get(m.name.split('.')[0])
        if b and f:
            for l in list(b.inputs['Base Color'].links):
                m.node_tree.links.remove(l)
            b.inputs['Base Color'].default_value = PL.srgb(COAT[pid]['iris']) + [1] if m.name.startswith('eye_iris') else f
    bpy.context.view_layer.update()
    trees = []
    for n in FUR:
        o = P[n]
        me = o.data
        a = me.color_attributes[0]
        a.name = 'Col'
        fi = [i for i, s in enumerate(o.material_slots) if s.material.name.split('.')[0] == 'fur']
        for i in fi:
            o.material_slots[i].material = fm
        V = np.array([v.co[:] for v in me.vertices])
        N = np.array([v.normal[:] for v in me.vertices])
        me.calc_loop_triangles()
        Tr = np.array([t.vertices[:] for t in me.loop_triangles if t.material_index in fi])
        C = np.empty(len(me.vertices) * 4, np.float32)
        if a.domain == 'POINT':
            a.data.foreach_get('color', C)
            C = C.reshape(-1, 4)
        else:
            c = np.empty(len(me.loops) * 4, np.float32)
            a.data.foreach_get('color', c)
            C = C.reshape(-1, 4)
            C[[l.vertex_index for l in me.loops]] = c.reshape(-1, 4)
        W = o.matrix_world
        trees.append(BVHTree.FromPolygons([W @ v.co for v in me.vertices], [t.vertices[:] for t in me.loop_triangles]))
        # vỏ lông
        k, ns = len(V), 14
        ts = (np.arange(ns) + 1) / ns
        S = np.vstack([V + N * (C[:, 3:4] * .05 * t) + np.array([0, 0, -.014]) * (C[:, 3:4] * t * t) for t in ts])
        T2 = Tr[C[Tr, 3].max(1) > .02]
        if not len(T2):
            continue
        sh = bpy.data.meshes.new('shell')
        sh.from_pydata(S.tolist(), [], np.vstack([T2 + i * k for i in range(ns)]).tolist())
        sh.shade_smooth()
        q = sh.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        q.data.foreach_set('color', np.tile(C, (ns, 1)).ravel())
        q = sh.attributes.new('shell', 'FLOAT', 'POINT')
        q.data.foreach_set('value', np.repeat(ts, k).astype(np.float32))
        q = sh.attributes.new('bp', 'FLOAT_VECTOR', 'POINT')
        q.data.foreach_set('vector', np.tile(V, (ns, 1)).astype(np.float32).ravel())
        sh.materials.append(sm)
        e = bpy.data.objects.new('shell', sh)
        e.visible_shadow = False
        e.parent = o
        bpy.context.scene.collection.objects.link(e)
    return P, trees


def hit(trees, x, z):
    best = None
    for t in trees:
        h = t.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))
        if h[0] is not None and (best is None or h[0].y < best[0].y):
            best = h
    return best[0], best[1]


def place(src, trees, name, x, z, spin):
    p, n = hit(trees, x, z)
    o = src[name].copy()
    bpy.context.scene.collection.objects.link(o)
    o.matrix_world = frame(p, n, (0, 0, 1)) @ Matrix.Rotation(radians(spin), 4, 'Z')
    o.hide_render = False


if __name__ == '__main__':
    only = [a for a in sys.argv if a in SPOTS or a in TOOLS] or list(SPOTS) + list(TOOLS)
    for key in only:
        reset()
        PL.stage()
        P, trees = pet('puppy' if key in ('puppy', 'tools2', 'bath2') else 'panda')
        src = load(os.path.join(ASSETS, 'props_clinic.glb')) | load(os.path.join(ASSETS, 'props.glb'))
        for o in src.values():
            o.hide_render = True
        for s in SPOTS.get(key, []):
            place(src, trees, *s)
        if key in TOOLS:
            tl = load(os.path.join(ASSETS, 'tools_clinic.glb')) | load(os.path.join(ASSETS, 'tools.glb'))
            for n, x, z, off, k in TOOLS[key]:
                o = tl.pop(n)
                o.rotation_mode = 'XYZ'
                o.location = hit(trees, x, z)[0] + Vector((0, -off, 0))
                o.scale = (k,) * 3
                if n == 'tool_xray':
                    b = src['bone_crack']
                    b.parent, b.rotation_mode, b.hide_render = o, 'XYZ', False
                    b.location, b.scale, b.rotation_euler = (0, -0.075, 0), (.85, .5, .85), (0, radians(14), 0)
            for n, o in tl.items():
                o.hide_render = n.startswith('tool_')
        sc = bpy.context.scene
        cam = sc.camera
        cam.location = (0, -4.6, 1.05)
        PL.aim(cam, (0, 0, .55))
        cam.data.sensor_fit = 'VERTICAL'
        cam.data.angle = radians(27.9 * 860 / 1688)          # điện thoại 390x844 @2x, thú chiếm nửa màn; chỉ chụp phần giữa
        PL.aim(cam, (0, 0, .60))
        sc.render.resolution_x, sc.render.resolution_y = 780, 860
        render(os.path.join(RENDERS, f'clinic_onpet_{key}.png'))
