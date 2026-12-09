"""Önleyici jeti (oyun adı: interceptor, Bölüm 2). DELTA kanat + öndeki küçük CANARD, çok uzun sivri burun (koyu radom),
çift motor (iki ışıklı lüle), motorlar arasında tek dikey kuyruk (kırmızı-turuncu bantlı). Koyu yansımalı kanopi +
orta kaburga, motor üstünde bakım kapakları ve soğutma ızgaraları, deltada elevon menteşesi + panel hatları,
uç füzeleri ve kanat altı füzeler, seyir ışıkları. Gunmetal boss paleti. Zayıf nokta: kanopi arkasında sırtta küçük
çerçeveli çekirdek kubbesi. Burun +f. ~14.5 m boy, ~11.4 m açıklık.
Art yakıcı düğümleri: `sol_nozul`, `sag_nozul` (oyun regex'i `(^|_)nozul$`)."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam, slats
from boss_ortak import box, top_z, tube
from hava_ortak import fuze_asma, hava_mats, isik, kanat_nokta, parilti
from lib import F

NAME = 'ONLEYICI'

EX = 1.05  # motor eksen x'i
# delta kanat: kök -> uç (arka kenar neredeyse düz, f=-4.4)
W_ROOT = (1.2, 3.4, 0.0, 7.8, 0.07)
W_TIP = (5.7, -3.8, 0.04, 0.55, 0.045)
# canard (öne, kanopinin önünde)
C_ROOT = (0.55, 6.1, 0.14, 1.7, 0.06)
C_TIP = (2.4, 4.9, 0.18, 0.7, 0.045)
# tek dikey kuyruk (iki motor arası)
K_ROOT = (0.0, -2.4, 0.45, 3.4, 0.07)
K_TIP = (0.0, -5.2, 3.4, 1.5, 0.05)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, steel, accent, lamp, core, cam, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'steel', 'accent', 'lamp', 'core', 'cam', 'hot', 'red'))

    parts = []
    # orta gövde (iki motor arasında, çok uzun sivri burun)
    gsecs = [
        (8.00, 0, 0.05, 0, 0),
        (7.65, 0, 0.05, 0.10, 0.09),
        (6.60, 0, 0.07, 0.27, 0.23, 2.4),
        (5.00, 0, 0.09, 0.50, 0.40, 2.6),
        (3.00, 0, 0.10, 0.64, 0.50, 2.8),
        (0.50, 0, 0.10, 0.74, 0.50, 3.0),
        (-3.00, 0, 0.08, 0.76, 0.46, 3.0),
        (-5.60, 0, 0.06, 0.60, 0.40, 3.0),
    ]
    parts.append(lib.loft('govde', gsecs, body, col, rt, n=10, sharp=40))
    # koyu radom (burnun öne uzayan kısmı)
    parts.append(lib.loft('radom', [
        (8.00, 0, 0.05, 0, 0),
        (7.65, 0, 0.05, 0.104, 0.094),
        (6.60, 0, 0.07, 0.29, 0.25, 2.4),
        (6.00, 0, 0.075, 0.34, 0.29, 2.4),
    ], dark, col, rt, n=10, sharp=40))
    # yassı kaldırıcı orta gövde (iki motoru kanada bağlar)
    parts.append(lib.loft('merkez', [
        (3.20, 0, 0.0, 0.5, 0.12, 3.5),
        (2.00, 0, 0.0, 1.9, 0.24, 4.0),
        (-3.60, 0, 0.0, 1.9, 0.24, 4.0),
        (-4.40, 0, 0.0, 1.3, 0.18, 4.0),
    ], body2, col, rt, n=8, sharp=40))
    msecs = [
        (2.60, 0, 0.0, 0.57, 0.50),
        (0.00, 0, 0.0, 0.64, 0.54),
        (-3.00, 0, 0.0, 0.62, 0.52),
        (-5.60, 0, 0.0, 0.56, 0.47),
        (-6.00, 0, 0.0, 0.52, 0.44),
    ]
    for s in (1, -1):
        x = EX * s
        # motor gövdesi + karanlık hava alığı + metal lüle + ışıklı iç disk ve alev konisi
        parts.append(lib.loft(f'motor_{s}', [(sec[0], x) + sec[2:] for sec in msecs], body, col, rt, n=8,
                              sharp=45))
        parts.append(lib.loft(f'alik_{s}', [
            (3.35, x, 0.0, 0.42, 0.38),
            (2.60, x, 0.0, 0.58, 0.51),
        ], dark, col, rt, n=8, sharp=45))
        parts.append(lib.loft(f'lule_{s}', [
            (-6.00, x, 0.0, 0.52, 0.44),
            (-6.55, x, 0.0, 0.44, 0.37),
            (-6.90, x, 0.0, 0.38, 0.32),
        ], metal, col, rt, n=8))
        parts.append(lib.disc(f'egzoz_ic_{s}', (x, -6.91, 0.0), (0, -1, 0), 0.27, hot, col, rt, segs=12, offset=0.004))
        parts.append(lib.loft(f'alev_{s}', [(-6.91, x, 0.0, 0.24, 0.2), (-7.3, x, 0.0, 0, 0)], hot, col, rt, n=8))
        # motor sırtı: bakım kapağı, çerçeve hatları, soğutma ızgarası
        zt = lambda f: top_z(msecs, f)
        parts.append(box(f'kapak_{s}', x - 0.2, x + 0.2, 0.30, 1.90, zt(1.1) - 0.10, zt(1.1) + 0.02, body2, col, rt))
        for i, f in enumerate((1.90, 0.30)):
            parts.append(seam(f'kapak_hat_{s}_{i}', x - 0.22, x + 0.22, f, f + 0.04, zt(f) - 0.06, dark, col, rt, h=0.09))
        parts += slats(f'izgara_{s}', x - 0.2, x + 0.2, -4.9, -3.5, zt(-4.2) - 0.05, 6, dark, col, rt, h=0.08, fill=0.5)
        parts.append(seam(f'motor_hat_{s}', x - 0.22, x + 0.22, -2.4, -2.34, zt(-2.4) - 0.06, dark, col, rt, h=0.09))
        # delta kanat: elevon menteşesi, panel hatları, uyarı şeritleri
        parts.append(kanat_cizgi(f'mentese_{s}', W_ROOT, W_TIP, [(0.12, 0.84), (0.55, 0.84), (0.95, 0.84)], s, dark, col,
                                 rt, r=0.05, lift=0.005))
        parts.append(kanat_cizgi(f'panel_{s}', W_ROOT, W_TIP, [(0.45, 0.10), (0.45, 0.45), (0.45, 0.84)], s, dark, col,
                                 rt, r=0.035, lift=0.005))
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.30, 0.40), (0.30, 0.74)], s, accent, col, rt,
                                 r=0.09, lift=0.0))
        parts.append(kanat_cizgi(f'serit_dis_{s}', W_ROOT, W_TIP, [(0.72, 0.45), (0.72, 0.8)], s, accent, col, rt,
                                 r=0.07, lift=0.0))
        # canard menteşesi
        parts.append(kanat_cizgi(f'canard_hat_{s}', C_ROOT, C_TIP, [(0.1, 0.72), (0.92, 0.72)], s, dark, col, rt,
                                 r=0.03, lift=0.004))
        # uç füzesi (burnu hücum kenarından öne taşar) ve kanat altı füze
        parts += fuze_asma(f'fuze_uc_{s}', s, (W_TIP[0] + 0.10, -3.45, 0.04), 2.4, 0.2, M, col, rt)
        fa = kanat_nokta(W_ROOT, W_TIP, 0.42, 0.0)
        parts += fuze_asma(f'fuze_alt_{s}', s, (fa[0], fa[1] - 0.25, -0.30), 2.8, 0.26, M, col, rt, kanat_z=-0.02)
        parts.append(isik(f'lamba_kanat_{s}', (W_TIP[0] * s, -4.35, 0.08), 0.09, red if s == 1 else lamp, col, rt))

    # delta kanat + canard + dikey kuyruk
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.7))
    parts.append(lib.wing('canard', [C_ROOT, C_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('kuyruk', [K_ROOT, K_TIP], shade, col, rt, mirror=False, lower=1.0))
    pts = []
    for t in (0.12, 0.95):
        c = K_ROOT[3] + (K_TIP[3] - K_ROOT[3]) * t
        pts.append((0.0, K_ROOT[1] + (K_TIP[1] - K_ROOT[1]) * t - 0.78 * c, K_ROOT[2] + (K_TIP[2] - K_ROOT[2]) * t))
    parts.append(tube('dumen_hat', pts, 0.05, dark, col, rt, n=4))
    # kuyrukta kırmızı-turuncu bant (kuyruk gövdesinden biraz kalın boru: iki yüzde de görünür)
    parts.append(kanat_cizgi('kuyruk_bant', K_ROOT, K_TIP, [(0.45, 0.2), (0.85, 0.2)], 1, accent, col, rt, r=0.1, lift=0.0))
    parts.append(isik('lamba_kuyruk', (0, -5.35, 3.45), 0.09, red, col, rt))
    # kokpit: koyu yansımalı kanopi + orta kaburga
    ksecs = [
        (4.90, 0, 0.40, 0, 0),
        (4.50, 0, 0.48, 0.22, 0.13, 2.4),
        (3.50, 0, 0.64, 0.38, 0.27, 2.4),
        (2.30, 0, 0.66, 0.34, 0.25, 2.4),
        (1.40, 0, 0.55, 0.14, 0.09, 2.4),
        (1.20, 0, 0.5, 0, 0),
    ]
    parts.append(lib.loft('kanopi', ksecs, cam, col, rt, n=8))
    parts.append(tube('kanopi_kaburga', [(0, f, top_z(ksecs, f) + 0.005) for f in (4.3, 3.5, 2.6, 1.7)], 0.04, steel, col,
                      rt, n=4))
    parts.append(parilti('kanopi_yansima', ksecs, (4.3, 3.5, 2.6), -0.15, M, col, rt))
    parts.append(seam('kanopi_cerceve', -0.34, 0.34, 3.0, 3.06, top_z(ksecs, 3.0) - 0.20, steel, col, rt, h=0.2))
    # sırt: panel hatları, anten, çerçeveli çekirdek kubbesi (zayıf nokta)
    for i, f in enumerate((0.0, -3.2)):
        parts.append(seam(f'govde_hat_{i}', -0.30, 0.30, f, f + 0.05, top_z(gsecs, f) - 0.05, dark, col, rt, h=0.08))
    zc = top_z(gsecs, -1.5)
    parts.append(cyl('cekirdek_cerceve', 0, -1.5, zc - 0.05, zc + 0.08, 0.34, dark, col, rt, n=10))
    parts.append(lib.sphere('cekirdek', (0, -1.5, zc + 0.07), 0.24, core, col, rt, seg=10, rings=5, scale=(1, 1, 0.55)))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt
    for s, nm in ((-1, 'sol_nozul'), (1, 'sag_nozul')):
        nz = lib.root(nm, col)
        nz.parent = rt
        nz.location = F(EX * s, -6.9, 0.0)

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
