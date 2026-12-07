"""Kovan tilt-rotor (oyun adı: tiltrotor, Bölüm 2). Geniş, kutu gövdeli taşıyıcı; kısa düz yüksek kanat, kanat
uçlarındaki iki nasel üstünde iki BÜYÜK rotor (`rotor_sol`, `rotor_sag`; dikey eksende döner), kuyrukta H biçimli
çift dikey yüzey. Burnun altında dönen top (`taret_ana`, orijin = dönme ekseni, namlu +f). Kokpit kanopisi ve sırt
reaktörü yeşil çekirdek; kanat hücum kenarı, nasel ve gövde sırtında mor damar. Burun +f. ~11.3 m boy, ~11.6 m açıklık."""
import lib
from boss_ortak import box, kovan_mats, make_turret, tube
from lib import F

NAME = 'TILTROTOR'

NX = 3.9    # nasel / rotor x'i
RR = 1.9    # rotor yarıçapı
RZ = 2.0    # rotor göbek yüksekliği
TUR_AT = (0.0, 3.9, -0.42)   # alt burun topu dönme ekseni


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kovan_mats()
    body, body2, dark, hive, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'hive', 'vein', 'core'))

    parts = []
    # geniş gövde
    parts.append(lib.loft('govde', [
        (5.20, 0, 0.12, 0, 0),
        (4.90, 0, 0.12, 0.35, 0.30, 2.4),
        (3.80, 0, 0.20, 0.85, 0.75, 2.8),
        (2.00, 0, 0.25, 1.10, 0.95, 3.2),
        (-2.00, 0, 0.25, 1.10, 0.95, 3.2),
        (-3.80, 0, 0.34, 0.92, 0.82, 3.0),
        (-5.40, 0, 0.55, 0.50, 0.45, 3.0),
        (-6.10, 0, 0.65, 0.20, 0.22, 3.0),
    ], body, col, rt, n=10, sharp=40))
    # kanat (düz, yüksek)
    parts.append(lib.wing('kanat', [(0.9, 1.2, 0.95, 2.4, 0.14), (NX, 1.2, 0.95, 2.1, 0.12)], body2, col, rt, lower=0.8))
    # kuyruk: yatay yüzey + uçlarda dikey yüzeyler
    parts.append(lib.wing('stab', [(0.3, -4.9, 1.05, 1.5, 0.08), (2.4, -5.0, 1.05, 1.3, 0.07)], body2, col, rt,
                          lower=0.8))
    parts.append(lib.wing('dikey', [(2.4, -4.8, 0.85, 1.8, 0.07), (2.4, -5.5, 2.8, 1.1, 0.06)], body2, col, rt,
                          lower=1.0))
    # kokpit kanopisi (yeşil çekirdek)
    parts.append(lib.loft('kanopi', [
        (4.50, 0, 0.78, 0, 0),
        (4.20, 0, 0.82, 0.30, 0.16, 2.4),
        (3.50, 0, 0.92, 0.55, 0.30, 2.4),
        (2.70, 0, 1.05, 0.60, 0.30, 2.4),
        (2.10, 0, 1.10, 0.30, 0.10, 2.4),
        (1.90, 0, 1.10, 0, 0),
    ], core, col, rt, n=8))
    # sırt reaktörü (büyük yeşil çekirdek) + çerçeve
    parts.append(box('reaktor_cerceve', -0.75, 0.75, -2.7, -0.4, 1.12, 1.30, dark, col, rt, shrink_f1=0.85))
    parts.append(lib.sphere('cekirdek', (0, -1.55, 1.30), 0.55, core, col, rt, seg=8, rings=5, scale=(1.1, 1.6, 0.55)))
    # burun altı sensör/namlu yuvası (sabit) ve kuyruk rampası
    parts.append(box('rampa', -0.7, 0.7, -5.2, -3.3, 0.0, 0.18, dark, col, rt))
    parts.append(tube('sirt_damar', [(0, 3.0, 1.12), (0, 1.8, 1.2), (0, 0.3, 1.2), (0, -2.8, 1.2), (0, -4.6, 1.05)],
                      [0.08, 0.1, 0.1, 0.1, 0.07], vein, col, rt, n=5))
    for s in (1, -1):
        x = NX * s
        # nasel + mil
        parts.append(lib.loft(f'nasel_{s}', [
            (1.95, x, 1.0, 0.0, 0.0),
            (1.75, x, 1.0, 0.42, 0.40),
            (0.50, x, 1.0, 0.60, 0.58),
            (-1.60, x, 1.0, 0.55, 0.50),
            (-2.40, x, 1.0, 0.25, 0.25),
        ], body, col, rt, n=8, sharp=45))
        parts.append(tube(f'mil_{s}', [(x, 0.0, 1.5), (x, 0.0, RZ - 0.1)], [0.2, 0.17], dark, col, rt, n=6))
        parts.append(lib.sphere(f'sisme_nasel_{s}', (x, -0.9, 1.55), 0.32, hive, col, rt, seg=7, rings=4,
                                scale=(0.8, 1.7, 0.5)))
        parts.append(tube(f'nasel_damar_{s}', [(x, 1.4, 1.38), (x, 0.0, 1.58), (x, -1.4, 1.48)],
                          [0.07, 0.09, 0.06], vein, col, rt, n=5))
        # kanat hücum kenarı damarı
        parts.append(tube(f'le_damar_{s}', [(1.1 * s, 1.0, 1.12), (2.4 * s, 1.0, 1.12), (3.5 * s, 1.0, 1.1)],
                          [0.1, 0.1, 0.08], vein, col, rt, n=5))
        # kuyruk dikey damar
        parts.append(tube(f'dikey_damar_{s}', [(2.4 * s, -5.0, 1.1), (2.4 * s, -5.3, 2.2)], [0.06, 0.04], vein, col,
                          rt, n=4))
        # kanat altı füze rayı
        parts.append(lib.sphere(f'sisme_kanat_{s}', (2.0 * s, 0.4, 1.12), 0.3, hive, col, rt, seg=7, rings=4,
                                scale=(0.9, 1.5, 0.5)))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # iki rotor: dikey eksende dönen ayrı düğümler (orijin = göbek)
    sol = lib.rotor('rotor_sol', (-NX, 0.0, RZ), RR, 3, body2, col, rt, chord=0.5, pitch=10, hub_r=0.3, hub_h=0.34)
    sag = lib.rotor('rotor_sag', (NX, 0.0, RZ), RR, 3, body2, col, rt, chord=0.5, pitch=10, hub_r=0.3, hub_h=0.34)

    # burun altı döner top
    ax, af, az = TUR_AT
    tp = [
        tube('tt_taban', [(ax, af, az + 0.12), (ax, af, az - 0.08)], 0.42, dark, col, rt, n=8),
        lib.sphere('tt_kubbe', (ax, af + 0.1, az - 0.05), 0.38, body2, col, rt, seg=8, rings=5, scale=(1.0, 1.2, 0.7)),
        tube('tt_namlu_a', [(ax - 0.13, af + 0.3, az - 0.08), (ax - 0.13, af + 1.6, az - 0.08)], 0.07, dark, col, rt,
             n=6),
        tube('tt_namlu_b', [(ax + 0.13, af + 0.3, az - 0.08), (ax + 0.13, af + 1.6, az - 0.08)], 0.07, dark, col, rt,
             n=6),
    ]
    tur = make_turret('ana', TUR_AT, tp)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, sol, sag, tur]), 'dims': lib.dims(rt)}
