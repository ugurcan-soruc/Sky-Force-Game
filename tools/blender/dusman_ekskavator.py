"""Ekskavatör (oyun adı: excavator, Bölüm 4, kara). Paletli şasi, üstünde dönen kabin ve karşı ağırlık,
öne uzanan iki parçalı eklemli kol ve dişli kepçe; kolun hidrolik pistonları, kabin yanında Öz çekirdeği.
Zemin z=0. Burun (kepçe) +f. ~8 m boy."""
import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_ortak import box, tube
from dusman_gorunum import kara_mats

NAME = 'EKSKAVATOR'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'red'))
    parts = []
    # paletler
    for s in (1, -1):
        x = 1.30 * s
        parts.append(lib.loft(f'palet_{s}', [
            (2.0, x, 0.42, 0.40, 0.20, 4.0), (1.7, x, 0.42, 0.42, 0.42, 4.0),
            (-1.7, x, 0.42, 0.42, 0.42, 4.0), (-2.0, x, 0.42, 0.40, 0.20, 4.0)], dark, col, rt, n=10, sharp=40))
        for k, f in enumerate((-1.3, -0.45, 0.45, 1.3)):
            parts.append(axle(f'makara_{s}_{k}', 1.70 * s, 1.76 * s, f, 0.40, 0.24, metal, col, rt, n=8))
    parts.append(box('alt_sasi', -0.85, 0.85, -1.3, 1.3, 0.55, 0.95, shade, col, rt))
    parts.append(cyl('doner_tabla', 0, 0, 0.95, 1.10, 1.05, metal, col, rt, n=16))
    # üst yapı: kabin (sol önde), motor bölmesi, karşı ağırlık (arkada)
    parts.append(box('ust_govde', -1.25, 1.25, -1.9, 1.0, 1.10, 2.05, body, col, rt))
    parts.append(box('karsi_agirlik', -1.30, 1.30, -2.45, -1.6, 1.10, 2.10, body2, col, rt))
    parts += slats('motor_izgara', -0.9, 0.9, -1.5, -0.4, 2.06, 5, dark, col, rt, h=0.05, fill=0.5)
    parts.append(box('kabin', -1.20, -0.15, 0.1, 1.35, 2.05, 3.10, body2, col, rt, shrink_f1=0.92))
    parts.append(seam('kabin_cam', -1.15, -0.20, 1.30, 1.37, 2.75, dark, col, rt, h=0.50))
    parts.append(seam('serit', -1.27, 1.27, -2.45, 1.0, 1.55, accent, col, rt, h=0.12))
    parts.append(tube('egzoz', [(0.8, -1.2, 2.05), (0.8, -1.2, 2.75)], 0.08, metal, col, rt, n=6))
    # eklemli kol: bom (yukarı-ileri) + ön kol (aşağı-ileri) + kepçe
    b0, b1, b2 = (0.35, 0.9, 1.6), (0.35, 3.5, 3.6), (0.35, 5.6, 1.5)
    parts.append(tube('bom', [b0, b1], [0.30, 0.24], accent, col, rt, n=6))
    parts.append(tube('on_kol', [b1, b2], [0.22, 0.18], accent, col, rt, n=6))
    parts.append(tube('piston_bom', [(0.35, 0.9, 1.15), (0.35, 2.6, 3.0)], 0.10, steel, col, rt, n=6))
    parts.append(tube('piston_kol', [(0.35, 3.0, 3.95), (0.35, 5.0, 2.3)], 0.09, steel, col, rt, n=6))
    parts.append(axle('mafsal', 0.05, 0.65, b1[1], b1[2], 0.20, metal, col, rt, n=8))
    parts.append(box('kepce', -0.30, 1.0, 5.3, 6.3, 0.35, 1.55, dark, col, rt, shrink_f1=0.7))
    for k in range(5):
        x = -0.15 + k * 0.27
        parts.append(box(f'dis_{k}', x - 0.06, x + 0.06, 6.2, 6.6, 0.30, 0.45, steel, col, rt, shrink_f1=0.3))
    parts.append(cyl('cekirdek_cerceve', 0.7, 0.3, 2.05, 2.20, 0.32, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0.7, 0.3, 2.24), 0.24, core, col, rt, seg=8, rings=4, scale=(1, 1, 0.6)))
    parts.append(lib.sphere('lamba', (-0.7, 0.7, 3.15), 0.08, red, col, rt, seg=6, rings=3))
    parts.append(lib.sphere('far', (-0.5, 1.38, 2.3), 0.10, lamp, col, rt, seg=6, rings=3))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
