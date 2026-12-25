"""Icon 256x256 nền trong render từ chính model game -> art/renders/icon/<tên>.png (512), rồi icons_webp.py nén sang src/assets/icons.
sh art/blender/run.sh env_icons.py && python art/blender/icons_webp.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_tools as T
import env_props as Pr

OUT = os.path.join(RENDERS, 'icon')
# tên: (quay quanh trục đứng, ngửa, xoay trong mặt ảnh) theo độ
POSE = {
    'tweezers': (14, 14, 38), 'sponge': (28, 20, -10), 'shower': (142, -12, 118), 'dryer': (38, 6, 10), 'bandage': (-14, 12, -24),
    'brush': (140, -8, -128), 'treat': (-16, 14, 26), 'heart': (-20, 8, -8), 'star': (18, 8, 8), 'home': (-28, 16, 0),
}


def shiny():
    for m in bpy.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if b and 'sponge' not in m.name and 'biscuit' not in m.name:
            b.inputs['Coat Weight'].default_value = .55
            b.inputs['Coat Roughness'].default_value = .10


if __name__ == '__main__':
    reset()
    P = T.palette()
    objs = {f.__name__: f(P) for f in (T.tweezers, T.sponge, T.shower, T.dryer, T.bandage, T.brush, T.treat)}
    objs['heart'] = Pr.heart()
    objs['star'] = Pr.star()
    import env_garden as Gd
    M = Gd.mats()
    h = Gd.house(M)
    objs['home'] = join('home', h)
    for o in objs.values():
        weighted_normals(o)
        # mịn hơn khi chụp gần
        if o.name in ('heart', 'star') or o.name.startswith('tool'):
            md = o.modifiers.new('sub', 'SUBSURF'); md.levels = md.render_levels = 1
    shiny()
    world('#fff0ee', .62)
    area((-1.8, -2.6, 3.0), (0, 0, 0), 1.6, 125, '#fff6ea', 'key', 'SQUARE')
    area((2.6, -1.8, .4), (0, 0, 0), 1.6, 45, '#ffd6ea', 'fill')
    area((.8, 2.4, 2.2), (0, 0, 0), 1.4, 130, '#ffffff', 'rim')
    cycles(160, (512, 512), transparent=True)
    bpy.context.scene.render.image_settings.color_mode = 'RGBA'
    only = [a for a in sys.argv if a in POSE] or list(POSE)
    for n in only:
        o = objs[n]
        for q in objs.values():
            q.hide_render = q is not o
        yaw, pitch, roll = POSE[n]
        Rm = Matrix.Rotation(radians(roll), 4, 'Y') @ Matrix.Rotation(radians(pitch), 4, 'X') @ Matrix.Rotation(radians(yaw), 4, 'Z')
        pts = [Rm.to_3x3() @ v.co for v in o.data.vertices]
        lo = Vector([min(p[k] for p in pts) for k in range(3)]); hi = Vector([max(p[k] for p in pts) for k in range(3)])
        s = 0.92 / max(hi.x - lo.x, hi.z - lo.z)
        o.matrix_world = Matrix.Scale(s, 4) @ Matrix.Translation(-(lo + hi) / 2) @ Rm
        cam = camera((0, -6, 0), (0, 0, 0), ortho=1.0)
        render(os.path.join(OUT, n + '.png'))
        bpy.data.objects.remove(cam)
