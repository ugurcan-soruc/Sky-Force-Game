"""Kovan ağır taarruz helikopteri (gunship, boss). Geniş zırhlı gövde, kademeli kokpit (ön kanopi yeşil çekirdek),
iki yanda kısa kanat + her kanatta 1 roket yuvası, burun altında zincir topu, çift motor kaportası, kuyruk bumu.
Ana rotor 5 kanatlı (rotor_ana), kuyruk rotoru yan eksenli (rotorx_kuyruk). Mor damar: sırt, kaporta, kanat.
Boy ~14.5 m, ana rotor çapı ~12.4 m."""
import lib
from boss_ortak import kovan_mats, top_z, tube
from lib import F

NAME = 'GUNSHIP'

# stub kanat: kök → uç (x, hücum kenarı f, z, veter, kalınlık oranı)
S_ROOT = (0.80, 1.30, 0.00, 2.1, 0.11)
S_TIP = (4.60, 0.70, 0.10, 1.4, 0.08)
POD_X = 3.95
POD_F = 0.60       # pod orta f
POD_LEN = 3.1
POD_R = 0.46
POD_Z = -0.62


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kovan_mats()
    body, body2, dark, hive, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'hive', 'vein', 'core'))

    parts = []
    secs = [
        (4.90, 0, -0.25, 0, 0),
        (4.65, 0, -0.22, 0.26, 0.26, 2.4),
        (3.80, 0, -0.10, 0.74, 0.62, 2.4),
        (2.20, 0, 0.06, 1.02, 0.86, 2.5),
        (0.20, 0, 0.14, 1.12, 0.96, 2.5),
        (-1.80, 0, 0.22, 1.00, 0.86, 2.5),
        (-3.40, 0, 0.40, 0.62, 0.55, 2.4),
        (-5.60, 0, 0.58, 0.36, 0.34, 2.4),
        (-8.00, 0, 0.70, 0.20, 0.22, 2.4),
        (-9.00, 0, 0.72, 0.14, 0.15, 2.4),
        (-9.25, 0, 0.72, 0, 0),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=12, sharp=40))

    # kademeli kokpit: önde topçu (yeşil çekirdek kanopi), arkada pilot (koyu)
    parts.append(lib.loft('kanopi_on', [
        (4.15, 0, 0.12, 0, 0),
        (3.85, 0, 0.30, 0.42, 0.24, 2.4),
        (2.95, 0, 0.52, 0.62, 0.38, 2.4),
        (2.00, 0, 0.62, 0.62, 0.36, 2.4),
        (1.50, 0, 0.62, 0.36, 0.20, 2.4),
        (1.30, 0, 0.60, 0, 0),
    ], core, col, rt, n=10))
    parts.append(lib.loft('kanopi_arka', [
        (1.55, 0, 0.98, 0, 0),
        (1.25, 0, 1.12, 0.46, 0.25, 2.4),
        (0.20, 0, 1.22, 0.62, 0.36, 2.4),
        (-0.90, 0, 1.12, 0.52, 0.30, 2.4),
        (-1.50, 0, 1.00, 0, 0),
    ], dark, col, rt, n=10))

    # burun altı zincir topu
    parts.append(lib.sphere('top_yuva', (0, 3.55, -0.78), 0.36, dark, col, rt, seg=8, rings=5, scale=(1.0, 1.1, 0.8)))
    parts.append(tube('top_namlu', [(0, 3.75, -0.90), (0, 5.15, -0.90)], 0.085, dark, col, rt, n=6))
    parts.append(tube('top_namlu2', [(0.0, 3.75, -1.05), (0, 4.75, -1.05)], 0.06, dark, col, rt, n=5))

    # motor kaportaları (geniş) + ana rotor mastı
    for s in (1, -1):
        x = 0.82 * s
        parts.append(lib.loft(f'motor_{s}', [
            (1.40, x, 1.08, 0, 0),
            (1.15, x, 1.08, 0.24, 0.24),
            (0.20, x, 1.10, 0.40, 0.40),
            (-1.90, x, 1.10, 0.40, 0.40),
            (-3.20, x, 1.04, 0.20, 0.20),
            (-3.45, x, 1.04, 0, 0),
        ], body2, col, rt, n=10))
        parts.append(tube(f'motor_damar_{s}', [(x, 0.9, 1.50), (x, -0.5, 1.53), (x, -1.9, 1.52), (x, -2.9, 1.28)],
                          [0.06, 0.08, 0.075, 0.05], vein, col, rt, n=5))
        # egzoz lülesi
        parts.append(tube(f'egzoz_{s}', [(x, -3.35, 1.05), (x, -3.75, 1.05)], [0.17, 0.2], dark, col, rt, n=6))
    parts.append(tube('mast', [(0, -1.4, 1.0), (0, -1.4, 2.05)], [0.3, 0.2], dark, col, rt, n=8))

    # kısa taarruz kanatları + roket yuvaları
    parts.append(lib.wing('kanat', [S_ROOT, S_TIP], body2, col, rt, lower=0.8))
    rx0, rf0, rz0, rc0, rt0 = S_ROOT
    tx0, tf0, tz0, tc0, tt0 = S_TIP
    pod_guns = []
    for s in (1, -1):
        # pilon
        parts.append(tube(f'pilon_{s}', [(POD_X * s, POD_F + 0.2, -0.05), (POD_X * s, POD_F + 0.2, POD_Z + 0.2)], 0.12,
                          dark, col, rt, n=5))
        # roket yuvası gövdesi
        pr = POD_R
        pf0, pf1 = POD_F - POD_LEN / 2, POD_F + POD_LEN / 2
        parts.append(lib.loft(f'pod_{s}', [
            (pf1, POD_X * s, POD_Z, pr * 0.78, pr * 0.78),
            (pf1 - 0.12, POD_X * s, POD_Z, pr, pr),
            (pf0 + 0.35, POD_X * s, POD_Z, pr, pr),
            (pf0, POD_X * s, POD_Z, pr * 0.55, pr * 0.55),
        ], body, col, rt, n=10))
        # ön yüz: koyu kapak + 7 roket burnu (yuvanın "dolu" görünmesi)
        parts.append(lib.loft(f'pod_kapak_{s}', [
            (pf1 + 0.02, POD_X * s, POD_Z, pr * 0.74, pr * 0.74),
            (pf1 - 0.10, POD_X * s, POD_Z, pr * 0.8, pr * 0.8),
        ], dark, col, rt, n=10))
        import math
        for k in range(7):
            if k == 0:
                ox, oz = 0.0, 0.0
            else:
                a = 2 * math.pi * (k - 1) / 6
                ox, oz = math.cos(a) * pr * 0.46, math.sin(a) * pr * 0.46
            parts.append(tube(f'pod_roket_{s}_{k}', [(POD_X * s + ox, pf1 - 0.05, POD_Z + oz), (POD_X * s + ox, pf1 + 0.30, POD_Z + oz),
                                                     (POD_X * s + ox, pf1 + 0.45, POD_Z + oz)],
                              [pr * 0.2, pr * 0.2, 0], hive, col, rt, n=5))
        pod_guns.append((POD_X * s, pf1 + 0.45))
        # kanat hücum kenarı damarı
        def wp(t, u, lift, s=s):
            c = rc0 + (tc0 - rc0) * t
            th = rt0 + (tt0 - rt0) * t
            f = rf0 + (tf0 - rf0) * t - u * c
            return (s * (rx0 + (tx0 - rx0) * t), f, rz0 + (tz0 - rz0) * t + 0.88 * th * c * 0.5 + lift)
        parts.append(tube(f'kanat_damar_{s}', [wp(t, 0.12, 0.02) for t in (0.0, 0.35, 0.7, 0.95)],
                          [0.08, 0.08, 0.07, 0.05], vein, col, rt, n=5))
        # şişkinlikler
        parts.append(lib.sphere(f'sisme_kok_{s}', (1.1 * s, 0.0, 0.2), 0.42, hive, col, rt, seg=7, rings=4, scale=(0.7, 1.8, 0.55)))
        parts.append(lib.sphere(f'sisme_bom_{s}', (0.3 * s, -4.2, 0.9), 0.32, hive, col, rt, seg=7, rings=4, scale=(0.55, 1.7, 0.55)))
        # iniş kızağı
        x = 1.15 * s
        parts.append(tube(f'kizak_{s}', [(x, 3.0, -1.0), (x, 2.5, -1.28), (x, -1.9, -1.28), (x, -2.4, -1.15)], 0.09, dark, col, rt, n=5))
        for k, f in enumerate((1.6, -1.0)):
            parts.append(tube(f'payanda_{s}_{k}', [(x, f, -1.25), (0.5 * s, f, -0.6)], 0.075, dark, col, rt, n=5))

    # kuyruk: bom damarı, dikme, yatay stabilizör
    sp = [(0, f, top_z(secs, f) + 0.012) for f in (-3.4, -4.4, -5.6, -6.8, -8.0)]
    parts.append(tube('bom_damar', sp, [0.08, 0.075, 0.07, 0.06, 0.045], vein, col, rt, n=5))
    parts.append(lib.wing('dikme', [
        (0.0, -7.20, 0.80, 2.0, 0.08),
        (0.0, -8.70, 2.55, 1.1, 0.06),
    ], body2, col, rt, mirror=False, lower=1.0))
    parts.append(lib.wing('stab', [
        (0.14, -7.60, 0.78, 1.3, 0.075),
        (1.80, -8.20, 0.84, 0.85, 0.06),
    ], body2, col, rt, lower=0.8))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    ana = lib.rotor('rotor_ana', (0, -1.4, 2.12), 6.2, 5, dark, col, rt, chord=0.55, pitch=8, hub_r=0.32, hub_h=0.36)
    kuy = lib.rotor('rotorx_kuyruk', (0.26, -8.7, 1.75), 0.95, 4, dark, col, rt, chord=0.24, pitch=14, hub_r=0.12, axis='x')

    rt.location = F(*offset)
    guns = {'sol_kanat_roket_yuvasi': (-POD_X, POD_F + POD_LEN / 2 + 0.45, POD_Z),
            'sag_kanat_roket_yuvasi': (POD_X, POD_F + POD_LEN / 2 + 0.45, POD_Z),
            'burun_alti_top': (0, 5.15, -0.90)}
    return {'tris': lib.tris([gov, ana, kuy]), 'dims': lib.dims(rt), 'guns': guns}
