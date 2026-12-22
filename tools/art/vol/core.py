"""Volumes: a small 3D renderer that draws pixel art.

A building is a model made of boxes, slopes, cylinders and domes. Every flat face carries a hand-painted canvas at the
game's 2x density (2 art pixels per world unit), and one projection turns the model into a sprite:

    screen x = x + y * BX        x runs right, y runs back (away from the viewer), z runs up, all in world units
    screen up = z + y * CY       so you see the front, the roof and the right-hand wall of everything

Fronts are drawn 1:1. A roof canvas is painted at its foreshortened size (1 art px per unit of depth) and a side wall
at half a pixel per unit, so painted pixels land on screen pixels and nothing is resampled.

The same model gives everything the game needs, so none of it can drift from the picture:
  * the day sprite (sunlight from the front left, cast shadows, contact shade, selective outlines)
  * the night overlay (lit panes, lamps and the light they throw on the walls round them)
  * the snow overlay (whatever faces up)
  * the ground it stands on: solid rectangles for collision, the stairs and paths you can walk on, the door
  * the slices the game sorts by (each strip of the sprite at the line where it meets the ground)
  * the boxes that cast the moving ground shadow
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pix import Canvas, RGB, Rng, hash2, col  # noqa: E402,F401

S = 2            # art pixels per world unit
BX, CY = 0.25, 0.5
SUN = np.array([-0.52, -0.50, 0.69])
SUN = SUN / np.linalg.norm(SUN)

SHADE = np.array([0.60, 0.61, 0.76])       # a face turned from the sun, or in cast shadow
TOPLIT = np.array([1.06, 1.05, 1.0])
EMIT = {
    'win': (250, 205, 120), 'warm': (250, 190, 96), 'cool': (170, 214, 236), 'door': (255, 214, 130), 'shop': (255, 226, 160),
    'screen': (110, 190, 230), 'green': (110, 220, 160), 'red': (240, 90, 70), 'dim': (150, 112, 74), 'sign': (250, 232, 180), 'lamp': (255, 236, 180),
}


class Face(Canvas):
    """A canvas for one face, sized in art pixels, that also remembers which rectangles glow at night."""

    def __init__(self, w, h, fill=None):
        super().__init__(int(round(w)), int(round(h)))
        self.glows = []       # (x, y, w, h, kind, strength)
        self.panes = self.glows
        if fill:
            self.rect(0, 0, self.w, self.h, fill)

    def glow(self, x, y, w, h, kind='win', k=1.0):
        self.glows.append((x, y, w, h, kind, k))

    def arrays(self):
        rgba = np.asarray(self.im, dtype=np.uint8)
        em = np.zeros((self.h, self.w, 3), dtype=np.float32)
        for g in self.glows:
            x, y, w, h, kind = g[:5]
            k = g[5] if len(g) > 5 else 1.0
            c = np.array(EMIT.get(kind, EMIT['win']), dtype=np.float32) * k
            x0, y0, x1, y1 = max(0, x), max(0, y), min(self.w, x + w), min(self.h, y + h)
            if x1 > x0 and y1 > y0:
                em[y0:y1, x0:x1] = c
        return rgba, em


def front_face(w, h, fill=None):
    return Face(w * S, h * S, fill)


def side_face(depth, h, fill=None):
    return Face(max(1, depth * S * BX), h * S, fill)


def top_face(w, depth, fill=None):
    return Face(w * S, max(1, depth * S * CY), fill)


class Model:
    def __init__(self, name):
        self.name = name
        self.prims = []        # callables that yield fragments
        self.pts = []          # projected extreme points, for the frame size
        self.boxes = []        # shadow casters inside the picture (x0,x1,y0,y1,z0,z1)
        self.shadows = []      # ground shadow casters handed to the game
        self.solid = []        # ground footprints that block (x0,x1,y0,y1,z)
        self.discs = []        # round footprints that block (x, y, r, z)
        self.walk = []         # stairs, ramps and landings: screen polygons you may walk on
        self.lights = []       # (x,y,z,r,rgb,k)
        self.door = None       # (x, y, z, w, h)
        self.sign = None
        self.fx = []
        self.layer = 'main'    # 'main' or the name of a layer with its own sort line
        self.layers = {'main': None}
        self._sid = 0

    # ------------------------------------------------------------ geometry
    @staticmethod
    def proj(x, y, z):
        return x + y * BX, z + y * CY

    def _pt(self, *ps):
        for p in ps:
            self.pts.append(self.proj(*p))

    def sid(self):
        self._sid += 1
        return self._sid

    def quad(self, O, Eu, Ev, tex, n, sid=None, tri=False, bias=0.0, unlit=False):
        """A flat face: corner O, edges Eu (texture x) and Ev (texture up). tex is a Face or a palette colour."""
        O, Eu, Ev = (np.array(v, dtype=float) for v in (O, Eu, Ev))
        n = np.array(n, dtype=float)
        n = n / np.linalg.norm(n)
        if isinstance(tex, (str, tuple)):
            f = Face(1, 1, tex)
            tex = f
        self._pt(O, O + Eu, O + Ev, O + Eu + Ev) if not tri else self._pt(O, O + Eu, O + Ev)
        self.prims.append(dict(kind='quad', O=O, Eu=Eu, Ev=Ev, tex=tex, n=n, sid=sid or self.sid(), tri=tri, bias=bias,
                               layer=self.layer, unlit=unlit))

    def front(self, x0, z0, y, tex, w=None, h=None, sid=None, bias=0.0, unlit=False):
        """A canvas standing at depth y facing the viewer, its lower left corner at (x0, z0)."""
        w = tex.w / S if w is None else w
        h = tex.h / S if h is None else h
        self.quad((x0, y, z0), (w, 0, 0), (0, 0, h), tex, (0, -1, 0), sid, bias=bias, unlit=unlit)

    def side(self, x, y0, y1, z0, z1, tex, sid=None, bias=0.0):
        self.quad((x, y0, z0), (0, y1 - y0, 0), (0, 0, z1 - z0), tex, (1, 0, 0), sid, bias=bias)

    def top(self, x0, x1, y0, y1, z, tex, sid=None, bias=0.0):
        self.quad((x0, y0, z), (x1 - x0, 0, 0), (0, y1 - y0, 0), tex, (0, 0, 1), sid, bias=bias)

    def box(self, x0, x1, y0, y1, z0, z1, front='s3', side=None, top=None, solid=None, cast=True, ground=None, sid=None, bias=0.0):
        """A block. front/side/top are Faces (front_face/side_face/top_face sized) or colours.
        solid: blocks walking (default: anything standing on the ground and taller than a kerb).
        ground: casts the game's moving ground shadow (default: anything tall)."""
        sid = sid or self.sid()
        side = side if side is not None else front
        top = top if top is not None else (front if isinstance(front, (str, tuple)) else 's3')
        if side is not False:
            self.side(x1, y0, y1, z0, z1, side, sid, bias)
        if top is not False:
            self.top(x0, x1, y0, y1, z1, top, sid, bias)
        if front is not False:
            self.quad((x0, y0, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), front, (0, -1, 0), sid, bias=bias)
        if cast:
            self.boxes.append((x0, x1, y0, y1, z0, z1))
        if solid or (solid is None and z0 <= 0.01 and z1 > 3):
            self.solid.append((x0, x1, y0, y1, z0))
        if ground or (ground is None and z1 - z0 > 10 and (x1 - x0) > 5 and (y1 - y0) > 5):
            self.shadows.append((x0, x1, y0, y1, z0, z1))
        return sid

    def cast(self, x0, x1, y0, y1, z0, z1, ground=False):
        """A shape that only casts shade (a stand-in for a sloped roof)."""
        self.boxes.append((x0, x1, y0, y1, z0, z1))
        if ground:
            self.shadows.append((x0, x1, y0, y1, z0, z1))

    def cylinder(self, cx, cy, r, z0, z1, tex='s3', top='s4', solid=None, cast=True, ground=None, ry=None, sid=None):
        """An upright cylinder. tex: Face 4r px wide (x position across the front) or a colour."""
        ry = ry or r
        sid = sid or self.sid()
        self._pt((cx - r, cy - ry, z0), (cx + r, cy + ry, z0), (cx - r, cy + ry, z1), (cx + r, cy + ry, z1), (cx, cy - ry, z0), (cx + r, cy, z0))
        if isinstance(tex, (str, tuple)):
            tex = Face(1, 1, tex)
        self.prims.append(dict(kind='cyl', c=(cx, cy), r=r, ry=ry, z=(z0, z1), tex=tex, sid=sid, layer=self.layer))
        if top:
            t = top if not isinstance(top, (str, tuple)) else Face(1, 1, top)
            self.prims.append(dict(kind='disc', c=(cx, cy), r=r, ry=ry, z=z1, tex=t, sid=sid, layer=self.layer))
        k = 0.8
        if cast:
            self.boxes.append((cx - r * k, cx + r * k, cy - ry * k, cy + ry * k, z0, z1))
        if solid or (solid is None and z0 <= 0.01 and z1 > 3):
            self.discs.append((cx, cy, r, z0))
        if ground or (ground is None and z1 - z0 > 12 and r > 3):
            self.shadows.append((cx - r * k, cx + r * k, cy - ry * k, cy + ry * k, z0, z1))

    def dome(self, cx, cy, r, z0, h, tex='t2', ry=None, half=True, cast=True, bands=True, leafy=False, sid=None, ground=None):
        """Half an ellipsoid (or a whole one with half=False: z0 is then its middle)."""
        ry = ry or r
        sid = sid or self.sid()
        self._pt((cx - r, cy - ry, z0), (cx + r, cy + ry, z0), (cx, cy, z0 + h), (cx + r, cy, z0 + h), (cx - r, cy, z0 - (0 if half else h)), (cx, cy - ry, z0 - (0 if half else h)))
        if isinstance(tex, (str, tuple)):
            tex = Face(1, 1, tex)
        self.prims.append(dict(kind='dome', c=(cx, cy, z0), r=r, ry=ry, h=h, tex=tex, half=half, sid=sid, layer=self.layer, leafy=leafy))
        if cast:
            k = 0.62
            self.boxes.append((cx - r * k, cx + r * k, cy - ry * k, cy + ry * k, z0 - (0 if half else h * k), z0 + h * k))
        if ground:
            self.shadows.append((cx - r * .7, cx + r * .7, cy - ry * .7, cy + ry * .7, z0, z0 + h * .8))

    def cone(self, cx, cy, r, z0, z1, tex='u1', cast=True, sid=None, ground=None):
        sid = sid or self.sid()
        self._pt((cx - r, cy, z0), (cx + r, cy, z0), (cx, cy - r, z0), (cx, cy, z1), (cx, cy + r, z0))
        if isinstance(tex, (str, tuple)):
            tex = Face(1, 1, tex)
        self.prims.append(dict(kind='cone', c=(cx, cy), r=r, z=(z0, z1), tex=tex, sid=sid, layer=self.layer))
        if cast:
            for i in range(4):
                k = (1 - (i + .5) / 4) * .75
                self.cast(cx - r * k, cx + r * k, cy - r * k, cy + r * k, z0 + (z1 - z0) * i / 4, z0 + (z1 - z0) * (i + 1) / 4, ground=bool(ground) and i < 3)

    # roofs ---------------------------------------------------------------
    def slope_px(self, run, rise):
        """Art px tall that a front slope of this run and rise appears."""
        return (rise + run * CY) * S

    def roof_front(self, x0, x1, y0, y1, z0, z1, tex, inset0=0.0, inset1=0.0, sid=None):
        """A roof plane rising away from you from (y0, z0) to (y1, z1). inset0/1: hips cut from the left/right top corners.
        tex: Face (x1-x0)*S wide and slope_px tall; the hip cuts are taken out of it."""
        t = tex
        if (inset0 or inset1) and isinstance(tex, Face):
            for r in range(t.h):
                v = 1 - (r + .5) / t.h
                a, b = int(round(inset0 * v * S)), int(round(inset1 * v * S))
                for c in list(range(0, a)) + list(range(t.w - b, t.w)):
                    t.set(c, r, None)
        n = (0, -(z1 - z0), (y1 - y0))
        self.quad((x0, y0, z0), (x1 - x0, 0, 0), (0, y1 - y0, z1 - z0), t, n, sid)
        m = 5
        for i in range(m):
            f0, f1 = i / m, (i + 1) / m
            ins0, ins1 = inset0 * f0, inset1 * f0
            self.cast(x0 + ins0, x1 - ins1, y0 + (y1 - y0) * f0 + .4, y1, z0 + (z1 - z0) * f0 - (z1 - z0) / m, z0 + (z1 - z0) * f0 - .4, ground=i == m - 2)

    def roof_right(self, x0, x1, y0, y1, z0, z1, tex='s1', hip0=0.0, hip1=0.0, sid=None):
        """A roof plane facing right: its ridge at x0 height z1, its eave at x1 height z0. hip0/hip1: how far the ridge
        end is pulled in from the front / back."""
        n = ((z1 - z0), 0, (x1 - x0))
        self.poly([(x1, y0, z0), (x1, y1, z0), (x0, y1 - hip1, z1), (x0, y0 + hip0, z1)], tex, n, sid)

    def roof_left(self, x0, x1, y0, y1, z0, z1, tex='s2', hip0=0.0, hip1=0.0, sid=None):
        """A roof plane facing left: eave at x0 height z0, ridge at x1 height z1 (seen when it is not too steep)."""
        n = (-(z1 - z0), 0, (x1 - x0))
        self.poly([(x0, y0, z0), (x0, y1, z0), (x1, y1 - hip1, z1), (x1, y0 + hip0, z1)], tex, n, sid)

    def poly(self, pts, tex, n, sid=None, rows=None):
        """A flat polygon. tex: a colour, or f(u, d, x, y, z) -> (N,3) uint8 with u along the first edge and d up from it."""
        pts = [np.array(p, dtype=float) for p in pts]
        n = np.array(n, dtype=float)
        n = n / np.linalg.norm(n)
        self._pt(*pts)
        self.prims.append(dict(kind='poly', pts=pts, tex=tex, n=n, sid=sid or self.sid(), layer=self.layer))

    # ------------------------------------------------------------ ground
    def walkable(self, pts):
        """Screen polygon given as model points [(x,y,z)...]: stairs, ramps, landings, porches."""
        self.walk.append([self.proj(*p) for p in pts])

    def light(self, x, y, z, r=18, kind='lamp', k=0.8):
        self.lights.append((x, y, z, r, np.array(EMIT[kind], dtype=float), k))

    def begin_layer(self, name, sort_y):
        """Things that stand in front of the building with room to walk behind them (a canopy on posts)."""
        self.layer = name
        self.layers[name] = sort_y

    def end_layer(self):
        self.layer = 'main'


# ------------------------------------------------------------------ render ---
def _raster(p, X, U):
    """Fragments of one primitive over the pixel grid: mask, y (depth), xyz, rgb, normal, emission."""
    k = p['kind']
    shape = X.shape
    if k == 'quad':
        O, Eu, Ev = p['O'], p['Eu'], p['Ev']
        a, b = Eu[0] + Eu[1] * BX, Ev[0] + Ev[1] * BX
        c, d = Eu[2] + Eu[1] * CY, Ev[2] + Ev[1] * CY
        det = a * d - b * c
        if abs(det) < 1e-9:
            return None
        px, pu = X - (O[0] + O[1] * BX), U - (O[2] + O[1] * CY)
        u, v = (px * d - pu * b) / det, (pu * a - px * c) / det
        m = (u >= 0) & (u < 1) & (v >= 0) & (v < 1)
        if p['tri']:
            m &= (u + v) <= 1
        if not m.any():
            return None
        y = O[1] + u * Eu[1] + v * Ev[1]
        z = O[2] + u * Eu[2] + v * Ev[2]
        x = O[0] + u * Eu[0] + v * Ev[0]
        rgba, em = p['tex'].arrays()
        th, tw = rgba.shape[:2]
        ci = np.clip((u * tw + 1e-6).astype(int), 0, tw - 1)
        ri = np.clip(((1 - v) * th - 1e-6).astype(int), 0, th - 1)
        px4 = rgba[ri, ci]
        m &= px4[..., 3] > 127
        n = np.broadcast_to(p['n'], shape + (3,))
        return m, x, y, z, px4[..., :3].astype(float), n, em[ri, ci]
    if k == 'poly':
        pts, n = p['pts'], p['n']
        # solve the plane for y: n.(x,y,z) = d with x = X - BX*y, z = U - CY*y
        d0 = float(np.dot(n, pts[0]))
        den = n[1] - n[0] * BX - n[2] * CY
        if abs(den) < 1e-9:
            return None
        y = (d0 - n[0] * X - n[2] * U) / den
        x, z = X - BX * y, U - CY * y
        sp = [Model.proj(*q) for q in pts]
        m = np.ones(shape, bool)
        area = sum(sp[i][0] * sp[(i + 1) % len(sp)][1] - sp[(i + 1) % len(sp)][0] * sp[i][1] for i in range(len(sp)))
        s = 1 if area > 0 else -1
        if abs(area) < 1e-6:
            return None
        for i in range(len(sp)):
            (ax, ay), (bx, by) = sp[i], sp[(i + 1) % len(sp)]
            m &= s * ((bx - ax) * (U - ay) - (by - ay) * (X - ax)) >= 0
        if not m.any():
            return None
        t = p['tex']
        if isinstance(t, (str, tuple)):
            rgb = np.broadcast_to(np.array(col(t)[:3], dtype=float), shape + (3,)).copy()
            em = np.zeros(shape + (3,))
        else:
            e = pts[1] - pts[0]
            L = np.linalg.norm(e)
            e = e / L
            up = np.cross(n, e)
            if up[2] < 0:
                up = -up
            uu = (x - pts[0][0]) * e[0] + (y - pts[0][1]) * e[1] + (z - pts[0][2]) * e[2]
            dd = (x - pts[0][0]) * up[0] + (y - pts[0][1]) * up[1] + (z - pts[0][2]) * up[2]
            rgb = np.asarray(t(uu, dd, x, y, z), dtype=float)
            em = np.zeros(shape + (3,))
        return m, x, y, z, rgb, np.broadcast_to(n, shape + (3,)), em
    if k == 'disc':
        cx, cy = p['c']
        y = (U - p['z']) / CY
        x = X - BX * y
        q = ((x - cx) / p['r']) ** 2 + ((y - cy) / p['ry']) ** 2
        m = q <= 1
        rgba, em = p['tex'].arrays()
        th, tw = rgba.shape[:2]
        ci = np.clip(((x - cx + p['r']) / (2 * p['r']) * tw).astype(int), 0, tw - 1)
        ri = np.clip(((1 - (y - cy + p['ry']) / (2 * p['ry'])) * th).astype(int), 0, th - 1)
        return m, x, y, np.full(shape, float(p['z'])), rgba[ri, ci][..., :3].astype(float), np.broadcast_to(np.array([0., 0., 1.]), shape + (3,)), em[ri, ci]
    if k == 'cyl':
        cx, cy = p['c']
        r, ry = p['r'], p['ry']
        # ((X - BX y - cx)/r)^2 + ((y - cy)/ry)^2 = 1, nearest root
        A = (BX / r) ** 2 + (1 / ry) ** 2
        B = -2 * (X - cx) * BX / r ** 2 - 2 * cy / ry ** 2
        C = ((X - cx) / r) ** 2 + (cy / ry) ** 2 - 1
        D = B * B - 4 * A * C
        ok = D >= 0
        y = (-B - np.sqrt(np.maximum(D, 0))) / (2 * A)
        x, z = X - BX * y, U - CY * y
        m = ok & (z >= p['z'][0]) & (z < p['z'][1])
        if not m.any():
            return None
        n = np.stack([(x - cx) / r ** 2, (y - cy) / ry ** 2, np.zeros(shape)], -1)
        n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
        rgba, em = p['tex'].arrays()
        th, tw = rgba.shape[:2]
        # texture x runs across the visible front, from the left silhouette to the right one
        half = math.sqrt(r * r + (BX * ry) ** 2)
        ci = np.clip(((X - (cx + BX * cy) + half) / (2 * half) * tw).astype(int), 0, tw - 1)
        ri = np.clip(((p['z'][1] - z) / (p['z'][1] - p['z'][0]) * th - 1e-6).astype(int), 0, th - 1)
        px4 = rgba[ri, ci]
        m &= px4[..., 3] > 127
        return m, x, y, z, px4[..., :3].astype(float), n, em[ri, ci]
    if k == 'cone':
        cx, cy = p['c']
        r, (z0, z1) = p['r'], p['z']
        H = z1 - z0
        # radius at z: r (z1 - z)/H; x = X - BX y; z = U - CY y
        a0, a1 = (z1 - U) * r / H, CY * r / H      # rad = a0 + a1 y
        A = BX ** 2 + 1 - a1 ** 2
        B = -2 * (X - cx) * BX - 2 * cy - 2 * a0 * a1
        C = (X - cx) ** 2 + cy ** 2 - a0 ** 2
        D = B * B - 4 * A * C
        ok = D >= 0
        y = (-B - np.sqrt(np.maximum(D, 0))) / (2 * A)
        x, z = X - BX * y, U - CY * y
        m = ok & (z >= z0) & (z <= z1)
        if not m.any():
            return None
        rad = np.maximum((z1 - z) * r / H, 1e-6)
        n = np.stack([(x - cx) / rad, (y - cy) / rad, np.full(shape, r / H)], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        rgba, em = p['tex'].arrays()
        th, tw = rgba.shape[:2]
        ci = np.clip(((x - cx) / rad * .5 + .5) * tw, 0, tw - 1).astype(int)
        ri = np.clip((z1 - z) / H * th, 0, th - 1).astype(int)
        return m, x, y, z, rgba[ri, ci][..., :3].astype(float), n, em[ri, ci]
    if k == 'dome':
        cx, cy, cz = p['c']
        r, ry, h = p['r'], p['ry'], p['h']
        A = (BX / r) ** 2 + (1 / ry) ** 2 + (CY / h) ** 2
        B = -2 * (X - cx) * BX / r ** 2 - 2 * cy / ry ** 2 - 2 * (U - cz) * CY / h ** 2
        C = ((X - cx) / r) ** 2 + (cy / ry) ** 2 + ((U - cz) / h) ** 2 - 1
        D = B * B - 4 * A * C
        ok = D >= 0
        y = (-B - np.sqrt(np.maximum(D, 0))) / (2 * A)
        x, z = X - BX * y, U - CY * y
        m = ok & ((z >= cz) if p['half'] else True)
        if not m.any():
            return None
        n = np.stack([(x - cx) / r ** 2, (y - cy) / ry ** 2, (z - cz) / h ** 2], -1)
        n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
        rgba, em = p['tex'].arrays()
        th, tw = rgba.shape[:2]
        ci = np.clip(((x - cx) / r * .5 + .5) * tw, 0, tw - 1).astype(int)
        ri = np.clip((1 - (z - cz) / h) * th, 0, th - 1).astype(int)
        return m, x, y, z, rgba[ri, ci][..., :3].astype(float), n, em[ri, ci]
    raise ValueError(k)


def _occluded(P, d, boxes, tmax=1e9):
    """For points P (N,3): does the ray P + t d (0 < t < tmax) meet any box?"""
    out = np.zeros(len(P), bool)
    inv = 1.0 / np.where(np.abs(d) < 1e-9, 1e-9, d)
    for b in boxes:
        t0 = (np.array([b[0], b[2], b[4]]) - P) * inv
        t1 = (np.array([b[1], b[3], b[5]]) - P) * inv
        lo = np.minimum(t0, t1).max(1)
        hi = np.maximum(t0, t1).min(1)
        out |= (hi > np.maximum(lo, 0.02)) & (lo > -1e-6) & (lo < tmax)
    return out


AO_DIRS = [np.array(v, dtype=float) / np.linalg.norm(v) for v in
           [(-1, -.6, .5), (1, -.6, .5), (0, -1, .35), (0, -.8, 1.2), (-.7, -.5, 1.2), (.7, -.5, 1.2), (1, .3, .6), (0, .2, 1), (0, -1, -.5)]]


def render(model, ao=True):
    """Draw a model. Returns dict(day, lit, snow: {layer: RGBA uint8}, origin=(ox, oy) in art px, w, h)."""
    xs = [p[0] for p in model.pts]
    us = [p[1] for p in model.pts]
    x0, x1 = math.floor(min(xs) + 1e-6), math.ceil(max(xs) - 1e-6)
    u0, u1 = math.floor(min(us) + 1e-6), math.ceil(max(us) - 1e-6)
    W, H = (x1 - x0) * S, (u1 - u0) * S
    X, U = np.meshgrid(x0 + (np.arange(W) + .5) / S, u1 - (np.arange(H) + .5) / S)
    res = {'x0': x0, 'u1': u1, 'w': x1 - x0, 'h': u1 - u0, 'day': {}, 'lit': {}, 'snow': {}}
    depths = {}
    for layer in model.layers:
        best = np.full((H, W), 1e9)
        rgb = np.zeros((H, W, 3))
        nor = np.zeros((H, W, 3))
        pos = np.zeros((H, W, 3))
        emi = np.zeros((H, W, 3))
        ids = np.zeros((H, W), int)
        unl = np.zeros((H, W), bool)
        for p in model.prims:
            if p['layer'] != layer:
                continue
            f = _raster(p, X, U)
            if f is None:
                continue
            m, x, y, z, c, n, e = f
            yy = y - p.get('bias', 0.0)
            w = m & (yy <= best + 1e-4)
            best[w] = yy[w]
            rgb[w], nor[w], emi[w] = c[w], n[w], e[w]
            pos[w] = np.stack([x[w], y[w], z[w]], -1)
            ids[w] = p['sid']
            unl[w] = p.get('unlit', False)
        hit = best < 1e8
        P, N = pos[hit], nor[hit]
        lum = (N * SUN).sum(1)
        # faces painted as they look in the sun; round shapes shade in bands
        flat = np.abs(N).max(1) > 0.999
        fac = np.ones((len(P), 3))
        band = np.clip(np.floor((lum + .15) * 5.2) / 5.2, 0, 1)
        curved = SHADE + (np.array([1.16, 1.13, 1.04]) - SHADE) * np.clip(band / .82, 0, 1)[:, None]
        slope = SHADE + (TOPLIT - SHADE) * np.clip(lum / .5, 0, 1)[:, None]
        is_curved = np.isin(ids[hit], [p['sid'] for p in model.prims if p['kind'] in ('cyl', 'dome', 'cone')])
        fac = np.where((~flat)[:, None], slope, fac)
        fac = np.where((flat & (N[:, 0] > .9))[:, None], SHADE, fac)
        fac = np.where((flat & (N[:, 2] > .9))[:, None], TOPLIT, fac)
        fac = np.where(is_curved[:, None] & (N[:, 2] < .999)[:, None], curved, fac)
        Q = P + N * .35
        lit_side = lum > .03
        sh = np.zeros(len(P), bool)
        sh[lit_side] = _occluded(Q[lit_side], SUN, model.boxes)
        fac = np.where(sh[:, None], np.minimum(fac, SHADE * np.where(N[:, 2:3] > .9, 1.08, 1.06)), fac)
        if ao:
            acc = np.zeros(len(P))
            cnt = np.zeros(len(P))
            for d in AO_DIRS:
                fr = (N * d).sum(1)
                use = fr > .15
                cnt += use * fr
                o = np.zeros(len(P), bool)
                o[use] = _occluded(Q[use], d, model.boxes, 9.0)
                acc += o * fr
            occ = acc / np.maximum(cnt, 1e-6)
            occ = np.where(P[:, 2] < 2.2, np.maximum(occ, np.where(N[:, 2] > .9, 0, .5)), occ)
            occ = np.floor(np.clip(occ, 0, 1) * 3.4) / 3
            fac = fac * (1 - np.array([.24, .23, .15]) * np.minimum(occ, 1)[:, None])
        ul = unl[hit]
        fac[ul] = 1
        out = np.zeros((H, W, 3))
        out[hit] = np.clip(rgb[hit] * fac, 0, 255)
        # ---- edges: silhouette, steps in depth, and a light line where a front meets the sky or its own side wall
        def nb(a, dy, dx, fill):
            r = np.full_like(a, fill)
            ys, yd = (slice(max(0, -dy), H - max(0, dy)), slice(max(0, dy), H - max(0, -dy)))
            xs_, xd = (slice(max(0, -dx), W - max(0, dx)), slice(max(0, dx), W - max(0, -dx)))
            r[ys, xs_] = a[yd, xd]
            return r
        far = np.where(hit, best, 1e6)
        dark = np.ones((H, W))
        isf = nor[..., 1] < -.9
        thin = 0
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            q = nb(far, dy, dx, 1e6)
            bg = hit & (q > 1e5)
            dark = np.where(bg, np.minimum(dark, .42), dark)
            other = nb(ids, dy, dx, 0) != ids
            step = hit & other & (q < 1e5) & (q - best > 5.0)
            dark = np.where(step, np.minimum(dark, .70), dark)
        light = np.ones((H, W))
        r_n = nb(nor[..., 0], 0, 1, 0)
        light = np.where(hit & isf & (r_n > .9) & (nb(ids, 0, 1, 0) == ids), 1.10, light)
        u_n = nb(nor[..., 2], -1, 0, 0)
        light = np.where(hit & isf & (u_n > .9) & (nb(ids, -1, 0, 0) == ids), 1.12, light)
        tint = np.array([1.0, .97, 1.10])
        e = out * dark[..., None] * np.where(dark[..., None] < 1, tint, 1) * light[..., None]
        out = np.where((dark < 1)[..., None] | (light > 1)[..., None], np.clip(e, 0, 255), out)
        day = np.zeros((H, W, 4), np.uint8)
        day[..., :3] = np.minimum(np.round(out / 3) * 3, 255)
        day[..., 3] = np.where(hit, 255, 0)
        res['day'][layer] = day
        # ---- night: what glows, and what the lamps light
        gl = emi.copy()
        add = np.zeros((len(P), 3))
        for (lx, ly, lz, lr, lc, lk) in model.lights:
            v = np.array([lx, ly, lz]) - P
            dist = np.linalg.norm(v, axis=1)
            fall = np.clip(1 - dist / lr, 0, 1)
            face = np.clip((v * N).sum(1) / np.maximum(dist, 1e-6) + .25, 0, 1)
            s = np.floor(fall * fall * face * 12) / 12
            add += s[:, None] * lc * lk
        base = rgb[hit] / 255
        ga = np.zeros((H, W, 3))
        ga[hit] = add * (.25 + .75 * base) * .75
        gl = np.clip(np.where(gl.sum(-1, keepdims=True) > 0, np.maximum(gl * .92, ga), ga), 0, 255)
        lit = np.zeros((H, W, 4), np.uint8)
        lit[..., :3] = np.minimum(np.round(gl / 6) * 6, 255)
        lit[..., 3] = np.where(lit[..., :3].max(-1) > 10, 255, 0)
        lit[lit[..., 3] == 0] = 0
        res['lit'][layer] = lit
        # ---- winter: snow lies on whatever faces up, a little ragged, and laps over the front edge
        up = hit & (nor[..., 2] > .45) & ~unl
        wx, wy = np.floor(pos[..., 0] * S).astype(int), np.floor(pos[..., 1]).astype(int)
        h1 = ((wx * 73856093) ^ (wy * 19349663)) & 0xffff
        px_, py_, pz_ = pos[..., 0], pos[..., 1], pos[..., 2]
        drift = np.sin(px_ * .31 + 1.7 * np.sin(py_ * .13)) + np.sin(py_ * .23 + 1.3 * np.sin(px_ * .17 + 2)) + .6 * np.sin((px_ + py_) * .53)
        steep = nor[..., 2] < .8
        keep = up & np.where(steep, drift > -1.35, drift > -2.2) & ~((pos[..., 1] < 0) & (pos[..., 2] < 14))
        walk_lvl = (pos[..., 2] < 1.2)
        keep &= ~walk_lvl
        snow = np.zeros((H, W, 4), np.uint8)
        shade_px = np.zeros((H, W), bool)
        shade_px[hit] = sh | ((N * SUN).sum(1) < .12)
        cs = np.where(shade_px[..., None], np.array([182, 194, 224]), np.array([248, 249, 253]))
        cs = np.where(((drift > .35) & (drift < .62))[..., None] & ~shade_px[..., None], np.array([228, 234, 246]), cs)
        rim = keep & ~(nb(keep, 1, 0, True) & nb(keep, 0, 1, True))
        cs = np.where(rim[..., None], np.array([196, 206, 230]), cs)
        cs = np.where((dark < .9)[..., None], np.array([168, 180, 212]), cs)
        snow[..., :3] = cs
        snow[..., 3] = np.where(keep, 255, 0)
        # the lip
        above = keep.copy()
        col_h = ((np.arange(W) // 3) * 2654435761 >> 7) % 4
        for k_ in range(1, 4):
            sh_dn = np.zeros((H, W), bool)
            sh_dn[k_:] = above[:-k_]
            lip = sh_dn & hit & ~keep & (nor[..., 2] < .3) & (col_h[None, :] >= k_)
            snow[lip] = (214, 222, 240, 255) if k_ > 1 else (240, 243, 250, 255)
        snow[snow[..., 3] == 0] = 0
        res['snow'][layer] = snow
        depths[layer] = (best, hit, emi, nor, pos)
        if layer == 'main':
            res['pos'], res['hit'], res['ids'], res['nor'] = pos, hit, ids, nor
    # the night overlays lie on top of everything, so what a nearer layer hides must not shine through it
    for a, (ba, ha, *_) in depths.items():
        for b, (bb, hb, *_) in depths.items():
            if a != b:
                res['lit'][a][ha & hb & (bb < ba - .01)] = 0
    res['depths'] = depths
    return res
