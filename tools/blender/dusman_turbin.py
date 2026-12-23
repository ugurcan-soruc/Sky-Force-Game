"""Türbin binası (oyun adı: turbine_house, Bölüm 4, kara/yapı). Dere santrali: beton bina, paslı oluklu beşik çatı, çatı
feneri, yamaçtan inen boğumlu cebri boru, trafo sahası, kuyruksuyu. Çatıyı Öz delmiş. Zemin z=0. ~6.8 m en."""
from b4_ortak import Kit

NAME = 'TURBIN'


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=6)
    k.box(-3.4, 3.4, -2.6, 2.6, 0, .22, 'beton2', .05)
    k.box(-3.0, 1.5, -1.8, 1.9, .22, 2.4, 'beton', .05)
    for x in (-3.0, -1.55, -.1, 1.38):
        k.box(x - .10, x + .16, 1.86, 2.02, .22, 2.4, 'beton2', .03)
    for x in (-2.3, -.85, .6):
        k.box(x - .42, x + .48, 1.86, 1.95, .95, 2.1, 'cam', 0)
        k.box(x + .0, x + .06, 1.94, 1.99, .95, 2.1, 'gri', 0)
    # beşik çatı (mahya x boyunca) + oluklar + fener
    k.prof([(-2.05, 2.35), (2.15, 2.35), (2.15, 2.48), (.05, 3.25), (-2.05, 2.48)], -3.2, 1.7, 'pas', .03)
    for i in range(17):
        x = -3.12 + i * .295
        for a, b in (((2.12, 2.50), (.05, 3.27)), ((-2.02, 2.50), (.05, 3.27))):
            k.tube([(x, a[0], a[1]), (x, b[0], b[1])], .035, 'pas', 4)
    k.prof([(-.42, 3.05), (.52, 3.05), (.52, 3.42), (.05, 3.58), (-.42, 3.42)], -2.9, -1.5, 'gri', .03)
    k.box(-1.0, 1.55, -.05, .15, 3.24, 3.32, 'pas', .02)
    # cebri boru: yamaçtan iner, flanşlı
    pts = [(-1.0, -5.2, 3.5), (-1.0, -3.6, 2.2), (-1.0, -2.6, 1.25), (-1.0, -1.7, 1.1)]
    k.tube(pts, .50, 'mavi', 16)
    for t in range(6):
        f = -5.0 + t * .5
        z = 3.5 + (f + 5.2) * -.8125 if f < -3.6 else 2.2 + (f + 3.6) * -.95
        k.tube([(-1.0, f - .05, z + .04), (-1.0, f + .05, z - .045)], .58, 'koyu', 16)
    for f, z in ((-4.6, 2.5), (-3.3, 1.45)):
        k.plan([(-1.75, f - .25), (-.25, f - .25), (-.25, f + .25), (-1.75, f + .25)], 0, z, 'beton2', .05, k=.8)
    # trafo sahası: trafo, buşingler, çit, direk
    k.box(1.95, 3.05, -1.5, -.1, .22, 1.35, 'gri', .06)
    for i in range(6):
        k.box(1.80, 3.20, -1.42 + i * .22, -1.34 + i * .22, .35, 1.2, 'koyu', 0)
    for x in (2.15, 2.5, 2.85):
        for j in range(3):
            k.cyl(x, -.8, 1.35 + j * .15, 1.46 + j * .15, .11, 'krem', 8)
        k.cyl(x, -.8, 1.35, 1.95, .05, 'krem', 6)
        k.tube([(x, -.8, 1.95), (x * .7, -.9, 2.35), (1.5, -.9, 2.5)], .02, 'siyah', 3)
    k.korkuluk([(1.75, 2.3, .22), (3.2, 2.3, .22), (3.2, .3, .22), (3.2, -2.4, .22), (1.75, -2.4, .22)], .7, 'celik')
    k.box(1.9, 3.0, .6, 2.0, .22, .30, 'su', 0)
    k.box(1.5, 1.95, .8, 1.8, .22, .95, 'siyah', .02)
    k.box(1.95, 2.15, .85, 1.75, .28, .36, 'kopuk', .02)
    # Öz: çatıdan taşan kütle
    k.kutle((-1.2, .55, 2.95), .72, lob=6, kok=6, uz=2.1, z=2.75)
    k.goz((-1.2, .55, 3.58), .40)
    for x, a in ((-2.5, -.2), (-.2, .15), (-1.6, .1)):
        k.dokunac([(x * .7 - .3, 1.0, 3.1), (x, 1.8, 2.8), (x + a, 2.3, 2.1), (x + a * 2, 2.12, .9), (x, 2.4, .3)], .12)
    k.catlak(-.4, 1.5, .4, 1.9, lambda x, f: 3.32 - (f - .05) * .367, n=4, r=.025)
    return k.bitir()
