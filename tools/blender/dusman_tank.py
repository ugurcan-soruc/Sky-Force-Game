"""Kovan sıradan düşman tankı (tank). Dar-alçak çift palet, kama gövde, tek taret (taret_ana) + tek uzun namlu.
Mor damar: gövde sırtı + taret; yeşil çekirdek taret arkasında. Zemin z=0. Boy 9.0 (namlu dahil), en 4.8
(%53), namlu palet önünden 1.0 (%11) taşar."""
import lib
from boss_ortak import box, kovan_mats, make_turret, tube

NAME = 'TANK'

TRACK_X = 1.80
TRACK_W = 0.60
TUR_AT = (0.0, -0.4, 1.30)
BARREL_Z = 1.78
BARREL_END = 5.0


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kovan_mats()
    body, body2, dark, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'vein', 'core'))

    parts = []
    for s in (1, -1):
        x = TRACK_X * s
        parts.append(lib.loft(f'palet_{s}', [
            (4.00, x, 0.60, TRACK_W * 0.8, 0.22, 4.0),
            (3.60, x, 0.60, TRACK_W, 0.48, 4.0),
            (2.80, x, 0.60, TRACK_W, 0.60, 4.0),
            (-2.80, x, 0.60, TRACK_W, 0.60, 4.0),
            (-3.70, x, 0.60, TRACK_W, 0.48, 4.0),
            (-4.00, x, 0.60, TRACK_W * 0.8, 0.22, 4.0),
        ], dark, col, rt, n=8, sharp=40))
        parts.append(tube(f'palet_damar_{s}', [(x, 3.0, 1.21), (x, -3.0, 1.21)], 0.06, vein, col, rt, n=4))

    parts.append(lib.loft('govde', [
        (3.90, 0, 0.88, 0.90, 0.16, 4.0),
        (3.40, 0, 0.92, 1.45, 0.34, 4.0),
        (2.40, 0, 0.98, 1.55, 0.40, 4.0),
        (-3.20, 0, 0.98, 1.55, 0.40, 4.0),
        (-3.80, 0, 0.94, 1.30, 0.30, 4.0),
    ], body, col, rt, n=8, sharp=40))
    parts.append(box('motor', -0.9, 0.9, -3.6, -1.8, 1.30, 1.50, body2, col, rt, shrink_f1=0.9))
    for s in (1, -1):
        parts.append(tube(f'govde_damar_{s}', [(0.85 * s, 3.3, 1.22), (1.0 * s, 1.0, 1.39), (1.0 * s, -1.0, 1.39), (0.9 * s, -3.1, 1.35)],
                          0.06, vein, col, rt, n=4))
    parts.append(tube('govde_damar_orta', [(0, 3.5, 1.12), (0, 2.0, 1.28)], 0.06, vein, col, rt, n=4))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    tp = []
    tp.append(tube('tt_taban', [(0, TUR_AT[1], 1.25), (0, TUR_AT[1], 1.45)], 1.00, dark, col, rt, n=8))
    tp.append(lib.loft('tt_kule', [
        (1.30, 0, 1.68, 0.60, 0.22, 3.2),
        (0.80, 0, 1.70, 1.00, 0.28, 3.2),
        (-0.40, 0, 1.72, 1.10, 0.30, 3.2),
        (-1.50, 0, 1.70, 0.95, 0.27, 3.2),
        (-1.80, 0, 1.66, 0.60, 0.20, 3.2),
    ], body, col, rt, n=8, sharp=40))
    tp.append(tube('tt_namlu', [(0, 1.0, BARREL_Z), (0, 3.2, BARREL_Z), (0, BARREL_END - 0.3, BARREL_Z)], [0.20, 0.15, 0.13], dark, col, rt, n=6))
    tp.append(tube('tt_agiz', [(0, BARREL_END - 0.3, BARREL_Z), (0, BARREL_END, BARREL_Z)], [0.22, 0.22], body2, col, rt, n=6))
    tp.append(tube('tt_damar', [(0, 0.9, 2.02), (0, -0.6, 2.04), (0, -1.5, 1.94)], 0.06, vein, col, rt, n=4))
    tp.append(lib.sphere('tt_cekirdek', (0, -0.95, 2.02), 0.26, core, col, rt, seg=8, rings=4, scale=(1.0, 1.0, 0.8)))
    make_turret('ana', TUR_AT, tp)

    rt.location = lib.F(*offset)
    objs = [o for o in rt.children if o.type == 'MESH']
    guns = {'taret_ana_namlu_ucu': (0, BARREL_END, BARREL_Z), 'taret_ana_eksen': TUR_AT}
    return {'tris': lib.tris(objs), 'dims': lib.dims(rt), 'guns': {k: tuple(round(x, 3) for x in v) for k, v in guns.items()}}
