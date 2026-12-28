"""Heads for the people painted behind glass and on terraces (figure, person_px and folk in the m_*.py modules): two eyes,
one of five haircuts and one of five skin tones, picked from where they stand, so no two in a window are twins."""
import numpy as np

from core import hash2, RGB
from kit import mix, dk, lt

SKIN = (mix('w4', 'white', .52), mix('w4', 'c4', .30), 'w4', mix('w3', 'w4', .30), 'w2')
CUTS = ('short', 'bob', 'bun', 'crop', 'parted')


def head(f, x, y, hair='w0', seed=0):
    """A head 8 px wide and 9 tall with its top left at (x, y); the neck ends on row y + 9."""
    n = int(hash2(x * 3 + seed, y, 17) * 997)
    skin, cut = SKIN[n % 5], CUTS[(n // 5) % 5]
    lit = lt(hair, .22)
    f.rect(x + 1, y + 2, 6, 6, skin)
    f.vline(x + 6, y + 3, 5, dk(skin, .14))
    f.rect(x + 3, y + 8, 2, 2, dk(skin, .22))
    f.rect(x + 1, y, 6, 3, hair)
    f.hline(x + 2, y, 3, lit)
    if cut == 'bob':
        f.rect(x, y + 1, 2, 7, hair)
        f.rect(x + 6, y + 1, 2, 7, hair)
    elif cut == 'bun':
        f.rect(x + 2, y - 2, 4, 2, hair)
        f.vline(x, y + 1, 4, hair)
        f.vline(x + 7, y + 1, 4, hair)
    elif cut == 'short':
        f.vline(x, y + 1, 4, hair)
        f.vline(x + 7, y + 1, 4, hair)
    elif cut == 'parted':
        f.rect(x, y + 1, 3, 3, hair)
        f.vline(x + 7, y + 1, 3, hair)
    f.set(x + 2, y + 5, 'ink2')
    f.set(x + 5, y + 5, 'ink2')


def calm_slope(m, base):
    """The left slope of the gable roof just built is seen almost edge on: its slates would be a field of dots. Paint it
    in broad bands instead."""
    p = next(q for q in reversed(m.prims) if q['kind'] == 'poly' and q['n'][0] < -.2 and not isinstance(q['tex'], (str, tuple)))
    b = np.array(RGB[base] if isinstance(base, str) else base, dtype=float)

    def bands(u, d, x, y, z):
        k = np.floor(d / 9.0) + np.floor(u / 26.0) * 2
        return b * np.where((k % 3 == 0)[..., None], .94, np.where((k % 3 == 1)[..., None], 1.0, 1.05))
    p['tex'] = bands
