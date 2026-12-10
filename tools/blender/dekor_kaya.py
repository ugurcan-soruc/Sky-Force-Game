"""Kireçtaşı kaya (oyun adı: rock_1..3). Köşeli, yüzlü; üst yüzler açık (#b9b2a2), yanlar koyu (#a39c8c) ve yatay katman bantlı.
rock_1: tek blok, rock_2: yassı levha, rock_3: 2-3 taşlı küme. Yükseklik ~0.6."""
import math
import random

import lib
from dekor_ortak import begin, finish, tas, boya, noise3
from mathutils import Vector

NAME = 'KAYA'

# taşlar: (x, y, yarıçap(x,y,z), ztop, yaw, tohum, nokta)
VARYANTLAR = {
    1: dict(seed=2, tas=[(0.0, 0.0, (0.85, 0.62, 0.58), 0.50, 0.5, 1, 38), (0.78, -0.35, (0.28, 0.22, 0.2), 0.16, 0.2, 5, 16)]),
    2: dict(seed=6, tas=[(0.0, 0.0, (1.05, 0.78, 0.30), 0.20, -0.4, 7, 36), (0.62, 0.42, (0.36, 0.30, 0.22), 0.18, 0.8, 8, 18)]),
    3: dict(seed=9, tas=[(0.0, 0.0, (0.66, 0.54, 0.56), 0.45, 0.3, 21, 32), (0.80, 0.28, (0.46, 0.38, 0.4), 0.32, 1.0, 22, 24),
                         (-0.55, -0.55, (0.34, 0.30, 0.30), 0.24, -0.6, 23, 18)]),
}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    cfg = VARYANTLAR[variant]
    nf = noise3(random.Random(cfg['seed']), k=4, fmin=2, fmax=5)
    m_acik = lib.mat('dk_kaya_acik', '#b9b2a2', rough=0.92)
    m_koyu = lib.mat('dk_kaya_koyu', '#a39c8c', rough=0.95)
    parts = []

    def renk(c, n):
        # üst yüzler çoğunlukla açık (yüze göre değişen koyu lekeler), yanlar koyu; yanlarda yatay tabaka bantları
        g = nf(Vector((c.x, c.y, c.z)) * 2.0)
        if n.z > 0.6:
            return 1 if g > 0.35 else 0
        if n.z > 0.25:
            return 0 if g > -0.1 else 1
        return int(c.z / 0.14 + g * 1.5 + 10) % 2 if g > -0.3 else 1

    for i, (x, y, rad, zt, yaw, sd, npts) in enumerate(cfg['tas']):
        ob = tas(f'tas{i}', (x, y, rad[2] * 0.35), rad, [m_acik, m_koyu], col, rt, sd, npts=npts, zmin=0.0, ztop=zt, yaw=yaw,
                 aralik=(0.62, 1.0))
        boya(ob, renk)
        parts.append(ob)
    return finish(ad, rt, parts)
