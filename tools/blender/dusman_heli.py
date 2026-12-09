"""Saldırı helikopteri (helicopter). DAR ince gövde, kademeli (tandem) koyu yansımalı kokpit (kaburgalı), yan stub
kanatlarda (silah kanatçıkları) kırmızı burunlu roket podları ve uç füzeleri, motor kaportaları (bakım kapağı, ızgara,
ışıklı egzoz), kuyruk bumu (kırmızı-turuncu bantlı) + dikme + yatay stabilizör, iniş kızakları, seyir ışıkları. Ana rotor 4 kanatlı (rotor_ana), kuyruk rotoru yan eksenli (rotorx_kuyruk). Burunda koyu sensör
taret + çene topu. Zayıf nokta: boom tabanında sırtta küçük çerçeveli çekirdek kubbesi.
Boy ~12 m, ana rotor çapı ~10.6 m."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam, slats
from boss_ortak import box, top_z, tube
from hava_ortak import hava_mats, isik, parilti
from lib import F

NAME = 'HELI'

STUB_ROOT = (0.50, 0.95, -0.05, 1.35, 0.10)
STUB_TIP = (2.75, 0.55, 0.00, 0.95, 0.08)
DIKME_ROOT = (0.0, -6.40, 0.70, 1.7, 0.07)
DIKME_TIP = (0.0, -7.60, 2.10, 0.9, 0.06)
HS_ROOT = (0.12, -6.70, 0.68, 1.0, 0.07)
HS_TIP = (1.45, -7.20, 0.72, 0.65, 0.06)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'hot', 'red'))

    parts = []
    secs = [
        (4.15, 0, -0.22, 0, 0),
        (3.95, 0, -0.20, 0.20, 0.20, 2.4),
        (3.20, 0, -0.12, 0.46, 0.46, 2.4),
        (1.80, 0, 0.02, 0.58, 0.68, 2.4),
        (0.20, 0, 0.12, 0.62, 0.76, 2.4),
        (-1.50, 0, 0.20, 0.52, 0.64, 2.4),
        (-3.00, 0, 0.38, 0.34, 0.42, 2.4),
        (-5.00, 0, 0.52, 0.22, 0.27, 2.4),
        (-7.20, 0, 0.62, 0.14, 0.18, 2.4),
        (-8.00, 0, 0.66, 0.10, 0.12, 2.4),
        (-8.25, 0, 0.66, 0, 0),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=14, sharp=40))
    # kademeli kokpit: önde topçu (alçak), arkada pilot (yüksek); koyu cam + steel kaburga
    on = [
        (3.60, 0, 0.15, 0, 0),
        (3.35, 0, 0.26, 0.22, 0.13, 2.4),
        (2.60, 0, 0.42, 0.34, 0.22, 2.4),
        (1.80, 0, 0.55, 0.34, 0.22, 2.4),
        (1.50, 0, 0.58, 0.20, 0.12, 2.4),
    ]
    arka = [
        (1.55, 0, 0.80, 0, 0),
        (1.30, 0, 0.90, 0.30, 0.18, 2.4),
        (0.50, 0, 1.00, 0.38, 0.26, 2.4),
        (-0.50, 0, 0.98, 0.36, 0.25, 2.4),
        (-1.20, 0, 0.88, 0.22, 0.13, 2.4),
        (-1.50, 0, 0.84, 0, 0),
    ]
    parts.append(lib.loft('kanopi_on', on, cam, col, rt, n=10))
    parts.append(lib.loft('kanopi_arka', arka, cam, col, rt, n=10))
    parts.append(parilti('yansima_arka', arka, (1.1, 0.4, -0.5), -0.17, M, col, rt, r=0.025))
    parts.append(parilti('yansima_on', on, (3.2, 2.6, 1.9), -0.14, M, col, rt, r=0.022))
    parts.append(tube('kaburga_on', [(0, f, top_z(on, f) + 0.004) for f in (3.2, 2.6, 1.9)], 0.03, steel, col, rt, n=4))
    parts.append(tube('kaburga_arka', [(0, f, top_z(arka, f) + 0.004) for f in (1.2, 0.5, -0.4, -1.0)], 0.035, steel,
                      col, rt, n=4))
    # burun: koyu sensör taret (EO/IR) + manşet + çene topu
    parts.append(lib.sphere('sensor', (0, 4.02, -0.20), 0.30, dark, col, rt, seg=10, rings=6, scale=(1, 0.85, 0.9)))
    parts.append(tube('sensor_halka', [(0, 3.72, -0.20), (0, 3.85, -0.20)], 0.31, steel, col, rt, n=10))
    parts.append(tube('top', [(0, 3.9, -0.64), (0, 2.5, -0.64)], 0.07, dark, col, rt, n=5))
    parts.append(tube('top_mnt', [(0, 3.1, -0.55), (0, 3.1, -0.68)], 0.14, steel, col, rt, n=6))
    parts.append(seam('burun_hat', -0.16, 0.16, 3.72, 3.76, top_z(secs, 3.74) - 0.03, dark, col, rt, h=0.06))

    # motor kaportaları: koyu emiş halkası, bakım kapağı + hatlar, ızgara, metal egzoz
    for s in (1, -1):
        x = 0.62 * s
        parts.append(lib.loft(f'motor_{s}', [
            (1.10, x, 0.96, 0, 0),
            (0.90, x, 0.96, 0.18, 0.18),
            (0.20, x, 0.96, 0.30, 0.30),
            (-1.50, x, 0.96, 0.30, 0.30),
            (-2.60, x, 0.96, 0.15, 0.15),
            (-2.80, x, 0.96, 0, 0),
        ], body2, col, rt, n=10))
        parts.append(tube(f'emis_{s}', [(x, 0.95, 0.96), (x, 0.80, 0.96)], 0.19, dark, col, rt, n=8))
        parts.append(box(f'kapak_{s}', x - 0.16, x + 0.16, -1.30, -0.10, 1.22, 1.29, shade, col, rt))
        for i, f in enumerate((-0.10, -1.30)):
            parts.append(seam(f'kapak_hat_{s}_{i}', x - 0.17, x + 0.17, f, f + 0.03, 1.14, dark, col, rt, h=0.15))
        parts += slats(f'izgara_{s}', x - 0.10, x + 0.10, 0.65, 0.30, 1.22, 3, dark, col, rt, h=0.07, fill=0.5)
        parts.append(tube(f'egzoz_{s}', [(x, -2.55, 0.96), (x, -3.25, 0.96)], [0.14, 0.10], metal, col, rt, n=8))
        parts.append(lib.disc(f'egzoz_ic_{s}', (x, -3.26, 0.96), (0, -1, 0), 0.085, hot, col, rt, segs=8, offset=0.004))
        parts.append(lib.loft(f'alev_{s}', [(-3.26, x, 0.96, 0.08, 0.08), (-3.75, x, 0.96, 0, 0)], hot, col, rt, n=6))
    # rotor mastı + salma plakası
    parts.append(tube('mast', [(0, -1.35, 0.8), (0, -1.35, 1.7)], [0.2, 0.15], dark, col, rt, n=8))
    parts.append(cyl('salma_plaka', 0, -1.35, 1.30, 1.42, 0.27, steel, col, rt, n=10))

    # stub kanatlar + roket podları
    parts.append(lib.wing('stub', [STUB_ROOT, STUB_TIP], body2, col, rt, lower=0.8))
    for s in (1, -1):
        for k, (px, plen, pr) in enumerate(((1.20, 2.1, 0.22), (2.25, 2.4, 0.26))):
            fc = 0.35
            parts.append(lib.loft(f'pod_{s}_{k}', [
                (fc + plen / 2 - 0.25, px * s, -0.26, pr * 0.55, pr * 0.55),
                (fc + plen / 2 - 0.45, px * s, -0.26, pr, pr),
                (fc - plen / 2 + 0.3, px * s, -0.26, pr, pr),
                (fc - plen / 2, px * s, -0.26, pr * 0.6, pr * 0.6),
            ], shade, col, rt, n=10))
            parts.append(lib.loft(f'pod_bas_{s}_{k}', [
                (fc + plen / 2 + 0.15, px * s, -0.26, 0, 0),
                (fc + plen / 2 - 0.20, px * s, -0.26, pr * 0.58, pr * 0.58),
                (fc + plen / 2 - 0.26, px * s, -0.26, 0, 0),
            ], accent, col, rt, n=8))
        # stub kanat: menteşe, panel hattı, uyarı şeridi, uç lambası
        parts.append(kanat_cizgi(f'stub_mentese_{s}', STUB_ROOT, STUB_TIP, [(0.1, 0.74), (0.9, 0.74)], s, dark, col, rt,
                                 r=0.03, lift=0.004))
        parts.append(kanat_cizgi(f'stub_panel_{s}', STUB_ROOT, STUB_TIP, [(0.5, 0.15), (0.5, 0.45), (0.5, 0.74)], s, dark,
                                 col, rt, r=0.025, lift=0.004))
        parts.append(kanat_cizgi(f'stub_serit_{s}', STUB_ROOT, STUB_TIP, [(0.85, 0.2), (0.85, 0.55)], s, accent, col, rt,
                                 r=0.04, lift=0.0))
        parts.append(isik(f'lamba_stub_{s}', (2.74 * s, 0.30, 0.03), 0.08, red if s == 1 else lamp, col, rt))
        # stub kanat ucu: kırmızı-turuncu uç füzesi
        parts += lib.missile(f'fuze_uc_{s}', (2.95 * s, 0.35, -0.04), 1.9, 0.2, body2, accent, col, rt, fins=False)
        # iniş kızağı + payandalar
        x = 0.98 * s
        parts.append(tube(f'kizak_{s}', [(x, 2.95, -0.88), (x, 2.45, -1.05), (x, -1.5, -1.05), (x, -2.0, -0.98)],
                          0.07, dark, col, rt, n=5))
        for k, f in enumerate((1.5, -0.9)):
            parts.append(tube(f'payanda_{s}_{k}', [(x, f, -1.03), (0.3 * s, f, -0.45)], 0.06, dark, col, rt, n=5))
        # kuyruk: yatay stabilizör menteşesi
        parts.append(kanat_cizgi(f'stab_hat_{s}', HS_ROOT, HS_TIP, [(0.1, 0.70), (0.92, 0.70)], s, dark, col, rt,
                                 r=0.03, lift=0.004))

    # boom: halka hatları, ECM kutusu, anten, çerçeveli çekirdek kubbesi (zayıf nokta)
    for i, f in enumerate((-3.6, -4.9, -6.2)):
        zt = top_z(secs, f)
        parts.append(seam(f'bom_hat_{i}', -0.12, 0.12, f, f + 0.04, zt - 0.05, dark, col, rt, h=0.08))
    parts.append(box('ecm', -0.11, 0.11, -4.4, -3.9, top_z(secs, -4.15) - 0.05, top_z(secs, -4.15) + 0.10, shade, col, rt,
                     shrink_f1=0.8))
    parts.append(tube('anten', [(0, -5.5, top_z(secs, -5.5) - 0.02), (0, -5.6, top_z(secs, -5.5) + 0.65)], [0.035, 0.015],
                      dark, col, rt, n=4))
    zc = top_z(secs, -3.3)
    parts.append(cyl('cekirdek_cerceve', 0, -3.3, zc - 0.04, zc + 0.05, 0.23, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, -3.3, zc + 0.045), 0.165, core, col, rt, seg=8, rings=5, scale=(1, 1, 0.6)))
    # dikme (dümen menteşesi) + stabilizör + dikme ucu lambası
    parts.append(lib.wing('dikme', [DIKME_ROOT, DIKME_TIP], shade, col, rt, mirror=False, lower=1.0))
    dp = []
    for t in (0.1, 0.95):
        c = DIKME_ROOT[3] + (DIKME_TIP[3] - DIKME_ROOT[3]) * t
        dp.append((0.0, DIKME_ROOT[1] + (DIKME_TIP[1] - DIKME_ROOT[1]) * t - 0.74 * c,
                   DIKME_ROOT[2] + (DIKME_TIP[2] - DIKME_ROOT[2]) * t))
    parts.append(tube('dumen_hat', dp, 0.05, dark, col, rt, n=4))
    parts.append(isik('lamba_dikme', (0, -8.05, 2.12), 0.08, red, col, rt))
    # kuyruk bumu: kırmızı-turuncu bant + dikmede işaret
    parts.append(box('boom_bant', -0.2, 0.2, -5.4, -5.9, top_z(secs, -5.65) - 0.1, top_z(secs, -5.65) + 0.03, accent, col, rt))
    parts.append(kanat_cizgi('dikme_bant', DIKME_ROOT, DIKME_TIP, [(0.4, 0.25), (0.85, 0.25)], 1, accent, col, rt, r=0.09,
                             lift=0.0))
    parts.append(lib.wing('stab', [HS_ROOT, HS_TIP], body2, col, rt, lower=0.8))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    ana = lib.rotor('rotor_ana', (0, -1.35, 1.78), 5.3, 4, dark, col, rt, chord=0.5, pitch=8, hub_r=0.26, hub_h=0.3)
    kuy = lib.rotor('rotorx_kuyruk', (0.22, -7.8, 1.45), 0.75, 4, dark, col, rt, chord=0.2, pitch=14, hub_r=0.1,
                    axis='x')

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, ana, kuy]), 'dims': lib.dims(rt)}
