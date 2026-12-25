"""Reads the pictures of vanish.mjs. usage: python vanish.py <folder> <sheet.jpg> <json name prefix> [case ...]
For every bit of work: the share of the wound that still differs from the finished place by 30 or more (scale 0-441), and how wide that is
against the first picture. The sheet shows first, middle, last-before-done and done, side by side."""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
d, sheet, pre, only = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
rows = []
for f in sorted(glob.glob(os.path.join(d, pre + '_*.json'))):
    J = json.load(open(f)); 
    if only and J['name'] not in only: continue
    P = J['pics']; im = [np.asarray(Image.open(os.path.join(d, p['f'])).convert('RGB').resize((160, 160))).astype(np.int32) for p in P]
    yy, xx = np.mgrid[:160, :160]; disc = (yy - 80) ** 2 + (xx - 80) ** 2 < 72 ** 2; end = im[-1]
    def left(a):
        m = (np.sqrt(((a - end) ** 2).sum(2)) > 30) & disc; cols = np.where(m.sum(0) > 6)[0]
        c = (yy - 80) ** 2 + (xx - 80) ** 2 < 30 ** 2; return m.sum() / disc.sum(), (cols.max() - cols.min() if len(cols) else 0), np.sqrt(((a[c].mean(0) - end[c].mean(0)) ** 2).sum())
    v = [left(a) for a in im[:-1]]; first = v[0]; last = v[-1]
    print(f"{J['name']:13} L{J['level']} bits {len(P) - 1:2}  before the last bit: progress {P[-2]['progress']:.2f}  area {last[0] / max(first[0], 1e-6) * 100:4.0f}%  width {last[1] / max(first[1], 1) * 100:4.0f}%  colour step {last[2]:5.1f}   | " + ' '.join(f"{p['progress']:.2f}:{x[0] / max(first[0], 1e-6) * 100:.0f}%" for p, x in zip(P, v)))
    mid = len(P) // 2 if len(P) > 3 else 0; rows.append((J['name'], [P[0], P[mid], P[-2], P[-1]]))
S = Image.new('RGB', (3 * 690, -(-len(rows) // 3) * 190), (40, 40, 40)); D = ImageDraw.Draw(S)
for n, (name, ps) in enumerate(rows):
    X, Y = (n % 3) * 690, (n // 3) * 190
    for j, p in enumerate(ps): S.paste(Image.open(os.path.join(d, p['f'])).convert('RGB').resize((168, 168)), (X + j * 170, Y + 18)); D.text((X + j * 170 + 3, Y + 3), f"{name if j == 0 else ''} {p['stage']} {p['progress']:.2f}", fill=(255, 255, 255))
S.save(sheet, quality=92)
