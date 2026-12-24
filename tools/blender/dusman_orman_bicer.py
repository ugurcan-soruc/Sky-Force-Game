"""Orman Biçeri (oyun adı: feller, Bölüm 4 boss, kara). Sekiz tekerli orman hasat makinesi: arkada eğimli motor kaputu, belden
kırılan şasi, kafesli cam kabin (`parca_kabin`), kaz boynu vinç kolu (`parca_kol`), ucunda besleme silindirli ve dev
testereli biçme başı (`parca_testere`). Zemin z=0, kol +f. ~17 m boy."""
import math

from b4_ortak import Kit

NAME = 'ORMAN_BICER'


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=13)
    for s in (1, -1):
        for f in (2.55, .65, -1.75, -3.65):
            k.teker(2.35 * s, f, .95, 1.15, s, 'sari', dis=12)
        for a, b in ((.65, 2.55), (-3.65, -1.75)):
            k.box(1.35 * s, 1.75 * s, a - .3, b + .3, .75, 1.2, 'koyu', .08)
            k.box(1.85 * s, 2.9 * s, a - .55, b + .55, 2.02, 2.14, 'koyu', .04)
    k.box(-1.35, 1.35, .1, 3.3, .85, 1.55, 'koyu', .08)
    k.box(-1.3, 1.3, -4.2, -.9, .85, 1.55, 'koyu', .08)
    k.cyl(0, -.4, .7, 1.8, .55, 'celik', 14)
    k.box(-1.5, 1.5, 3.2, 3.55, .7, 1.9, 'sari', .08)
    # arka motor kaputu: eğimli, ızgaralı, siyah kuşak
    k.prof([(-4.6, 1.5), (-.7, 1.5), (-.7, 3.55), (-2.2, 3.62), (-4.2, 3.05), (-4.6, 2.5)], -1.75, 1.75, 'sari', .16)
    k.prof([(-4.64, 1.45), (-.68, 1.45), (-.68, 2.1), (-4.64, 2.1)], -1.79, 1.79, 'koyu', .08)
    for s in (1, -1):
        for i in range(6):
            k.box(1.74 * s, 1.80 * s, -3.6 + i * .3, -3.42 + i * .3, 2.3, 2.95, 'siyah', 0)
        k.tube([(1.45 * s, -3.4, 3.0), (1.45 * s, -3.4, 4.3), (1.45 * s, -3.6, 4.5)], .13, 'pas', 8)
        k.box(1.0 * s, 1.4 * s, -4.68, -4.58, 2.2, 2.45, 'lamba', .03)
    for i in range(7):
        f = -4.05 + i * .2
        z = 3.62 - (-2.2 - f) * .285
        k.box(-.95, .95, f, f + .11, z + .0, z + .07, 'siyah', 0)
    k.korkuluk([(-1.6, -2.1, 3.6), (-1.6, -1.4, 3.58), (-1.6, -.8, 3.55)], .5, 'koyu', .035)
    k.box(-1.6, 2.2, -.55, 1.75, 1.75, 2.15, 'gri', .08)
    k.cyl(-.9, 1.2, 1.55, 2.7, .62, 'koyu', 18)
    # Öz
    k.kutle((0, -2.0, 3.3), 1.0, lob=7, kok=6, uz=1.75, z=3.35)
    k.goz((0, -2.0, 4.22), .62)
    for s in (1, -1):
        k.dokunac([(.6 * s, -2.2, 3.9), (1.7 * s, -2.4, 3.7), (2.1 * s, -2.6, 2.6), (2.7 * s, -2.7, 1.4)], .2)
        k.dokunac([(.5 * s, -1.4, 3.9), (1.3 * s, -.5, 3.4), (1.6 * s, .6, 2.3), (2.4 * s, 1.6, 2.2)], .19)
    k.catlak(-1.5, 1.5, -4.0, -2.3, lambda x, f: 3.66 - (-2.2 - f) * .285, n=3, r=.04)
    k.govde()
    # kabin
    k.prof([(-.55, 2.15), (1.55, 2.15), (1.80, 2.9), (1.50, 4.95), (-.35, 5.0), (-.55, 4.7)], .42, 2.1, 'cam', .06)
    k.prof([(-.60, 2.12), (1.62, 2.12), (1.82, 2.85), (-.60, 2.85)], .38, 2.14, 'sari', .06)
    k.prof([(-.6, 4.85), (1.75, 4.80), (1.6, 5.12), (-.5, 5.2)], .32, 2.2, 'sari', .07)
    for x in (.42, 2.10):
        for a, b in (((1.82, 2.8), (1.52, 4.9)), ((-.57, 2.8), (-.48, 4.9)), ((.55, 2.8), (.55, 4.9))):
            k.tube([(x, *a), (x, *b)], .07, 'koyu', 5)
    for i in range(4):
        k.tube([(.62 + i * .42, 1.92, 2.8), (.62 + i * .42, 1.62, 4.9)], .035, 'koyu', 4)
    k.izgara(.6, 1.9, -.2, .9, 5.17, 5, h=.07)
    for x in (.55, 1.05, 1.5, 1.95):
        k.box(x - .13, x + .13, 1.55, 1.75, 5.05, 5.28, 'lamba', .03)
    k.namlu((2.0, .6, 5.32), 1.9, .085, ara=.28)
    k.parca('kabin', (1.25, .6, 4.4))
    # kol: kaz boynu bom + teleskop + hortumlar
    k.prof([(.75, 2.5), (1.6, 2.4), (3.4, 4.9), (5.3, 5.9), (5.45, 6.35), (5.0, 6.55), (2.8, 5.65), (.85, 3.4)], -1.22, -.58, 'sari', .07)
    k.prof([(4.4, 6.75), (4.9, 6.95), (5.8, 6.35), (7.6, 4.95), (7.4, 4.55), (5.3, 5.75)], -1.16, -.64, 'sari', .06)
    k.prof([(7.2, 5.15), (9.35, 3.65), (9.2, 3.35), (7.1, 4.75)], -1.06, -.74, 'koyu', .04)
    k.axle(-1.36, -.44, 5.15, 6.2, .27, 'koyu', 14)
    for x in (-1.38, -.42):
        k.piston((x, 1.55, 2.6), (x, 3.7, 5.3), .16)
    k.piston((-.9, 2.9, 5.9), (-.9, 4.5, 6.8), .16)
    for x in (-1.24, -.56):
        k.tube([(x, 2.2, 4.6), (x, 4.6, 6.75), (x, 6.6, 6.1), (x, 8.2, 5.3), (x, 9.2, 4.4), (x, 9.3, 3.3)], .055, 'siyah', 5)
    k.dokunac([(-.9, 1.2, 3.4), (-.45, 2.2, 5.0), (-1.35, 3.4, 6.0), (-.45, 4.6, 6.6), (-1.3, 5.6, 6.5), (-.6, 6.8, 5.7)], .16)
    k.parca('kol', (-.9, 4.0, 4.5))
    # biçme başı: gövde, besleme silindirleri, budama bıçakları, dev testere
    cx, cf = -.9, 9.8
    k.cyl(cx, cf - .45, 2.95, 3.5, .30, 'celik', 12)
    k.box(cx - .62, cx + .62, cf - 1.15, cf + .25, 1.3, 3.0, 'sari', .1)
    k.box(cx - .5, cx + .5, cf - 1.0, cf + .1, 3.0, 3.12, 'koyu', .03)
    for s in (1, -1):
        k.cyl(cx + .78 * s, cf + .5, 1.6, 2.6, .40, 'koyu', 14)
        for i in range(10):
            a = 2 * math.pi * i / 10
            k.obox((cx + .78 * s + .41 * math.cos(a), cf + .5 + .41 * math.sin(a), 2.1), (.05 * math.cos(a), .05 * math.sin(a), 0), (-.03 * math.sin(a), .03 * math.cos(a), 0), (0, 0, .46), 'celik')
        k.box(cx + .5 * s, cx + 1.15 * s, cf + .1, cf + .55, 2.6, 2.78, 'sari', .04)
        for z in (1.45, 2.95):
            k.tube([(cx + .55 * s, cf + .1, z), (cx + 1.2 * s, cf + .55, z), (cx + 1.1 * s, cf + 1.25, z), (cx + .45 * s, cf + 1.6, z)], [.12, .13, .11, .03], 'celik', 6)
    k.cyl(cx, cf, .92, 1.08, 2.12, 'celik', 36)
    k.cyl(cx, cf, 1.08, 1.13, 1.55, 'gri', 28)
    k.cyl(cx, cf, 1.10, 1.34, .55, 'koyu', 14)
    n = 24
    dis = []
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + .75) / n
        P = [(cx + 2.05 * math.cos(a), cf + 2.05 * math.sin(a)), (cx + 2.55 * math.cos(a + .02), cf + 2.55 * math.sin(a + .02)), (cx + 2.05 * math.cos(b), cf + 2.05 * math.sin(b))]
        k.plan(P, .94, 1.06, 'koyu' if i % 2 else 'celik', 0)
    k.tube([(cx + 2.3 * math.cos(a), cf + 2.3 * math.sin(a), 1.35) for a in [math.pi * (1.12 + .76 * i / 10) for i in range(11)]], .13, 'sari', 6)
    k.parca('testere', (cx, cf, 1.4))
    return k.bitir()
