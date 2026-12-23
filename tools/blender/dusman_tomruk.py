"""Tomruk kamyonu (oyun adı: logging_truck, Bölüm 4, kara). Uzun burunlu orman kamyonu: önde motor kaputu ve kabin,
arkada dikmeli kasada tomruk yığını, kabinin arkasında kısa yükleme vinci, kabin üstünde Öz'ün taktığı ikiz namlu.
Zemin z=0. Burun +f. ~7.6 m boy."""
import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_ortak import box, tube
from dusman_gorunum import kara_mats

NAME = 'TOMRUK'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'red'))
    wood = lib.mat('gp_dusman_kara_tomruk', '#7a5a38', rough=0.9)
    wood_end = lib.mat('gp_dusman_kara_tomruk_kesit', '#c9a06a', rough=0.85)
    parts = []
    # şasi + tekerlekler (önde 1, arkada 2 aks)
    parts.append(box('sasi', -0.55, 0.55, -3.7, 3.6, 0.55, 0.80, dark, col, rt))
    for f in (2.65, -1.6, -2.9):
        for s in (1, -1):
            parts.append(axle(f'teker_{f}_{s}', 0.78 * s, 1.18 * s, f, 0.52, 0.52, dark, col, rt, n=10))
            parts.append(axle(f'jant_{f}_{s}', 1.16 * s, 1.22 * s, f, 0.52, 0.26, steel, col, rt, n=8))
    # uzun motor kaputu + ızgara + farlar
    parts.append(box('kaput', -0.85, 0.85, 1.9, 3.75, 0.80, 1.75, body, col, rt, shrink_f1=0.9))
    parts += slats('izgara', -0.70, 0.70, 3.70, 3.80, 1.0, 5, steel, col, rt, h=0.05, fill=0.6)
    for s in (1, -1):
        parts.append(lib.sphere(f'far_{s}', (0.66 * s, 3.80, 1.55), 0.12, lamp, col, rt, seg=8, rings=4))
        parts.append(tube(f'egzoz_{s}', [(0.98 * s, 1.75, 1.0), (0.98 * s, 1.75, 2.85)], 0.08, metal, col, rt, n=6))
    # kabin
    parts.append(box('kabin', -1.05, 1.05, 0.6, 1.95, 0.80, 2.65, body2, col, rt))
    parts.append(seam('cam', -0.98, 0.98, 1.93, 1.99, 2.05, dark, col, rt, h=0.45))
    parts.append(seam('kabin_serit', -1.07, 1.07, 0.6, 1.95, 1.30, accent, col, rt, h=0.12))
    # kabin arkasında kısa vinç (kule + bom + kanca)
    parts.append(cyl('vinc_kule', 0, 0.2, 0.80, 2.4, 0.28, shade, col, rt, n=8))
    parts.append(tube('vinc_bom', [(0, 0.2, 2.35), (0.3, -1.6, 3.15), (0.4, -2.8, 3.0)], 0.13, accent, col, rt, n=6))
    parts.append(tube('vinc_halat', [(0.4, -2.8, 2.95), (0.4, -2.8, 2.35)], 0.03, dark, col, rt, n=4))
    parts.append(box('vinc_kepce', 0.2, 0.6, -3.0, -2.6, 2.10, 2.35, steel, col, rt))
    # kasa: taban + dikmeler + tomruk yığını (3-2-1)
    parts.append(box('kasa', -1.10, 1.10, -3.75, 0.25, 0.80, 0.95, shade, col, rt))
    for f in (0.1, -1.8, -3.6):
        for s in (1, -1):
            parts.append(tube(f'dikme_{f}_{s}', [(1.05 * s, f, 0.95), (1.05 * s, f, 2.35)], 0.06, metal, col, rt, n=5))
    rows = [(-0.66, 1.25), (0.0, 1.25), (0.66, 1.25), (-0.33, 1.80), (0.33, 1.80), (0.0, 2.32)]
    for k, (x, z) in enumerate(rows):
        parts.append(tube(f'tomruk_{k}', [(x, 0.15, z), (x, -3.85, z)], 0.30, wood, col, rt, n=8))
        parts.append(cyl(f'kesit_{k}', x, -3.86, z - 0.29, z + 0.29, 0.02, wood_end, col, rt, n=8))
    # kabin üstünde ikiz namlu ve Öz çekirdeği
    parts.append(cyl('taret', 0, 1.25, 2.65, 2.90, 0.42, dark, col, rt, n=10))
    for s in (1, -1):
        parts.append(tube(f'namlu_{s}', [(0.14 * s, 1.4, 2.80), (0.14 * s, 2.6, 2.80)], 0.06, metal, col, rt, n=6))
    parts.append(lib.sphere('cekirdek', (0, 1.0, 2.95), 0.20, core, col, rt, seg=8, rings=4, scale=(1, 1, 0.6)))
    parts.append(lib.sphere('lamba', (0, 1.9, 2.70), 0.07, red, col, rt, seg=6, rings=3))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
