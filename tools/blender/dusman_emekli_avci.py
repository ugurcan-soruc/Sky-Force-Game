"""Emekli avcı (oyun adı: old_fighter, Bölüm 3). F-4 sınıfı ikiz motorlu, kalın gövdeli eski avcı jeti:
büyük yan hava alıkları, hafif kıvrık uçlu ok kanatlar, aşağı açılı yatay kuyruklar, yüksek tek dikey kuyruk,
iki art yakıcı nozul (`sol_nozul`, `sag_nozul`) ve sırtına sonradan cıvatalanmış Öz veri bağı kutusu.
Burun +f. ~15.5 m boy, ~11.4 m açıklık."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam, slats
from boss_ortak import box, top_z, tube
from hava_ortak import fuze_asma, hava_mats, isik, kanat_nokta, parilti
from lib import F

NAME = 'EMEKLI_AVCI'

EX = 0.72
W_ROOT = (1.15, 2.2, -0.12, 5.4, 0.08)
W_MID = (3.80, -0.2, -0.10, 3.1, 0.065)
W_TIP = (5.65, -1.6, 0.35, 1.5, 0.05)  # karakteristik yukarı kıvrık kanat ucu
ST_ROOT = (0.85, -4.6, 0.05, 2.2, 0.06)
ST_TIP = (2.95, -6.2, -0.45, 0.95, 0.045)  # aşağı açılı yatay stabilizör
K_ROOT = (0.0, -2.8, 0.55, 3.6, 0.075)
K_TIP = (0.0, -5.8, 3.55, 1.5, 0.055)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'hot', 'red'))

    parts = []
    gsecs = [
        (8.10, 0, -0.05, 0, 0),
        (7.70, 0, -0.05, 0.14, 0.13),
        (6.40, 0, 0.00, 0.42, 0.36, 2.5),
        (4.50, 0, 0.05, 0.68, 0.56, 2.6),
        (2.00, 0, 0.08, 0.96, 0.66, 2.8),
        (-1.50, 0, 0.08, 1.05, 0.64, 2.8),
        (-4.50, 0, 0.05, 0.92, 0.54, 2.8),
        (-6.20, 0, 0.08, 0.55, 0.38, 2.6),
        (-7.10, 0, 0.12, 0.18, 0.16, 2.4),
    ]
    parts.append(lib.loft('govde', gsecs, body, col, rt, n=12, sharp=40))
    # koyu radom
    parts.append(lib.loft('radom', [
        (8.10, 0, -0.05, 0, 0),
        (7.70, 0, -0.05, 0.145, 0.135),
        (6.40, 0, 0.00, 0.44, 0.38, 2.5),
        (5.70, 0, 0.02, 0.52, 0.44, 2.5),
    ], dark, col, rt, n=10, sharp=40))

    # çift yan hava alığı ve motor kaportası
    for s in (1, -1):
        x = EX * s
        parts.append(box(f'alik_kutu_{s}', min(0.62 * s, 1.38 * s), max(0.62 * s, 1.38 * s), -4.8, 2.9, -0.45, 0.46,
                         body2, col, rt, shrink_f1=0.85))
        parts.append(box(f'alik_agiz_{s}', min(0.70 * s, 1.32 * s), max(0.70 * s, 1.32 * s), 2.75, 3.05, -0.36, 0.38,
                         dark, col, rt))
        parts.append(lib.loft(f'lule_{s}', [
            (-4.70, x, -0.18, 0.48, 0.44),
            (-5.45, x, -0.18, 0.40, 0.37),
            (-5.85, x, -0.18, 0.34, 0.31),
        ], metal, col, rt, n=8))
        parts.append(lib.disc(f'egzoz_ic_{s}', (x, -5.86, -0.18), (0, -1, 0), 0.25, hot, col, rt, segs=10, offset=0.004))
        parts.append(lib.loft(f'alev_{s}', [(-5.86, x, -0.18, 0.22, 0.19), (-6.35, x, -0.18, 0, 0)], hot, col, rt, n=8))
        parts += slats(f'izgara_{s}', min(0.75 * s, 1.15 * s), max(0.75 * s, 1.15 * s), -4.2, -2.8, 0.47, 5, dark, col, rt, h=0.06, fill=0.5)
        # kanat detayları ve füzeler
        parts.append(kanat_cizgi(f'mentese_{s}', W_ROOT, W_MID, [(0.1, 0.80), (0.95, 0.80)], s, dark, col, rt, r=0.05, lift=0.005))
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_MID, [(0.48, 0.22), (0.48, 0.72)], s, accent, col, rt, r=0.10, lift=0.0))
        fa = kanat_nokta(W_ROOT, W_MID, 0.48, 0.0)
        parts += fuze_asma(f'fuze_{s}', s, (fa[0], fa[1] - 0.15, -0.44), 2.7, 0.24, M, col, rt, kanat_z=-0.10)
        parts.append(isik(f'lamba_kanat_{s}', (W_TIP[0] * s, W_TIP[1] - 0.75, W_TIP[2] + 0.06), 0.09, red if s == 1 else lamp, col, rt))

    # kanatlar ve kuyruklar
    parts.append(lib.wing('kanat', [W_ROOT, W_MID, W_TIP], body2, col, rt, lower=0.75))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], shade, col, rt, lower=0.8))
    parts.append(lib.wing('kuyruk', [K_ROOT, K_TIP], shade, col, rt, mirror=False, lower=1.0))
    parts.append(kanat_cizgi('kuyruk_bant', K_ROOT, K_TIP, [(0.45, 0.22), (0.85, 0.22)], 1, accent, col, rt, r=0.11, lift=0.0))
    parts.append(isik('lamba_kuyruk', (0, -6.2, 3.6), 0.09, red, col, rt))

    # çift kişilik uzun kanopi
    ksecs = [
        (5.40, 0, 0.48, 0, 0),
        (4.85, 0, 0.60, 0.28, 0.18, 2.4),
        (3.50, 0, 0.82, 0.44, 0.34, 2.4),
        (1.60, 0, 0.82, 0.42, 0.32, 2.4),
        (0.55, 0, 0.68, 0.22, 0.16, 2.4),
        (0.25, 0, 0.62, 0, 0),
    ]
    parts.append(lib.loft('kanopi', ksecs, cam, col, rt, n=8))
    parts.append(tube('kanopi_kaburga', [(0, f, top_z(ksecs, f) + 0.006) for f in (4.6, 3.5, 2.4, 1.2)], 0.045, steel, col, rt, n=4))
    parts.append(parilti('kanopi_yansima', ksecs, (4.4, 3.4, 2.3), -0.16, M, col, rt))
    parts.append(seam('kanopi_ara', -0.42, 0.42, 2.55, 2.63, top_z(ksecs, 2.6) - 0.24, steel, col, rt, h=0.25))

    # sırtta sonradan takılmış Öz veri bağı kutusu (karakteristik detay)
    zc = top_z(gsecs, -1.1)
    parts.append(box('veri_bagi_kutu', -0.48, 0.48, -2.35, 0.05, zc - 0.08, zc + 0.34, dark, col, rt, shrink_f1=0.88))
    parts.append(box('veri_bagi_bant', -0.50, 0.50, -1.55, -0.75, zc + 0.08, zc + 0.36, metal, col, rt))
    parts.append(cyl('cekirdek_cerceve', 0, -1.15, zc + 0.32, zc + 0.40, 0.32, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, -1.15, zc + 0.40), 0.23, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))
    parts.append(tube('veri_anten', [(0, -2.1, zc + 0.32), (0, -2.35, zc + 0.95)], [0.04, 0.02], steel, col, rt, n=5))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    for s, nm in ((-1, 'sol_nozul'), (1, 'sag_nozul')):
        nz = lib.root(nm, col)
        nz.parent = rt
        nz.location = F(EX * s, -5.86, -0.18)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
