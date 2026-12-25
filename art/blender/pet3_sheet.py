"""Ghép ảnh trong art/pets_v3/renders thành một tấm. python art/blender/pet3_sheet.py ra.png cột a.png b.png ..."""
import os
import sys
from PIL import Image

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pets_v3', 'renders')
out, cols, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(os.path.join(R, n)).convert('RGB') for n in names]
w, h = ims[0].size
S = Image.new('RGB', (w * cols, h * -(-len(ims) // cols)), '#fff6ec')
for i, im in enumerate(ims):
    S.paste(im.resize((w, h), Image.LANCZOS) if im.size != (w, h) else im, (i % cols * w, i // cols * h))
S.save(os.path.join(R, out))
