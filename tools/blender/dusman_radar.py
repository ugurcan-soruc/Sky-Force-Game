"""Ele geçirilmiş radar istasyonu (oyun adı: radar). ~4 m. Beton taban, kafes kule, tepede dönen dizi anten (rotor_radar).
Bulaşma: antenin ortası yeşil göz, kule bacaklarına sarılmış damar, tabanda şişkinlik. Zemin z=0."""
from kara_ortak import mats, blk, cyl, eye, infect, begin, finish, part, strut, ribbon

NAME = 'RADAR'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats()
    blk('taban', [(0.0, 1.6, -1.6, 1.6), (0.3, 1.5, -1.5, 1.5)], m['concrete'])
    blk('kabin', [(0.3, 0.6, -1.4, -0.4, -0.85), (1.2, 0.55, -1.35, -0.45, -0.85)], m['body'])
    top = 2.6
    legs = [(-0.75, -0.75), (0.75, -0.75), (0.75, 0.75), (-0.75, 0.75)]
    for i, (x, f) in enumerate(legs):
        strut(f'bacak{i}', (x * 1.3, f * 1.3, 0.3), (x * 0.75, f * 0.75, top), 0.12, m['metal'])
    for k, z in enumerate((1.1, 1.9)):
        sc = 1.3 - (1.3 - 0.75) * (z - 0.3) / (top - 0.3)
        for i in range(4):
            a, b = legs[i], legs[(i + 1) % 4]
            strut(f'kusak{k}_{i}', (a[0] * sc, a[1] * sc, z), (b[0] * sc, b[1] * sc, z), 0.07, m['metal'])
            strut(f'capraz{k}_{i}', (a[0] * sc, a[1] * sc, z - 0.7), (b[0] * sc, b[1] * sc, z), 0.05, m['metal'])
    blk('platform', [(top, 0.75, -0.75, 0.75), (top + 0.15, 0.75, -0.75, 0.75)], m['body2'])
    rz = top + 0.15

    def anten():
        cyl('direk', (0, 0), rz, rz + 0.5, 0.18, 0.15, m['dark'], n=8)
        blk('dizi', [(rz + 0.4, 1.5, 0.05, 0.25), (rz + 1.7, 1.5, -0.15, 0.05)], m['body'])
        blk('dizi_arka', [(rz + 0.5, 0.4, -0.45, 0.05), (rz + 1.1, 0.3, -0.35, -0.05)], m['dark'])
        eye('goz', (0, 0.1, rz + 1.72), 0.28, m['core'])
    part('rotor_radar', (0, 0, rz), anten)
    infect([((0.9, 0.9, 0.3), 0.5)], [[(0.9, 0.9), (0.4, 0.2), (-0.6, -0.9)]], m['blob'], m['vein'], lambda x, f: 0.3, seed=41)
    for i, (x, f) in enumerate(legs[:2]):
        ribbon(f'bacak_damar{i}', [(x * 1.25, f * 1.25, 0.35), (x * 1.05, f * 1.05, 1.2), (x * 0.82, f * 0.82, 2.3)], 0.07, 0.05,
               m['vein'])
    return finish(offset)
