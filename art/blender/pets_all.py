"""Rebuild every pet, export the GLBs, render the review pictures and save art/pets.blend.

Run inside the open Blender:  exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), {'__name__': '__main__'})
Background:                   blender --background --factory-startup --python art/blender/pets_all.py
"""
import contextlib
import io
import json

import bpy

DIR = r'd:\Projects\PixiJS\cozy-paws-animal-spa\art\blender'


def main(render=True):
    pets, report, ns = [], {}, {}
    for pid in ('puppy', 'kitten', 'bunny', 'panda'):
        path = rf'{DIR}\pet_{pid}.py'
        ns = {'__name__': 'pet_' + pid}
        exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
        pet, _ = ns['build']()
        with contextlib.redirect_stdout(io.StringIO()):
            report[pid] = pet.export()
        pets.append(pet)
        ns['stage']()
        if render:
            ns['shells'](pet)
            tall = pid in ('kitten', 'bunny')
            for name, view, mode in (('front', 'tall' if tall else 'front', 'idle'), ('34', 'tallq' if tall else 'q', 'idle'),
                                     ('sad', 'face', 'sad'), ('happy', 'face', 'happy'), ('sleep', 'face', 'blink')):
                ns['shot'](pet, f'{pid}_{name}', view, mode, (900, 1000))
            ns['clear_shells']()
    if render:
        ns['family'](pets, 'pets_family')
    bpy.ops.wm.save_as_mainfile(filepath=ns['ROOT'] + r'\art\pets.blend')
    return report


if __name__ == '__main__':
    result = main()
    if bpy.app.background:
        print(json.dumps({k: {q: v[q] for q in ('kb', 'tris', 'bad')} for k, v in result.items()}))
