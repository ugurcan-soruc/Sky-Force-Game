"""Kırlangıç (oyun adı: ace_fighter, Bölüm 3 boss, hava). Usta'nın eski jetinin büyük, ağır silahlı as avcı sürümü:
F-4 sınıfı ikiz motorlu gövde, kuyruk kodu şeritleri, büyük ok kanatlar.
Kopabilir 5 parça: `parca_datalink` (sırttaki Öz veri bağı kulesi), `parca_wing_l` / `parca_wing_r` (kanat silah podları),
`parca_tail` (kuyruk iğnesi/taret), `parca_pylon_c` (karın altı merkez bomba/silah pilonu).
Art yakıcı düğümleri: `sol_nozul`, `sag_nozul`. Burun +f. ~18 m boy."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam, slats
from boss_gorunum import boss_mats
from boss_ortak import box, make_part, top_z, tube
from lib import F

NAME = 'KIRLANGIC'

EX = 0.86
W_ROOT = (1.35, 2.6, -0.10, 6.4, 0.08)
W_MID = (4.60, -0.3, -0.06, 3.7, 0.065)
W_TIP = (6.80, -1.9, 0.48, 1.8, 0.05)
ST_ROOT = (1.00, -5.4, 0.05, 2.6, 0.06)
ST_TIP = (3.55, -7.3, -0.55, 1.1, 0.045)
K_ROOT = (0.0, -3.2, 0.65, 4.3, 0.075)
K_TIP = (0.0, -6.9, 4.25, 1.75, 0.055)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = boss_mats('hava')
    body, body2, shade, dark, metal, steel, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    gsecs = [
        (9.60, 0, -0.05, 0, 0),
        (9.10, 0, -0.05, 0.18, 0.16),
        (7.50, 0, 0.00, 0.50, 0.44, 2.5),
        (5.20, 0, 0.06, 0.82, 0.68, 2.6),
        (2.20, 0, 0.10, 1.15, 0.78, 2.8),
        (-1.80, 0, 0.10, 1.24, 0.76, 2.8),
        (-5.20, 0, 0.06, 1.10, 0.64, 2.8),
        (-7.30, 0, 0.10, 0.66, 0.45, 2.6),
        (-8.40, 0, 0.14, 0.20, 0.18, 2.4),
    ]
    parts.append(lib.loft('govde', gsecs, body, col, rt, n=12, sharp=40))
    parts.append(lib.loft('radom', [
        (9.60, 0, -0.05, 0, 0),
        (9.10, 0, -0.05, 0.185, 0.165),
        (7.50, 0, 0.00, 0.52, 0.46, 2.5),
        (6.70, 0, 0.02, 0.62, 0.54, 2.5),
    ], dark, col, rt, n=10, sharp=40))
    # burunda eski filo şeridi (Kırlangıç işareti)
    parts.append(box('filo_serit', -0.58, 0.58, 6.20, 6.75, -0.35, 0.55, accent, col, rt))

    for s in (1, -1):
        x = EX * s
        parts.append(box(f'alik_kutu_{s}', min(0.75 * s, 1.65 * s), max(0.75 * s, 1.65 * s), -5.6, 3.4, -0.55, 0.55,
                         body2, col, rt, shrink_f1=0.85))
        parts.append(box(f'alik_agiz_{s}', min(0.84 * s, 1.58 * s), max(0.84 * s, 1.58 * s), 3.25, 3.60, -0.44, 0.46,
                         dark, col, rt))
        parts.append(lib.loft(f'lule_{s}', [
            (-5.50, x, -0.22, 0.56, 0.52),
            (-6.45, x, -0.22, 0.48, 0.44),
            (-6.95, x, -0.22, 0.40, 0.36),
        ], metal, col, rt, n=8))
        parts.append(lib.disc(f'egzoz_ic_{s}', (x, -6.96, -0.22), (0, -1, 0), 0.30, hot, col, rt, segs=10, offset=0.004))
        parts.append(lib.loft(f'alev_{s}', [(-6.96, x, -0.22, 0.26, 0.22), (-7.55, x, -0.22, 0, 0)], hot, col, rt, n=8))
        parts += slats(f'izgara_{s}', min(0.88 * s, 1.38 * s), max(0.88 * s, 1.38 * s), -4.9, -3.2, 0.56, 6, dark, col, rt, h=0.07, fill=0.5)
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_MID, [(0.45, 0.20), (0.45, 0.72)], s, accent, col, rt, r=0.14, lift=0.0))
        parts.append(lib.sphere(f'lamba_{s}', (W_TIP[0] * s, W_TIP[1] - 0.9, W_TIP[2] + 0.08), 0.11, red if s == 1 else lamp, col, rt, seg=6, rings=3))

    parts.append(lib.wing('kanat', [W_ROOT, W_MID, W_TIP], body2, col, rt, lower=0.75))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], shade, col, rt, lower=0.8))
    parts.append(lib.wing('kuyruk', [K_ROOT, K_TIP], shade, col, rt, mirror=False, lower=1.0))
    parts.append(kanat_cizgi('kuyruk_bant', K_ROOT, K_TIP, [(0.45, 0.20), (0.85, 0.20)], 1, accent, col, rt, r=0.14, lift=0.0))

    # çift kişilik kanopi
    ksecs = [
        (6.40, 0, 0.56, 0, 0),
        (5.75, 0, 0.72, 0.34, 0.22, 2.4),
        (4.10, 0, 0.98, 0.52, 0.40, 2.4),
        (1.85, 0, 0.98, 0.50, 0.38, 2.4),
        (0.60, 0, 0.80, 0.26, 0.19, 2.4),
        (0.25, 0, 0.72, 0, 0),
    ]
    parts.append(lib.loft('kanopi', ksecs, dark, col, rt, n=8))
    parts.append(tube('kanopi_kaburga', [(0, f, top_z(ksecs, f) + 0.008) for f in (5.4, 4.1, 2.8, 1.4)], 0.055, steel, col, rt, n=4))
    # gövde çekirdeği (kuyruk önünde sırtta)
    zc = top_z(gsecs, -3.5)
    parts.append(cyl('cekirdek_cerceve', 0, -3.5, zc - 0.05, zc + 0.12, 0.48, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -3.5, zc + 0.12), 0.36, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    # 1) parca_datalink: sırttaki büyük Öz veri bağı modülü
    zd = top_z(gsecs, -1.3)
    p_dl = make_part('datalink', (0, -1.3, zd + 0.35), [
        box('dl_kasa', -0.78, 0.78, -2.9, 0.3, zd - 0.08, zd + 0.62, dark, col, rt, shrink_f1=0.86),
        box('dl_serit', -0.82, 0.82, -1.8, -0.8, zd + 0.56, zd + 0.68, accent, col, rt),
        cyl('dl_kubbe', 0, -1.3, zd + 0.60, zd + 0.78, 0.42, metal, col, rt, n=10),
        lib.sphere('dl_goz', (0, -1.3, zd + 0.82), 0.32, core, col, rt, seg=10, rings=5),
        tube('dl_ant1', [(-0.45, -2.4, zd + 0.6), (-0.55, -2.8, zd + 1.45)], [0.05, 0.02], steel, col, rt, n=5),
        tube('dl_ant2', [(0.45, -2.4, zd + 0.6), (0.55, -2.8, zd + 1.45)], [0.05, 0.02], steel, col, rt, n=5),
    ])
    p_dl.parent = rt

    # 2 & 3) parca_wing_l, parca_wing_r: kanat altı ağır top/roket podları
    wing_parts = []
    for s, tag in ((-1, 'wing_l'), (1, 'wing_r')):
        wx = 3.6 * s
        wp = make_part(tag, (wx, -0.8, -0.52), [
            box(f'{tag}_pilon', wx - 0.14, wx + 0.14, -1.8, 0.4, -0.50, -0.05, shade, col, rt),
            lib.loft(f'{tag}_pod', [
                (1.2, wx, -0.62, 0.34, 0.34),
                (0.8, wx, -0.62, 0.48, 0.48),
                (-2.2, wx, -0.62, 0.48, 0.48),
                (-2.8, wx, -0.62, 0.28, 0.28),
            ], body, col, rt, n=10),
            tube(f'{tag}_namlu', [(wx, 1.1, -0.62), (wx, 2.35, -0.62)], 0.11, dark, col, rt, n=6),
            tube(f'{tag}_serit', [(wx, 0.2, -0.62), (wx, 0.55, -0.62)], 0.50, accent, col, rt, n=10),
        ])
        wp.parent = rt
        wing_parts.append(wp)

    # 4) parca_tail: kuyruk arkası sensör/stinger taret podu
    p_tail = make_part('tail', (0, -6.2, 0.65), [
        box('tail_kasa', -0.62, 0.62, -7.8, -4.8, 0.35, 1.15, shade, col, rt, shrink_f1=0.82),
        tube('tail_namlu', [(0, -7.6, 0.72), (0, -8.9, 0.72)], 0.12, dark, col, rt, n=6),
        lib.sphere('tail_sensor', (0, -7.9, 0.95), 0.18, red, col, rt, seg=8, rings=4),
    ])
    p_tail.parent = rt

    # 5) parca_pylon_c: karın altı merkez bomba/silah yuvası
    p_pc = make_part('pylon_c', (0, 1.2, -0.82), [
        box('pc_pilon', -0.25, 0.25, -0.6, 2.8, -0.85, -0.35, shade, col, rt),
        box('pc_pod', -0.58, 0.58, -1.0, 3.2, -1.28, -0.68, body2, col, rt, shrink_f1=0.75),
        box('pc_serit', -0.60, 0.60, 0.8, 1.6, -1.30, -0.66, accent, col, rt),
        lib.sphere('pc_lens', (0, 3.25, -0.98), 0.22, hot, col, rt, seg=8, rings=4),
    ])
    p_pc.parent = rt

    for s, nm in ((-1, 'sol_nozul'), (1, 'sag_nozul')):
        nz = lib.root(nm, col)
        nz.parent = rt
        nz.location = F(EX * s, -6.96, -0.22)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov, p_dl, p_tail, p_pc] + wing_parts), 'dims': lib.dims(rt)}
