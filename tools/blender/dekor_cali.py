"""Maki çalısı (oyun adı: bush_1..3). Alçak, yayvan, topak topak çalı kümesi.
bush_3: çiçekli; yüzeyde küçük mor/pembe noktacıklar. Yükseklik ~0.8, genişlik ~1.7."""
import math
import random

import lib
from dekor_ortak import begin, finish, blob
from mathutils import Vector

NAME = 'CALI'

# kümeler: (x, y, yarıçap_x, yarıçap_y, yarıçap_z, ton) ton 0 koyu, 1 açık
VARYANTLAR = {
    1: dict(seed=4, cicek=0, kume=[(0.00, 0.00, 0.72, 0.68, 0.46, 0), (0.62, 0.22, 0.50, 0.46, 0.34, 1), (-0.58, 0.30, 0.48, 0.44, 0.32, 0),
                                   (0.10, -0.60, 0.52, 0.46, 0.34, 1), (-0.40, -0.45, 0.38, 0.34, 0.26, 0)]),
    2: dict(seed=15, cicek=0, kume=[(-0.35, 0.00, 0.80, 0.55, 0.40, 0), (0.50, -0.05, 0.70, 0.52, 0.36, 1), (0.05, 0.50, 0.50, 0.40, 0.30, 0),
                                    (0.95, 0.30, 0.34, 0.30, 0.22, 0), (-0.95, -0.35, 0.36, 0.30, 0.24, 1), (0.20, -0.52, 0.42, 0.32, 0.26, 1)]),
    3: dict(seed=27, cicek=46, kume=[(0.00, 0.00, 0.70, 0.66, 0.44, 0), (0.60, -0.20, 0.48, 0.46, 0.34, 0), (-0.55, 0.25, 0.50, 0.46, 0.34, 0),
                                     (0.05, 0.58, 0.46, 0.40, 0.30, 0), (-0.10, -0.62, 0.44, 0.40, 0.30, 0)]),
}


def build(variant=1):
    ad, col, rt = begin(NAME, variant)
    cfg = VARYANTLAR[variant]
    rnd = random.Random(cfg['seed'])
    m_koyu = lib.mat('dk_cali_koyu', '#55703a', rough=0.9)
    m_acik = lib.mat('dk_cali_acik', '#6a8444', rough=0.9)
    parts = []
    mats = (m_koyu, m_acik)
    ana = []
    for i, (x, y, rx, ry, rz, ton) in enumerate(cfg['kume']):
        # taban z=0'a kırpılır; merkez biraz yukarıda, böylece kubbe biçimi çıkar
        parts.append(blob(f'kume{i}', (x, y, rz * 0.35), (rx, ry, rz), mats[ton], col, rt, cfg['seed'] * 10 + i,
                          seg=12, rings=7, gurultu=0.20, zmin=0.0, yaw=rnd.uniform(0, 6)))
        ana.append((x, y, rz * 0.35, rx, ry, rz))
        # üstte açık topak: ışık alan yaprak kümesi
        for j in range(2):
            a = rnd.uniform(0, 2 * math.pi)
            parts.append(blob(f'ust{i}_{j}', (x + 0.3 * rx * math.cos(a), y + 0.3 * ry * math.sin(a), rz * 0.9),
                              (rx * 0.5, ry * 0.5, rz * 0.5), m_acik if ton == 0 else m_koyu, col, rt,
                              cfg['seed'] * 10 + i + 5 + j * 3, seg=9, rings=5, gurultu=0.3, kose=0.04, zmin=0.0))

    # çiçekli çalı: yüzeye serpilmiş küçük mor/pembe noktacıklar
    if cfg['cicek']:
        m_mor = lib.mat('dk_cali_mor', '#8a55b0', rough=0.7)
        m_pembe = lib.mat('dk_cali_pembe', '#d27fb0', rough=0.7)
        for i in range(cfg['cicek']):
            x, y, z0, rx, ry, rz = ana[rnd.randrange(len(ana))]
            while True:
                d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), abs(rnd.gauss(0, 1))))
                d = d.normalized()
                if d.z > 0.25:
                    break
            p = (x + d.x * rx * 1.0, y + d.y * ry * 1.0, z0 + d.z * rz * 1.0)
            r = rnd.uniform(0.055, 0.085)
            parts.append(blob(f'cicek{i}', p, (r, r, r * 0.85), m_mor if i % 2 == 0 else m_pembe, col, rt, 500 + i,
                              seg=5, rings=3, gurultu=0.0))
    return finish(ad, rt, parts)
