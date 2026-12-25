"""Dev loop inside the open Blender: build one pet, optionally export it, render the shots asked for."""
import sys
import time
import traceback

ROOT_ = r'd:\Projects\PixiJS\cozy-paws-animal-spa\art\blender'


def run(pid, shots=(), export=False, fur=False, save=False):
    t = time.time()
    try:
        path = rf'{ROOT_}\pet_{pid}.py'
        ns = {'__name__': 'pet_' + pid}
        exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
        pet, head = ns['build']()
        r = {'span': pet.eye.get('span'), 'lid_peek': pet.eye.get('lid_peek'), 'build_s': round(time.time() - t, 1)}
        if export:
            import contextlib
            import io
            with contextlib.redirect_stdout(io.StringIO()):
                g = pet.export()
            r['glb'] = {k: g[k] for k in ('kb', 'tris', 'bad', 'prims', 'mats')}
        else:
            r['tris'] = {k: len(o.data.polygons) for k, o in pet.objs.items() if o.type == 'MESH'}
            r['tris']['SUM'] = sum(r['tris'].values())
        if shots:
            ns['stage']()
            if fur:
                ns['shells'](pet)
            for s in shots:
                ns['shot'](pet, *s[:3], **(s[3] if len(s) > 3 else {}))
            ns['clear_shells']()
        if save:
            import bpy
            bpy.ops.wm.save_as_mainfile(filepath=ns['ROOT'] + r'\art\pets.blend')
        r['total_s'] = round(time.time() - t, 1)
        return r
    except Exception:
        return {'err': traceback.format_exc()}
