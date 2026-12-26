"""İlaçlama uçağı (oyun adı: crop_duster, Bölüm 3). Tek motorlu, uzun düz üst kanatlı ağır tarım uçağı;
kanat altında püskürtme boruları ve memeleri, karında büyük kimyasal tank, arkada yüksek kokpit, önde dönen pervane.
Burun +f. ~11.5 m boy, ~14.2 m açıklık."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam
from boss_ortak import box, top_z, tube
from hava_ortak import hava_mats, isik
from lib import F

NAME = 'ILACLAMA'

W_ROOT = (0.72, 2.30, 0.65, 2.45, 0.11)
W_TIP = (7.10, 2.15, 0.78, 1.85, 0.085)
ST_ROOT = (0.28, -4.15, 0.35, 1.35, 0.075)
ST_TIP = (2.45, -4.30, 0.38, 0.95, 0.06)
K_ROOT = (0.0, -3.70, 0.40, 1.85, 0.08)
K_TIP = (0.0, -5.05, 2.25, 0.95, 0.06)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'hot', 'red'))

    parts = []
    gsecs = [
        (5.20, 0, 0.0, 0, 0),
        (5.00, 0, 0.0, 0.56, 0.56),
        (3.80, 0, 0.05, 0.72, 0.68, 2.6),
        (1.60, 0, 0.10, 0.80, 0.78, 2.6),
        (-0.80, 0, 0.12, 0.72, 0.70, 2.6),
        (-2.80, 0, 0.22, 0.44, 0.46, 2.5),
        (-4.60, 0, 0.32, 0.24, 0.30, 2.4),
        (-5.25, 0, 0.35, 0.10, 0.14, 2.4),
    ]
    parts.append(lib.loft('govde', gsecs, body, col, rt, n=12, sharp=40))
    # radyal motor kapağı + egzozlar
    parts.append(cyl('motor_halka', 0, 4.95, -0.1, 0.1, 0.60, dark, col, rt, n=12))
    parts.append(tube('motor_burun', [(0, 4.90, 0.0), (0, 5.25, 0.0)], [0.58, 0.52], metal, col, rt, n=12))
    for s in (1, -1):
        parts.append(tube(f'egzoz_{s}', [(0.62 * s, 4.0, -0.35), (0.76 * s, 3.2, -0.45)], 0.10, dark, col, rt, n=6))
    # büyük kimyasal/Öz tankı (gövde ön-üst şişkinlik + uyarı şeridi)
    parts.append(box('tank_govde', -0.64, 0.64, 0.85, 3.35, -0.78, 0.82, body2, col, rt, shrink_f1=0.92))
    parts.append(box('tank_serit', -0.66, 0.66, 1.70, 2.50, -0.80, 0.84, accent, col, rt))
    # yüksek arka kokpit
    ksecs = [
        (0.75, 0, 0.82, 0, 0),
        (0.40, 0, 1.05, 0.48, 0.32, 2.5),
        (-0.85, 0, 1.12, 0.50, 0.35, 2.5),
        (-1.65, 0, 0.85, 0.34, 0.22, 2.5),
        (-2.00, 0, 0.65, 0, 0),
    ]
    parts.append(lib.loft('kanopi', ksecs, cam, col, rt, n=8))
    parts.append(tube('kanopi_kaburga', [(0, f, top_z(ksecs, f) + 0.01) for f in (0.3, -0.3, -0.9, -1.5)], 0.05, steel, col, rt, n=4))
    # sırtta parlayan çekirdek (tank üstü)
    parts.append(cyl('cekirdek_cerceve', 0, 2.10, 0.80, 0.90, 0.40, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, 2.10, 0.90), 0.30, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))

    # uzun üst kanatlar + payandalar + püskürtme boruları ve memeler
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.85))
    parts.append(lib.wing('stab', [ST_ROOT, ST_TIP], body2, col, rt, lower=0.85))
    parts.append(lib.wing('kuyruk', [K_ROOT, K_TIP], shade, col, rt, mirror=False, lower=1.0))
    for s in (1, -1):
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.35, 0.20), (0.35, 0.80)], s, accent, col, rt, r=0.10, lift=0.0))
        parts.append(kanat_cizgi(f'serit2_{s}', W_ROOT, W_TIP, [(0.75, 0.20), (0.75, 0.80)], s, accent, col, rt, r=0.10, lift=0.0))
        # V kanat payandası
        parts.append(tube(f'payanda_{s}', [(0.70 * s, 1.5, -0.55), (3.8 * s, 1.5, 0.66)], 0.075, dark, col, rt, n=5))
        # kanat altı püskürtme borusu + 5 meme
        parts.append(tube(f'puskurtme_boru_{s}', [(1.0 * s, 0.55, 0.35), (6.6 * s, 0.45, 0.46)], 0.07, steel, col, rt, n=6))
        for k in range(5):
            px = (1.6 + k * 1.15) * s
            pz = 0.36 + k * 0.022
            parts.append(tube(f'meme_{s}_{k}', [(px, 0.50, pz), (px, 0.15, pz - 0.12)], [0.055, 0.03], dark, col, rt, n=5))
            parts.append(lib.sphere(f'meme_uc_{s}_{k}', (px, 0.12, pz - 0.12), 0.07, hot, col, rt, seg=6, rings=3))
        # sabit iniş takımı (tekerlekler)
        parts.append(tube(f'inis_kol_{s}', [(0.55 * s, 2.2, -0.55), (1.35 * s, 2.2, -1.30)], 0.08, dark, col, rt, n=5))
        parts.append(cyl(f'teker_{s}', 1.35 * s, 2.2, -1.58, -1.02, 0.28, dark, col, rt, n=10))
        parts.append(isik(f'lamba_kanat_{s}', (W_TIP[0] * s, 1.3, 0.82), 0.09, red if s == 1 else lamp, col, rt))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    # ön pervane (3 kanatlı; X/Y yerine ileri eksende dönmese de rotorx_ adı oyunda döner)
    perv = lib.rotor('rotorx_pervane', (0, 5.45, 0.0), 1.45, 3, dark, col, rt, chord=0.20, pitch=18, hub_r=0.20, axis='x')
    rt.location = F(*offset)
    return {'tris': lib.tris([gov, perv]), 'dims': lib.dims(rt)}
