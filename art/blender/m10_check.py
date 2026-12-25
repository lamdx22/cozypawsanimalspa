"""Ảnh kiểm bộ M10, đọc lại từ chính GLB đã đóng gói: đồ vật đặt lên thú ở camera game, mảnh ghép khi ghép xong, dụng cụ mới cạnh dụng cụ cũ.
sh art/blender/run.sh m10_check.py [bucket ice quill gash wool film puzzle size]  -> art/m10/renders/check_*.png
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from m10_lib import *
import clinic_onpet as CO
import pet_lib as PL
import numpy as np

COATS = dict(CO.COAT, kitten=dict(base='#FFF6EA', second='#F2A541', accent='#F29C94', iris='#4FA85A'))
V = {'golden': ('pets_v2/glb/puppy.glb', dict(base='#F0C98D', second='#C98B4C', accent='#FCEBD3', iris='#9C602F')),
     'tabby': ('pets_v2/glb/kitten.glb', dict(base='#B9A084', second='#F6ECDD', accent='#4A392E', iris='#A8A64E')),
     'lamb': ('pets_v3/glb/lamb.glb', dict(base='#FBF5EA', second='#E3BF9C', accent='#F6DECB', iris='#9A6630')),
     'hedgehog': ('pets_v3/glb/hedgehog.glb', dict(base='#8C6A53', second='#F8EAD4', accent='#E7AE98', iris='#4A2C1C'))}


def plain_pet(name):
    """Thú bộ 2, 3: màu lông theo mặt nạ R, không vẽ sợi. Đủ để xem cỡ và chỗ đặt."""
    f, coat = V[name]
    P = CO.load(os.path.join(ROOT, 'art', f))
    for n in ('mouth_open', 'mouth_smile', 'eyeHappy_L', 'eyeHappy_R', 'lid_L', 'lid_R'):
        if n in P:
            P[n].hide_render = True
    done = set()
    for o in P.values():
        for s in getattr(o, 'material_slots', []):
            m = s.material
            k = m.name.split('.')[0]
            if m in done or k not in ('fur', 'eye_iris'):
                continue
            done.add(m)
            nt = m.node_tree
            b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            for l in list(b.inputs['Base Color'].links):
                nt.links.remove(l)
            if k == 'eye_iris':
                b.inputs['Base Color'].default_value = (*rgb(coat['iris']), 1)
                continue
            b.inputs['Roughness'].default_value = .95
            at = nt.nodes.new('ShaderNodeVertexColor')
            at.layer_name = o.data.color_attributes[0].name
            sp = nt.nodes.new('ShaderNodeSeparateColor')
            mx = nt.nodes.new('ShaderNodeMix')
            mx.data_type = 'RGBA'
            mx.inputs['A'].default_value, mx.inputs['B'].default_value = (*rgb(coat['base']), 1), (*rgb(coat['second']), 1)
            nt.links.new(at.outputs[0], sp.inputs[0])
            nt.links.new(sp.outputs[0], mx.inputs['Factor'])
            nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    bpy.context.view_layer.update()
    from mathutils.bvhtree import BVHTree
    trees = []
    for n in CO.FUR:
        o = P.get(n)
        if o and o.type == 'MESH':
            o.data.calc_loop_triangles()
            trees.append(BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [t.vertices[:] for t in o.data.loop_triangles]))
    return P, trees


def start(pid):
    reset()
    PL.stage()
    CO.COAT.update(COATS)
    P, tr = CO.pet(pid) if pid in COATS else plain_pet(pid)
    S = {}
    for f in ('art/m10/props_m10.glb', 'art/m10/tools_m10.glb', 'src/assets/tools.glb', 'src/assets/tools_clinic.glb', 'src/assets/props_clinic.glb'):
        S |= CO.load(os.path.join(ROOT, f))
    for o in S.values():
        o.hide_render = True
        o.rotation_mode = 'XYZ'
    return P, tr, S


def show(o, loc, k=1.0, rot=(0, 0, 0)):
    o.location, o.scale, o.rotation_euler = loc, (k,) * 3, [radians(a) for a in rot]
    for q in [o] + list(o.children_recursive):
        q.hide_render = False
    return o


def copy(o):
    c = o.copy()
    bpy.context.scene.collection.objects.link(c)
    return c


def hit(tr, x, z):
    """Như CO.hit; trượt ra ngoài thú thì dịch dần vào giữa."""
    for i in range(12):
        try:
            return CO.hit(tr, x * (1 - i / 12), z)
        except TypeError:
            pass
    raise ValueError((x, z))


def skin(S, tr, name, x, z, spin=0, k=1.0, lift=0.0):
    p, n = hit(tr, x, z)
    o = copy(S[name])
    o.matrix_world = frame(p + n * lift, n, (0, 0, 1)) @ Matrix.Rotation(radians(spin), 4, 'Z') @ Matrix.Scale(k, 4)
    o.hide_render = False
    return p, n


def tool(S, tr, name, x, z, off=.05, k=.8, rot=(0, 0, 0)):
    p = hit(tr, x, z)[0]
    return show(S[name], p + Vector((0, -off, 0)), k, rot)


def shot(name, tgt=(0, 0, .60), res=(620, 684), zoom=1.0):
    sc = bpy.context.scene
    cam = sc.camera
    cam.location = (0, -4.6, 1.05)
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.angle = radians(27.9 * 860 / 1688) / zoom
    PL.aim(cam, tgt)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.cycles.samples = min(sc.cycles.samples, 64)
    render(os.path.join(SHOTS, f'check_{name}.png'))


def bucket():
    P, tr, S = start('kitten')
    h = P['a_hat'].matrix_world.translation
    show(S['bucket'], h)
    for n in P:
        if n.startswith(('eye', 'mouth', 'nose', 'brow', 'lid')):
            P[n].hide_render = True
    show(S['tool_glove'], h + Vector((.40, -.52, -.36)), .85, (0, 0, 0))
    shot('bucket', (0, 0, .64), zoom=.66)


def ice():
    P, tr, S = start('golden')
    o = S['ice']
    show(o, (0, -.155, 0))
    tool(S, tr, 'furball', .12, .50, .02, 1)
    show(S['tool_dryer'], (.42, -.75, .32), .78, (0, 0, 60))
    shot('ice', (0, 0, .56), zoom=.80)


def quill():
    P, tr, S = start('hedgehog')
    for n, x, z, s, k in (('quill_apple', -.30, .80, 0, 1), ('quill_leaf', .30, .86, 20, 1), ('quill_paper', .02, 1.02, -10, 1), ('quill_leaf', -.42, .45, 60, 1), ('quill_apple', .44, .55, 0, .9)):
        skin(S, tr, n, x, z, s, k, .03)
    shot('quill', (0, 0, .52), zoom=.80)


def gash():
    P, tr, S = start('panda')
    skin(S, tr, 'cut_clean', -.02, .33, 0, 1.5)
    for i, x in enumerate((-.12, -.02, .08)):
        skin(S, tr, 'gash_tab', x, .435, 0, .85, .035)
        skin(S, tr, 'gash_tab', x, .235, 180, .85, .035)
    tool(S, tr, 'tool_ribbon', .08, .435, .06, .8)
    skin(S, tr, 'ribbon_bow', -.17, .99, 0, 1, .045)
    skin(S, tr, 'film', .15, 1.03, 0, .8, .045)
    shot('gash', zoom=.95)


def wool():
    P, tr, S = start('lamb')
    show(S['wool_pile'], (-.34, -.46, 0))
    show(S['wool_strip'], (.36, -.52, 0), 1, (0, 0, 20))
    tool(S, tr, 'tool_clipper', -.12, .50, .05, .85)
    shot('wool', (0, 0, .46), zoom=.74)


def rest():
    """Đánh bóng mai và mặt nạ hơi ấm trên thú."""
    P, tr, S = start('kitten')
    m = P['a_mouth'].matrix_world.translation
    show(S['tool_mist'], m + Vector((0, -.03, 0)), .85)
    shot('mist', (0, 0, .62), zoom=.80)


def puzzle():
    reset()
    T.studio()
    S = CO.load(os.path.join(ROOT, 'art/m10/props_m10.glb'))
    for o in S.values():
        o.hide_render = True
    def put(n, x, z, k=1, own=True, rot=(0, 0, 0)):
        o = copy(S[n])
        o.location = Vector((x, 0, z)) + (S[n].location * k if own else Vector())
        o.rotation_mode, o.rotation_euler = 'XYZ', [radians(a) for a in rot]
        o.scale = (k,) * 3
        o.hide_render = False
        for c in S[n].children:
            d = copy(c)
            d.parent = o
            d.hide_render = False
        return o
    for i in range(1, 5):
        put(f'bone_shard_{i}', -.98, .27)
    for i in range(1, 6):
        put(f'heart_shard_{i}', -.62, .30)
        a = put(f'heart_shard_{i}', -.18, .30)
        a.location += Vector((S[f'heart_shard_{i}'].location.x, 0, S[f'heart_shard_{i}'].location.z)) * .35
    w = put('heart_whole', .28, .30)
    w = put('heart_whole', .80, .30)
    w.children[0].rotation_mode, w.children[0].rotation_euler = 'XYZ', (0, 0, radians(-125))
    for i, n in enumerate(('bottle_red', 'bottle_yellow', 'bottle_blue', 'bottle_white')):
        put(n, -1.0 + i * .20, -.26)
    put('bowl', -.08, -.26, rot=(14, 0, 0))
    for i, (g, d) in enumerate((('germ_star', 'germ_star_dots3'), ('germ_star', 'germ_star_dots5'), ('germ_round', 'germ_round_dots3'), ('germ_moon', None), ('germ_drop', None))):
        for n in (g, d):
            if n:
                put(n, .24 + i * .19, -.16, 1.0, False, (90, 0, 0))
    L = ('germ_star', 'germ_round', 'germ_moon', 'germ_drop')      # vi trùng ép dẹt dán lên nhãn lọ: không cần ảnh
    for i, n in enumerate(L):
        put(f'medicine_{i + 1}', .24 + i * .19, -.48)
        o = put(n, .24 + i * .19, -.48 + .066, .46, False, (90, 0, 0))
        o.location.y = -.0475
        o.scale = (.46, .46, .20)
    camera((0, -6, .02), (0, 0, .02), ortho=2.3)
    cycles(48, (1500, 750))
    render(os.path.join(SHOTS, 'check_puzzle.png'))


def size():
    """Hàng trên dụng cụ mới, hàng dưới dụng cụ cũ, cùng tỉ lệ với mèo con ở giữa."""
    P, tr, S = start('kitten')
    ink = mat('sheet_ink', '#3a2a35', 1)
    new = ['tool_glove', 'tool_clipper', 'tool_polish', 'tool_mist', 'tool_ribbon']
    old = ['tool_sponge', 'tool_magnifier', 'tool_dryer', 'tool_ointment', 'tool_tweezers']
    for row, names in ((0, new), (1, old)):
        for i, n in enumerate(names):
            x = ((-1.24, -.82, .76, 1.09, 1.46), (-1.24, -.78, .80, 1.12, 1.44))[row][i]
            o = S[n]
            pts = [v.co for v in o.data.vertices]
            c = [(min(p[k] for p in pts) + max(p[k] for p in pts)) / 2 for k in range(3)]
            z = 1.07 - row * .60
            show(o, (x - c[0], -.25, z - c[2]))
            t = label(n[5:] + (' (cũ)' if row else ' (mới)'), x, z - (.335 if row else .275), .046, ink)
            t.location.y = -.26
    shot('size', (0.06, 0, .60), (1300, 640), .66)


JOBS = dict(bucket=bucket, ice=ice, quill=quill, gash=gash, wool=wool, mist=rest, puzzle=puzzle, size=size)
if __name__ == '__main__':
    for n in [a for a in sys.argv if a in JOBS] or JOBS:
        JOBS[n]()
