"""Yangın uçağı (oyun adı: fire_plane, Bölüm 4). CL-415 benzeri çift motorlu amfibi: sarı-kırmızı boyası solmuş tekne gövde,
kanat üstünde iki turboprop, kanat ucu şamandıraları, haç kuyruk, karında su kapakları. Kanat köklerini Öz sarmış.
Burun +f. ~12 m boy, ~14 m açıklık."""
import lib
from b4_ortak import Kit

NAME = 'YANGIN'


def ucak(k, L, X, motorlar, z=1.0):
    """Amfibi gövdesi. L: boy, X: açıklık ölçeği (1 = yangın uçağı); parçaları k.p'ye ekler, motorlar ayrı kurulur."""
    q = lambda *s: tuple(tuple(v * z if i == 2 else v for i, v in enumerate(a)) for a in s)
    f = lambda v: v * L
    G = [(5.9, .10, 0, 0, 2), (5.65, .10, .36, .32, 2), (5.1, .14, .68, .62, 2.3), (4.0, .20, .92, .88, 2.6), (1.0, .22, .98, .98, 2.8),
         (-1.8, .32, .84, .82, 2.6), (-4.0, .58, .46, .50, 2.4), (-5.5, .80, .18, .24, 2.2), (-6.0, .85, 0, 0, 2)]
    k.loft([(f(a), 0, b * z, c * z, d * z, p) for a, b, c, d, p in G], 'sari', 22)
    # tekne alt gövdesi: kırmızı su altı, yan çene çizgisi ve basamak
    k.loft([(f(5.2), 0, -.35 * z, 0, 0), (f(4.4), 0, -.50 * z, .62 * z, .34 * z, 3), (f(.2), 0, -.56 * z, .80 * z, .34 * z, 3), (f(-.5), 0, -.55 * z, .78 * z, .30 * z, 3),
            (f(-.55), 0, -.42 * z, .5 * z, .2 * z, 3), (f(-2.6), 0, -.10 * z, 0, 0)], 'kirmizi', 14)
    for s in (1, -1):
        k.tube([(s * .45 * z, f(5.0), -.12 * z), (s * .93 * z, f(4.0), -.16 * z), (s * 1.0 * z, f(1.0), -.18 * z), (s * .88 * z, f(-1.4), -.08 * z)], .045 * z, 'koyu', 5)
        for i in range(5):
            k.sph((s * .945 * z, f(2.7 - i * .75), .46 * z), .12 * z, 'cam', 8, 5, (.35, 1, 1))
    # parlama önleyici koyu burun + çerçeveli kokpit
    k.loft([(f(5.62), 0, .30 * z, 0, 0), (f(5.3), 0, .42 * z, .34 * z, .26 * z, 2.2), (f(4.9), 0, .56 * z, .46 * z, .30 * z, 2.2), (f(4.7), 0, .5 * z, 0, 0)], 'siyah', 10)
    k.loft([(f(5.0), 0, .60 * z, 0, 0), (f(4.75), 0, .86 * z, .56 * z, .24 * z, 2.6), (f(4.2), 0, 1.08 * z, .66 * z, .24 * z, 2.6), (f(3.6), 0, 1.12 * z, .60 * z, .16 * z, 2.6), (f(3.3), 0, 1.1 * z, 0, 0)], 'cam', 12)
    for x in (-.24, .24):
        k.tube([(x * z, f(4.86), .98 * z), (x * z, f(4.2), 1.32 * z), (x * z, f(3.5), 1.27 * z)], .028 * z, 'sari', 4)
    # kanat: sarı orta, kırmızı uç, flap/kanatçık çizgileri
    W = lambda t: (.70 * X + (7.0 - .7) * X * t, 1.70 - .32 * t, 1.12 + .08 * t, 2.30 - .55 * t, .13 - .03 * t)
    st = lambda t, e=0, dz=0: (W(t)[0], f(W(t)[1]) + e, W(t)[2] * z + dz, f(W(t)[3]) + 2 * e, W(t)[4])
    k.wing([st(0), st(.74)], 'sari')
    k.wing([st(.74, .012), st(1, .012)], 'kirmizi')
    k.loft([(f(2.0), 0, 1.10 * z, 0, 0), (f(1.6), 0, 1.10 * z, .95 * X, .16 * z, 3), (f(-.6), 0, 1.08 * z, .9 * X, .12 * z, 3), (f(-1.1), 0, 1.0 * z, 0, 0)], 'sari', 12)
    for s in (1, -1):
        def y(t, u):
            a = st(t)
            return (s * a[0], a[1] - u * a[3], a[2] + (.42 if u < .75 else .2) * a[4] * a[3])
        k.tube([y(.03, .74), y(.70, .74)], .022 * z, 'koyu', 4)
        for t in (.28, .50, .70):
            k.tube([y(t, .74), y(t, .97)], .018 * z, 'koyu', 4)
        # şamandıra
        fx, fz = s * 6.0 * X, st(.84)[2]
        k.prof([(f(1.05), fz), (f(.35), fz), (f(.25), -.02 * z), (f(.95), -.02 * z)], fx - .05 * z, fx + .05 * z, 'kirmizi', .01)
        k.loft([(f(2.0), fx, -.18 * z, 0, 0), (f(1.6), fx, -.22 * z, .20 * z, .18 * z, 2.4), (f(.1), fx, -.20 * z, .25 * z, .22 * z, 2.4), (f(-.7), fx, -.12 * z, 0, 0)], 'kirmizi', 10)
        k.sph((s * 7.0 * X, f(.9), 1.2 * z), .08 * z, 'lamba', 6, 4)
    # haç kuyruk
    k.wing([(0, f(-3.9), .85 * z, f(2.3), .10), (0, f(-4.55), 1.9 * z, f(1.7), .10)], 'sari', False, 1.0)
    k.wing([(0, f(-4.54), 1.9 * z, f(1.72), .105), (0, f(-5.1), 3.1 * z, f(1.15), .10)], 'kirmizi', False, 1.0)
    k.wing([(.04, f(-4.55), 2.0 * z, f(1.45), .10), (1.7 * X, f(-4.8), 2.04 * z, f(1.15), .09)], 'sari')
    k.wing([(1.7 * X, f(-4.79), 2.04 * z, f(1.17), .10), (2.65 * X, f(-4.92), 2.07 * z, f(1.0), .09)], 'kirmizi')


def motor(k, x, L, z=1.0, prop=True, tag='', pr=1.35):
    """Kanat üstü turboprop: kaporta, hava alığı, egzoz, ıslak iz; pervane ayrı düğüm döner."""
    f = lambda v: v * L
    k.loft([(f(3.72), x, 1.42 * z, .24 * z, .24 * z), (f(3.4), x, 1.42 * z, .40 * z, .42 * z, 2.4), (f(1.6), x, 1.44 * z, .43 * z, .46 * z, 2.4),
            (f(.2), x, 1.36 * z, .30 * z, .30 * z, 2.4), (f(-.8), x, 1.28 * z, 0, 0)], 'sari', 14)
    k.loft([(f(3.62), x, 1.06 * z, .17 * z, .10 * z, 3), (f(2.8), x, 1.06 * z, .2 * z, .13 * z, 3), (f(2.4), x, 1.1 * z, 0, 0)], 'siyah', 10)
    k.tube([(x, f(2.72), 1.43 * z), (x, f(2.86), 1.43 * z)], .455 * z, 'koyu', 14)
    s = 1 if x > 0 else -1
    k.tube([(x + s * .34 * z, f(2.3), 1.5 * z), (x + s * .52 * z, f(1.9), 1.55 * z), (x + s * .54 * z, f(1.3), 1.55 * z)], [.10 * z, .10 * z, .085 * z], 'pas', 8)
    k.izgara(x - .2 * z, x + .2 * z, f(1.0), f(1.6), 1.84 * z, 3, h=.03 * z)
    if prop:
        return lib.prop(f'prop_{tag}', (x, f(3.80), 1.42 * z), pr, 4, k.M['koyu'], k.col, k.rt, chord=.22 * z, pitch=26)


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=5)
    ucak(k, 1.0, 1.0, 2)
    props = [motor(k, 2.45 * s, 1.0, tag=str(s)) for s in (1, -1)]
    for i, f in enumerate((1.5, .1)):
        k.box(-.5, .5, f - .5, f + .5, -.95, -.86, 'koyu', .02)
    k.kutle((.12, -1.55, 1.02), .42, lob=5, kok=0)
    k.goz((.12, -1.55, 1.36), .23)
    k.dokunac([(.2, -1.4, 1.2), (.75, -.5, 1.35), (1.5, .5, 1.42), (2.1, .7, 1.40)], .09)
    k.dokunac([(-.1, -1.4, 1.2), (-.8, -.4, 1.35), (-1.6, .0, 1.32), (-2.6, .3, 1.36)], .09)
    k.dokunac([(.0, -1.9, 1.2), (.18, -2.8, 1.25), (-.1, -3.7, 1.12), (.1, -4.3, 1.1)], .09)
    k.dokunac([(.3, -1.7, 1.1), (.85, -2.2, .7), (.62, -3.0, .3)], .08)
    k.catlak(1.2, 4.6, -.1, 1.2, 1.335, n=2, r=.02)
    k.catlak(-4.6, -1.2, -.1, 1.2, 1.335, n=2, r=.02)
    k.govde()
    k.outs += props
    return k.bitir()
