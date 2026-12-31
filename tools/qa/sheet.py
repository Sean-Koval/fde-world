"""Contact sheets of screenshots, or before and after pairs.
  python3 tools/qa/sheet.py OUT.png COLS WIDTH a.png b.png ...
  python3 tools/qa/sheet.py --pair OUT.png WIDTH BEFORE_DIR AFTER_DIR name1 name2 ...
"""
import os, sys
from PIL import Image, ImageDraw

def cell(p, w, label):
    if os.path.exists(p):
        im = Image.open(p).convert('RGB'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    else:
        im = Image.new('RGB', (w, w // 2), '#444')
    out = Image.new('RGB', (w, im.height + 16), '#111'); out.paste(im, (0, 16))
    ImageDraw.Draw(out).text((4, 2), label, fill='#fff'); return out

def grid(cells, cols, path):
    rows = [cells[i:i + cols] for i in range(0, len(cells), cols)]
    W = max(sum(c.width + 4 for c in r) for r in rows); H = sum(max(c.height for c in r) + 4 for r in rows)
    out = Image.new('RGB', (W, H), '#111'); y = 0
    for r in rows:
        x = 0
        for c in r: out.paste(c, (x, y)); x += c.width + 4
        y += max(c.height for c in r) + 4
    out.save(path); print(path, out.size)

a = sys.argv[1:]
if a[0] == '--pair':
    out, w, b, n = a[1], int(a[2]), a[3], a[4]
    grid([cell(os.path.join(d, k + '.png'), w, f'{t} {k}') for k in a[5:] for d, t in ((b, 'before'), (n, 'after'))], 2, out)
else:
    grid([cell(p, int(a[2]), os.path.basename(p)[:-4]) for p in a[3:]], int(a[1]), a[0])
