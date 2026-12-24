"""Teleferik İstasyonu (oyun adı: cable_station, Bölüm 4 boss, kara/üs). Dağ istasyonu: taş temelli bina, oluklu metal çatı, geniş
cam cephe, çatıda dev yatay makara (`parca_makara`), önde makaralı iki kafes direk (`parca_kule_1/2`), arkada motor
dairesi (`parca_motor`), halatta asılı gondollar. Zemin z=0, hat +f. ~18 m boy."""
import math

from b4_ortak import Kit

NAME = 'TELEFERIK_ISTASYON'


def gondol(k, x, f, z, m):
    k.loft([(f + .85, x, z + .75, .45, .55, 4), (f + .7, x, z + .75, .62, .75, 4), (f - .7, x, z + .75, .62, .75, 4), (f - .85, x, z + .75, .45, .55, 4)], m, 14)
    k.box(x - .65, x + .65, f - .6, f + .6, z + .75, z + 1.2, 'cam', .03)
    k.box(x - .5, x + .5, f - .65, f + .65, z + 1.45, z + 1.55, 'krem', .04)
    k.tube([(x, f, z + 1.5), (x + .1, f, z + 2.0), (x, f, z + 2.45)], .06, 'celik', 6)
    k.box(x - .09, x + .09, f - .3, f + .3, z + 2.4, z + 2.56, 'koyu', .02)


def kule(k, f, h):
    for sx in (1, -1):
        for sf in (1, -1):
            k.box(sx * 1.1 - .3, sx * 1.1 + .3, f + sf * 1.1 - .3, f + sf * 1.1 + .3, 0, .35, 'beton', .05)
    k.kafes(0, f, .3, h, 1.1, .38, 'gri', 5, .10)
    k.box(-2.3, 2.3, f - .22, f + .22, h, h + .32, 'sari', .05)
    k.box(-.6, .6, f - .7, f + .7, h + .02, h + .14, 'koyu', .02)
    for s in (1, -1):
        k.tube([(2.2 * s, f, h), (.5 * s, f, h - 1.1)], .07, 'gri', 5)
        k.box(1.72 * s, 1.88 * s, f - 1.0, f + 1.0, h + .32, h + .52, 'koyu', .03)
        for i in range(4):
            k.axle(1.62 * s, 1.98 * s, f - .78 + i * .52, h + .62, .22, 'celik', 12)
    k.box(-.4, .4, f - .5, f + .4, h + .32, h + .85, 'gri', .08)
    k.namlu((0, f + .3, h + .62), 1.9, .10, ara=.36)
    k.dokunac([(.9, f + 1.0, .1), (.9, f + .6, h * .3), (-.5, f + .8, h * .5), (-.4, f - .3, h * .75), (.5, f + .3, h + .1)], .15)


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=14)
    g = k.rng
    k.box(-5.0, 5.0, -5.5, 3.0, 0, .55, 'tas2', .1)
    k.box(-4.8, 4.8, 2.0, 4.9, 0, .9, 'beton', .08)
    k.kayalar([(s * g.uniform(4.6, 5.0), g.uniform(-5, 2.5), .2, g.uniform(.4, .7)) for s in (1, -1) for _ in range(5)])
    # bina: taş kaide, ahşap cephe, ahşap dikmeler, cam ön cephe
    k.box(-4.2, 4.2, -1.2, 2.2, .5, 1.6, 'tas', .08)
    k.box(-4.1, 4.1, -1.15, 2.1, 1.6, 4.2, 'ahsap', .04)
    for s in (1, -1):
        k.box(1.0 * s, 3.9 * s, 2.05, 2.2, 1.7, 3.9, 'cam', .02)
        for i in range(4):
            k.box((1.0 + i * .95) * s - .07, (1.0 + i * .95) * s + .07, 2.1, 2.3, 1.6, 4.1, 'krem', .02)
    k.box(-.85, .85, 2.0, 2.25, .9, 3.6, 'siyah', .02)
    # çatı: iki yana eğimli oluklu metal
    vs = [(-4.9, 4.15), (0, 4.95), (4.9, 4.15), (4.9, 3.95), (0, 4.75), (-4.9, 3.95)]
    k._mk('cati', [(x, -1.6, z) for x, z in vs] + [(x, 2.9, z) for x, z in vs], k._yan(6), 'mavi', .03)
    for i in range(14):
        f = -1.5 + i * .33
        for s in (1, -1):
            k.tube([(4.88 * s, f, 4.18), (0, f, 4.98)], .045, 'mavi', 4)
    k.korkuluk([(-4.7, 4.8, .9), (-2.0, 4.8, .9)], .8, 'sari', .045)
    k.korkuluk([(2.0, 4.8, .9), (4.7, 4.8, .9)], .8, 'sari', .045)
    # halatlar ve gondollar
    for s in (1, -1):
        k.tube([(1.8 * s, .5, 5.3), (1.8 * s, 3.6, 5.6), (1.8 * s, 7.0, 7.9), (1.8 * s, 9.5, 8.6), (1.8 * s, 12.0, 9.75), (1.8 * s, 12.9, 9.8)], .06, 'siyah', 6)
    gondol(k, -1.8, 4.1, 3.4, 'sari')
    gondol(k, 1.8, 9.4, 6.0, 'krem')
    gondol(k, 3.6, 3.6, .95, 'sari')
    # Öz
    k.kutle((0, .5, 4.75), .95, lob=6, kok=0)
    k.goz((0, .5, 5.75), .55)
    for s in (1, -1):
        k.dokunac([(3.1 * s, 0, 4.7), (4.3 * s, .8, 4.6), (4.9 * s, 1.4, 3.4), (4.5 * s, 2.2, 1.4), (4.9 * s, 3.0, .4)], .22)
        k.dokunac([(2.6 * s, 1.8, 4.8), (3.0 * s, 3.0, 4.4), (2.6 * s, 3.1, 3.0), (2.9 * s, 2.7, 1.2)], .18)
    k.catlak(-4.4, -2.9, -1.3, 2.6, lambda x, f: 4.98 + x * .163 + .05, n=3, r=.04)
    k.catlak(2.9, 4.4, -1.3, 2.6, lambda x, f: 4.98 - x * .163 + .05, n=3, r=.04)
    k.govde()
    for tag, f, h in (('kule_1', 7.0, 7.2), ('kule_2', 12.0, 9.0)):
        kule(k, f, h)
        k.parca(tag, (0, f, h * .5))
    # makara: jantlı dev bullwheel (ortası açık, kollar arasından çatı görünür)
    cv = lambda r, z, n=36: [(r * math.cos(2 * math.pi * i / n), .5 + r * math.sin(2 * math.pi * i / n), z) for i in range(n + 1)]
    k.tube(cv(2.85, 5.25), .24, 'sari', 8)
    k.tube(cv(3.08, 5.25), .09, 'siyah', 5)
    k.tube(cv(2.45, 5.25), .09, 'koyu', 5)
    k.tube([(0, .5, 4.9), (0, .5, 5.3), (0, .5, 5.45)], [1.15, 1.15, .95], 'koyu', 20)
    for i in range(8):
        a = 2 * math.pi * i / 8
        k.obox((1.9 * math.cos(a), .5 + 1.9 * math.sin(a), 5.25), (.85 * math.cos(a), .85 * math.sin(a), 0), (-.10 * math.sin(a), .10 * math.cos(a), 0), (0, 0, .12), 'sari', .03)
    k.parca('makara', (0, .5, 5.2))
    # motor dairesi
    k.box(-3.2, 3.2, -5.3, -1.3, .5, 3.4, 'beton', .08)
    k.box(-3.45, 3.45, -5.5, -1.2, 3.4, 3.65, 'beton2', .06)
    for s in (1, -1):
        k.box(.35 * s, 2.7 * s, -4.9, -2.4, 3.65, 4.05, 'gri', .08)
        k.cyl(1.5 * s, -3.65, 4.05, 4.16, .88, 'siyah', 20)
        for i in range(6):
            a = math.pi * i / 6
            k.obox((1.5 * s, -3.65, 4.18), (.86 * math.cos(a), .86 * math.sin(a), 0), (-.07 * math.sin(a), .07 * math.cos(a), 0), (0, 0, .03), 'celik')
        k.tube([(2.95 * s, -4.9, 3.6), (2.95 * s, -4.9, 5.0), (2.95 * s, -5.1, 5.2)], .18, 'pas', 10)
    k.dokunac([(-3.0, -1.6, 3.7), (-1.6, -2.2, 4.2), (0, -3.0, 3.8), (.2, -4.6, 3.75), (1.2, -5.4, 3.0)], .2)
    k.parca('motor', (0, -3.3, 2.2))
    return k.bitir()
