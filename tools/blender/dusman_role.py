"""Ele geçirilmiş spor rölesi (oyun adı: spore_relay). ~6 m. Kayaya kök salmış sap, üstünde dev kabarcık BAŞ (iri yeşil göz),
çevresinde dönen anten halkası (rotor_role). Rölenin kendisi düşman ağının bir düğümüdür. Zemin z=0."""
import math

from kara_ortak import mats, blk, cyl, eye, blob, ribbon, vein_path, begin, finish, part, strut

NAME = 'ROLE'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats()
    blob('kaya', (0, 0, 0.2), 2.5, m['concrete2'], seed=3, flat_z=0.4, lod=1.0)
    cyl('sap', (0, 0), 0.6, 3.3, 0.62, 0.38, m['blob2'], n=10)
    for i in range(4):  # kökler
        a = math.pi / 4 + i * math.pi / 2
        strut(f'kok{i}', (0.3 * math.cos(a), 0.3 * math.sin(a), 1.3), (1.9 * math.cos(a), 1.9 * math.sin(a), 0.5), 0.3, m['blob2'])
    blob('bas', (0, 0, 3.9), 1.45, m['blob'], seed=8, flat_z=0.85, lod=1.0)
    eye('goz', (0, 0.35, 4.95), 0.55, m['core'])
    rz = 4.2

    def halka():
        n = 12
        for k in range(n):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            strut(f'halka{k}', (2.2 * math.cos(a0), 2.2 * math.sin(a0), rz), (2.2 * math.cos(a1), 2.2 * math.sin(a1), rz), 0.14,
                  m['metal'])
        for k in range(3):
            a = 2 * math.pi * k / 3
            strut(f'kol{k}', (0.6 * math.cos(a), 0.6 * math.sin(a), rz), (2.2 * math.cos(a), 2.2 * math.sin(a), rz), 0.1, m['dark'])
            blk(f'verici{k}', [(rz - 0.1, 0.18, 2.2 * math.sin(a) - 0.18, 2.2 * math.sin(a) + 0.18, 2.2 * math.cos(a)),
                               (rz + 0.45, 0.12, 2.2 * math.sin(a) - 0.12, 2.2 * math.sin(a) + 0.12, 2.2 * math.cos(a))],
                m['vein'])
    part('rotor_role', (0, 0, rz), halka)

    def zf(x, f):
        return 0.2 + 2.5 * 0.4 * max(0.0, 1 - (x * x + f * f) / 6.25) ** 0.5
    for i in range(5):
        a = 2 * math.pi * i / 5 + 0.3
        wp = [(0.5 * math.cos(a), 0.5 * math.sin(a)), (1.3 * math.cos(a + 0.2), 1.3 * math.sin(a + 0.2)),
              (2.2 * math.cos(a + 0.35), 2.2 * math.sin(a + 0.35))]
        ribbon(f'damar{i}', vein_path(wp, zf, seg=3, amp=0.1, seed=90 + i), 0.12, 0.06, m['vein'])
    return finish(offset)
