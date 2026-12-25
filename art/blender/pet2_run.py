"""Set 2 builder for background Blender.

sh art/blender/run.sh pet2_run.py puppy --shots front:idle,faceq:sad --clay --out wip
  --export       write art/pets_v2/glb/<id>.glb and check it
  --clay         no fur shells
"""
import contextlib
import io
import json
import os
import sys
import time
import traceback

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pet2_lib as L                                               # noqa: E402


def make(pid):
    ns = {'__name__': 'pet2_' + pid}
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'pet2_{pid}.py')
    exec(compile(open(path, encoding='utf-8').read(), path, 'exec'), ns)
    return ns['build']()


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    opt = lambda n, d=None: a[a.index(n) + 1] if n in a else d
    t0 = time.time()
    try:
        L.stage()
        for pid in a[0].split(','):
            t = time.time()
            pet, head = make(pid)
            out = {'id': pid, 'build_s': round(time.time() - t, 1)}
            if '--export' in a:
                with contextlib.redirect_stdout(io.StringIO()):
                    g = pet.export()
                out.update({k: g[k] for k in ('kb', 'tris', 'bad', 'prims', 'per')})
            else:
                per = {k: len(o.data.polygons) for k, o in pet.objs.items() if o.type == 'MESH'}
                out.update(tris=sum(per.values()), per=per)
            shots = [s.split(':') for s in (opt('--shots') or '').split(',') if s]
            if shots and '--clay' not in a:
                L.shells(pet)
            for v, m in shots:
                L.shot(pet, f"{opt('--out', 'wip')}_{pid}_{v}_{m}", v, m, (700, 800))
            L.clear_shells()
            pet.col.hide_render = True
            print(json.dumps(out))
        print('total', round(time.time() - t0, 1))
    except Exception:
        traceback.print_exc(file=sys.stdout)
