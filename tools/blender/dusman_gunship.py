"""Ağır taarruz helikopteri (gunship, boss). Geniş zırhlı gövde, kademeli koyu kokpit (kaburga + yan zırh plakaları),
burun altında zincir topu, iki yanda stub kanat + ağır roket yuvaları + kanat altı füzeler (pilonlu), çift motor
kaportası (emiş halkası, bakım kapağı, ızgara, yan zırh kalkanı, egzoz), kuyruk bumu (halka hatları, ECM, anten).
Ana rotor 5 kanatlı (rotor_ana, mast + salma plakası), kuyruk rotoru yan eksenli (rotorx_kuyruk).
Zayıf nokta: boom önünde sırtta çerçeveli orta boy çekirdek kubbesi. Boy ~14.5 m, ana rotor çapı ~12.4 m."""
import math

import lib
from askeri_ortak import cyl, govde_z, kanat_cizgi, seam, slats
from boss_gorunum import boss_mats, serit_kutular
from boss_ortak import box, make_turret, top_z, tube
from lib import F

NAME = 'GUNSHIP'

# stub kanat: kök → uç (x, hücum kenarı f, z, veter, kalınlık oranı)
S_ROOT = (0.80, 1.30, 0.00, 2.1, 0.11)
S_TIP = (4.60, 0.70, 0.10, 1.4, 0.08)
DK_ROOT = (0.0, -7.20, 0.80, 2.0, 0.08)
DK_TIP = (0.0, -8.70, 2.55, 1.1, 0.06)
ST_ROOT = (0.14, -7.60, 0.78, 1.3, 0.075)
ST_TIP = (1.80, -8.20, 0.84, 0.85, 0.06)
POD_X = 3.95
POD_F = 0.60       # pod orta f
POD_LEN = 3.1
POD_R = 0.46
POD_Z = -0.62


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('hava')
    hot, red = M['hot'], M['red']
    body, body2, shade, dark, metal, steel, accent, lamp, core = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core'))

    parts = []
    silah = []   # pilonlar, kanat altı füzeler (statik)
    topp = []    # taret_top: burun altı zincir topu (cannon parçası)
    podp = {1: [], -1: []}  # taret_pod_r / taret_pod_l: ağır roket yuvaları (pod_r / pod_l parçaları)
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

    # zırhlı kademeli kokpit: önde topçu, arkada pilot (koyu cam + steel kaburga) + yan zırh plakaları
    on = [
        (4.15, 0, 0.12, 0, 0),
        (3.85, 0, 0.30, 0.42, 0.24, 2.4),
        (2.95, 0, 0.52, 0.62, 0.38, 2.4),
        (2.00, 0, 0.62, 0.62, 0.36, 2.4),
        (1.50, 0, 0.62, 0.36, 0.20, 2.4),
        (1.30, 0, 0.60, 0, 0),
    ]
    arka = [
        (1.55, 0, 0.98, 0, 0),
        (1.25, 0, 1.12, 0.46, 0.25, 2.4),
        (0.20, 0, 1.22, 0.62, 0.36, 2.4),
        (-0.90, 0, 1.12, 0.52, 0.30, 2.4),
        (-1.50, 0, 1.00, 0, 0),
    ]
    parts.append(lib.loft('kanopi_on', on, dark, col, rt, n=10))
    parts.append(lib.loft('kanopi_arka', arka, dark, col, rt, n=10))
    parts.append(tube('kaburga_on', [(0, f, top_z(on, f) + 0.005) for f in (3.5, 2.8, 2.1)], 0.045, steel, col, rt, n=4))
    parts.append(tube('kaburga_arka', [(0, f, top_z(arka, f) + 0.005) for f in (1.0, 0.2, -0.6, -1.2)], 0.05, steel, col,
                      rt, n=4))
    parts.append(seam('kanopi_cerceve', -0.62, 0.62, 1.40, 1.50, top_z(on, 1.45) - 0.28, steel, col, rt, h=0.30))
    parts.append(lib.sphere('sensor', (0, 4.72, -0.30), 0.19, red, col, rt, seg=8, rings=4, scale=(1, 1, 0.9)))
    for s in (1, -1):
        parts.append(box(f'zirh_kokpit_{s}', 0.52 * s - 0.17, 0.52 * s + 0.17, 1.45, 3.10, 0.66, 0.96, body2, col, rt,
                         shrink_f1=0.7))

    # burun altı zincir topu (silah istasyonu)
    topp.append(lib.sphere('top_yuva', (0, 3.55, -0.78), 0.36, dark, col, rt, seg=8, rings=5, scale=(1.0, 1.1, 0.8)))
    topp.append(tube('top_halka', [(0, 3.55, -0.60), (0, 3.55, -0.50)], 0.40, steel, col, rt, n=10))
    topp.append(tube('top_namlu', [(0, 3.75, -0.90), (0, 5.15, -0.90)], 0.085, dark, col, rt, n=6))
    topp.append(tube('top_namlu2', [(0.0, 3.75, -1.05), (0, 4.75, -1.05)], 0.06, dark, col, rt, n=5))
    topp.append(tube('top_kilif', [(0, 3.75, -0.90), (0, 4.35, -0.90)], 0.12, steel, col, rt, n=6))
    topp.append(tube('top_agiz', [(0, 4.98, -0.90), (0, 5.15, -0.90)], 0.115, metal, col, rt, n=6))

    # zırhlı motor kaportaları, emiş halkası, bakım kapağı, ızgara, yan kalkan, egzoz; ana rotor mastı + salma plakası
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
        parts.append(tube(f'emis_{s}', [(x, 1.15, 1.08), (x, 1.03, 1.08)], 0.27, dark, col, rt, n=8))
        parts.append(box(f'kapak_{s}', x - 0.2, x + 0.2, -1.70, -0.40, 1.40, 1.50, shade, col, rt))
        for i, f in enumerate((-0.40, -1.70)):
            parts.append(seam(f'kapak_hat_{s}_{i}', x - 0.26, x + 0.26, f, f + 0.04, 1.34, dark, col, rt, h=0.15))
        parts += slats(f'izgara_{s}', x - 0.15, x + 0.15, 0.70, 0.20, 1.45, 4, dark, col, rt, h=0.07, fill=0.5)
        parts.append(box(f'zirh_motor_{s}', x + 0.34 * s - 0.07, x + 0.34 * s + 0.07, -2.0, 0.9, 0.98, 1.36, shade, col,
                         rt, shrink_f1=0.8))
        parts.append(tube(f'egzoz_{s}', [(x, -3.35, 1.05), (x, -3.85, 1.05)], [0.17, 0.22], metal, col, rt, n=8))
        parts.append(lib.disc(f'egzoz_isik_{s}', (x, -3.86, 1.05), (0, -1, 0), 0.19, hot, col, rt, segs=10, offset=0.004))
        # yan sponson: gövde yanında zırhlı mühimmat/yakıt bölmesi (kanat üstünden taşan kama) + tehlike şeridi + bakım kapağı
        sx0, sx1 = sorted((1.02 * s, 2.15 * s))
        parts.append(box(f'sponson_{s}', sx0, sx1, -3.0, 1.5, -0.62, 0.46, body2, col, rt, shrink_f1=0.4))
        parts.append(box(f'sponson_alt_{s}', sx0 + 0.05 * s, sx1 - 0.05 * s, -2.5, 0.6, -0.80, -0.60, shade, col, rt, shrink_f1=0.6))
        parts += serit_kutular(f'sponson_serit_{s}', sx0 + 0.12, sx1 - 0.12, -2.7, 0.7, 0.475, 5, accent, col, rt, h=0.03)
        parts.append(seam(f'sponson_hat_{s}', sx0 + 0.02, sx1 - 0.02, -1.0, -0.96, 0.465, dark, col, rt, h=0.02))
        parts.append(box(f'sponson_kapak_{s}', sx0 + 0.2, sx1 - 0.2, 0.9, 1.25, 0.46, 0.54, shade, col, rt, shrink_f1=0.8))
    parts.append(cyl('mast_kovan', 0, -1.4, 1.0, 1.42, 0.42, shade, col, rt, n=10))
    parts.append(tube('mast', [(0, -1.4, 1.0), (0, -1.4, 2.05)], [0.3, 0.2], dark, col, rt, n=8))
    parts.append(cyl('salma_plaka', 0, -1.4, 1.60, 1.72, 0.36, steel, col, rt, n=10))
    # çift rotor göbeği: alt salma plakası + üst göbek tablası, aralarında beş hatve çubuğu
    parts.append(cyl('goba_alt', 0, -1.4, 1.84, 1.93, 0.44, metal, col, rt, n=10))
    parts.append(cyl('goba_ust', 0, -1.4, 2.0, 2.09, 0.34, steel, col, rt, n=10))
    parts.append(cyl('goba_kapak', 0, -1.4, 2.09, 2.17, 0.2, accent, col, rt, n=8))
    for k in range(5):
        a = 2 * math.pi * k / 5
        parts.append(tube(f'hatve_{k}', [(0.3 * math.cos(a), -1.4 + 0.3 * math.sin(a), 1.72),
                                         (0.24 * math.cos(a), -1.4 + 0.24 * math.sin(a), 2.0)], 0.022, dark, col, rt, n=4))

    # kısa taarruz kanatları + roket yuvaları + kanat altı füzeler
    parts.append(lib.wing('kanat', [S_ROOT, S_TIP], body2, col, rt, lower=0.8))
    rx0, rf0, rz0, rc0, rt0 = S_ROOT
    tx0, tf0, tz0, tc0, tt0 = S_TIP
    for s in (1, -1):
        # kanat: flap/aileron menteşesi, slat hattı, panel hatları, uyarı şeridi, uç lambası
        parts.append(kanat_cizgi(f'flap_{s}', S_ROOT, S_TIP, [(0.20, 0.76), (0.55, 0.76)], s, dark, col, rt, r=0.045,
                                 lift=0.005))
        parts.append(kanat_cizgi(f'aileron_{s}', S_ROOT, S_TIP, [(0.6, 0.76), (0.92, 0.76)], s, dark, col, rt, r=0.045,
                                 lift=0.005))
        parts.append(kanat_cizgi(f'slat_{s}', S_ROOT, S_TIP, [(0.2, 0.17), (0.55, 0.17), (0.92, 0.17)], s, dark, col, rt,
                                 r=0.04, lift=0.005))
        for k, t in enumerate((0.38, 0.75)):
            parts.append(kanat_cizgi(f'panel_{s}_{k}', S_ROOT, S_TIP, [(t, 0.17), (t, 0.45), (t, 0.76)], s, dark, col,
                                     rt, r=0.03, lift=0.005))
        parts.append(kanat_cizgi(f'serit_{s}', S_ROOT, S_TIP, [(0.5, 0.24), (0.5, 0.58)], s, accent, col, rt, r=0.06,
                                 lift=0.0))
        parts.append(lib.sphere(f'lamba_kanat_{s}', (4.56 * s, 0.05, 0.12), 0.08, lamp, col, rt, seg=6, rings=3))

        # pilon + ağır roket yuvası gövdesi
        silah.append(box(f'pilon_{s}', POD_X * s - 0.1, POD_X * s + 0.1, POD_F - 0.45, POD_F + 0.65, POD_Z + 0.28, 0.02,
                         shade, col, rt))
        pr = POD_R
        pf0, pf1 = POD_F - POD_LEN / 2, POD_F + POD_LEN / 2
        podp[s].append(lib.loft(f'pod_{s}', [
            (pf1, POD_X * s, POD_Z, pr * 0.78, pr * 0.78),
            (pf1 - 0.12, POD_X * s, POD_Z, pr, pr),
            (pf0 + 0.35, POD_X * s, POD_Z, pr, pr),
            (pf0, POD_X * s, POD_Z, pr * 0.55, pr * 0.55),
        ], body, col, rt, n=10))
        # ön yüz: koyu kapak + 7 roket burnu; gövde halkaları + uyarı bandı
        podp[s].append(lib.loft(f'pod_kapak_{s}', [
            (pf1 + 0.02, POD_X * s, POD_Z, pr * 0.74, pr * 0.74),
            (pf1 - 0.10, POD_X * s, POD_Z, pr * 0.8, pr * 0.8),
        ], dark, col, rt, n=10))
        for k in range(7):
            if k == 0:
                ox, oz = 0.0, 0.0
            else:
                a = 2 * math.pi * (k - 1) / 6
                ox, oz = math.cos(a) * pr * 0.46, math.sin(a) * pr * 0.46
            podp[s].append(tube(f'pod_roket_{s}_{k}', [(POD_X * s + ox, pf1 - 0.05, POD_Z + oz),
                                                    (POD_X * s + ox, pf1 + 0.30, POD_Z + oz),
                                                    (POD_X * s + ox, pf1 + 0.45, POD_Z + oz)],
                              [pr * 0.2, pr * 0.2, 0], steel, col, rt, n=5))
        for i, df in enumerate((0.9, 1.9)):
            podp[s].append(tube(f'pod_halka_{s}_{i}', [(POD_X * s, pf0 + df, POD_Z), (POD_X * s, pf0 + df + 0.05, POD_Z)],
                              pr + 0.012, steel, col, rt, n=10))
        podp[s].append(tube(f'pod_serit_{s}', [(POD_X * s, pf1 - 0.55, POD_Z), (POD_X * s, pf1 - 0.40, POD_Z)], pr + 0.012,
                          accent, col, rt, n=10))
        # kanat altı füzeler (2 istasyon, pilonlu)
        for k, mx in enumerate((2.2, 2.85)):
            silah.append(box(f'mpilon_{s}_{k}', mx * s - 0.05, mx * s + 0.05, -0.3, 0.5, -0.42, 0.0, dark, col, rt))
            silah += lib.missile(f'maml_{s}_{k}', (mx * s, 0.35, -0.50), 2.1, 0.30, body2, dark, col, rt, fins=False)

        # gövde köküne bakım/zırh plakası, iniş kızağı
        parts.append(box(f'zirh_kok_{s}', 1.00 * s - 0.2, 1.00 * s + 0.2, 0.1, 1.0, 0.18, 0.40, shade, col, rt,
                         shrink_f1=0.8))
        x = 1.15 * s
        parts.append(tube(f'kizak_{s}', [(x, 3.0, -1.0), (x, 2.5, -1.28), (x, -1.9, -1.28), (x, -2.4, -1.15)], 0.09, dark,
                          col, rt, n=5))
        for k, f in enumerate((1.6, -1.0)):
            parts.append(tube(f'payanda_{s}_{k}', [(x, f, -1.25), (0.5 * s, f, -0.6)], 0.075, dark, col, rt, n=5))
        parts.append(kanat_cizgi(f'stab_hat_{s}', ST_ROOT, ST_TIP, [(0.1, 0.72), (0.92, 0.72)], s, dark, col, rt, r=0.035,
                                 lift=0.004))

    # kuyruk bumu: halka hatları, ECM kutusu, anten, çerçeveli çekirdek kubbesi (zayıf nokta)
    for i, f in enumerate((-5.0, -6.3, -7.6)):
        zt = top_z(secs, f)
        parts.append(seam(f'bom_hat_{i}', -0.17, 0.17, f, f + 0.04, zt - 0.06, dark, col, rt, h=0.09))
    for i, f in enumerate((3.35, -2.9)):
        parts.append(tube(f'govde_hat_{i}', [(x, f, govde_z(secs, f, x) + 0.012) for x in (-0.55, -0.27, 0, 0.27, 0.55)],
                          0.022, dark, col, rt, n=4))
    parts.append(box('ecm', -0.15, 0.15, -6.8, -6.2, top_z(secs, -6.5) - 0.05, top_z(secs, -6.5) + 0.14, shade, col, rt,
                     shrink_f1=0.8))
    parts.append(tube('anten', [(0, -5.8, top_z(secs, -5.8) - 0.02), (0, -5.9, top_z(secs, -5.8) + 0.85)], [0.045, 0.018],
                      dark, col, rt, n=4))
    zc = top_z(secs, -3.9)
    parts.append(cyl('cekirdek_cerceve', 0, -3.9, zc - 0.25, zc + 0.08, 0.50, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -3.9, zc + 0.075), 0.36, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))
    # kuyruk bumu üstünde tehlike şeridi
    for i, f in enumerate((-5.15, -5.55, -5.95, -6.35, -6.75)):
        zt = top_z(secs, f)
        parts.append(box(f'bom_serit_{i}', -0.13, 0.13, f, f + 0.2, zt - 0.03, zt + 0.02, accent, col, rt))
    # dikme (dümen menteşesi) + stabilizör
    parts.append(lib.wing('dikme', [DK_ROOT, DK_TIP], shade, col, rt, mirror=False, lower=1.0))
    dp = []
    for t in (0.1, 0.95):
        c = DK_ROOT[3] + (DK_TIP[3] - DK_ROOT[3]) * t
        dp.append((0.0, DK_ROOT[1] + (DK_TIP[1] - DK_ROOT[1]) * t - 0.74 * c,
                   DK_ROOT[2] + (DK_TIP[2] - DK_ROOT[2]) * t))
    parts.append(tube('dumen_hat', dp, 0.05, dark, col, rt, n=4))
    parts.append(lib.sphere('lamba_dikme', (0, -9.55, 2.45), 0.07, lamp, col, rt, seg=6, rings=3))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], body2, col, rt, lower=0.8))

    gov = lib.join(parts + silah, NAME + '_govde')
    gov.parent = rt
    # ayrı düğümler (boss parçaları): zincir topu (cannon) ve iki roket yuvası (pod_l / pod_r); orijin dönme ekseni
    tur = [make_turret('top', (0, 3.55, -0.78), topp), make_turret('pod_r', (POD_X, POD_F, POD_Z), podp[1]),
           make_turret('pod_l', (-POD_X, POD_F, POD_Z), podp[-1])]

    ana = lib.rotor('rotor_ana', (0, -1.4, 2.12), 6.2, 5, dark, col, rt, chord=0.55, pitch=8, hub_r=0.32, hub_h=0.36)
    kuy = lib.rotor('rotorx_kuyruk', (0.26, -8.7, 1.75), 0.95, 4, dark, col, rt, chord=0.24, pitch=14, hub_r=0.12, axis='x')

    rt.location = F(*offset)
    guns = {'sol_kanat_roket_yuvasi': (-POD_X, POD_F + POD_LEN / 2 + 0.45, POD_Z),
            'sag_kanat_roket_yuvasi': (POD_X, POD_F + POD_LEN / 2 + 0.45, POD_Z),
            'burun_alti_top': (0, 5.15, -0.90)}
    return {'tris': lib.tris([gov, ana, kuy] + tur), 'dims': lib.dims(rt), 'guns': guns,
            'taret': {'taret_top': (0, 3.55, -0.78), 'taret_pod_r': (POD_X, POD_F, POD_Z), 'taret_pod_l': (-POD_X, POD_F, POD_Z)}}
