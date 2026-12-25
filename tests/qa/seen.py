"""Sets what the eye can still see against what the game still counts, on the films of human.mjs.
usage: python seen.py <shots folder> <film folder> ...     needs numpy and Pillow
Every frame is laid over the picture of the finished step, allowing for a pet that breathes and turns a little (+-2 cells of 4 px). A cell looks
undone when it is further than 45 (of 441) from it. `spot` is the worst patch of 44 x 32 k px. For every step: the time in which no patch
looked undone any more (under the level of the frames after the step, at least 0.15) while the game still counted, and the progress at which that began."""
import json, os, sys
import numpy as np
from PIL import Image
S = 4
def load(d, f):
    im = Image.open(os.path.join(d, f)).convert('RGB'); return np.asarray(im.resize((im.width // S, im.height // S), Image.BOX)).astype(np.int32)
def undone(a, ref):
    best = np.full(a.shape[:2], 1 << 30)
    for dy in range(-2, 3):
        for dx in range(-2, 3): best = np.minimum(best, ((a - np.roll(np.roll(ref, dy, 0), dx, 1)) ** 2).sum(2))
    return best > 45 * 45
def spot(m, bw, bh):
    c = np.pad(m.astype(np.int32), ((1, 0), (1, 0))).cumsum(0).cumsum(1); t = c[bh:, bw:] - c[:-bh, bw:] - c[bh:, :-bw] + c[:-bh, :-bw]; return t.max() / (bw * bh)
for name in sys.argv[2:]:
    d = os.path.join(sys.argv[1], name); J = json.load(open(os.path.join(d, 'film.json'))); F, P, w, h = J['film'], J['P'], J['w'], J['h']; k = min(w, h) / 360; W, H = w // S, h // S
    bath = lambda x: next(a for a in x['a'] if a[1] == 'bath'); idx = {s: [i for i, x in enumerate(F) if bath(x)[2] == s and x['phase'] == 'care'] for s in ('dirty', 'soapy', 'wet')}
    if not all(idx.values()): print(name, 'incomplete', {q: len(v) for q, v in idx.items()}); continue
    def later(s, t): return next((i for i in idx[s] if F[i]['t'] > F[idx[s][0]]['t'] + t), idx[s][-1])
    ref = {'dirty': load(d, F[later('soapy', .6)]['f']), 'soapy': load(d, F[later('wet', .6)]['f']), 'wet': load(d, F[-1]['f'])}
    f = ref['dirty']; lo, hi = f.min(2), f.max(2); foam = (lo > 165) & (hi - lo < 48); yy, xx = np.mgrid[:H, :W]
    foam &= (xx > (P['x0'] - .01) * W) & (xx < (P['x1'] + .01) * W) & (yy > (P['y0'] - .02) * H) & (yy < (P['y1'] - .01) * H)
    coat = foam & np.roll(foam, 1, 0) & np.roll(foam, -1, 0) & np.roll(foam, 1, 1) & np.roll(foam, -1, 1)
    hw, hh, mx = (P['x1'] - P['x0']) * W, (P['y1'] - P['y0']) * H, (P['x0'] + P['x1']) / 2 * W; R = max(3, round(hw * .05))
    face = ~foam & (yy > P['y0'] * H + hh * .22) & (yy < P['y0'] * H + hh * .62) & (abs(xx - mx) < hw * .27); g = face.copy()
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1): g |= np.roll(np.roll(face, dy, 0), dx, 1)
    coat &= ~g; bw, bh = round(k * 44 / S), round(k * 32 / S)
    print(name)
    for s, tool in (('dirty', 'sponge'), ('soapy', 'shower'), ('wet', 'dryer')):
        def look(i):
            m = undone(load(d, F[i]['f']), ref[s]) & coat
            for a in F[i]['a']:
                if a[1] in ('mud', 'grime', 'goo', 'leaf', 'thorn', 'burr') and a[2] != 'done' and a[4]: m &= (xx - a[4][0] * W) ** 2 + (yy - a[4][1] * H) ** 2 > (k * (46 if a[1] in ('mud', 'grime') else 30) / S) ** 2
            return m.sum() / coat.sum(), spot(m, bw, bh)
        run = [i for i in idx[s] if F[i]['tool'] == tool]; end = next((i for i in run if bath(F[i])[3] >= 1), run[-1]); run = [i for i in run if i <= end]
        rows = [(F[i]['t'], bath(F[i])[3], *look(i)) for i in run]; after = [look(i)[1] for i in range(end + 5, min(len(F), end + 12))] if s != 'wet' else [look(i)[1] for i in range(len(F) - 8, len(F) - 2)]
        floor = max(.15, max(after or [0])); blind = 0; at = None; longest = 0; cur = 0
        for (t, p, share, sp), nxt in zip(rows, rows[1:]):
            if sp <= floor and p < 1: blind += nxt[0] - t; cur += nxt[0] - t; longest = max(longest, cur); at = p if at is None else at
            else: cur = 0
        pick = [rows[round(q * (len(rows) - 1) / 7)] for q in range(8)] if len(rows) > 8 else rows
        print(f"  {s:5} {rows[-1][0] - rows[0][0]:5.1f} s, nothing to see in {blind:.1f} s of them (longest {longest:.1f} s, first at progress {at if at is None else round(at, 2)}, noise {floor:.2f})   " + '  '.join(f"{p:.2f}:{share * 100:.0f}%/{sp * 100:.0f}" for t, p, share, sp in pick))
