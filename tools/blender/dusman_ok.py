"""Ok dronu (oyun adı: dart_drone, Bölüm 2). İnce, uzun iğne gövde (delta sürü dronundan farklı: geniş değil
UZUN siluet), orta gövdeden ÖNE doğru açılı (forward-swept) küçük kanatlar, arkada X biçimli dört kuyruk yüzeyi.
Askerî detay: burun kırmızı parlayan sensör gözü, sırt hava alığı, panel hatları, kanat menteşe/uyarı şeridi, uç
podları + kırmızı lamba, ışıklı egzoz. Gunmetal boss paleti. Zayıf nokta: sırtta küçük çerçeveli çekirdek kubbesi. Burun +f. ~2.4 m boy, ~1.5 m açıklık."""
import lib
from askeri_ortak import cyl, kanat_cizgi, seam
from boss_ortak import box, top_z, tube
from hava_ortak import hava_mats
from lib import F

NAME = 'OKDRON'

# ileri açılı kanat: hücum kenarı kökte geride, uçta önde
W_ROOT = (0.10, 0.02, 0.0, 0.62, 0.12)
W_TIP = (0.72, 0.52, 0.02, 0.26, 0.10)
# X kuyruk yüzeyi (üst; alt çift z aynalı)
T_ROOT = (0.07, -0.52, 0.07, 0.52, 0.10)
T_TIP = (0.42, -0.94, 0.40, 0.30, 0.08)


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = hava_mats()
    body, body2, dark, shade, metal, accent, lamp, core, hot, red = (
        M[k] for k in ('body', 'body2', 'dark', 'shade', 'metal', 'accent', 'lamp', 'core', 'hot', 'red'))

    parts = []
    secs = [
        (1.30, 0, 0.0, 0, 0),
        (1.15, 0, 0.0, 0.035, 0.035),
        (0.75, 0, 0.01, 0.09, 0.08),
        (0.20, 0, 0.02, 0.125, 0.105),
        (-0.45, 0, 0.02, 0.12, 0.10),
        (-0.85, 0, 0.01, 0.09, 0.08),
        (-0.98, 0, 0.01, 0.07, 0.06),
    ]
    parts.append(lib.loft('govde', secs, body, col, rt, n=8, sharp=40))
    # öne açılı kanat çifti + X kuyruk (üst/alt çift)
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.8))
    parts.append(lib.wing('kuyruk_ust', [T_ROOT, T_TIP], shade, col, rt, lower=1.0))
    parts.append(lib.wing('kuyruk_alt', [(0.07, -0.52, -0.07, 0.52, 0.10), (0.42, -0.94, -0.40, 0.30, 0.08)],
                          shade, col, rt, lower=1.0))
    # egzoz lülesi (metal) + koyu iç disk
    parts.append(lib.loft('lule', [
        (-0.90, 0, 0.01, 0.085, 0.075),
        (-1.04, 0, 0.01, 0.095, 0.085),
        (-1.14, 0, 0.01, 0.075, 0.065),
    ], metal, col, rt, n=8))
    parts.append(lib.disc('egzoz_ic', (0, -1.15, 0.01), (0, -1, 0), 0.055, hot, col, rt, segs=8, offset=0.004))
    parts.append(lib.loft('alev', [(-1.15, 0, 0.01, 0.05, 0.045), (-1.35, 0, 0.01, 0, 0)], hot, col, rt, n=6))

    # burun: koyu arayıcı/sensör kubbesi; sırt: hava alığı, panel hatları, çerçeveli çekirdek
    parts.append(lib.sphere('sensor', (0, 0.86, 0.05), 0.05, red, col, rt, seg=8, rings=4, scale=(1, 1.8, 0.7)))
    parts.append(box('alik', -0.05, 0.05, -0.50, -0.28, top_z(secs, -0.39) - 0.02, top_z(secs, -0.39) + 0.025, dark, col,
                     rt, shrink_f1=0.5))
    for i, f in enumerate((0.55, 0.30, -0.70)):
        parts.append(seam(f'govde_hat_{i}', -0.06, 0.06, f, f + 0.012, top_z(secs, f) - 0.025, dark, col, rt, h=0.03))
    zc = top_z(secs, -0.08)
    parts.append(cyl('cekirdek_cerceve', 0, -0.08, zc - 0.02, zc + 0.025, 0.08, dark, col, rt, n=8))
    parts.append(lib.sphere('cekirdek', (0, -0.08, zc + 0.02), 0.055, core, col, rt, seg=8, rings=4, scale=(1, 1, 0.6)))
    parts.append(tube('anten', [(0, -0.70, top_z(secs, -0.70) - 0.01), (0, -0.82, 0.26)], [0.012, 0.007], dark, col, rt,
                      n=4))

    for s in (1, -1):
        # kanat: menteşe (kontrol yüzeyi), panel hattı, uyarı şeridi
        parts.append(kanat_cizgi(f'mentese_{s}', W_ROOT, W_TIP, [(0.12, 0.72), (0.55, 0.72), (0.95, 0.72)], s, dark, col, rt,
                                 r=0.016, lift=0.002))
        parts.append(kanat_cizgi(f'panel_{s}', W_ROOT, W_TIP, [(0.5, 0.18), (0.5, 0.45), (0.5, 0.70)], s, dark, col, rt,
                                 r=0.012, lift=0.002))
        parts.append(kanat_cizgi(f'serit_{s}', W_ROOT, W_TIP, [(0.78, 0.20), (0.78, 0.55)], s, accent, col, rt,
                                 r=0.022, lift=0.0))
        # kanat ucu podu + lambası
        parts.append(tube(f'uc_pod_{s}', [(0.68 * s, 0.60, 0.02), (0.68 * s, 0.48, 0.02), (0.68 * s, 0.14, 0.02),
                                          (0.68 * s, 0.06, 0.02)], [0.0, 0.034, 0.034, 0.02], metal, col, rt, n=6))
        parts.append(lib.sphere(f'lamba_{s}', (0.68 * s, 0.14, 0.055), 0.024, red, col, rt, seg=5, rings=3))
        # kuyruk yüzeyi menteşeleri (üst ve alt çift, orta düzlemde)
        for nm, sz in (('ust', 1), ('alt', -1)):
            pts = []
            for t in (0.1, 0.9):
                c = T_ROOT[3] + (T_TIP[3] - T_ROOT[3]) * t
                pts.append((s * (T_ROOT[0] + (T_TIP[0] - T_ROOT[0]) * t),
                            T_ROOT[1] + (T_TIP[1] - T_ROOT[1]) * t - 0.74 * c,
                            sz * (T_ROOT[2] + (T_TIP[2] - T_ROOT[2]) * t)))
            parts.append(tube(f'kuyruk_hat_{nm}_{s}', pts, 0.016, dark, col, rt, n=4))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
