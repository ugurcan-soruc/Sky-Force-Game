"""Kireçtaşı kaya (oyun adı: rock_1..3). Yağmurun yuvarladığı blok; üst açık, yanlar koyu damarlı, renkler köşe boyası.
rock_1: tek blok, rock_2: yassı levha, rock_3: 2-3 taşlı küme. Yükseklik ~0.6."""
from dekor_ortak import begin, dogal, finish, kaya_rengi, tas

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
    P = [tas(f'tas{i}', (x, y, rad[2] * 0.35), rad, None, col, rt, sd, npts=npts, zmin=-0.05, ztop=zt, yaw=yaw, aralik=(0.62, 1.0))
         for i, (x, y, rad, zt, yaw, sd, npts) in enumerate(cfg['tas'])]
    renk = kaya_rengi(('#857e6f', '#c4bdac', '#7d8058'), 1.9, cfg['seed'], yosun=0.98, yosun_k=0.6)
    return finish(ad, rt, [dogal('kaya', P, col, rt, 0.03, 0.09, 2.2, renk, ucgen=2400, tur=4, solma=0.09)])
