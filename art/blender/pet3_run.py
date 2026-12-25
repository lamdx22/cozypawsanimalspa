"""Builder and quick pictures for the set 3 pets made with pet3_coat.

sh art/blender/run.sh pet3_run.py lamb --shots front:idle,q:idle --clay --export --out wip --res 420
"""
import contextlib
import io
import json
import os
import sys
import time
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pet3_coat as K                                              # noqa: E402
import pet2_lib as L                                               # noqa: E402

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    opt = lambda n, d=None: a[a.index(n) + 1] if n in a else d
    try:
        L.stage()
        L.bpy.context.scene.eevee.taa_render_samples = 24
        for pid in a[0].split(','):
            t = time.time()
            pet, head = K.make(pid)
            out = {'id': pid, 'build_s': round(time.time() - t, 1)}
            if '--export' in a:
                with contextlib.redirect_stdout(io.StringIO()):
                    g = K.export(pet)
                out.update({k: g[k] for k in ('kb', 'tris', 'bad', 'prims', 'per')})
            else:
                per = {k: len(o.data.polygons) for k, o in pet.objs.items() if o.type == 'MESH'}
                out.update(tris=sum(per.values()), per=per)
            shots = [s.split(':') for s in (opt('--shots') or '').split(',') if s]
            if shots and '--clay' not in a:
                cut = opt('--cut')
                K.shells(pet, cut=(lambda P: (P[:, 0] > 0.12) * 1.0) if cut == 'half' else float(cut or 0))
            r = int(opt('--res', '420'))
            for v, m in shots:
                L.shot(pet, f"{opt('--out', 'wip')}_{pid}_{v}_{m}", v, m, (r, int(r * 1.1)))
            L.clear_shells()
            K.unshear(pet)
            pet.col.hide_render = True
            print(json.dumps(out))
    except Exception:
        traceback.print_exc(file=sys.stdout)
