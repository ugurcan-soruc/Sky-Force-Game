"""Tünel Delici (oyun adı: tunnel_borer, Bölüm 4 boss, kara). Öz'ün sardığı tünel açma makinesi (TBM): uzun silindir
gövde, önde dişli dev dönen kesici kafa (`parca_kesici_kafa`, kopar), iki yanda açılan destek kolları
(`parca_destek_sol`, `parca_destek_sag`), arkada kabin, konveyör ve Öz çekirdeği. Zemin z=0. Kafa +f. ~14 m boy."""
import math

import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_gorunum import boss_mats
from boss_ortak import box, make_part, tube

NAME = 'TUNEL_DELICI'
R = 2.0      # gövde yarıçapı
ZC = 2.2     # gövde ekseni yüksekliği


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))
    parts = []
    # silindir gövde (ön kalkan + orta gövde + arka bölüm)
    parts.append(tube('kalkan', [(0, 3.2, ZC), (0, 5.4, ZC)], R + 0.15, body2, col, rt, n=16))
    parts.append(tube('govde', [(0, -3.6, ZC), (0, 3.2, ZC)], R, body, col, rt, n=16))
    for k, f in enumerate((2.2, 0.0, -2.2)):
        parts.append(tube(f'halka_{k}', [(0, f - 0.15, ZC), (0, f + 0.15, ZC)], R + 0.08, shade, col, rt, n=16))
    parts.append(tube('serit', [(0, 3.9, ZC), (0, 4.4, ZC)], R + 0.17, accent, col, rt, n=16))
    # alt kızak / paletler
    for s in (1, -1):
        parts.append(box(f'kizak_{s}', min(1.2 * s, 2.2 * s), max(1.2 * s, 2.2 * s), -4.0, 5.0, 0.0, 0.55, dark, col, rt))
        for k in range(6):
            parts.append(axle(f'makara_{s}_{k}', 2.2 * s, 2.28 * s, -3.4 + k * 1.6, 0.30, 0.24, metal, col, rt, n=8))
    # arka bölüm: kabin + konveyör + hidrolik itici silindirler
    parts.append(box('arka_platform', -1.9, 1.9, -7.2, -3.4, 0.55, 1.25, shade, col, rt))
    parts.append(box('kabin', -1.6, -0.2, -5.6, -4.0, 1.25, 2.85, body2, col, rt, shrink_f1=0.9))
    parts.append(seam('kabin_cam', -1.55, -0.25, -4.05, -3.98, 2.35, dark, col, rt, h=0.40))
    parts.append(tube('konveyor', [(0.9, -3.4, 2.4), (0.9, -7.6, 3.6)], 0.45, metal, col, rt, n=8))
    parts += slats('konveyor_bant', 0.55, 1.25, -7.4, -3.6, 3.0, 8, dark, col, rt, h=0.05, fill=0.4)
    for s in (1, -1):
        parts.append(tube(f'itici_{s}', [(1.3 * s, -3.4, 1.6), (1.3 * s, -5.8, 1.1)], 0.18, steel, col, rt, n=6))
    # sırtta Öz çekirdeği + uyarı lambaları
    parts.append(cyl('cekirdek_cerceve', 0, -1.0, ZC + R - 0.1, ZC + R + 0.15, 0.85, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -1.0, ZC + R + 0.18), 0.65, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.6)))
    for s in (1, -1):
        parts.append(lib.sphere(f'lamba_{s}', (1.4 * s, -5.6, 2.95), 0.12, red, col, rt, seg=6, rings=3))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # kopar 1: dönen kesici kafa (disk + 8 kol + dişler + merkez koni)
    kp = [tube('kafa_disk', [(0, 5.4, ZC), (0, 5.9, ZC)], R + 0.35, steel, col, rt, n=20),
          lib.loft('kafa_koni', [(5.9, 0, ZC, 0.6, 0.6), (6.7, 0, ZC, 0, 0)], hot, col, rt, n=10)]
    for k in range(8):
        a = 2 * math.pi * k / 8
        c, s = math.cos(a), math.sin(a)
        kp.append(tube(f'kafa_kol_{k}', [(0.5 * c, 5.95, ZC + 0.5 * s), ((R + 0.2) * c, 5.95, ZC + (R + 0.2) * s)], 0.16, dark, col, rt, n=5))
        for j in (0.9, 1.5, 2.1):
            kp.append(lib.loft(f'dis_{k}_{j}', [(6.0, j * c, ZC + j * s, 0.10, 0.10), (6.35, j * c, ZC + j * s, 0, 0)],
                               accent if j == 2.1 else metal, col, rt, n=6))
    p_kafa = make_part('kesici_kafa', (0, 5.8, ZC), kp)
    p_kafa.parent = rt

    # kopar 2-3: yanlara açılan destek kolları (pabuç + piston + kol ucunda top)
    outs = [p_kafa, gov]
    for tag, s in (('destek_sol', -1), ('destek_sag', 1)):
        dp = [box(f'{tag}_pabuc', min(2.0 * s, 3.4 * s), max(2.0 * s, 3.4 * s), 0.6, 2.8, 1.2, 3.4, body2, col, rt, shrink_f1=0.85),
              tube(f'{tag}_piston', [(1.9 * s, 1.7, 2.3), (3.6 * s, 1.7, 2.3)], 0.26, steel, col, rt, n=8),
              box(f'{tag}_uc', min(3.4 * s, 4.1 * s), max(3.4 * s, 4.1 * s), 0.9, 2.5, 1.6, 3.0, shade, col, rt),
              tube(f'{tag}_namlu', [(3.75 * s, 2.5, 2.7), (3.75 * s, 4.6, 2.7)], 0.13, dark, col, rt, n=6),
              seam(f'{tag}_serit', min(2.0 * s, 3.4 * s), max(2.0 * s, 3.4 * s), 0.6, 2.8, 3.0, accent, col, rt, h=0.12)]
        p = make_part(tag, (2.8 * s, 1.7, 2.3), dp)
        p.parent = rt
        outs.append(p)
    rt.location = lib.F(*offset)
    return {'tris': lib.tris(outs), 'dims': lib.dims(rt)}
