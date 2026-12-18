"""Zırhlı uçaksavar (oyun adı: spaa, Bölüm 3, kara). Paletli zırhlı gövde + üstünde dönen ikiz otomatik toplu
taret (`taret_ana`) ve taretin arkasında dönen hedefleme radar çanağı (`rotor_radar`).
Zemin z=0 (palet tabanı). Burun +f. ~5.8 m boy."""
import lib
from askeri_ortak import axle, cyl, seam, slats
from boss_ortak import box, make_turret, tube
from dusman_gorunum import kara_mats
from lib import F

NAME = 'ZIRHLI_AA'


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kara_mats()
    body, body2, shade, dark, metal, steel, accent, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'core', 'hot', 'red'))

    parts = []
    for s in (1, -1):
        x = 1.25 * s
        parts.append(lib.loft(f'palet_{s}', [
            (2.55, x, 0.44, 0.34, 0.18, 4.0),
            (2.20, x, 0.44, 0.38, 0.42, 4.0),
            (-2.15, x, 0.44, 0.38, 0.42, 4.0),
            (-2.55, x, 0.44, 0.34, 0.18, 4.0),
        ], dark, col, rt, n=10, sharp=40))
        for k, f in enumerate((-1.8, -0.9, 0.0, 0.9, 1.8)):
            parts.append(axle(f'teker_{s}_{k}', 1.58 * s, 1.66 * s, f, 0.42, 0.28, metal, col, rt, n=8))
        si, so = sorted((1.56 * s, 1.66 * s))
        parts.append(box(f'etek_{s}', si, so, -2.25, 2.25, 0.56, 0.92, body2, col, rt))
        parts.append(box(f'serit_{s}', si, so, -1.4, -0.6, 0.92, 0.96, accent, col, rt))

    # ana gövde + ön eğimli burun + arka motor ızgarası + çekirdek
    parts.append(lib.loft('govde', [
        (2.85, 0, 0.62, 0.95, 0.16, 4.0),
        (2.20, 0, 0.78, 1.15, 0.36, 4.0),
        (-2.20, 0, 0.80, 1.15, 0.38, 4.0),
        (-2.65, 0, 0.72, 0.96, 0.28, 4.0),
    ], body, col, rt, n=12, sharp=40))
    parts += slats('motor_izgara', -0.75, 0.75, -2.2, -1.4, 1.16, 5, dark, col, rt, h=0.05, fill=0.5)
    parts.append(seam('govde_hat', -1.1, 1.1, 1.3, 1.35, 1.16, dark, col, rt, h=0.03))
    parts.append(cyl('cekirdek_cerceve', 0, -1.8, 1.14, 1.24, 0.28, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, -1.8, 1.24), 0.20, core, col, rt, seg=8, rings=4, scale=(1, 1, 0.55)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # dönen ikiz uçaksavar tareti (`taret_ana`)
    piv = (0.0, 0.15, 1.18)
    tp = [
        cyl('tur_taban', piv[0], piv[1], 1.16, 1.32, 0.92, dark, col, rt, n=10),
        box('tur_govde', -0.82, 0.82, -0.75, 0.95, 1.30, 1.98, body2, col, rt, shrink_f1=0.82),
        box('tur_serit', -0.84, 0.84, -0.25, 0.25, 1.96, 2.02, accent, col, rt),
        cyl('tur_kupola', 0.35, -0.20, 1.98, 2.18, 0.28, shade, col, rt, n=8),
        lib.sphere('tur_optik', (0.0, 0.96, 1.72), 0.16, red, col, rt, seg=6, rings=4),
    ]
    # iki yanda uzun uçaksavar namlusu + yan cephane kutuları
    for s in (1, -1):
        bx = 0.62 * s
        tp.append(box(f'cephane_{s}', min(0.75 * s, 1.08 * s), max(0.75 * s, 1.08 * s), -0.35, 0.45, 1.36, 1.90, shade, col, rt))
        tp.append(tube(f'namlu_kilif_{s}', [(bx, 0.55, 1.68), (bx, 1.55, 1.92)], 0.13, steel, col, rt, n=6))
        tp.append(tube(f'namlu_{s}', [(bx, 1.50, 1.91), (bx, 3.45, 2.38)], [0.08, 0.065], dark, col, rt, n=6))
        tp.append(tube(f'agiz_{s}', [(bx, 3.30, 2.35), (bx, 3.55, 2.41)], [0.10, 0.11], metal, col, rt, n=6))
    tur = make_turret('ana', piv, tp)
    tur.parent = rt

    # taret arkasında hedefleme radarı (`rotor_radar`)
    rx, rf, rz = 0.0, -0.68, 2.02
    rp = [
        cyl('rad_mast', rx, rf, rz, rz + 0.42, 0.10, dark, col, rt, n=6),
        box('rad_canak', -0.62, 0.62, rf - 0.12, rf + 0.12, rz + 0.40, rz + 0.88, body, col, rt),
        box('rad_serit', -0.58, 0.58, rf + 0.11, rf + 0.15, rz + 0.56, rz + 0.72, accent, col, rt),
    ]
    rad = lib.join(rp, 'rotor_radar')
    p = F(rx, rf, rz)
    from mathutils import Matrix
    rad.data.transform(Matrix.Translation(rad.location - p))
    rad.location = p
    rad.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, tur, rad]), 'dims': lib.dims(rt)}
