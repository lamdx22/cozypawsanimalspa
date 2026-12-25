"""Pose test: head turn, paw lift, tail wag and a collar on each set 2 pet, to look for gaps. sh art/blender/run.sh pet2_pose.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy                                                         # noqa: E402
import pet2_lib as L                                               # noqa: E402
import pet2_run as R                                               # noqa: E402

L.stage()
for pid, wag in (('puppy', 24), ('kitten', 12)):
    pet, _ = R.make(pid)
    L.shells(pet)
    c = pet.objs['a_collar']
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.11, major_segments=40, minor_segments=8)
    t = bpy.context.object
    t.data.materials.append(L.mat_simple('collar_test', '#D8483E', 0.5))
    t.parent, t.scale = c, (1, 1, 1)
    L.shot(pet, f'pose_{pid}_a', 'front', 'idle', (700, 800), dict(head=(0, 13, 0), arm_L=(-32, 0, 0), tail=(0, 0, wag)))
    L.shot(pet, f'pose_{pid}_b', 'q', 'happy', (700, 800), dict(head=(-14, 0, 14), arm_R=(-32, 0, 0), tail=(0, 0, -wag), leg_L=(8, 0, 0)))
    L.shot(pet, f'pose_{pid}_c', 'q', 'sad', (700, 800), dict(head=(9, 0, 0), tail=(0, 0, -wag)))
    bpy.data.objects.remove(t)
    L.clear_shells()
    pet.col.hide_render = True
