"""Turns models into what the game loads: one atlas picture per place, and game/src/world/bld3d-meta.js with each
building's size, door, sign, collision, walkable steps, sort slices and shadow boxes. All numbers are world units (px at
1x) from the frame's top left; the pictures are at 2x.

    python3 tools/art/vol/export.py            draw everything that changed (results are cached in tools/art/vol/.cache)
    python3 tools/art/vol/export.py harborview redraw just these, then pack
"""
import hashlib
import importlib
import json
import math
import os
import pickle
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

from core import render, S, BX, CY  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ASSETS = os.path.join(ROOT, 'game', 'src', 'assets')
LIGHTS_JS = os.path.join(ROOT, 'game', 'src', 'world', 'bld-lights-data.js')
META_JS = os.path.join(ROOT, 'game', 'src', 'world', 'bld3d-meta.js')
CACHE = os.path.join(HERE, '.cache')
# atlas -> the modules whose BUILDINGS go in it
SETS = {'city': ['m_financial', 'm_civic', 'm_health', 'm_insurance', 'm_legal'], 'park': ['m_park_a', 'm_park_b'], 'side': ['m_side']}


def ground_mask(m, r):
    """Which ground a person can't stand on, at one cell per world unit of the frame. Solids at street level first,
    then the stairs and landings are cut out of the big ones, then whatever stands on those is put back."""
    W, H = r['w'], r['h']
    X = r['x0'] + np.arange(W) + .5
    U = r['u1'] - (np.arange(H) + .5)
    XX, UU = np.meshgrid(X, U)

    def rect(b):
        x0, x1, y0, y1, z = b
        y = (UU - z) / CY
        x = XX - y * BX
        return (y >= y0) & (y < y1) & (x >= x0) & (x < x1)

    def disc(d):
        cx, cy, rad, z = d
        y = (UU - z) / CY
        x = XX - y * BX
        return (x - cx) ** 2 + (y - cy) ** 2 <= (rad + .4) ** 2

    big = [b for b in m.solid if min(b[1] - b[0], b[3] - b[2]) > (10 if b[4] <= .01 else 30)]
    small = [b for b in m.solid if b not in big]
    mask = np.zeros((H, W), bool)
    for b in big:
        mask |= rect(b)
    walk = np.zeros((H, W), bool)
    for poly in m.walk:
        n = len(poly)
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        s = 1 if area > 0 else -1
        q = np.ones((H, W), bool)
        for i in range(n):
            (ax, ay), (bx, by) = poly[i], poly[(i + 1) % n]
            q &= s * ((bx - ax) * (UU - ay) - (by - ay) * (XX - ax)) >= 0
        walk |= q
    mask &= ~walk
    for b in small:
        mask |= rect(b)
    for d in m.discs:
        mask |= disc(d)
    return mask, walk


def mask_rects(mask):
    """Cover the mask with few rectangles: rows are runs of solid (ends rounded out to even pixels), equal runs join up."""
    H, W = mask.shape
    rows = []
    for y in range(H):
        runs, x = [], 0
        while x < W:
            if mask[y, x]:
                a = x
                while x < W and mask[y, x]:
                    x += 1
                runs.append((a // 2 * 2, min(W, (x + 1) // 2 * 2)))
            else:
                x += 1
        rows.append(runs)
    # join rows whose ends move by a pixel or two (a wall running back at a slant) into steps up to 4 px tall
    out, openr = [], []           # open: [x0, x1, y0, last row's run]
    for y in range(H + 1):
        cur = list(rows[y]) if y < H else []
        keep = []
        for o in openr:
            m = next((c for c in cur if abs(c[0] - o[3][0]) <= 2 and abs(c[1] - o[3][1]) <= 2), None)
            same = m is not None and m == (o[0], o[1])
            if m is not None and (same or (y - o[2] < 4 and abs(m[0] - o[0]) <= 2 and abs(m[1] - o[1]) <= 2)):
                o[0], o[1], o[3] = min(o[0], m[0]), max(o[1], m[1]), m
                cur.remove(m)
                keep.append(o)
            else:
                out.append([o[0], o[2], o[1] - o[0], y - o[2]])
        openr = keep + [[c[0], c[1], y, c] for c in cur]
    return sorted(out, key=lambda q: (q[1], q[0]))


def slices(m, r, mask, walk):
    """Strips of the sprite with the line where each meets the ground: things in front of that line draw over it."""
    W, H = r['w'], r['h']
    wall = np.zeros_like(mask)
    lines = []
    for x in range(W):
        ys = np.nonzero(mask[:, x])[0]
        # the wall this column belongs to: the lowest solid run at least 4 deep (skips rails and pots)
        y = None
        if len(ys):
            runs = np.split(ys, np.nonzero(np.diff(ys) > 1)[0] + 1)
            deep = [q for q in runs if len(q) >= 6] or runs
            y = int(deep[-1][-1]) + 1
        lines.append(y)
    known = [i for i, v in enumerate(lines) if v is not None]
    if not known:
        return [[0, W, H]]
    for i in range(W):
        if lines[i] is None:
            j = min(known, key=lambda k: abs(k - i))
            lines[i] = lines[j]
    # flat fronts keep one line; a receding side wall steps every 4 px
    out = []
    a = 0
    for i in range(1, W + 1):
        if i == W or abs(lines[i] - lines[a]) > 5:
            out.append([a, i, max(lines[a:i])])
            a = i
    # join slivers to their neighbour
    k = 0
    while k < len(out) and len(out) > 1:
        if out[k][1] - out[k][0] < 3:
            j = k - 1 if k else 1
            o = out[j]
            o[0], o[1] = min(o[0], out[k][0]), max(o[1], out[k][1])
            o[2] = max(o[2], out[k][2])
            out.pop(k)
        else:
            k += 1
    return out


def describe(m, r):
    x0, u1 = r['x0'], r['u1']
    fx, fy = lambda x, y, z: x + y * BX - x0, lambda x, y, z: u1 - (z + y * CY)
    mask, walk = ground_mask(m, r)
    rects = mask_rects(mask)
    d = m.door
    meta = {'w': r['w'], 'h': r['h']}
    if d:
        tx, ty = fx(d['x'], d['y'], d['z']), fy(d['x'], d['y'], d['z'])
        # the foot of the steps under the door: follow the walkable strip down to the pavement
        sx, sy = tx, ty
        while sy < r['h'] and walk[min(r['h'] - 1, int(sy)), int(np.clip(sx, 0, r['w'] - 1))]:
            sy += 1
            sx -= BX / CY
        if sy - ty < 1:
            sx, sy = tx, ty
        sy = max(sy, ty + 1)
        # an opening standing at the pavement has its foot at the frame's bottom
        meta['door'] = {'x': round(sx, 1), 'y': round(float(max(sy, ty)), 1), 'w': d['w'], 'h': d['h']}
        meta['opening'] = {'x': round(tx - d['w'] / 2, 1), 'y': round(ty - d['h'], 1), 'w': d['w'], 'h': d['h']}
        meta['sill'] = {'x': round(tx, 1), 'y': round(ty, 1)}
    ys, xs = np.nonzero(mask)
    meta['footprint'] = {'x': int(xs.min()), 'y': int(ys.min()), 'w': int(xs.max() - xs.min() + 1), 'h': int(ys.max() - ys.min() + 1)}
    meta['solid'] = rects
    meta['walk'] = mask_rects(walk) if walk.any() else []
    meta['slices'] = slices(m, r, mask, walk)
    if m.sign:
        s = m.sign
        meta['sign'] = {'x': round(fx(s['x'], s['y'], s['z']), 1), 'y': round(fy(s['x'], s['y'], s['z']), 1), 'w': s['w'], 'h': s['h'], 'text': s['text'], 'painted': 1}
    # moving ground shadow: boxes as [x, y(depth), w, d, z0, z1] from the frame's top left at street level
    meta['cast'] = [[round(b[0] - x0, 1), round(b[2], 1), round(b[1] - b[0], 1), round(b[3] - b[2], 1), round(max(0, b[4]), 1), round(b[5], 1)] for b in m.shadows]
    meta['base'] = u1          # frame y of the street at depth 0
    if m.fx:
        meta['fx'] = [{**f, 'at': [round(f['at'][0] - x0, 1), round(u1 - f['at'][1], 1)]} for f in m.fx]
    meta['layers'] = {n: (None if s is None else round(u1 - s * CY, 1)) for n, s in m.layers.items()}
    return meta


def spill(m, r):
    """What this building throws on the ground at night: lit glass near the street, lamps, the door. Frame units:
    front: [x0, x1, y, colour, strength 0..1, height], light falls towards you from the line y between x0 and x1;
    side:  [x0, y0, x1, y1, ...] the same for the wall that runs back on the right, light falls to the right;
    lamps: [x, y, radius, colour, strength] round pools under lanterns and post lamps."""
    x0, u1 = r['x0'], r['u1']
    out = {'front': [], 'side': [], 'lamps': []}
    hexs = lambda c: '#%02x%02x%02x' % tuple(int(min(255, max(0, v)) // 17 * 17) for v in c)

    def runs(val, gap):
        xs = np.nonzero(val)[0]
        if not len(xs):
            return []
        cut = np.nonzero(np.diff(xs) > gap)[0]
        return [(int(g[0]), int(g[-1]) + 1) for g in np.split(xs, cut + 1)]

    for layer, (best, hit, emi, nor, pos) in r['depths'].items():
        shine = hit & (emi.sum(-1) > 160) & (pos[..., 2] < 32)
        for name, ax, other, pick in (('front', 0, 1, nor[..., 1] < -.75), ('side', 1, 0, nor[..., 0] > .75)):
            w = shine & pick
            if not w.any():
                continue
            planes = np.round(pos[..., other][w] / 6).astype(int)          # walls standing at different depths
            for pl in np.unique(planes):
                q = planes == pl
                a, o, z, c = pos[..., ax][w][q], pos[..., other][w][q], pos[..., 2][w][q], emi[w][q]
                lo = np.floor(a.min()); idx = (a - lo).astype(int); n = np.bincount(idx)
                for g0, g1 in runs(n > 1, 3):
                    k = (idx >= g0) & (idx < g1)
                    if k.sum() < 24 or g1 - g0 < 3:
                        continue
                    col = c[k].mean(0); z0 = float(z[k].min()); d = float(np.median(o[k]))
                    s = min(1., k.sum() / 4 / (g1 - g0) / 16) * max(.25, 1 - z0 / 34) * float(col.max()) / 255
                    a0, a1 = lo + g0, lo + g1
                    if name == 'front':
                        y = u1 - d * CY
                        out['front'].append([round(a0 + d * BX - x0, 1), round(a1 + d * BX - x0, 1), round(y, 1), hexs(col), round(s, 2), round(z0)])
                    else:
                        out['side'].append([round(d + a0 * BX - x0, 1), round(u1 - a0 * CY, 1), round(d + a1 * BX - x0, 1), round(u1 - a1 * CY, 1), hexs(col), round(s, 2), round(z0)])
    for (lx, ly, lz, lr, lc, lk) in m.lights:
        if lz < 40:
            out['lamps'].append([round(lx + ly * BX - x0, 1), round(u1 - ly * CY, 1), round(lr * 1.1), hexs(lc), round(min(1, lk) * max(.3, 1 - lz / 60), 2)])
    return {k: v for k, v in out.items() if v}


def source_hash():
    h = hashlib.sha1()
    for n in ('core.py', 'kit.py', 'faces.py'):
        h.update(open(os.path.join(HERE, n), 'rb').read())
    return h.hexdigest()


def draw(fn, modname, only=None, base=''):
    """Render one building, or take it from the cache if neither the tools nor its module changed."""
    os.makedirs(CACHE, exist_ok=True)
    import inspect
    key = hashlib.sha1((base + open(os.path.join(HERE, modname + '.py')).read()).encode()).hexdigest()[:16]
    p = os.path.join(CACHE, fn.__name__ + '.pkl')
    if os.path.exists(p) and not (only and fn.__name__ in only):
        with open(p, 'rb') as f:
            k, v = pickle.load(f)
        if k == key:
            return v
    m = fn()
    r = render(m)
    bare = turning(m, r) if getattr(m, 'turning', None) else {}
    meta = describe(m, r)
    v = dict(name=m.name, meta=meta, spill=spill(m, r), day=r['day'], lit=r['lit'], snow=r['snow'], bare=bare)
    with open(p, 'wb') as f:
        pickle.dump((key, v), f)
    print('  drew', m.name, f"{r['w']}x{r['h']}", 'solid', len(meta['solid']), 'slices', len(meta['slices']), flush=True)
    return v


def turning(m, r):
    """A drum with something turning in it (world/helix.js draws that): its glass once more with nothing inside, cut to
    what shows of it, and the numbers to wrap a pattern round it. At night only the moving one shines."""
    t = m.turning
    sid, q = t['prim']['sid'], t['drum']
    face, t['prim']['tex'] = t['prim']['tex'], t['bare']
    b = render(m)
    t['prim']['tex'] = face
    r['lit'] = b['lit']
    row = (q['zt'] - r['pos'][..., 2]) * S
    show = r['hit'] & (r['ids'] == sid) & (row >= q['top']) & (row < q['bottom'])
    pic = b['day']['main'].copy()
    pic[~show] = 0
    x, y, cut = trim(pic)
    at = (r['x0'] + x / S, r['u1'] - y / S)
    m.fx.append(dict(type='helix', at=at, size=[cut.shape[1], cut.shape[0]], drum={**q, 'bx': BX, 'cyk': CY, 'x0': at[0], 'u1': at[1]}))
    return {'main': pic}


def _job(a):
    modname, fname, only, base = a
    mod = importlib.import_module(modname)
    fn = next(f for f in mod.BUILDINGS if f.__name__ == fname)
    return draw(fn, modname, only, base)


def trim(a):
    ys, xs = np.nonzero(a[..., 3])
    if not len(ys):
        return None
    x0, x1, y0, y1 = xs.min() // 2 * 2, (xs.max() // 2 + 1) * 2, ys.min() // 2 * 2, (ys.max() // 2 + 1) * 2
    return int(x0), int(y0), a[y0:y1, x0:x1]


def pack(items, width):
    """Shelf packing, tallest first."""
    items = sorted(items, key=lambda i: (-i[1].shape[0], -i[1].shape[1]))
    x = y = row = 0
    rects = {}
    for name, a in items:
        h, w = a.shape[:2]
        if x + w > width:
            x, y, row = 0, y + row + 2, 0
        rects[name] = (x, y, w, h)
        x += w + 2
        row = max(row, h)
    out = np.zeros(((y + row + 3) // 4 * 4, width, 4), np.uint8)
    for name, a in items:
        x, y, w, h = rects[name]
        out[y:y + h, x:x + w] = a
    return out, rects


def main():
    only = set(sys.argv[1:])
    base = source_hash()
    jobs = []
    # m_legal draws with helpers from m_insurance: a change there redraws it too
    dep = {'m_legal': 'm_insurance'}
    for st, mods in SETS.items():
        for mn in mods:
            if not os.path.exists(os.path.join(HERE, mn + '.py')):
                continue
            mod = importlib.import_module(mn)
            jobs += [(st, (mn, f.__name__, only, base + (hashlib.sha1(open(os.path.join(HERE, dep[mn] + '.py'), 'rb').read()).hexdigest() if mn in dep else ''))) for f in mod.BUILDINGS]
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(max_workers=max(1, (os.cpu_count() or 2) - 1)) as ex:
        res = list(ex.map(_job, [j for _, j in jobs]))
    all_meta = {}
    sizes = []
    for st in SETS:
        items = []
        for (s, _), v in zip(jobs, res):
            if s != st:
                continue
            meta = dict(v['meta'])
            meta['atlas'] = st
            fr = {}
            for kind in ('day', 'lit', 'snow', 'bare'):
                for layer, a in v.get(kind, {}).items():
                    t = trim(a)
                    if t is None:
                        continue
                    nm = f"{v['name']}|{kind}|{layer}"
                    items.append((nm, t[2]))
                    fr[f'{kind}:{layer}'] = (nm, t[0], t[1])
            meta['_fr'] = fr
            all_meta[v['name']] = meta
        if not items:
            continue
        sheet, rects = pack(items, 2048)
        p = os.path.join(ASSETS, f'bld_{st}.png')
        Image.fromarray(sheet).save(p, optimize=True)
        sizes.append((st, sheet.shape[1], sheet.shape[0], os.path.getsize(p)))
        for n, meta in all_meta.items():
            if meta['atlas'] != st:
                continue
            # frames: kind:layer -> [atlas x, y, w, h (art px), offset x, y in the building's frame (art px)]
            meta['frames'] = {k: [*rects[nm], ox, oy] for k, (nm, ox, oy) in meta.pop('_fr').items()}
    with open(META_JS, 'w') as f:
        f.write('// Generated by tools/art/vol/export.py from the building models in tools/art/vol/m_*.py. Do not edit by hand.\n')
        f.write('export const BLD = {\n')
        for n, meta in all_meta.items():
            f.write(f'  {n}: {json.dumps(meta, separators=(",", ":"))},\n')
        f.write('};\n')
    with open(LIGHTS_JS, 'w') as f:
        f.write('// Generated by tools/art/vol/export.py: the light each building throws on the ground at night. Use world/bldlights.js.\n')
        f.write('export const SPILL = {\n')
        for v in res:
            f.write(f'  {v["name"]}: {json.dumps(v["spill"], separators=(",", ":"))},\n')
        f.write('};\n')
    for s in sizes:
        print('bld_%s.png %dx%d %.0f KB' % (s[0], s[1], s[2], s[3] / 1024))


if __name__ == '__main__':
    main()
