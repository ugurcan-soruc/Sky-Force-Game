"""Su Bombacısı (oyun adı: water_bomber, Bölüm 4 boss, hava). Yangın uçağının dört motorlu dev sürümü: iç motorlar
(`parca_motor_sol`, `parca_motor_sag`) ve karındaki su tankı (`parca_su_tanki`) kopar, kanat altında iki yan top.
Burun +f. ~24 m boy, 30 m açıklık."""
import lib
from b4_ortak import Kit
from dusman_yangin import motor, ucak

NAME = 'SU_BOMBACI'
L, X, Z = 2.0, 15.0 / 7.0, 1.9


def build(offset=(0, 0, 0)):
    k = Kit(NAME, offset, seed=11)
    ucak(k, L, X, 4, Z)
    props = [motor(k, 9.6 * s, L, Z, tag=f'dis_{s}', pr=2.5) for s in (1, -1)]
    for s in (1, -1):
        k.box(6.6 * s, 7.6 * s, 1.0, 4.0, 1.35, 1.95, 'koyu', .1)
        k.namlu((7.1 * s, 3.8, 1.6), 2.8, .15, ara=.5)
    k.kutle((0, -3.4, 1.95), 1.15, lob=7, kok=0)
    k.goz((0, -3.4, 2.95), .62)
    for s in (1, -1):
        k.dokunac([(.4 * s, -3.0, 2.4), (1.8 * s, -1.0, 2.7), (3.4 * s, .6, 2.75), (4.7 * s, 1.0, 2.9)], .24)
        k.dokunac([(.5 * s, -3.4, 2.4), (2.4 * s, -2.2, 2.5), (5.4 * s, -.6, 2.45), (8.4 * s, .3, 2.6)], .20)
        k.dokunac([(.6 * s, -4.0, 2.2), (1.75 * s, -4.4, 1.6), (1.55 * s, -5.8, .8)], .2)
        k.catlak(3 * s, 11 * s, -.4, 2.4, 2.56, n=4, r=.045)
    k.dokunac([(0, -4.2, 2.5), (.35, -6.0, 2.5), (-.25, -7.6, 2.2), (.2, -9.0, 2.1)], .22)
    k.catlak(-.7, .7, 1.0, 6.4, 2.28, n=2, r=.045)
    k.govde()
    k.outs += props
    for tag, s in (('motor_sol', -1), ('motor_sag', 1)):
        p = motor(k, 4.8 * s, L, Z, tag=tag, pr=2.5)
        p.name = tag + '_pervane'
        k.add(p)
        k.parca(tag, (4.8 * s, 3.0, 2.2))
    k.loft([(6.4, 0, -1.2, 0, 0), (5.4, 0, -1.55, 1.3, .62, 3), (-1.4, 0, -1.65, 1.42, .66, 3), (-2.6, 0, -1.3, 0, 0)], 'gri', 14)
    for f in (4.4, 2.6, .8, -.9):
        k.box(-.95, .95, f - .7, f + .7, -2.40, -2.24, 'koyu', .05)
    for f in (3.5, 1.7, -.1):
        k.box(-1.48, 1.48, f - .1, f + .1, -2.0, -1.2, 'celik', .03)
    k.parca('su_tanki', (0, 1.8, -1.8))
    return k.bitir()
