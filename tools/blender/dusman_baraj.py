"""Baraj Bekçisi (oyun adı: dam_keeper, Bölüm 4 bölge finali, kara/üs). Kemer baraj kesiti: kavisli beton gövde (arkada göl), kret
yolu ve korkuluklar, payandalar arasında dört radyal savak kapağı (`parca_kapak_1..4`, su topu), kaya yamaçlar, dipte
santral binası (`parca_santral`, Öz çekirdeği) ve kuyruksuyu. Zemin z=0, ön yüz +f. ~38 m en."""
import math

from b4_ortak import Kit

NAME = 'BARAJ'
H, RAD, SPAN = 9.0, 26.0, 0.55


def arc_f(x):
    return -RAD + 2 + math.sqrt(max(RAD * RAD - x * x, 0))


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=15)
    g = k.rng
    n = 28
    xs = [RAD * math.sin(-SPAN + 2 * SPAN * i / n) for i in range(n + 1)]

    def yay(d0, d1, z0, z1, m, bev=.05, a=0, b=n):
        k.plan([(x, arc_f(x) + d1) for x in xs[a:b + 1]] + [(x, arc_f(x) + d0) for x in reversed(xs[a:b + 1])], z0, z1, m, bev)
    # gövde: tabana doğru kalınlaşan dört beton kademe, kret yolu
    yay(-3.0, .55, 0, 2.2, 'beton2')
    yay(-3.0, .30, 2.2, 4.4, 'beton')
    yay(-3.0, .12, 4.4, 6.8, 'beton2')
    yay(-3.0, 0, 6.8, H, 'beton')
    yay(-3.25, .45, H, H + .35, 'beton')
    yay(-2.45, -.35, H + .35, H + .40, 'koyu', 0)
    yay(-3.25, -2.95, H + .35, H + .85, 'beton2', .03)
    yay(.15, .45, H + .35, H + .85, 'beton2', .03)
    for i in range(1, n, 2):
        x = (xs[i] + xs[i + 1]) / 2 if i < n else xs[i]
        k.box(x - .35, x + .35, arc_f(x) - 1.46, arc_f(x) - 1.34, H + .40, H + .42, 'krem', 0)
    for i in range(0, n + 1, 4):
        x = xs[i]
        k.tube([(x, arc_f(x) + .3, H + .8), (x, arc_f(x) + .3, H + 2.2), (x, arc_f(x) - .5, H + 2.35)], .06, 'koyu', 5)
        k.sph((x, arc_f(x) - .5, H + 2.28), .16, 'lamba', 7, 4)
    # payandalar ve su lekeleri
    for x in (-10.4, -5.0, 0, 5.0, 10.4):
        f = arc_f(x)
        k.prof([(f - .2, 0), (f + 1.5, 0), (f + .75, H - .3), (f - .2, H - .3)], x - .42, x + .42, 'beton', .08)
    for _ in range(14):
        x = g.uniform(-11.5, 11.5)
        w, z = g.uniform(.10, .28), g.uniform(3.5, 6.6)
        k.box(x - w, x + w, arc_f(x) - .1, arc_f(x) + .16, z, H - .1, 'tas2', 0)
    k.box(xs[0] - 2, xs[-1] + 2, -14.0, -3.0, H - 1.2, H - .6, 'su', 0)
    for _ in range(9):
        x, f = g.uniform(-11, 11), g.uniform(-13, -6)
        k.box(x - g.uniform(.6, 1.6), x + g.uniform(.6, 1.6), f, f + .1, H - .6, H - .57, 'kopuk', 0)
    # kaya yamaçlar + çalılar
    for s in (1, -1):
        xe = abs(xs[-1])
        k.loft([(arc_f(xe) + 2.2, s * (xe + 2.6), 3.2, 0, 0), (arc_f(xe) + 1.2, s * (xe + 2.8), 4.4, 2.7, 4.4, 2.5), (-6.5, s * (xe + 3.4), 5.1, 3.5, 5.1, 2.5),
                (-10.5, s * (xe + 3.6), 5.4, 3.7, 5.4, 2.5), (-14.0, s * (xe + 3.4), 5.0, 3.2, 5.0, 2.5)], 'kaya', 16)
        for v in k.p[-1].data.vertices:
            v.co.x += g.uniform(-.35, .35)
            v.co.z = max(0, v.co.z + g.uniform(-.5, .4))
        k.kayalar([(s * (xe + g.uniform(1.2, 5.2)), g.uniform(-13, 0), g.uniform(8.2, 10.0), g.uniform(.6, 1.3)) for _ in range(10)])
        k.kayalar([(s * (xe + g.uniform(-.5, 3.5)), g.uniform(-1.5, 1.2), g.uniform(.4, 3.0), g.uniform(.6, 1.2)) for _ in range(8)], 'tas2')
        for _ in range(16):
            k.sph((s * (xe + g.uniform(1.0, 5.6)), g.uniform(-13.4, -2.5), g.uniform(9.6, 10.6)), g.uniform(.4, .85), g.choice(('cim', 'yesil2')), 7, 5, (1, 1, .8))
    # kuyruksuyu havuzu
    k.box(-9.5, 9.5, 1.6, 6.2, 0, .14, 'su', 0)
    for s in (1, -1):
        k.box(9.5 * s, 10.1 * s, .5, 6.4, 0, .9, 'beton2', .06)
    for _ in range(14):
        x = g.uniform(5.0, 9.0) * g.choice((1, -1))
        k.sph((x, g.uniform(2.0, 4.2), .15), g.uniform(.25, .6), 'kopuk', 8, 5, (1.3, 1, .3))
    # gövdeyi saran Öz
    for s in (1, -1):
        k.dokunac([(1.4 * s, 3.4, .3), (3.6 * s, 2.6, 2.4), (4.9 * s, 3.0, 5.2), (5.2 * s, 1.9, 8.6), (6.6 * s, -.4, 9.8), (8.8 * s, -2.6, 9.7)], .36)
        k.dokunac([(1.0 * s, 2.9, 3.8), (.4 * s, 3.0, 6.0), (1.0 * s, 2.5, 8.6), (.6 * s, .6, 9.9), (2.2 * s, -1.6, 9.8)], .30)
        k.dokunac([(4.0 * s, 4.5, .3), (7.4 * s, 4.6, .5), (10.2 * s, 2.6, 1.4), (11.6 * s, .6, 4.0), (12.6 * s, -.8, 7.4)], .34)
        k.kutle((9.4 * s, arc_f(9.4) - 1.2, H + .3), .85, lob=6, kok=5, uz=1.9, z=H + .4)
    k.govde()
    # savak kapakları: beton çerçeve, kavisli çelik kapak, kaldırma motoru, su topu
    for i, x in enumerate((-7.5, -2.5, 2.5, 7.5)):
        f = arc_f(x)
        for s in (1, -1):
            k.box(x + 1.25 * s, x + 1.62 * s, f - .1, f + .95, 4.4, 8.5, 'beton', .06)
        k.box(x - 1.62, x + 1.62, f - .1, f + .95, 8.2, 8.65, 'beton', .06)
        k.prof([(f + .15, 4.7), (f + .45, 4.7), (f + .72, 5.8), (f + .74, 6.8), (f + .5, 8.1), (f + .15, 8.1)], x - 1.22, x + 1.22, 'mavi', .05)
        for z, d in ((5.2, .62), (6.0, .78), (6.9, .78), (7.6, .66)):
            k.box(x - 1.2, x + 1.2, f + d - .1, f + d + .08, z - .09, z + .09, 'koyu', .02)
        k.box(x - .8, x + .8, f + .1, f + 1.0, 8.65, 9.25, 'sari', .08)
        for s in (1, -1):
            k.axle(x + .85 * s, x + 1.15 * s, f + .55, 8.95, .30, 'koyu', 12)
        k.box(x - .55, x + .55, f + .6, f + 1.25, 5.35, 6.25, 'gri', .1)
        k.tube([(x, f + 1.1, 5.75), (x, f + 1.5, 5.75), (x, f + 1.55, 5.75), (x, f + 2.3, 5.7), (x, f + 2.3, 5.7 - .001), (x, f + 2.6, 5.68)][:4], [.46, .46, .34, .30], 'koyu', 14)
        k.tube([(x, f + 2.28, 5.7), (x, f + 2.62, 5.68)], .42, 'celik', 14)
        k.tube([(x, f + 2.60, 5.68), (x, f + 2.66, 5.68)], .30, 'su', 12)
        k.parca(f'kapak_{i + 1}', (x, f + .4, 6.4))
    # santral binası
    f0 = 2.0
    k.box(-4.5, 4.5, f0, f0 + 4.0, 0, 3.4, 'beton', .1)
    k.box(-4.8, 4.8, f0 - .1, f0 + 4.3, 3.4, 3.8, 'beton2', .08)
    k.box(-4.8, 4.8, f0 + 4.05, f0 + 4.3, 3.8, 4.15, 'beton', .04)
    for s in (1, -1):
        k.box(4.55 * s, 4.8 * s, f0 - .1, f0 + 4.3, 3.8, 4.15, 'beton', .04)
        k.box(2.3 * s, 4.2 * s, f0 + 2.6, f0 + 3.8, 3.8, 4.6, 'gri', .08)
        k.izgara(2.4 * s, 4.1 * s, f0 + 2.7, f0 + 3.7, 4.6, 4, h=.07)
        k.box(2.5 * s, 4.1 * s, f0 + .4, f0 + 1.9, 3.8, 4.9, 'koyu', .08)
        for q in (2.8, 3.3, 3.8):
            k.cyl(q * s, f0 + 1.15, 4.9, 5.55, .13, 'krem', 8, .09)
    for x in (-3.0, 0, 3.0):
        k.box(x - 1.0, x + 1.0, f0 + 3.95, f0 + 4.12, .1, 1.5, 'siyah', .02)
        k.box(x - .85, x + .85, f0 + 4.0, f0 + 4.3, .1, 1.0, 'kopuk', .08)
        k.box(x - .9, x + .9, f0 + 3.96, f0 + 4.08, 2.0, 3.0, 'cam', .02)
    k.kutle((0, f0 + 1.9, 3.7), 1.35, lob=8, kok=7, uz=1.8, z=3.85)
    k.goz((0, f0 + 1.9, 5.0), .85)
    k.catlak(-4.3, 4.3, f0 + .2, f0 + 3.9, 3.84, n=5, r=.05)
    k.parca('santral', (0, f0 + 2.0, 2.0))
    return k.bitir()
