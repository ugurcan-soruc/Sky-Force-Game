"""Ele geçirilmiş deniz mayını (oyun adı: sea_mine). ~1.6 m. Boynuzlu küre, mor kabuk, tepede tek yeşil göz, damarlar.
Su hattı z=0 (küre yarı batık)."""
import math

from kara_ortak import mats, sph, eye, ribbon, vein_path, begin, finish, strut

NAME = 'MAYIN'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats()
    R, cz = 0.7, 0.15
    sph('kabuk', (0, 0, cz), R, m['blob2'], seg=14, rings=9)
    for i in range(8):
        a = 2 * math.pi * i / 8
        for el in ((0.35,) if i % 2 else (0.9,)):
            d = (math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))
            p0 = (d[0] * R * 0.9, d[1] * R * 0.9, cz + d[2] * R * 0.9)
            p1 = (d[0] * R * 1.3, d[1] * R * 1.3, cz + d[2] * R * 1.3)
            strut(f'boynuz{i}', p0, p1, 0.08, m['metal'])
            sph(f'boynuz_uc{i}', p1, 0.07, m['vein'], seg=6, rings=4)
    eye('goz', (0, 0, cz + R * 0.95), 0.22, m['core'])

    def zf(x, f):
        return cz + math.sqrt(max(0.0, R * R - x * x - f * f)) - 0.02
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.4
        wp = [(0.1 * math.cos(a), 0.1 * math.sin(a)), (0.4 * math.cos(a + 0.3), 0.4 * math.sin(a + 0.3)),
              (0.62 * math.cos(a + 0.5), 0.62 * math.sin(a + 0.5))]
        ribbon(f'damar{i}', vein_path(wp, zf, seg=3, amp=0.04, seed=80 + i), 0.06, 0.04, m['vein'])
    return finish(offset)
