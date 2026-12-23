"""Teleferik kabini (oyun adı: cable_cabin, Bölüm 4). Kablodan kopmuş, Öz'ün havada dolaştırdığı kabin:
yuvarlatılmış kutu kabin, yeşil damarlı camlar, tepede askı kolu ve iki makaralı arabası, altında küçük itici.
Burun +f. ~3.2 m boy."""
import lib
from askeri_ortak import axle, cyl, seam
from boss_ortak import box, tube
from hava_ortak import hava_mats, isik

NAME = 'TELEFERIK'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, core, cam, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'cam', 'hot', 'red'))
    parts = []
    # kabin: köşeleri yuvarlak kutu (süperelips loft)
    parts.append(lib.loft('kabin', [
        (1.20, 0, 0.0, 0.85, 0.80, 4.0), (1.35, 0, 0.0, 0.78, 0.74, 4.0),
        (-1.35, 0, 0.0, 0.78, 0.74, 4.0), (-1.20, 0, 0.0, 0.85, 0.80, 4.0)], body, col, rt, n=16, sharp=35))
    parts.append(box('tavan', -0.80, 0.80, -1.25, 1.25, 0.74, 0.90, body2, col, rt))
    parts.append(box('taban', -0.82, 0.82, -1.25, 1.25, -0.88, -0.74, shade, col, rt))
    # cam bantları (dört yanda) + yeşil damarlar
    parts.append(box('cam_on', -0.70, 0.70, 1.30, 1.37, -0.05, 0.55, cam, col, rt))
    parts.append(box('cam_arka', -0.70, 0.70, -1.37, -1.30, -0.05, 0.55, cam, col, rt))
    for s in (1, -1):
        parts.append(box(f'cam_yan_{s}', min(0.80 * s, 0.86 * s), max(0.80 * s, 0.86 * s), -1.05, 1.05, -0.05, 0.55, cam, col, rt))
        parts.append(tube(f'damar_{s}', [(0.87 * s, -0.9, 0.05), (0.87 * s, -0.3, 0.40), (0.87 * s, 0.2, 0.12), (0.87 * s, 0.8, 0.48)],
                          0.03, core, col, rt, n=4))
    parts.append(tube('damar_on', [(-0.55, 1.38, 0.08), (-0.1, 1.38, 0.45), (0.3, 1.38, 0.15), (0.6, 1.38, 0.50)], 0.03, core, col, rt, n=4))
    parts.append(seam('serit', -0.86, 0.86, -1.36, 1.36, -0.30, accent, col, rt, h=0.12))
    # askı kolu + araba (iki makara) + kopuk kablo uçları
    parts.append(tube('aski', [(0, 0, 0.90), (0, 0, 1.55), (0, 0.15, 1.95)], 0.09, metal, col, rt, n=6))
    parts.append(box('araba', -0.18, 0.18, -0.70, 0.95, 1.90, 2.15, dark, col, rt))
    for k, f in enumerate((-0.45, 0.70)):
        parts.append(axle(f'makara_{k}', -0.22, 0.22, f, 2.25, 0.22, steel, col, rt, n=10))
    parts.append(tube('kablo_on', [(0, 1.05, 2.40), (0, 1.60, 2.30), (0.10, 1.95, 2.05)], 0.035, dark, col, rt, n=4))
    parts.append(tube('kablo_arka', [(0, -0.80, 2.40), (0, -1.35, 2.32), (-0.08, -1.70, 2.12)], 0.035, dark, col, rt, n=4))
    # altında Öz'ün eklediği itici + çekirdek
    parts.append(cyl('itici', 0, -0.2, -1.25, -0.88, 0.32, metal, col, rt, n=10))
    parts.append(lib.sphere('itici_alev', (0, -0.2, -1.30), 0.22, hot, col, rt, seg=8, rings=4, scale=(1, 1, 0.5)))
    parts.append(lib.sphere('cekirdek', (0, 0.6, 0.92), 0.18, core, col, rt, seg=8, rings=4, scale=(1, 1, 0.6)))
    parts.append(isik('lamba', (0, 1.38, 0.72), 0.07, red, col, rt))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    rt.location = lib.F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
