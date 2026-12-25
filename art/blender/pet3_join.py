"""Join the tiles of pet3_all.py: python art/blender/pet3_join.py out_name tag:label tag:label ... [--wrap 6] (needs Pillow)"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

REN = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'pets_v3', 'renders')
args = sys.argv[1:]
wrap = int(args.pop(args.index('--wrap') + 1)) if '--wrap' in args else 99
args = [q for q in args if q != '--wrap']
name, allc = args[0], [q.split(':') for q in args[1:]]
blocks = [allc[i:i + wrap] for i in range(0, len(allc), wrap)]
W, H, TOP = 480, 540, 52
font = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 28)


def sheet(views, path):
    bh = TOP + H * len(views)
    im = Image.new('RGB', (W * len(blocks[0]), bh * len(blocks)), '#FFF6EE')
    d = ImageDraw.Draw(im)
    for k, cols in enumerate(blocks):
        for i, (tag, label) in enumerate(cols):
            d.text((i * W + W / 2, k * bh + TOP / 2), label, '#5A3A2E', font, 'mm')
            for j, v in enumerate(views):
                t = Image.open(os.path.join(REN, f'cmp_{tag}_{v}.png'))
                if v == 'shape':
                    black = Image.new('RGB', t.size, '#FFFFFF')
                    black.paste((24, 20, 22), (0, 0), t.convert('RGBA').getchannel('A'))
                    t = black
                im.paste(t.convert('RGB'), (i * W, k * bh + TOP + j * H))
    im.save(path)


sheet(('front', '34'), os.path.join(REN, f'{name}.png'))
sheet(('shape',), os.path.join(REN, f'{name}_shapes.png'))
