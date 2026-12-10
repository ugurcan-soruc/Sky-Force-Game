"""Ele geçirilmiş uçaksavar (oyun adı: aa_gun). ~4 m çap. Kum torbalı çember, beton kaide, dönen ikiz namlulu kule (taret_1).
Bulaşma: kaidede şişkinlik, nişangâhta yeşil göz. Zemin z=0."""
import math

from kara_ortak import mats, blk, cyl, sph, eye, taret, infect, begin, finish, pbarrel

NAME = 'UCAKSAVAR'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats()
    cyl('kaide', (0, 0), 0.0, 0.3, 2.0, 1.9, m['concrete'], n=16)
    n = 16
    for layer, z in enumerate((0.38, 0.72)):
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * layer) / n
            if layer == 1 and 2 <= i <= 4:
                continue  # giriş boşluğu
            sph(f'torba{layer}_{i}', (1.95 * math.cos(a), 1.95 * math.sin(a), z), 0.4, m['sand'], seg=8, rings=5,
                scale=(1.2, 1.2, 0.5))
    tz = 0.3

    def kule():
        cyl('ayak', (0, 0), tz, tz + 0.7, 0.62, 0.5, m['body'], n=10)
        blk('besik', [(tz + 0.6, 0.55, -0.5, 0.5), (tz + 1.1, 0.5, -0.45, 0.4)], m['body'])
        for s in (1, -1):
            pbarrel(f'namlu_{s}', s * 0.28, 0.2, 2.5, tz + 1.0, 40, 0.07, m['dark'])
            blk(f'sarjor_{s}', [(tz + 0.65, 0.12, -0.3, 0.2, s * 0.68), (tz + 1.05, 0.12, -0.3, 0.2, s * 0.68)], m['body2'])
        blk('koltuk', [(tz + 0.5, 0.25, -0.95, -0.5), (tz + 0.85, 0.22, -0.9, -0.55)], m['dark'])
        eye('goz', (0, -0.15, tz + 1.12), 0.2, m['core'])
    taret(1, (0, 0, tz), kule)
    infect([((-1.1, -0.9, 0.32), 0.5), ((1.0, 0.9, 0.32), 0.35)],
           [[(-1.1, -0.9), (-0.4, -0.3)], [(1.0, 0.9), (0.4, 0.3)], [(-1.1, -0.9), (-1.5, 0.6)]], m['blob'], m['vein'],
           lambda x, f: 0.3, seed=21)
    return finish(offset)
