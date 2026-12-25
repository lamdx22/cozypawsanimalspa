"""Pose test for set 3: head turned, one paw up, collar on. sh art/blender/run.sh pet3_pose.py lamb,hedgehog"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy                                                         # noqa: E402
import pet3_coat as K                                              # noqa: E402
import pet2_lib as L                                               # noqa: E402

L.stage()
L.bpy.context.scene.eevee.taa_render_samples = 24
for pid in sys.argv[sys.argv.index('--') + 1].split(','):
    pet, _ = K.make(pid)
    K.shells(pet)
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.10, major_segments=40, minor_segments=8)
    t = bpy.context.object
    t.data.materials.append(L.mat_simple('collar_test', '#D8483E', 0.5))
    t.parent = pet.objs['a_collar']
    L.shot(pet, f'pose_{pid}_a', 'front', 'happy', (420, 460), dict(head=(0, 13, 0), arm_L=(-20, 0, 0), ear_L=(0, -10, 0)))
    L.shot(pet, f'pose_{pid}_b', 'q', 'idle', (420, 460), dict(head=(-12, 0, 16), arm_R=(-20, 0, 0), tail=(0, 0, 15)))
    bpy.data.objects.remove(t)
    L.clear_shells()
    pet.col.hide_render = True
