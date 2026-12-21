"""Biçer (oyun adı: harvester, Bölüm 3 boss, kara). Öz'ün sardığı dev zırhlı biçerdöver:
önde çok geniş tırpan/döner dişli ızgara (`parca_cutter`), ağır paletli gövde, büyük tahıl/Öz haznesi,
iki yanda dönen silah kuleleri (`taret_tower_l`, `taret_tower_r`), arkada boşaltma helezonu ve çekirdek kubbesi.
Zemin z=0. ~12.5 m boy."""
import math

import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_gorunum import boss_mats
from boss_ortak import box, gun_turret, make_part, tube
from lib import F

NAME = 'BICER'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('kara')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    # ağır paletler + arka yönlendirici tekerler
    for s in (1, -1):
        x = 2.45 * s
        parts.append(lib.loft(f'palet_{s}', [
            (2.8, x, 0.72, 0.68, 0.35, 4.0),
            (2.2, x, 0.72, 0.72, 0.72, 4.0),
            (-2.6, x, 0.72, 0.72, 0.72, 4.0),
            (-3.4, x, 0.72, 0.68, 0.35, 4.0),
        ], dark, col, rt, n=10, sharp=40))
        for k, f in enumerate((-2.2, -1.1, 0.0, 1.1, 2.2)):
            parts.append(axle(f'teker_{s}_{k}', 3.12 * s, 3.22 * s, f, 0.68, 0.45, metal, col, rt, n=8))
        # arka geniş dev lastik
        parts.append(axle(f'arka_teker_{s}', 2.10 * s, 2.95 * s, -4.2, 0.82, 0.82, dark, col, rt, n=10))
        parts.append(axle(f'arka_jant_{s}', 2.90 * s, 3.02 * s, -4.2, 0.82, 0.42, accent, col, rt, n=8))

    # yüksek kutumsu biçerdöver ana gövdesi + üst tahıl/Öz haznesi
    parts.append(box('govde_alt', -2.15, 2.15, -4.9, 2.8, 0.75, 2.45, body, col, rt))
    parts.append(box('hazne', -2.35, 2.35, -3.6, 1.4, 2.40, 3.95, body2, col, rt, shrink_f1=0.92))
    parts.append(box('hazne_serit', -2.38, 2.38, -2.0, -0.4, 3.88, 3.98, accent, col, rt))
    parts.append(box('kabin', -1.25, 1.25, 1.3, 3.1, 2.35, 3.85, dark, col, rt, shrink_f1=0.82))
    parts.append(seam('kabin_cam', -1.18, 1.18, 2.95, 3.12, 3.35, steel, col, rt, h=0.42))
    parts += slats('arka_izgara', -1.6, 1.6, -4.7, -3.7, 2.46, 5, dark, col, rt, h=0.06, fill=0.5)
    # yanal boşaltma borusu (karakteristik biçerdöver silueti)
    parts.append(tube('bosaltma_boru', [(-1.8, -1.8, 3.4), (-4.6, -3.4, 3.9)], [0.30, 0.24], metal, col, rt, n=8))
    parts.append(tube('egzoz', [(1.7, -4.2, 2.4), (1.7, -4.5, 4.3)], [0.18, 0.14], dark, col, rt, n=8))
    parts.append(lib.sphere('egzoz_uc', (1.7, -4.5, 4.35), 0.14, hot, col, rt, seg=6, rings=4))

    # arka güvertede parlayan Öz çekirdeği
    parts.append(cyl('cekirdek_cerceve', 0, -2.4, 3.90, 4.12, 0.82, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -2.4, 4.16), 0.62, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.6)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # kopabilir parça 1: parca_cutter (dev ön tırpan / döner dişli biçme tablası)
    cp = [
        box('cutter_boynuz', -1.4, 1.4, 2.7, 4.2, 1.0, 2.1, shade, col, rt),
        box('cutter_taban', -5.4, 5.4, 3.8, 5.5, 0.45, 1.45, body2, col, rt),
        box('cutter_serit', -5.45, 5.45, 4.4, 4.9, 1.42, 1.54, accent, col, rt),
        tube('cutter_tambur', [(-5.2, 5.15, 1.55), (5.2, 5.15, 1.55)], 0.55, metal, col, rt, n=10),
    ]
    for s in (1, -1):
        cp.append(box(f'cutter_yan_{s}', min(5.1 * s, 5.55 * s), max(5.1 * s, 5.55 * s), 3.7, 6.2, 0.40, 2.05, body, col, rt, shrink_f1=0.6))
    for k in range(11):
        bx = -4.6 + k * 0.92
        cp.append(box(f'dis_{k}', bx - 0.16, bx + 0.16, 5.4, 6.35, 0.55, 1.25, steel, col, rt, shrink_f1=0.2))
    for k in range(6):
        a = 2 * math.pi * k / 6
        cp.append(tube(f'tambur_cubuk_{k}', [(-5.1, 5.15 + 0.62 * math.cos(a), 1.55 + 0.62 * math.sin(a)),
                                             (5.1, 5.15 + 0.62 * math.cos(a), 1.55 + 0.62 * math.sin(a))],
                       0.06, dark, col, rt, n=4))
    p_cut = make_part('cutter', (0, 4.6, 1.2), cp)
    p_cut.parent = rt

    # kopabilir parça 2 & 3: yan silah kuleleri (`taret_tower_l`, `taret_tower_r`)
    tl = gun_turret('tower_l', (-2.1, -1.0, 3.95), 1.35, body, dark, col, rt, barrels=2, blen=2.4)
    tr = gun_turret('tower_r', (2.1, -1.0, 3.95), 1.35, body, dark, col, rt, barrels=2, blen=2.4)
    tl.parent = rt
    tr.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, p_cut, tl, tr]), 'dims': lib.dims(rt)}
