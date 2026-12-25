"""Nén icon 512 PNG -> 256 WebP nền trong, tối đa 14 KB; ghép tấm xem thử có cỡ 56 px."""
import os, glob
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__))
SRC, DST = os.path.join(H, '..', 'renders', 'icon'), os.path.join(H, '..', '..', 'src', 'assets', 'icons')
os.makedirs(DST, exist_ok=True)
names = ['tweezers', 'sponge', 'shower', 'dryer', 'bandage', 'brush', 'treat', 'heart', 'star', 'home']
sheet = Image.new('RGB', (10 * 264, 264 + 100), '#ffe9e0')
for i, n in enumerate(names):
    im = Image.open(f'{SRC}/{n}.png').convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    k = 240 / max(im.size)
    im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
    c = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    c.alpha_composite(im, ((256 - im.width) // 2, (256 - im.height) // 2))
    q = 90
    while True:
        c.save(f'{DST}/{n}.webp', quality=q, method=6, alpha_quality=90)
        kb = os.path.getsize(f'{DST}/{n}.webp') / 1024
        if kb <= 14 or q < 40:
            break
        q -= 4
    print(f'{n:9s} {kb:5.1f} KB q{q}')
    w = Image.open(f'{DST}/{n}.webp').convert('RGBA')
    sheet.paste(w, (i * 264 + 4, 4), w)
    s = w.resize((56, 56), Image.LANCZOS)
    sheet.paste(s, (i * 264 + 104, 280), s)
sheet.save(os.path.join(H, '..', 'renders', 'env_icons.png'))
