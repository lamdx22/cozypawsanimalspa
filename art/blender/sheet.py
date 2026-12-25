"""Contact sheet of renders: python sheet.py out.png a.png b.png ... (needs Pillow)"""
import sys

from PIL import Image

ims = [Image.open(p).convert('RGB') for p in sys.argv[2:]]
h = max(i.height for i in ims)
W = Image.new('RGB', (sum(i.width for i in ims), h))
x = 0
for i in ims:
    W.paste(i, (x, 0))
    x += i.width
W.save(sys.argv[1])
