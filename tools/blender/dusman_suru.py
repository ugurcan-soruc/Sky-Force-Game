"""Sürü dronu (swarm_drone). Delta/uçan kanat saldırı dronu: geriye ok açılı üçgen kanat (menteşe + panel hatları),
ince gövde, kanat uçlarında dikey winglet + kırmızı uç lambası, burunda sivri uç + kırmızı parlayan sensör gözü,
sırtta hava alığı ve küçük çerçeveli çekirdek kubbesi (zayıf nokta), arkada ışıklı egzoz. Gunmetal boss paleti. Burun +f. ~2.1 m açıklık, ~1.7 m boy.
Ekranda küçük görüneceği için parçalar az ve iri tutuldu."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam
from boss_ortak import box, top_z, tube
from hava_ortak import hava_mats
from lib import F

NAME = 'SURU'

# delta kanat: kök (x, hücum kenarı f, z, veter, kalınlık oranı) -> uç; arka kenar düz (f=-0.80)
W_ROOT = (0.0, 0.80, 0.0, 1.60, 0.13)
W_TIP = (1.05, -0.50, 0.0, 0.30, 0.11)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, shade, dark, metal, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'shade', 'dark', 'metal', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    secs = [
        (1.15, 0, 0.0, 0, 0),
        (0.95, 0, 0.0, 0.05, 0.05),
        (0.80, 0, 0.0, 0.09, 0.08),
        (0.55, 0, 0.02, 0.16, 0.14),
        (0.10, 0, 0.04, 0.20, 0.16),
        (-0.35, 0, 0.03, 0.18, 0.14),
        (-0.62, 0, 0.02, 0.13, 0.11),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=10))
    # delta kanat (iki yarı), winglet
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('winglet', [
        (1.05, -0.30, 0.0, 0.40, 0.14),
        (1.12, -0.58, 0.46, 0.20, 0.12),
    ], shade, col, rt, lower=1.0))
    # egzoz lülesi (metal) + içi koyu disk
    parts.append(lib.loft('lule', [
        (-0.55, 0, 0.03, 0.15, 0.13),
        (-0.74, 0, 0.03, 0.16, 0.14),
        (-0.88, 0, 0.03, 0.13, 0.11),
    ], metal, col, rt, n=10))
    parts.append(lib.disc('egzoz_ic', (0, -0.89, 0.03), (0, -1, 0), 0.10, hot, col, rt, segs=10, offset=0.004))
    parts.append(lib.loft('alev', [(-0.89, 0, 0.03, 0.08, 0.07), (-1.15, 0, 0.03, 0, 0)], hot, col, rt, n=6))

    # burun: koyu elektro-optik sensör kubbesi
    parts.append(lib.sphere('sensor', (0, 0.62, 0.07), 0.075, red, col, rt, seg=8, rings=4, scale=(1, 1.3, 0.8)))
    # sırt: hava alığı + panel hatları + çerçeveli çekirdek (zayıf nokta)
    parts.append(box('alik', -0.07, 0.07, 0.30, 0.44, top_z(secs, 0.37) - 0.015, top_z(secs, 0.37) + 0.025, dark, col, rt,
                     shrink_f1=0.5))
    zc = top_z(secs, -0.12)
    parts.append(cyl('cekirdek_cerceve', 0, -0.12, zc - 0.02, zc + 0.03, 0.095, dark, col, rt, n=8))
    parts.append(lib.sphere('cekirdek', (0, -0.12, zc + 0.025), 0.07, core, col, rt, seg=8, rings=4, scale=(1.0, 1.0, 0.6)))
    for i, f in enumerate((0.18, -0.38)):
        z = top_z(secs, f)
        parts.append(seam(f'govde_hat_{i}', -0.08, 0.08, f, f + 0.014, z - 0.02, dark, col, rt, h=0.03))
    # anten
    parts.append(tube('anten', [(0, -0.45, top_z(secs, -0.45) - 0.01), (0, -0.60, 0.30)], [0.014, 0.008], dark, col, rt, n=4))

    for s in (1, -1):
        # kanat: kontrol yüzeyi menteşesi (elevon), panel hattı, uyarı şeridi
        parts.append(kanat_cizgi(f'mentese_{s}', W_ROOT, W_TIP, [(0.12, 0.74), (0.5, 0.74), (0.95, 0.74)], s, dark, col, rt,
                                 r=0.02, lift=0.002))
        parts.append(kanat_cizgi(f'panel_{s}', W_ROOT, W_TIP, [(0.45, 0.20), (0.45, 0.50), (0.45, 0.72)], s, dark, col, rt,
                                 r=0.016, lift=0.002))
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.80, 0.22), (0.80, 0.60)], s, accent, col, rt,
                                 r=0.03, lift=0.0))
        # winglet ucu lambası
        parts.append(lib.sphere(f'lamba_{s}', (1.12 * s, -0.62, 0.47), 0.04, red, col, rt, seg=5, rings=3))

    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
