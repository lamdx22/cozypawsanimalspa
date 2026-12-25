"""Set 2: export every finished pet, render the review pictures, save art/pets_v2.blend, then compare with set 1.

sh art/blender/run.sh pet2_all.py            (set 1 is only built in memory for the comparison, its files are not written)
"""
import contextlib
import io
import json
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pet2_lib as L                                               # noqa: E402
import pet2_run as R                                               # noqa: E402

IDS = ('puppy', 'kitten')
HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.dirname(HERE)


def turn(pet, deg):
    pet.root.rotation_euler = (0, 0, L.math.radians(deg))


def final(pet):
    L.shells(pet)
    for name, view, mode, deg in (('front', 'front', 'idle', 0), ('34', 'front', 'idle', 38), ('side', 'front', 'idle', 90), ('sad', 'face', 'sad', 0),
                                  ('happy', 'face', 'happy', 0)):
        turn(pet, deg)
        L.shot(pet, f'{pet.id}_{name}', view, mode, (900, 1000), dz=0.0)
    turn(pet, 0)
    L.clear_shells()


def compare(pets):
    """Every pet stands on the same spot under the same light and camera; the pictures are joined afterwards."""
    for tag, lib, pet in pets:
        for q in pets:
            q[2].col.hide_render = q[2] is not pet
        lib.shells(pet)
        pet.expression('idle')
        root = pet.objs['pet_' + pet.id]
        for name, deg in (('front', 0), ('34', 38)):
            root.rotation_euler = (0, 0, L.math.radians(deg))
            L.render(os.path.join(L.REN, f'cmp_{pet.id}_{tag}_{name}.png'), (0, -4.6, 1.05), (0, 0, .63), 19.5, (620, 760))
        root.rotation_euler = (0, 0, 0)
        lib.clear_shells()


if __name__ == '__main__':
    L.stage()
    pets, rep = [], {}
    for pid in IDS:
        for p in pets:
            p[2].col.hide_render = True
        pet, _ = R.make(pid)
        with contextlib.redirect_stdout(io.StringIO()):
            rep[pid] = pet.export()
        final(pet)
        pets.append(('v2', L, pet))
    for i, (_, _, p) in enumerate(pets):
        p.col.hide_render = False
        p.root.location.x = (i - (len(pets) - 1) / 2) * 1.0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART, 'pets_v2.blend'))
    for _, _, p in pets:
        p.root.location.x = 0
    import pet_lib as L1                                             # noqa: E402
    for pid in IDS:
        path = os.path.join(HERE, f'pet_{pid}.py')
        ns = {'__name__': 'pet_' + pid}
        exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
        pets.append(('v1', L1, ns['build']()[0]))
    compare(pets)
    print(json.dumps({k: {q: v[q] for q in ('kb', 'tris', 'bad', 'prims')} for k, v in rep.items()}))
