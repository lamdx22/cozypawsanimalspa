"""art/renders/story_ch*.png -> src/assets/story/ch*.webp (640x480, tối đa 55 KB), kèm tấm xem thử art/renders/story_sheet.png
(hàng trên: ảnh thật, hàng dưới: cỡ 320 px có ô chừa chỗ cho bé)."""
import os
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__))
SRC, DST = os.path.join(H, '..', 'renders'), os.path.join(H, '..', '..', 'src', 'assets', 'story')
os.makedirs(DST, exist_ok=True)
sheet = Image.new('RGB', (5 * 650, 480 + 260), '#ffffff')
for i in range(1, 6):
    f = f'{SRC}/story_ch{i}.png'
    if not os.path.exists(f):
        continue
    im = Image.open(f).convert('RGB')
    out = f'{DST}/ch{i}.webp'
    for q in range(92, 30, -2):
        im.save(out, quality=q, method=6)
        kb = os.path.getsize(out) / 1024
        if kb <= 54:
            break
    print(f'ch{i} {im.size} {kb:.1f} KB q{q}')
    w = Image.open(out).convert('RGB')
    sheet.paste(w, ((i - 1) * 650, 0))
    s = w.resize((320, 240), Image.LANCZOS)
    ImageDraw.Draw(s).rectangle((320 * .275, 240 * .45, 320 * .725, 239), outline='#ff00aa')
    sheet.paste(s, ((i - 1) * 650 + 160, 490))
sheet.save(f'{SRC}/story_sheet.png')
