import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
import importlib
from core import render
def comp(r, mode='day'):
    im = None
    for layer in r['day']:
        d = Image.fromarray(r['day'][layer])
        if mode == 'snow': d.alpha_composite(Image.fromarray(r['snow'][layer]))
        im = d if im is None else (im.alpha_composite(d) or im)
    if mode == 'night':
        a = np.asarray(im).astype(float); a[..., :3] *= np.array([.30, .32, .55])
        for layer in r['lit']: a[..., :3] = np.clip(a[..., :3] + r['lit'][layer][..., :3] * (a[..., 3:] > 0), 0, 255)
        im = Image.fromarray(a.astype(np.uint8))
    return im
if __name__ == '__main__':
    mod = importlib.import_module(sys.argv[1]); names = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'all' else None
    out = sys.argv[3] if len(sys.argv) > 3 else '/tmp/vol.png'; modes = (sys.argv[4] if len(sys.argv) > 4 else 'day,night,snow').split(',')
    k = int(sys.argv[5]) if len(sys.argv) > 5 else 2
    fns = [f for f in (getattr(mod, 'SAMPLES', None) or getattr(mod, 'BUILDINGS')) if not names or f.__name__ in names]
    rows = []
    for f in fns:
        t = time.time(); m = f(); t1 = time.time(); r = render(m); print(f.__name__, 'units', r['w'], 'x', r['h'], 'prims', len(m.prims), 'boxes', len(m.boxes), 'build %.1fs render %.1fs' % (t1 - t, time.time() - t1))
        rows.append([comp(r, q) for q in modes])
    cw = max(i.width for r in rows for i in r) + 16
    horiz = len(modes) == 1
    if horiz: rows = [[r[0] for r in rows]]
    hh = [max(i.height for i in r) + 16 for r in rows]
    O = Image.new('RGBA', (cw * max(len(r) for r in rows), sum(hh)), (106, 168, 79, 255))
    y = 0
    for r, h in zip(rows, hh):
        for i, im in enumerate(r): O.alpha_composite(im, (i * cw + 8, y + h - 8 - im.height))
        y += h
    O = O.resize((O.width * k, O.height * k), 0); O.convert('RGB').save(out)
