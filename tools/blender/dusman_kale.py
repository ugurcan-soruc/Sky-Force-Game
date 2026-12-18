"""Yürüyen kale (oyun adı: walker_fortress) — Bölüm 3 boss'u. ~18 m. Dört bacaklı kale gövdesi: burçlu duvarlar,
köşe kuleleri, tepede kafes içinde parlayan yeşil "tohum" kapsülü. Bacaklarda damarlar.
Taretler: taret_1 ön ikiz top, taret_2/3 ön köşe kulelerinde CIWS. Zemin z=0, ön +f."""
import math

import lib
from boss_ortak import make_part
import gemi_ortak as G
from gemi_ortak import blk, cyl, sph, eye, blob, ribbon, vein_path, begin, finish, gun_taret, ciws_taret
from kara_ortak import mats, strut

NAME = 'KALE'


def build(offset=(0, 0, 0)):
    begin(NAME)
    m = mats('#5d5a52')
    zb, zt = 6.0, 9.2
    W, D = 4.8, 5.8
    blk('govde', [(zb - 1.2, W - 1.0, -D + 1.0, D - 1.0), (zb, W, -D, D), (zt, W, -D, D), (zt + 0.3, W - 0.2, -D + 0.2, D - 0.2)],
        m['concrete2'])
    blk('kaburga', [(zb + 0.9, W + 0.12, -D - 0.12, D + 0.12), (zb + 1.3, W + 0.12, -D - 0.12, D + 0.12)], m['body'])
    # burçlar (mazgallı siper)
    for i in range(9):
        f = -D + 0.6 + i * (2 * D - 1.2) / 8
        for s in (1, -1):
            blk(f'burc_{s}{i}', [(zt + 0.3, 0.35, f - 0.3, f + 0.3, s * (W - 0.4)), (zt + 1.0, 0.35, f - 0.3, f + 0.3, s * (W - 0.4))],
                m['concrete'])
    for i in range(7):
        x = -W + 0.7 + i * (2 * W - 1.4) / 6
        for s in (1, -1):
            blk(f'burc_on_{s}{i}', [(zt + 0.3, 0.3, s * (D - 0.4) - 0.35, s * (D - 0.4) + 0.35, x),
                                     (zt + 1.0, 0.3, s * (D - 0.4) - 0.35, s * (D - 0.4) + 0.35, x)], m['concrete'])
    # köşe kuleleri
    corners = [(sx * W, sf * D) for sx in (1, -1) for sf in (1, -1)]
    for i, (x, f) in enumerate(corners):
        cyl(f'kule{i}', (x, f), zb - 0.4, zt + 2.2, 1.35, 1.2, m['concrete'], n=8)
        if f < 0:
            cyl(f'kule_cati{i}', (x, f), zt + 2.2, zt + 3.8, 1.45, 0.15, m['body'], n=8)
    # bacaklar: gövde köşesinden dışa diz, sonra yere ayak; ön bacaklar kopabilir parça (`parca_leg_fl`, `parca_leg_fr`)
    for i, (x, f) in enumerate(corners):
        sx, sf = (1 if x > 0 else -1), (1 if f > 0 else -1)
        hip = (x * 0.75, f * 0.75, zb - 0.6)
        knee = (x + sx * 2.6, f + sf * 2.2, zb + 1.2)
        foot = (x + sx * 3.4, f + sf * 3.0, 0.4)
        if sf > 0:
            saved = G._parts
            G._parts = []
            try:
                strut(f'uyluk{i}', hip, knee, 1.1, m['body'])
                strut(f'baldir{i}', knee, foot, 0.9, m['body2'])
                sph(f'diz{i}', knee, 0.85, m['dark'], seg=10, rings=6)
                cyl(f'ayak{i}', (foot[0], foot[1]), 0.0, 0.5, 1.4, 1.1, m['dark'], n=8)
                ribbon(f'bacak_damar{i}', [(hip[0], hip[1], hip[2] + 0.55), (knee[0] * 0.98, knee[1] * 0.98, knee[2] + 0.7),
                                           (foot[0] * 0.99, foot[1] * 0.99, 1.0)], 0.2, 0.08, m['vein'])
                lp = make_part('leg_fr' if sx > 0 else 'leg_fl', knee, G._parts)
                lp.parent = G._rt
            finally:
                G._parts = saved
        else:
            strut(f'uyluk{i}', hip, knee, 1.1, m['body'])
            strut(f'baldir{i}', knee, foot, 0.9, m['body2'])
            sph(f'diz{i}', knee, 0.85, m['dark'], seg=10, rings=6)
            cyl(f'ayak{i}', (foot[0], foot[1]), 0.0, 0.5, 1.4, 1.1, m['dark'], n=8)
            ribbon(f'bacak_damar{i}', [(hip[0], hip[1], hip[2] + 0.55), (knee[0] * 0.98, knee[1] * 0.98, knee[2] + 0.7),
                                       (foot[0] * 0.99, foot[1] * 0.99, 1.0)], 0.2, 0.08, m['vein'])
    # tepede tohum kapsülü + kafes
    tz = zt + 0.3
    sph('tohum', (0, -1.2, tz + 1.8), 1.9, m['seed'], seg=14, rings=9, scale=(1, 1, 1.15))
    for k in range(6):
        a = 2 * math.pi * k / 6
        pts = [(2.3 * math.cos(a) * math.sin(t), -1.2 + 2.3 * math.sin(a) * math.sin(t), tz + 1.8 - 2.5 * math.cos(t))
               for t in [0.35 + 0.45 * j for j in range(6)]]
        for j in range(len(pts) - 1):
            strut(f'kafes{k}_{j}', pts[j], pts[j + 1], 0.16, m['metal'])
    blob('kovan_arka', (-1.8, -4.0, tz + 0.2), 1.6, m['blob'], seed=201, lod=0.9)
    blob('kovan_yan', (3.0, 1.5, tz + 0.15), 1.1, m['blob2'], seed=202, lod=0.9)
    eye('goz', (0.0, 3.4, tz + 0.35), 0.75, m['core'])
    for i, wp in enumerate([[(0, -1.2), (2.5, -3.5), (4.2, -5.2)], [(0, -1.2), (-3.0, 1.0), (-4.2, 4.5)], [(0, -1.2), (0.5, 3.0)]]):
        ribbon(f'damar{i}', vein_path(wp, lambda x, f: tz, seg=4, amp=0.2, seed=210 + i), 0.24, 0.1, m['vein'])
    gun_taret(1, (0.0, D - 1.6, tz), 1.1, m['body'], m['dark'], barrels=2, spacing=0.45, blen=3.6)
    ciws_taret(2, (W, D, zt + 2.2), 0.9, m['body'], m['dark'])
    ciws_taret(3, (-W, D, zt + 2.2), 0.9, m['body'], m['dark'])
    return finish(offset)
