"""Teleferik kabini (oyun adı: cable_cabin, Bölüm 4). Halata asılı gondol: yuvarlatılmış kabin, geniş koyu camlar, kapı,
kayak rafı, askı kolu ve makaralı kıskaç; altını saran Öz onu yönetiyor. Halatın kendisini oyun çizer. Burun +f. ~3.6 m."""
import math

from b4_ortak import Kit

NAME = 'TELEFERIK'


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=9)
    # kabin: alt gövde, cam kuşağı, tavan (yukarı doğru daralan)
    alt = lambda f, rx, z, h: (f, 0, z, rx, h, 4.5)
    k.loft([alt(1.32, .62, -.42, .36), alt(1.22, .84, -.42, .44), alt(-1.22, .84, -.42, .44), alt(-1.32, .62, -.42, .36)], 'krem', 20)
    k.loft([alt(1.30, .56, .30, .36), alt(1.17, .80, .30, .44), alt(-1.17, .80, .30, .44), alt(-1.30, .56, .30, .36)], 'cam', 20)
    k.loft([alt(1.26, .52, .76, .10), alt(1.10, .82, .78, .16), alt(-1.10, .82, .78, .16), alt(-1.26, .52, .76, .10)], 'mavi', 20)
    k.box(-.86, .86, -1.24, 1.24, -.30, -.12, 'mavi', .04)
    for s in (1, -1):
        for f in (-1.05, -.38, .38, 1.05):
            k.box(.78 * s, .85 * s, f - .045, f + .045, -.1, .82, 'krem', .01)
        k.box(.84 * s, .88 * s, -.02, .02, -.8, .7, 'koyu', 0)
        for q in range(3):
            k.box(.86 * s, .98 * s, -.95 + q * .22, -.88 + q * .22, -.5, -.2, 'celik', 0)
        k.box(-.4 * s, -.34 * s, 1.24, 1.33, 0, .7, 'krem', .01)
    # tavan: kaburgalar, havalandırma, askı yatağı
    for f in (-.85, -.45, .45, .85):
        k.box(-.74, .74, f - .04, f + .04, .90, .97, 'krem', .01)
    k.box(-.42, .42, -.30, .30, .92, 1.06, 'koyu', .04)
    # askı kolu (yana kaçık) + kıskaç arabası + makaralar
    k.prof([(-.12, 1.0), (.12, 1.0), (.10, 1.95), (-.10, 1.95)], .02, .16, 'celik', .02)
    k.prof([(-.75, 1.92), (.95, 1.92), (.80, 2.18), (-.60, 2.18)], -.10, .10, 'gri', .03)
    for f in (-.52, -.18, .38, .72):
        k.axle(-.17, .17, f, 2.22, .17, 'koyu', 12)
    k.tube([(0, -1.86, 2.40), (0, 1.95, 2.40)], .04, 'siyah', 6)
    # Öz: altta kaldırıcı kütle, tavana tırmanan dokunaçlar, göz
    k.sph((0, 0, -.98), .55, 'kutle', 14, 8, (1.15, 1.5, .55))
    for i in range(5):
        a = 1.257 * i + .3
        k.sph((.5 * math.cos(a), .65 * math.sin(a), -1.02), .24, 'kutle', 9, 6)
    k.sph((0, 0, -1.22), .24, 'core', 10, 6, (1, 1, .6))
    k.kutle((-.28, .68, .92), .27, lob=4, kok=0)
    k.goz((-.28, .68, 1.14), .17)
    for s, f in ((1, .75), (1, -.7), (-1, .15), (-1, -.95)):
        k.dokunac([(.35 * s, f, -1.0), (.88 * s, f + .1, -.75), (.95 * s, f - .08, .1), (.82 * s, f + .1, .85), (.3 * s, f - .1, 1.02)], .085)
    k.dokunac([(-.2, .4, 1.05), (.1, .15, 1.2), (.2, .0, 1.6), (.02, -.1, 1.95)], .06)
    return k.bitir()
