"""Orman Biçeri (oyun adı: feller, Bölüm 4 boss, kara). Ağaç kesme makinesi (harvester/feller-buncher): geniş paletli
şasi, dönen üst gövde, uzun eklemli hidrolik kol (`parca_kol`), kol ucunda dev dairesel testere başı (`parca_testere`),
korumalı kabin (`parca_kabin`), arkada karşı ağırlık ve Öz çekirdeği. Zemin z=0. Kol +f. ~15 m boy."""
import math

import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_gorunum import boss_mats
from boss_ortak import box, make_part, tube

NAME = 'ORMAN_BICER'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))
    parts = []
    for s in (1, -1):
        x = 2.3 * s
        parts.append(lib.loft(f'palet_{s}', [(3.4, x, 0.7, 0.75, 0.35, 4.0), (2.9, x, 0.7, 0.78, 0.7, 4.0),
                                             (-2.9, x, 0.7, 0.78, 0.7, 4.0), (-3.4, x, 0.7, 0.75, 0.35, 4.0)],
                              dark, col, rt, n=10, sharp=40))
        for k in range(6):
            parts.append(axle(f'makara_{s}_{k}', 3.05 * s, 3.12 * s, -2.5 + k, 0.62, 0.40, metal, col, rt, n=8))
    parts.append(box('alt_sasi', -1.6, 1.6, -2.4, 2.4, 0.9, 1.5, shade, col, rt))
    parts.append(cyl('doner_tabla', 0, 0, 1.5, 1.75, 1.9, metal, col, rt, n=18))
    parts.append(box('ust_govde', -2.2, 2.2, -3.4, 1.6, 1.75, 3.4, body, col, rt))
    parts.append(box('karsi_agirlik', -2.3, 2.3, -4.6, -3.2, 1.75, 3.6, body2, col, rt))
    parts += slats('motor_izgara', -1.7, 1.7, -3.0, -1.2, 3.41, 6, dark, col, rt, h=0.06, fill=0.5)
    parts.append(seam('serit', -2.32, 2.32, -4.6, 1.6, 2.4, accent, col, rt, h=0.16))
    for s in (1, -1):
        parts.append(tube(f'egzoz_{s}', [(1.6 * s, -3.8, 3.6), (1.6 * s, -3.8, 4.8)], 0.15, metal, col, rt, n=6))
        parts.append(lib.sphere(f'egzoz_uc_{s}', (1.6 * s, -3.8, 4.85), 0.13, hot, col, rt, seg=6, rings=3))
    parts.append(cyl('cekirdek_cerceve', 0, -2.0, 3.4, 3.65, 0.9, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -2.0, 3.68), 0.7, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.6)))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # parça: kabin (kafesli, sağ önde)
    kb = [box('kabin', 0.4, 2.1, -0.4, 1.6, 3.4, 5.4, body2, col, rt, shrink_f1=0.92),
          seam('kabin_cam', 0.48, 2.02, 1.55, 1.63, 4.7, dark, col, rt, h=0.6)]
    for k in range(4):
        x = 0.6 + k * 0.45
        kb.append(tube(f'kafes_{k}', [(x, 1.68, 3.6), (x, 1.68, 5.3)], 0.04, steel, col, rt, n=4))
    kb.append(lib.sphere('kabin_lamba', (1.25, 0.6, 5.55), 0.15, red, col, rt, seg=6, rings=3))
    kb.append(lib.sphere('far', (0.6, 1.64, 5.2), 0.14, lamp, col, rt, seg=6, rings=3))
    p_kabin = make_part('kabin', (1.25, 0.6, 4.4), kb)
    p_kabin.parent = rt

    # parça: eklemli kol (bom + ön kol + pistonlar)
    a0, a1, a2 = (-0.9, 1.2, 2.6), (-0.9, 5.2, 6.2), (-0.9, 9.0, 3.2)
    kl = [tube('bom', [a0, a1], [0.45, 0.36], accent, col, rt, n=6),
          tube('on_kol', [a1, a2], [0.34, 0.28], accent, col, rt, n=6),
          tube('piston_1', [(-0.9, 1.2, 1.9), (-0.9, 3.9, 4.6)], 0.16, steel, col, rt, n=6),
          tube('piston_2', [(-0.9, 4.6, 6.7), (-0.9, 7.8, 4.6)], 0.14, steel, col, rt, n=6),
          axle('mafsal', -1.4, -0.4, a1[1], a1[2], 0.32, metal, col, rt, n=8)]
    p_kol = make_part('kol', (-0.9, 4.0, 4.5), kl)
    p_kol.parent = rt

    # parça: dairesel testere başı (dikey kafa + yatay dev disk + dişler)
    cx, cf = -0.9, 9.6
    ts = [box('kafa', cx - 0.7, cx + 0.7, cf - 0.9, cf + 0.4, 1.2, 3.4, body2, col, rt),
          tube('disk', [(cx, cf + 0.2, 0.9), (cx, cf + 0.2, 1.15)], 2.2, steel, col, rt, n=24),
          cyl('gobek', cx, cf + 0.2, 1.15, 1.45, 0.5, dark, col, rt, n=10)]
    for k in range(16):
        a = 2 * math.pi * k / 16
        ts.append(lib.loft(f'dis_{k}', [(cf + 0.2 + 2.1 * math.sin(a), cx + 2.1 * math.cos(a), 1.02, 0.14, 0.12),
                                        (cf + 0.2 + 2.55 * math.sin(a + 0.12), cx + 2.55 * math.cos(a + 0.12), 1.02, 0, 0)],
                           accent if k % 2 else metal, col, rt, n=4))
    ts.append(tube('koruma', [(cx - 1.6, cf - 1.2, 1.5), (cx - 2.3, cf + 0.2, 1.5), (cx - 1.6, cf + 1.6, 1.5)], 0.12, dark, col, rt, n=5))
    p_tes = make_part('testere', (cx, cf + 0.2, 1.4), ts)
    p_tes.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov, p_kabin, p_kol, p_tes]), 'dims': lib.dims(rt)}
