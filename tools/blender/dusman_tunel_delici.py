"""Tünel Delici (oyun adı: tunnel_borer, Bölüm 4 boss, kara). Tünel açma makinesi (TBM): önde keski diskli sarı kesici kafa
(`parca_kesici_kafa`), beyaz-krem kalkan, itme silindirleri ve halka çerçeveler, iki yanda duvara basan pabuçlar
(`parca_destek_sol/sag`), arkada konveyörlü destek arabası. Zemin z=0, kafa +f. ~14 m boy."""
import math

from b4_ortak import Kit

NAME = 'TUNEL_DELICI'
R, ZC = 2.0, 2.2


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=12)
    T = lambda f0, f1, r, m, n=28: k.tube([(0, f0, ZC), (0, f1, ZC)], r, m, n)
    # kalkan: üç segment, aralarında koyu derz, cıvata sıraları
    T(2.0, 5.35, R + .05, 'koyu')
    for a, b in ((2.0, 3.0), (3.08, 4.15), (4.23, 5.3)):
        k.tube([(0, a, ZC), (0, a + .06, ZC), (0, b - .06, ZC), (0, b, ZC)], [R + .08, R + .15, R + .15, R + .08], 'krem', 28)
    for f in (2.2, 4.0, 4.4):
        for i in range(11):
            a = math.pi * (i + .5) / 11
            k.sph(((R + .16) * math.cos(a), f, ZC + (R + .16) * math.sin(a)), .06, 'koyu', 6, 4)
    for s in (1, -1):
        k.box(.5 * s, 1.1 * s, 3.3, 3.95, ZC + R - .22, ZC + R + .12, 'sari', .05)
    # orta bölüm: iç kiriş, halka çerçeveler, itme silindirleri
    T(-3.4, 2.0, 1.25, 'gri', 20)
    for f in (-3.2, -2.2, 0.35, 1.3):
        T(f - .14, f + .14, R - .05, 'sari', 24)
    for i in range(9):
        a = math.pi * (i / 8) * 1.1 - .16
        x, z = 1.62 * math.cos(a), ZC + 1.62 * math.sin(a)
        k.piston((x, -3.0, z), (x, 2.0, z), .15)
    for s in (1, -1):
        k.palet(1.15 * s, 2.15 * s, -4.4, 4.6, .8, .38)
    # arka destek arabası: platform, dolaplar, kabin, konveyör bandı, borular
    k.box(-2.0, 2.0, -7.5, -3.3, .75, 1.10, 'koyu', .05)
    for f in (-6.9, -4.6):
        for s in (1, -1):
            k.teker(1.8 * s, f, .42, .4, s, 'gri')
    for f in (-7.3, -5.4, -3.5):
        for s in (1, -1):
            k.box(1.80 * s, 1.98 * s, f - .09, f + .09, 1.1, 3.55, 'sari', .02)
        k.box(-1.98, 1.98, f - .09, f + .09, 3.55, 3.75, 'sari', .02)
    for s in (1, -1):
        k.box(1.80 * s, 1.96 * s, -7.4, -3.4, 3.58, 3.72, 'sari', .02)
    for i, m in enumerate(('gri', 'mavi', 'gri')):
        k.box(-1.75, -.55, -7.2 + i * 1.25, -6.1 + i * 1.25, 1.1, 2.75, m, .06)
        k.izgara(-1.6, -.7, -7.1 + i * 1.25, -6.25 + i * 1.25, 2.75, 4)
    k.box(.7, 1.75, -4.9, -3.5, 1.1, 2.9, 'krem', .08)
    k.box(.8, 1.65, -3.52, -3.44, 2.0, 2.65, 'cam', .01)
    k.prof([(-7.6, 3.85), (-7.6, 4.0), (-2.6, 3.3), (-2.6, 3.1)], .15, 1.05, 'siyah', .02)
    k.prof([(-7.6, 3.75), (-7.6, 4.1), (-2.6, 3.4), (-2.6, 3.05)], .08, .16, 'celik', 0)
    k.prof([(-7.6, 3.75), (-7.6, 4.1), (-2.6, 3.4), (-2.6, 3.05)], 1.04, 1.12, 'celik', 0)
    k.kayalar([(.6, -7.2 + i * .62, 4.0 - i * .085, k.rng.uniform(.14, .26)) for i in range(8)], 'tas2')
    k.tube([(-1.2, -7.5, 3.95), (-1.2, -4.0, 3.95), (-1.0, -3.0, 3.3), (-.7, -2.6, 2.9)], .28, 'sari', 12)
    # Öz
    k.kutle((0, -1.0, ZC + 1.35), 1.05, lob=7, kok=0)
    k.goz((0, -1.0, ZC + R + .25), .66)
    for s in (1, -1):
        k.dokunac([(.5 * s, -.5, 4.2), (1.0 * s, 1.0, 4.3), (.7 * s, 2.6, 4.45), (1.3 * s, 3.8, 4.0), (2.1 * s, 4.4, 2.9)], .24)
        k.dokunac([(.7 * s, -1.2, 4.1), (1.7 * s, -1.5, 3.8), (2.25 * s, -1.4, 2.4), (2.2 * s, -1.0, .9)], .22)
        k.dokunac([(.5 * s, -1.6, 4.1), (1.1 * s, -2.8, 3.95), (1.5 * s, -4.2, 3.85), (1.7 * s, -5.6, 3.8)], .2)
    k.catlak(-1.2, 1.2, 2.2, 5.1, lambda x, f: ZC + math.sqrt((R + .17) ** 2 - x * x), n=5, r=.045)
    k.govde()
    # kesici kafa: kubbemsi disk, sekiz kazıma yarığı, keski diskleri
    k.tube([(0, 5.35, ZC), (0, 5.75, ZC), (0, 6.05, ZC), (0, 6.2, ZC)], [R + .28, R + .33, R * .82, R * .4], 'sari', 32)
    k.tube([(0, 5.38, ZC), (0, 5.62, ZC)], R + .38, 'koyu', 32)
    for i in range(8):
        a = math.pi * i / 4 + .2
        c, s = math.cos(a), math.sin(a)
        k.obox((1.35 * c, 6.02, ZC + 1.35 * s), (.72 * c, -.10, .72 * s), (-.13 * s, 0, .13 * c), (0, .12, 0), 'siyah')
        for r, f in ((.75, 6.22), (1.35, 6.14), (1.9, 5.98)):
            b = a + .39
            x, z = r * math.cos(b), ZC + r * math.sin(b)
            t = (-math.sin(b) * .05, 0, math.cos(b) * .05)
            k.tube([(x - t[0], f, z - t[2]), (x + t[0], f, z + t[2])], .24, 'celik', 10)
        for j in (-.12, .12):
            x, z = (R + .34) * math.cos(a + j), ZC + (R + .34) * math.sin(a + j)
            k.obox((x, 5.75, z), (.16 * math.cos(a), 0, .16 * math.sin(a)), (-.1 * math.sin(a), 0, .1 * math.cos(a)), (0, .24, 0), 'celik', .03)
    k.loft([(6.1, 0, ZC, .55, .55), (6.45, 0, ZC, .42, .42), (6.7, 0, ZC, 0, 0)], 'koyu', 14)
    k.parca('kesici_kafa', (0, 5.8, ZC))
    for tag, s in (('destek_sol', -1), ('destek_sag', 1)):
        for z in (1.6, 2.8):
            k.piston((1.6 * s, 1.7, z), (3.4 * s, 1.7, z), .22)
        k.box(2.0 * s, 2.9 * s, 1.0, 2.4, 1.35, 3.05, 'sari', .1)
        k.box(3.35 * s, 3.75 * s, .45, 2.95, .9, 3.5, 'koyu', .14)
        for i in range(5):
            k.box(3.72 * s, 4.05 * s, .55 + i * .5, .75 + i * .5, 1.05, 3.35, 'celik', .04)
        k.box(2.3 * s, 3.1 * s, 1.3, 2.3, 3.05, 3.6, 'gri', .08)
        k.namlu((2.7 * s, 2.2, 3.32), 2.4, .12, ara=.4)
        k.parca(tag, (2.8 * s, 1.7, 2.3))
    return k.bitir()
