"""Tünel topu (oyun adı: tunnel_gun, Bölüm 4, kara/yapı). Yamaca gömülü eski demiryolu tüneli: kesme taş kemer, kilit taşı,
yan istinat duvarları, içeriden çıkan raylar, üstünde ot ve kaya; ağızda dönen kalkanlı ikiz top (`taret_main`).
Zemin z=0, namlu +f. ~5.6 m en."""
import math

from b4_ortak import Kit

NAME = 'TUNEL_TOPU'


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=8)
    g = k.rng
    k.loft([(-2.6, 0, .55, 0, 0), (-2.3, 0, .75, 1.9, .85, 2.2), (-1.4, 0, 1.15, 2.65, 1.45, 2.3), (-.5, 0, 1.25, 2.8, 1.75, 2.4), (.2, 0, 1.2, 2.55, 1.5, 2.4)], 'cim', n=18)
    for ob in k.p[-1:]:
        for v in ob.data.vertices:
            v.co.z = max(0, v.co.z + g.uniform(-.09, .09))
    k.kayalar([(g.uniform(-2.3, 2.3), g.uniform(-2.0, -.5), 1.9 + g.uniform(-.2, .5), g.uniform(.18, .42)) for _ in range(9)])
    k.kayalar([(s * g.uniform(2.3, 2.7), g.uniform(-1.6, .6), .25, g.uniform(.3, .5)) for s in (1, -1) for _ in range(3)])
    for _ in range(12):
        k.sph((g.uniform(-2.2, 2.2), g.uniform(-2.0, -.3), 2.5 + g.uniform(-.35, .15)), g.uniform(.15, .28), g.choice(('yesil2', 'cim')), 7, 5, (1, 1, .75))
    # karanlık ağız + taş duvar sıraları + kemer taşları
    k.box(-1.25, 1.25, -.9, .30, 0, 2.3, 'siyah', 0)
    for s in (1, -1):
        for r in range(6):
            x = 1.28 if r % 2 else 1.38
            k.box(x * s, 1.72 * s, .12, .74 + g.uniform(-.03, .03), r * .40, r * .40 + .37, g.choice(('tas', 'tas2')), .04)
            k.box(1.75 * s, 2.12 * s, .16, .70 + g.uniform(-.03, .03), r * .40, r * .40 + .37, g.choice(('tas', 'tas2')), .04)
        k.plan([(2.1 * s, .7), (2.1 * s, .3), (2.72 * s, 1.2), (2.62 * s, 1.5)], 0, 1.5, 'tas2', .05)
        k.box(2.0 * s, 2.0 * s + .5 * s, .4, .9, 1.5, 1.66, 'tas', .04)
    n = 11
    for i in range(n):
        a0, a1 = math.pi * i / n + .02, math.pi * (i + 1) / n - .02
        d = .10 if i == n // 2 else 0
        ri, ro, zc = 1.20, 1.72 + d, 1.15
        P = [(ri * math.cos(a0), zc + ri * .95 * math.sin(a0)), (ro * math.cos(a0), zc + ro * .95 * math.sin(a0)),
             (ro * math.cos(a1), zc + ro * .95 * math.sin(a1)), (ri * math.cos(a1), zc + ri * .95 * math.sin(a1))]
        vs = [(x, .10, z) for x, z in P] + [(x, .84 + d, z) for x, z in P]
        k._mk('kemer', vs, k._yan(4), 'tas' if i % 2 else 'beton', .035)
    k.box(-2.2, 2.2, .06, .80, 2.62, 2.86, 'tas', .05)
    for i in range(6):
        k.box(-2.1 + i * .72, -1.5 + i * .72, .12, .70, 2.86, 3.08, 'tas2' if i % 2 else 'tas', .05)
    # raylar ve traversler
    for i in range(5):
        k.box(-.75, .75, .25 + i * .36, .42 + i * .36, .0, .09, 'ahsap', .01)
    for s in (1, -1):
        k.box(.48 * s, .56 * s, .1, 2.05, .09, .19, 'pas', 0)
    for s in (1, -1):
        k.box(1.45 * s, 1.62 * s, .84, .98, 1.75, 2.0, 'lamba', .02)
    # Öz
    k.kutle((-1.35, .15, 2.95), .48, lob=5, kok=5, uz=2.0, z=2.9)
    k.goz((-1.35, .15, 3.36), .24)
    k.dokunac([(-1.5, .5, 3.1), (-1.75, .95, 2.6), (-1.7, .98, 1.6), (-1.95, 1.0, .5)], .11)
    k.dokunac([(-1.0, .5, 3.1), (-.7, 1.0, 2.7), (-.4, .96, 2.35), (-.5, .9, 1.9)], .09)
    k.dokunac([(1.9, .3, 2.95), (2.05, .95, 2.5), (1.85, .95, 1.4), (2.1, 1.1, .3)], .10)
    k.catlak(-.4, 1.9, .15, .7, 3.10, n=3, r=.02)
    k.govde()
    # dönen top: taban, kalkan, ikiz namlu
    k.cyl(0, .4, .45, .70, .62, 'koyu', 16)
    k.box(-.5, .5, -.05, .75, .70, 1.25, 'gri', .08)
    k.plan([(-.78, .72), (.78, .72), (.62, .98), (-.62, .98)], .62, 1.62, 'gri', .05, k=.86)
    k.namlu((0, .8, 1.08), 2.0, .085, ara=.42)
    k.box(-.34, .34, 1.15, 1.35, .98, 1.18, 'koyu', .03)
    k.parca('main', (0, .4, .55), taret=True)
    return k.bitir()
