"""Kovan ok dronu (oyun adı: dart_drone, Bölüm 2). İnce, uzun iğne gövde (delta sürü dronundan farklı: geniş değil
UZUN siluet), orta gövdeden ÖNE doğru açılı (forward-swept) küçük kanatlar, arkada X biçimli dört kuyruk yüzeyi.
Burun ucunda yeşil çekirdek göz, sırtta ve kanat hücum kenarında mor damar, arkada motor lülesi + mor parlama diski.
Burun +f. ~2.4 m boy, ~1.5 m açıklık."""
import lib
from boss_ortak import kovan_mats, tube
from lib import F

NAME = 'OKDRON'

# ileri açılı kanat: hücum kenarı kökte geride, uçta önde
W_ROOT = (0.10, 0.02, 0.0, 0.62, 0.12)
W_TIP = (0.72, 0.52, 0.02, 0.26, 0.10)


def top_z(secs, f):
    ss = sorted(secs, key=lambda s: s[0])
    for a, b in zip(ss, ss[1:]):
        if a[0] <= f <= b[0]:
            t = (f - a[0]) / (b[0] - a[0])
            return (a[2] + a[4]) + ((b[2] + b[4]) - (a[2] + a[4])) * t
    return ss[0][2] + ss[0][4]


def build(offset=(0, 0, 0)):
    col = lib.fresh_collection('EN_' + NAME)
    rt = lib.root(NAME, col)
    M = kovan_mats()
    body, body2, dark, hive, vein, core = (M[k] for k in ('body', 'body2', 'dark', 'hive', 'vein', 'core'))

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
    # öne açılı kanat çifti
    parts.append(lib.wing('kanat', [W_ROOT, W_TIP], body2, col, rt, lower=0.8))
    # X kuyruk: üst çift + alt çift, gövdeden 45 derece açılı
    parts.append(lib.wing('kuyruk_ust', [(0.07, -0.52, 0.07, 0.52, 0.10), (0.42, -0.94, 0.40, 0.30, 0.08)],
                          body2, col, rt, lower=1.0))
    parts.append(lib.wing('kuyruk_alt', [(0.07, -0.52, -0.07, 0.52, 0.10), (0.42, -0.94, -0.40, 0.30, 0.08)],
                          body2, col, rt, lower=1.0))
    # motor lülesi + mor parlama
    parts.append(lib.loft('lule', [
        (-0.90, 0, 0.01, 0.085, 0.075),
        (-1.04, 0, 0.01, 0.095, 0.085),
        (-1.14, 0, 0.01, 0.075, 0.065),
    ], dark, col, rt, n=8))
    parts.append(lib.disc('parlama', (0, -1.15, 0.01), (0, -1, 0), 0.07, vein, col, rt, segs=8, offset=0.004))
    # burun altı göz: yeşil çekirdek (burun ucuna yakın, üstten görünür)
    parts.append(lib.sphere('goz', (0, 0.62, 0.075), 0.105, core, col, rt, seg=8, rings=5, scale=(1, 1.5, 0.75)))
    # sırt damarı
    sp = [(0, f, top_z(secs, f) + 0.01) for f in (0.35, 0.1, -0.15, -0.4, -0.65, -0.85)]
    parts.append(tube('sirt_damar', sp, [0.035, 0.045, 0.045, 0.042, 0.038, 0.03], vein, col, rt, n=5))
    parts.append(lib.sphere('sisme_sirt', (0, -0.18, 0.13), 0.1, hive, col, rt, seg=6, rings=4, scale=(0.9, 1.7, 0.6)))

    rx0, rf0, rz0, rc0, rt0 = W_ROOT
    tx0, tf0, tz0, tc0, tt0 = W_TIP
    for s in (1, -1):
        def wp(t, u, lift):
            c = rc0 + (tc0 - rc0) * t
            th = rt0 + (tt0 - rt0) * t
            f = rf0 + (tf0 - rf0) * t - u * c
            return (s * (rx0 + (tx0 - rx0) * t), f, rz0 + (tz0 - rz0) * t + 0.88 * th * c * 0.5 + lift)
        le = [wp(t, 0.12, 0.012) for t in (0.15, 0.45, 0.75, 0.95)]
        parts.append(tube(f'le_damar_{s}', le, [0.04, 0.038, 0.034, 0.028], vein, col, rt, n=5))
        # kuyruk yüzeyi ucunda mor uç
        parts.append(tube(f'kuyruk_damar_ust_{s}', [(s * 0.14, -0.62, 0.12), (s * 0.34, -0.86, 0.32)],
                          [0.03, 0.025], vein, col, rt, n=4))
    gov = lib.join(parts, NAME + '_govde')
    gov.parent = rt

    rt.location = F(*offset)
    return {'tris': lib.tris([gov]), 'dims': lib.dims(rt)}
