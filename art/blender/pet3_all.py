"""Set 3, review: export, large pictures, then every pet on the same spot under the same light, in colour and as a black shape.

sh art/blender/run.sh pet3_all.py lamb,hedgehog [--also v1_puppy,v2_kitten,v3_turtle]      then: python art/blender/pet3_join.py out v3_lamb:lamb ...
Sets 1 and 2 are only built in memory for the comparison, their files are not written.
"""
import contextlib
import io
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy                                                         # noqa: E402
import pet3_coat as K                                              # noqa: E402
import pet2_lib as L                                               # noqa: E402
import pet2_run as R                                               # noqa: E402
import pet_lib as L1                                               # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
REN = L.REN


def turn(pet, deg):
    pet.objs['pet_' + pet.id].rotation_euler = (0, 0, L.math.radians(deg))


def tiles(tag, pet):
    """Same camera for all: front and three quarter, and the outline seen from the front."""
    sc = bpy.context.scene
    pet.expression('idle')
    for view, deg in (('front', 0), ('34', 34)):
        turn(pet, deg)
        L.render(os.path.join(REN, f'cmp_{tag}_{view}.png'), (0, -4.6, 1.05), (0, 0, .69), 24.6, (480, 540))
    turn(pet, 0)
    st = bpy.data.collections['stage'].objects['cyc']
    st.hide_render, sc.render.film_transparent = True, True
    sc.render.image_settings.color_mode = 'RGBA'
    L.render(os.path.join(REN, f'cmp_{tag}_shape.png'), (0, -4.6, 1.05), (0, 0, .69), 24.6, (480, 540))
    st.hide_render, sc.render.film_transparent = False, False
    sc.render.image_settings.color_mode = 'RGB'


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    L.stage()
    pets, rep = [], {}
    for pid in filter(lambda q: q != '-', a[0].split(',')):
        pet, _ = K.make(pid)
        with contextlib.redirect_stdout(io.StringIO()):
            rep[pid] = K.export(pet)
        K.shells(pet)
        for name, view, mode, deg in (('front', 'front', 'idle', 0), ('34', 'front', 'idle', 34), ('happy', 'face', 'happy', 0), ('sad', 'face', 'sad', 0),
                                      ('blink', 'face', 'blink', 0)):
            turn(pet, deg)
            L.shot(pet, f'{pid}_{name}', view, mode, (900, 1000), dz=-0.03 if view == 'front' else 0)
        turn(pet, 0)
        if any('shorn' in p for p in pet.fur.values()):
            for tag, cut in (('shear_half', lambda P: (P[:, 0] > (0.10 if pid == 'lamb' else 0.0)) * 1.0), ('shear_done', 1.0)):
                K.shells(pet, cut=cut)
                L.shot(pet, f'{pid}_{tag}', 'front', 'idle', (900, 1000), dz=-0.03)
                if tag == 'shear_done' and hasattr(pet, 'long'):                # the fringe is off: the whole face shows
                    for mode in ('idle', 'happy', 'sad'):
                        L.shot(pet, f'{pid}_cut_{mode}', 'face', mode, (900, 1000))
                K.unshear(pet)
            K.shells(pet)
        tiles('v3_' + pid, pet)
        L.clear_shells()
        pet.col.hide_render = True
        pets.append(pet)
    also = 'v1_puppy,v1_kitten,v2_puppy,v2_kitten' if '--old' in a else a[a.index('--also') + 1] if '--also' in a else ''
    for tag in filter(None, also.split(',')):                             # sets 1 and 2 and the other pets of set 3, only for the comparison
        mk = {'v1': 'pet_', 'v2': 'pet2_', 'v3': 'pet3_'}[tag[:2]] + tag[3:] + '.py'
        lib = L1 if tag[:2] == 'v1' else L
        path = os.path.join(HERE, mk)
        ns = {'__name__': mk[:-3], '__file__': path}
        exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
        pet = ns['build']()[0]
        if not getattr(pet, 'hairless', False):
            lib.shells(pet)
        tiles(tag, pet)
        lib.clear_shells()
        pet.col.hide_render = True
    print(json.dumps(rep))
