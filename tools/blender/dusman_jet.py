"""Ağır avcı jeti (jet). Geniş, kütleli gövde, ileri canard, geriye süpürülmüş ok kanat + uç füzeleri ve kanat altı
pilonlu füzeler, ÇİFT dikey kuyruk (dışa yatık, kırmızı-turuncu bantlı), yatay dengeleyiciler, kalın tek lüle ve
ışıklı art yakıcı. Koyu yansımalı kanopi (orta kaburga), koyu radom + IRST, sırtta bakım hatları ve soğutma
ızgarası, kanatta flap/aileron menteşeleri, panel hatları ve uyarı şeritleri, seyir ışıkları. Gunmetal boss paleti.
Zayıf nokta: kanopi arkasında sırtta küçük çerçeveli çekirdek kubbesi. ~14.7 m boy, ~11 m açıklık."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam, slats
from boss_ortak import box, top_z, tube
from hava_ortak import fuze_asma, hava_mats, isik, kanat_nokta, parilti
from lib import F

NAME = 'JET'

# ana kanat: kök (x, hücum kenarı f, z, veter, kalınlık) → uç
W_ROOT = (0.85, 2.10, 0.0, 5.4, 0.085)
W_TIP = (5.40, -3.00, 0.05, 1.7, 0.07)
# canard
C_ROOT = (0.80, 4.60, 0.18, 1.8, 0.065)
C_TIP = (2.70, 3.35, 0.22, 0.8, 0.05)
# yatay dengeleyici, dikey kuyruk
S_ROOT = (0.85, -4.40, 0.15, 2.2, 0.065)
S_TIP = (3.20, -5.90, 0.20, 1.1, 0.05)
K_ROOT = (0.95, -2.80, 0.55, 3.4, 0.08)
K_TIP = (1.75, -5.40, 3.10, 1.5, 0.06)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'hot', 'red'))

    parts = []
    # geniş, yassı-kütleli gövde (tepeden bakışta ağır avcı silueti)
    secs = [
        (7.30, 0, 0.0, 0, 0),
        (6.90, 0, 0.02, 0.17, 0.15, 2.4),
        (5.60, 0, 0.06, 0.52, 0.42, 2.6),
        (4.00, 0, 0.12, 0.78, 0.58, 2.8),
        (1.50, 0, 0.12, 1.02, 0.66, 3.0),
        (-2.00, 0, 0.12, 1.05, 0.62, 3.0),
        (-5.00, 0, 0.12, 0.86, 0.55, 2.8),
        (-6.80, 0, 0.10, 0.66, 0.50, 2.4),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=16, sharp=40))
    # geniş, yassı orta gövde (kanat köküne yayılan "uçan gövde" bölümü)
    parts.append(lib.loft('merkez', [
        (3.70, 0, 0.02, 0, 0),
        (2.80, 0, 0.03, 1.25, 0.30, 4.0),
        (0.00, 0, 0.03, 1.60, 0.36, 4.0),
        (-4.00, 0, 0.05, 1.50, 0.34, 4.0),
        (-6.20, 0, 0.08, 0.95, 0.30, 4.0),
        (-6.55, 0, 0.08, 0.70, 0.26, 4.0),
    ], shade, col, rt, n=16, sharp=40))
    # hücum kenarı kök uzantısı (LERX)
    parts.append(lib.wing('lerx', [
        (0.95, 4.30, 0.10, 2.3, 0.05),
        (2.10, 2.30, 0.07, 0.6, 0.04),
    ], body2, col, rt, lower=0.7))
    # kalın metal lüle + koyu iç disk
    parts.append(lib.loft('lule', [
        (-6.70, 0, 0.10, 0.66, 0.50),
        (-7.05, 0, 0.10, 0.62, 0.47),
        (-7.35, 0, 0.10, 0.55, 0.42),
    ], metal, col, rt, n=16))
    # ışıklı art yakıcı: sıcak iç disk + kısa alev konisi (oyun ayrıca `nozul` düğümüne alev takar)
    parts.append(lib.disc('egzoz_ic', (0, -7.36, 0.10), (0, -1, 0), 0.42, hot, col, rt, segs=16, offset=0.004))
    parts.append(lib.loft('alev', [(-7.36, 0, 0.10, 0.34, 0.30), (-8.1, 0, 0.10, 0, 0)], hot, col, rt, n=8))
    # koyu radom (burun) + IRST kubbesi
    parts.append(lib.loft('radom', [
        (7.30, 0, 0.0, 0, 0),
        (6.90, 0, 0.02, 0.20, 0.18, 2.4),
        (6.30, 0, 0.04, 0.36, 0.30, 2.4),
    ], dark, col, rt, n=12))
    parts.append(lib.sphere('irst', (0, 5.55, 0.47), 0.10, dark, col, rt, seg=8, rings=4, scale=(1, 1.4, 0.7)))
    # kokpit: koyu kanopi + orta kaburga + çerçeve
    ksecs = [
        (5.50, 0, 0.50, 0, 0),
        (5.15, 0, 0.56, 0.22, 0.11, 2.4),
        (4.30, 0, 0.64, 0.37, 0.23, 2.4),
        (3.30, 0, 0.68, 0.40, 0.23, 2.4),
        (2.30, 0, 0.63, 0.28, 0.14, 2.4),
        (1.85, 0, 0.58, 0, 0),
    ]
    parts.append(lib.loft('kanopi', ksecs, cam, col, rt, n=12))
    parts.append(parilti('kanopi_yansima', ksecs, (5.0, 4.3, 3.3, 2.4), -0.17, M, col, rt))
    parts.append(tube('kanopi_kaburga', [(0, f, top_z(ksecs, f) + 0.005) for f in (5.0, 4.3, 3.3, 2.4)], 0.045, steel,
                      col, rt, n=4))
    parts.append(seam('kanopi_cerceve', -0.40, 0.40, 3.9, 3.97, top_z(ksecs, 3.9) - 0.25, steel, col, rt, h=0.25))
    # karın hava alığı (geniş)
    parts.append(lib.loft('alik', [
        (3.50, 0, -0.42, 0.60, 0.28, 3.0),
        (1.00, 0, -0.50, 0.72, 0.31, 3.0),
        (-1.60, 0, -0.40, 0.58, 0.22, 3.0),
        (-2.70, 0, -0.18, 0.30, 0.10, 3.0),
    ], dark, col, rt, n=12))
    # ana kanat (geniş ok), canard, yatay dengeleyici, büyük tek dikey kuyruk
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.7))
    parts.append(lib.wing('canard', [C_ROOT, C_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('stab', [S_ROOT, S_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('kuyruk', [K_ROOT, K_TIP], shade, col, rt, lower=1.0))

    # sırt: bakım/panel hatları, soğutma ızgarası, anten, çerçeveli çekirdek kubbesi (zayıf nokta)
    for i, f in enumerate((1.0, -1.4)):
        parts.append(seam(f'govde_hat_{i}', -0.45, 0.45, f, f + 0.06, top_z(secs, f) - 0.10, dark, col, rt, h=0.11))
    parts += slats('izgara', -0.35, 0.35, -4.4, -2.8, top_z(secs, -3.6) - 0.06, 7, dark, col, rt, h=0.09, fill=0.5)
    zc = top_z(secs, -0.3)
    parts.append(cyl('cekirdek_cerceve', 0, -0.3, zc - 0.06, zc + 0.08, 0.40, dark, col, rt, n=12))
    parts.append(lib.sphere('cekirdek', (0, -0.3, zc + 0.07), 0.29, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))
    parts.append(tube('anten', [(0, 0.9, top_z(secs, 0.9) - 0.05), (0, 0.8, top_z(secs, 0.9) + 0.8)], [0.05, 0.02], dark,
                      col, rt, n=4))
    # dümen menteşesi (kuyruğun orta düzleminde) + uç lambası
    for s in (1, -1):
        kp = []
        for t in (0.1, 0.95):
            c = K_ROOT[3] + (K_TIP[3] - K_ROOT[3]) * t
            kp.append((s * (K_ROOT[0] + (K_TIP[0] - K_ROOT[0]) * t), K_ROOT[1] + (K_TIP[1] - K_ROOT[1]) * t - 0.78 * c,
                       K_ROOT[2] + (K_TIP[2] - K_ROOT[2]) * t))
        parts.append(tube(f'dumen_hat_{s}', kp, 0.05, dark, col, rt, n=4))
        parts.append(kanat_cizgi(f'kuyruk_bant_{s}', K_ROOT, K_TIP, [(0.5, 0.18), (0.88, 0.18)], s, accent, col, rt,
                                 r=0.11, lift=0.0))
        parts.append(isik(f'lamba_kuyruk_{s}', (s * 1.75, -5.55, 3.14), 0.09, red, col, rt))

    for s in (1, -1):
        # kanat: flap + aileron menteşeleri, hücum kenarı slat hattı, panel hatları, uyarı şeridi
        parts.append(kanat_cizgi(f'flap_{s}', W_ROOT, W_TIP, [(0.08, 0.78), (0.50, 0.78)], s, dark, col, rt, r=0.05, lift=0.005))
        parts.append(kanat_cizgi(f'aileron_{s}', W_ROOT, W_TIP, [(0.56, 0.78), (0.93, 0.78)], s, dark, col, rt, r=0.05,
                                 lift=0.005))
        parts.append(kanat_cizgi(f'slat_{s}', W_ROOT, W_TIP, [(0.1, 0.17), (0.5, 0.17), (0.93, 0.17)], s, dark, col, rt,
                                 r=0.04, lift=0.005))
        for k, t in enumerate((0.3, 0.55)):
            parts.append(kanat_cizgi(f'panel_{s}_{k}', W_ROOT, W_TIP, [(t, 0.17), (t, 0.45), (t, 0.78)], s, dark, col, rt,
                                     r=0.035, lift=0.005))
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.80, 0.22), (0.80, 0.58)], s, accent, col, rt, r=0.07,
                                 lift=0.0))
        # canard ve dengeleyici menteşeleri
        parts.append(kanat_cizgi(f'canard_hat_{s}', C_ROOT, C_TIP, [(0.1, 0.72), (0.92, 0.72)], s, dark, col, rt, r=0.035,
                                 lift=0.004))
        parts.append(kanat_cizgi(f'stab_hat_{s}', S_ROOT, S_TIP, [(0.1, 0.72), (0.92, 0.72)], s, dark, col, rt, r=0.04,
                                 lift=0.004))
        parts.append(isik(f'lamba_stab_{s}', (3.2 * s, -6.35, 0.22), 0.08, lamp, col, rt))
        # kanat ucu füze rayı ve kanat altı füzeler (burunları hücum kenarından öne taşar: tepeden okunur)
        parts += fuze_asma(f'fuze_uc_{s}', s, (W_TIP[0] + 0.12, -2.55, 0.04), 2.5, 0.2, M, col, rt)
        parts += fuze_asma(f'fuze_alt_{s}', s, (3.0, kanat_nokta(W_ROOT, W_TIP, 0.5, 0.0)[1] - 0.2, -0.28), 2.6, 0.26, M,
                           col, rt, kanat_z=-0.02)
        parts.append(isik(f'lamba_kanat_{s}', (W_TIP[0] * s, -3.0 - 0.1, 0.1), 0.09, red if s == 1 else lamp, col, rt))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    nz = lib.root('nozul', col)
    nz.parent = rt
    nz.location = lib.F(0, -7.35, 0.10)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
