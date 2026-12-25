"""Ghép ảnh kiểm phòng thành một tấm: python art/blender/cmp.py room -> art/renders/room_sheet.png"""
import sys, os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'renders')
p = sys.argv[1]
r = lambda n: Image.open(f'{R}/{p}_{n}.png').convert('RGB')
c = Image.new('RGB', (960 + 304 * 2, 1080))
c.paste(r('landscape'), (0, 0)); c.paste(r('landscape_far'), (0, 540))
c.paste(r('portrait').resize((304, 540)), (960, 0)); c.paste(r('portrait_far').resize((304, 540)), (960, 540))
for i, n in enumerate(('baked_room', 'baked_tub')):
    f = f'{R}/../bake/{n}.jpg'
    if os.path.exists(f):
        c.paste(Image.open(f).convert('RGB').resize((304, 304)), (1264, 304 * i))
c.save(f'{R}/{p}_sheet.png')
