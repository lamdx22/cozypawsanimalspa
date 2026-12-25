"""Ảnh kiểm cho cách tắm mới, đọc lại từ GLB: scratch cạnh cut_clean, goo kéo dãn 1 / 2 / 4 lần, grime_chip, bàn chải.
Chạy: sh art/blender/run.sh bath_check.py -> art/renders/bath_props.png, bath_scrubber.png
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from env_lib import *
import env_tools as T


def load(f):
    old = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, f))
    out = {}
    for o in list(bpy.data.objects):
        if o in old or o.type != 'MESH':
            continue
        o.data.transform(o.matrix_world)
        o.matrix_world = Matrix()
        o.rotation_mode = 'XYZ'
        out[o.name.split('.')[0]] = o
    return out


if __name__ == '__main__':
    reset()
    a, t = load('props.glb') | load('props_clinic.glb'), load('tools.glb')
    T.studio()

    def pick(d, name, k=1.0, yaw=0, tilt=0):
        o = dup(d[name])
        xf(o, scale=(k,) * 3 if name == 'grime_chip' else (1, 1, k))      # mảnh bẩn phóng to cho dễ nhìn; goo chỉ kéo theo trục ra khỏi da
        xf(o, rot=(tilt, 0, yaw))
        return o
    row = [pick(a, 'scratch'), pick(a, 'cut_clean'), pick(a, 'goo'), pick(a, 'grime_chip', 3),
           pick(a, 'scratch', 1, 0, -55), pick(a, 'goo', 1, 0, -55), pick(a, 'goo', 2, 0, -55), pick(a, 'goo', 4, 0, -55)]
    tl = [pick(t, 'tool_scrubber'), pick(t, 'tool_scrubber', 1, -40), pick(t, 'tool_scrubber', 1, 140), pick(t, 'tool_brush')]
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o not in row + tl:
            bpy.data.objects.remove(o)
    for o in tl:
        o.hide_render = True
    T.sheet(row, os.path.join(RENDERS, 'bath_props.png'), cols=4, step=0.27, pitch=80)
    for o in row:
        o.hide_render = True
    for o in tl:
        o.hide_render = False
    T.sheet(tl, os.path.join(RENDERS, 'bath_scrubber.png'), cols=4, step=0.42, pitch=8)
