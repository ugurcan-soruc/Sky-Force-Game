"""Ele geçirilmiş sığınak (oyun adı: bunker). ~5 m çap. Altıgen beton gövde, basık kubbe, önde mazgal bandı, arkada kapı.
Bulaşma: çatıda büyük şişkinlik ve yeşil göz, yanlardan inen damarlar. Zemin z=0, mazgal +f."""
from kara_ortak import mats, blk, cyl, sph, eye, infect, begin, finish

NAME = 'SIGINAK'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats()
    cyl('govde', (0, 0), 0.0, 1.4, 2.5, 2.15, m['concrete'], n=6)
    sph('kubbe', (0, 0, 1.38), 2.15, m['concrete2'], seg=6, rings=4, scale=(1, 1, 0.42))
    blk('mazgal', [(0.75, 1.3, 1.75, 2.35), (1.05, 1.2, 1.7, 2.25)], m['dark'])
    blk('mazgal_siperi', [(1.05, 1.45, 1.7, 2.45), (1.2, 1.45, 1.75, 2.45)], m['concrete2'])
    blk('kapi', [(0.0, 0.55, -2.4, -2.1), (1.1, 0.55, -2.35, -2.1)], m['body2'])
    blk('kapi_siper', [(0.0, 1.1, -3.0, -2.75), (0.9, 1.1, -2.95, -2.75)], m['concrete2'])
    infect([((0.3, -0.4, 2.0), 1.05), ((-1.3, 0.6, 1.55), 0.45), ((1.3, 0.9, 1.5), 0.35)],
           [[(0.3, -0.4), (1.6, -1.0), (2.1, -1.2)], [(0.3, -0.4), (-1.3, 0.6), (-2.0, 1.0)], [(0.3, -0.4), (0.0, 1.5), (0.0, 2.0)]],
           m['blob'], m['vein'], lambda x, f: 1.38 + 0.9 * max(0.0, 1 - (x * x + f * f) / 4.6), seed=51)
    eye('goz', (0.0, 0.55, 2.35), 0.38, m['core'])
    return finish(offset)
