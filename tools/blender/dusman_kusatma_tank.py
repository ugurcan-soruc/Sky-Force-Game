"""Kovan kuşatma tankı (siege_tank, kara boss). Geniş çift palet + yol tekerleri, alçak zırhlı gövde, arka güverte
sırtında yeşil çekirdek (kovan_cekirdek), büyük ana taret + uzun top (taret_ana, ayrı düğüm) ve gövde üstünde iki
küçük yardımcı taret (taret_yan_sol, taret_yan_sag). Mor damar: taret sırtı, gövde, palet çamurluğu.
Zemin z=0 (palet tabanı). Boy ~13.3 m (namlu dahil), en ~7.6 m."""
import lib
from boss_ortak import box, gun_turret, kovan_mats, make_turret, tube
from lib import F

NAME = 'SIEGETANK'

TRACK_X = 2.95      # palet merkezi
TRACK_W = 0.78      # palet yarı genişliği
HULL_TOP = 1.80
TUR_AT = (0.0, -0.3, 1.80)   # ana taret dönme ekseni
BARREL_END = 8.3


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kovan_mats()
    body, body2, dark, hive, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'hive', 'vein', 'core'))

    parts = []
    # çift palet
    for s in (1, -1):
        x = TRACK_X * s
        parts.append(lib.loft(f'palet_{s}', [
            (4.70, x, 0.78, TRACK_W * 0.8, 0.30, 4.0),
            (4.30, x, 0.78, TRACK_W, 0.62, 4.0),
            (3.30, x, 0.78, TRACK_W, 0.78, 4.0),
            (-3.30, x, 0.78, TRACK_W, 0.78, 4.0),
            (-4.40, x, 0.78, TRACK_W, 0.62, 4.0),
            (-4.80, x, 0.78, TRACK_W * 0.8, 0.30, 4.0),
        ], dark, col, rt, n=12, sharp=40))
        # yol tekerleri (dış yüz) + tahrik dişlisi/avara
        xo = x + s * (TRACK_W - 0.02)
        for k, f in enumerate((-3.5, -2.1, -0.7, 0.7, 2.1, 3.5)):
            parts.append(tube(f'teker_{s}_{k}', [(xo, f, 0.78), (xo + s * 0.1, f, 0.78)], [0.5, 0.5], body2, col, rt, n=8))
        # palet üstü damar
        parts.append(tube(f'palet_damar_{s}', [(x + s * 0.2, 3.8, 1.70), (x + s * 0.2, 0.0, 1.71), (x + s * 0.2, -3.8, 1.70)],
                          [0.07, 0.08, 0.07], vein, col, rt, n=5))

    # alçak zırhlı gövde (kama burun)
    hull_secs = [
        (5.40, 0, 1.00, 1.20, 0.18, 4.0),
        (4.60, 0, 1.14, 2.00, 0.42, 4.0),
        (3.20, 0, 1.28, 2.45, 0.54, 4.0),
        (-3.60, 0, 1.28, 2.45, 0.54, 4.0),
        (-4.80, 0, 1.22, 2.10, 0.46, 4.0),
        (-5.10, 0, 1.14, 1.70, 0.34, 4.0),
    ]
    parts.append(lib.loft('govde', hull_secs, body, col, rt, n=16, sharp=40))
    # arka motor güvertesi: yükseltilmiş panel + çekirdek kubbesi + egzoz
    parts.append(box('motor_guverte', -1.5, 1.5, -4.7, -2.6, 1.78, 2.10, body2, col, rt, shrink_f1=0.85))
    parts.append(lib.sphere('cekirdek', (0, -3.85, 2.1), 0.8, core, col, rt, seg=10, rings=6, scale=(1.3, 1.15, 0.62)))
    for s in (1, -1):
        parts.append(tube(f'egzoz_{s}', [(1.9 * s, -5.0, 1.45), (1.9 * s, -5.45, 1.45)], [0.24, 0.28], dark, col, rt, n=6))
    # gövde omuz damarı + Kovan şişkinlikleri
    for s in (1, -1):
        parts.append(tube(f'govde_damar_{s}', [(1.4 * s, 4.4, 1.60), (1.8 * s, 2.0, 1.83), (1.9 * s, -1.0, 1.83), (1.7 * s, -2.4, 1.83), (1.5 * s, -3.0, 1.83)],
                          [0.07, 0.09, 0.09, 0.07, 0.05], vein, col, rt, n=5))
        parts.append(lib.sphere(f'sisme_{s}', (2.1 * s, -2.6, 1.9), 0.5, hive, col, rt, seg=7, rings=4, scale=(0.9, 1.6, 0.5)))
        parts.append(lib.sphere(f'sisme_on_{s}', (1.4 * s, 4.1, 1.62), 0.4, hive, col, rt, seg=7, rings=4, scale=(0.9, 1.3, 0.45)))
    # ön çeki halkaları
    parts.append(box('on_plaka', -1.3, 1.3, 4.7, 5.0, 0.95, 1.2, dark, col, rt))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # ana taret: kama gövde + manto + uzun top; orijin dönme ekseninde
    tp = []
    tp.append(tube('tt_taban', [(TUR_AT[0], TUR_AT[1], TUR_AT[2] - 0.1), (TUR_AT[0], TUR_AT[1], TUR_AT[2] + 0.25)], 1.55, dark, col, rt, n=12))
    tsecs = [
        (2.00, 0, 2.30, 0.95, 0.46, 3.2),
        (1.30, 0, 2.34, 1.65, 0.52, 3.2),
        (-0.40, 0, 2.38, 1.90, 0.54, 3.2),
        (-1.80, 0, 2.38, 1.65, 0.52, 3.2),
        (-2.45, 0, 2.32, 1.05, 0.42, 3.2),
    ]
    tp.append(lib.loft('tt_kule', tsecs, body, col, rt, n=14, sharp=40))
    tp.append(box('tt_manto', -0.95, 0.95, 1.75, 2.45, 1.95, 2.75, body2, col, rt, shrink_f1=0.9))
    tp.append(tube('tt_kovan', [(0, 2.4, 2.35), (0, 4.8, 2.35)], [0.46, 0.44], dark, col, rt, n=8))
    tp.append(tube('tt_namlu', [(0, 4.8, 2.35), (0, 7.9, 2.35)], [0.30, 0.27], dark, col, rt, n=8))
    tp.append(tube('tt_agiz', [(0, 7.9, 2.35), (0, 8.15, 2.35), (0, BARREL_END, 2.35)], [0.42, 0.42, 0.32], body2, col, rt, n=8))
    tp.append(tube('tt_namlu_damar', [(0, 3.2, 2.35 + 0.46), (0, 5.0, 2.35 + 0.31)], 0.05, vein, col, rt, n=4))
    # taret sırtı: mor damar + kupol
    tp.append(tube('tt_damar', [(0, 1.5, 2.9), (0, 0.0, 2.93), (0, -1.5, 2.93), (0, -2.2, 2.78)], [0.07, 0.1, 0.1, 0.07], vein, col, rt, n=5))
    tp.append(lib.sphere('tt_kupol', (0.9, -1.2, 2.88), 0.4, dark, col, rt, seg=8, rings=4, scale=(1.0, 1.0, 0.55)))
    tp.append(lib.sphere('tt_sisme', (-1.0, -1.6, 2.86), 0.42, hive, col, rt, seg=7, rings=4, scale=(0.9, 1.5, 0.5)))
    make_turret('ana', TUR_AT, tp)

    # yardımcı taretler: gövde üstü ön köşeler
    ya = {}
    for s, nm in ((-1, 'yan_sol'), (1, 'yan_sag')):
        at = (1.75 * s, 3.0, HULL_TOP - 0.05)
        gun_turret(nm, at, 0.78, body2, dark, col, rt, barrels=2, blen=2.2, spacing=0.4)
        ya['taret_' + nm] = at

    rt.location = F(*offset)
    objs = [o for o in rt.children if o.type == 'MESH']
    guns = {'taret_ana_namlu_ucu': (0, BARREL_END, 2.35)}
    guns['taret_ana_eksen'] = TUR_AT
    for k, v in ya.items():
        guns[k] = v
    return {'tris': lib.tris(objs), 'dims': lib.dims(rt), 'guns': {k: tuple(round(x, 3) for x in v) for k, v in guns.items()}}
